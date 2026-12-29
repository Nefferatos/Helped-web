import { confirmPermitNames, type ContractWorkspace } from "@/lib/contractPermit";
import { useEffect, useState } from "react";
import { FileDown, ArrowLeft, ChevronDown, Eye, Pencil, Download, X } from "lucide-react";
import type { WorkPermitApplication } from "../../../shared/work-permit-application";
import { docs, download, generate, loadPage, type Values } from "@/lib/fdwReview";
import { caseGroups, caseDocumentIds, inheritedValues, saveCaseForm, savedCount } from "@/lib/workPermitCase";
import FdwFormsReview from "@/pages/FdwFormsReview";

type Props = {
  contract?: ContractWorkspace;
  data: WorkPermitApplication;
  reference: string;
  agency: string;
  licence: string;
  onBack: () => void;
  editWp: () => void;
  wpBlob: () => Promise<Blob>;
  save: (data: WorkPermitApplication) => Promise<void>;
};
const names: Record<number, string> = { 1: "Work Permit draft", ...docs };
const action =
  "inline-flex items-center justify-center gap-1 rounded border bg-white px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50";
export default function WorkPermitCase({
  contract,
  data,
  reference,
  agency,
  licence,
  onBack,
  editWp,
  wpBlob,
  save,
}: Props) {
  const [editing, setEditing] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [preview, setPreview] = useState("");
  const [collapsed, setCollapsed] = useState<number[]>([]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const defaults = inheritedValues(data, agency, licence);
  const values: Values = { ...defaults, ...data.supportingForms?.values };
  const salaryNeedsReview = Boolean(data.fillablePdfValues?.Salary || data.maid.salary) && !values.salary;
  async function persist(next: Values) {
    await save(saveCaseForm(data, editing, next, defaults));
    setEditing(0);
  }
  async function attachSelected() {
    if (!contract || !selected.length) return;
    if (selected.includes(1) && !confirmPermitNames(contract, data.maid.fullName, data.employer.fullName)) return;
    if (
      selected.some((id) => id !== 1) &&
      !confirmPermitNames(contract, String(values.worker || ""), String(values.employer || ""))
    )
      return;
    setBusy(true);
    setError("");
    try {
      const files: File[] = [];
      const version = crypto.randomUUID().slice(0, 8);
      for (const id of caseDocumentIds.filter((id) => selected.includes(id))) {
        const part = id === 1 ? await wpBlob() : new Uint8Array(await generate(id, false, values, loadPage));
        files.push(
          new File(
            [part],
            reference.replace(/[^a-z0-9_-]+/gi, "-") + " - " + names[id] + " - " + version + ".pdf",
            { type: "application/pdf" },
          ),
        );
      }
      await contract.attach(files);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not prepare documents.");
    } finally {
      setBusy(false);
    }
  }
  async function output(ids: number[], show = false) {
    setBusy(true);
    setError("");
    try {
      const ordered = caseDocumentIds.filter((id) => ids.includes(id));
      const supporting = ordered.filter((id) => id !== 1);
      const wp = ordered.includes(1) ? await wpBlob() : null;
      let blob = wp;
      if (supporting.length) {
        const files = await generate(supporting, false, values, loadPage);
        if (wp) {
          const { PDFDocument } = await import("pdf-lib");
          const combined = await PDFDocument.load(await wp.arrayBuffer());
          const extra = await PDFDocument.load(files);
          const copies = await combined.copyPages(extra, extra.getPageIndices());
          copies.forEach((page) => combined.addPage(page));
          blob = new Blob([new Uint8Array(await combined.save())], { type: "application/pdf" });
        } else blob = new Blob([new Uint8Array(files)], { type: "application/pdf" });
      }
      if (!blob) throw Error("Select a document.");
      if (show) setPreview(URL.createObjectURL(blob));
      else
        download(
          blob,
          reference.replace(/[^a-z0-9_-]+/gi, "-") +
            " - " +
            (ids.length === 1 ? names[ids[0]] : "case documents") +
            ".pdf",
        );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Cannot prepare case documents.");
    } finally {
      setBusy(false);
    }
  }
  if (editing)
    return (
      <FdwFormsReview
        documentId={editing}
        reference={reference}
        initial={values}
        onBack={() => setEditing(0)}
        onSave={persist}
      />
    );
  return (
    <main className="mx-auto max-w-6xl space-y-4 p-4 md:p-6">
      <button disabled={busy} className="flex items-center gap-2 text-sm text-blue-700" onClick={onBack}>
        <ArrowLeft size={16} />
        {contract ? "Back to contract" : "Work Permit Applications"}
      </button>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{reference}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Employer · {data.employer.fullName || "Unassigned"} &nbsp; / &nbsp; Maid ·{" "}
            {data.maid.fullName || "Unassigned"}
          </p>
        </div>
        <span className="rounded-full bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800">
          {savedCount(data)} of 12 saved
        </span>
      </div>
      {contract && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 p-4 text-sm">
          <p className="font-semibold">
            Contract for {contract.worker || "unassigned worker"} / {contract.employer || "unassigned employer"}
          </p>
          <p className="mt-1">
            Forms use the saved WP draft and any edits you saved to the supporting forms. Review the names above
            before adding documents.
          </p>
          <button
            disabled={busy}
            className={action + " mt-2"}
            onClick={() => {
              if (confirmPermitNames(contract, data.maid.fullName, data.employer.fullName))
                contract.link(contract.applicationId, data, reference);
            }}
          >
            Auto-fill blank contract fields
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-white p-3">
        {contract && (
          <button
            disabled={busy || !selected.length}
            onClick={attachSelected}
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Add selected to contract ({selected.length})
          </button>
        )}
        <label className="mr-auto flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={selected.length === 12}
            onChange={(e) => setSelected(e.target.checked ? caseDocumentIds : [])}
          />
          Select all
        </label>
        <button className={action} disabled={busy || !selected.length} onClick={() => void output(selected)}>
          Download selected ({selected.length})
        </button>
        <button
          className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
          disabled={busy}
          onClick={() => void output(caseDocumentIds)}
        >
          <FileDown size={16} />
          {busy ? "Preparing PDF…" : "Download all 12"}
        </button>
      </div>
      <p className="text-sm text-slate-600">
        Downloads include the current details for each selected form, even if it has not been saved individually.
        Supporting forms are unsigned review copies.{" "}
        {contract &&
          "Added PDFs are fixed copies. Add them again after editing, then save the contract before e-signing."}
      </p>
      {salaryNeedsReview && (
        <p className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Confirm the monthly salary in the standard employment contract. The WP salary line needs review, so the
          supporting forms leave the amount blank until you enter it.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-red-800">
          {error}
        </p>
      )}
      {caseGroups.map(({ title, ids }, i) => {
        const closed = collapsed.includes(i);
        return (
          <section className="overflow-hidden rounded-xl border bg-white" key={title}>
            <button
              onClick={() => setCollapsed(closed ? collapsed.filter((v) => v !== i) : [...collapsed, i])}
              aria-expanded={!closed}
              className="flex w-full items-center gap-3 bg-slate-100 px-4 py-3 text-left font-semibold"
            >
              <ChevronDown size={17} className={closed ? "-rotate-90" : ""} />
              {title}
              <span className="ml-auto text-sm font-normal text-slate-600">{ids.length} documents</span>
            </button>
            {!closed &&
              ids.map((id) => {
                const saved = id === 1 || data.supportingForms?.savedAt?.[id];
                return (
                  <div key={id} className="flex flex-wrap items-center gap-3 border-t px-4 py-3">
                    <label className="flex min-w-48 flex-1 items-center gap-3 text-sm font-medium">
                      <input
                        type="checkbox"
                        checked={selected.includes(id)}
                        onChange={(e) =>
                          setSelected(e.target.checked ? [...selected, id] : selected.filter((v) => v !== id))
                        }
                      />
                      {names[id]}
                    </label>
                    <span className={saved ? "text-xs font-medium text-emerald-700" : "text-xs text-slate-500"}>
                      {saved ? "Saved" : "Not started"}
                    </span>
                    <div className="flex gap-1">
                      <button
                        disabled={busy}
                        className={action}
                        onClick={() => {
                          setError("");
                          if (id === 1) editWp();
                          else setEditing(id);
                        }}
                      >
                        <Pencil size={14} />
                        Edit
                      </button>
                      <button disabled={busy} className={action} onClick={() => void output([id], true)}>
                        <Eye size={14} />
                        Preview
                      </button>
                      <button disabled={busy} className={action} onClick={() => void output([id])}>
                        <Download size={14} />
                        Download
                      </button>
                    </div>
                  </div>
                );
              })}
          </section>
        );
      })}
      {preview && (
        <div
          role="dialog"
          aria-label="Document preview"
          className="fixed inset-0 z-[10000] flex flex-col bg-slate-900/90 p-4"
        >
          <button className={action + " mb-2 self-end"} onClick={() => setPreview("")}>
            <X size={16} />
            Close preview
          </button>
          <iframe src={preview} title="Case PDF" className="w-full flex-1 rounded bg-white" />
        </div>
      )}
    </main>
  );
}
