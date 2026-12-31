import { contractAmount } from "@/lib/contractAmounts";
import { applyAgreementAmounts } from "@/lib/agreementAmounts";
import { scanAgreement } from "@/lib/scanAgreement";
import { useEffect, useImperativeHandle, useState, type Ref } from "react";
import { reviewFileName } from "@/lib/contractPermit";
import { createPortal } from "react-dom";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import {
  buildContractData,
  documentValues,
  missingFields,
  missingPrices,
  priceLabel,
  renderContractPack,
  titles,
  type ContractSource,
  type Pack,
} from "@/lib/contractPack";
import { derived, download, label, list, loadPage, pages } from "@/lib/fdwReview";
import { caseDocumentIds } from "@/lib/workPermitCase";

async function get(path: string, signal: AbortSignal) {
  const res = await fetch("/api/" + path, {
    headers: getAgencyAdminAuthHeaders(),
    cache: "no-store",
    signal,
  });
  if (!res.ok) throw Error("Could not load " + path.split("/")[0] + ". Check your login and try again.");
  return res.json();
}

function Viewer({ blob, title, close }: { blob: Blob; title: string; close: () => void }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return createPortal(
    <div
      role="dialog"
      aria-label={title}
      aria-modal="true"
      className="fixed inset-0 z-[1100] flex flex-col bg-slate-900 p-3"
    >
      <div className="flex items-center justify-between pb-2 text-white">
        <strong>{title}</strong>
        <button type="button" className="rounded border px-4 py-2" onClick={close}>
          Close preview
        </button>
      </div>
      {url && <iframe className="w-full flex-1" src={url} title={title} />}
    </div>,
    document.body,
  );
}

export type ReviewSelection = { collect: () => File[] };

export default function ContractPackReview({
  selectionRef,
  source,
  attach,
  confirmFees,
}: {
  selectionRef: Ref<ReviewSelection>;
  source: ContractSource;
  attach: (files: File[]) => Promise<void>;
  confirmFees: (fees: Record<string, string>) => void;
}) {
  const [selected, setSelected] = useState<number[]>(caseDocumentIds);
  const [included, setIncluded] = useState<number[]>(caseDocumentIds);
  async function saveDrafts() {
    if (!files) return;
    setBusy(true);
    try {
      await attach(collect());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not attach drafts.");
    } finally {
      setBusy(false);
    }
  }
  const [pack, setPack] = useState<Pack>();
  const [files, setFiles] = useState<Map<number, Blob>>();
  const [error, setError] = useState("");
  const [view, setView] = useState(0);
  const [editing, setEditing] = useState(0);
  const [changes, setChanges] = useState<Record<string, string | boolean>>({});
  const [busy, setBusy] = useState(true);
  const [renderedSource, setRenderedSource] = useState<ContractSource>();
  function collect(): File[] {
    if (busy) throw Error("Wait for document preparation to finish, then save.");
    if (editing) throw Error("Apply or cancel your PDF edits before saving.");
    if (!selected.length) return [];
    if (!files || renderedSource !== source || selected.some(id => !files.has(id))) {
      throw Error("Generate the selected drafts or clear the selection to save the case without them.");
    }
    return selected.map(id => new File([files.get(id)!], reviewFileName(id,titles[id]), {type:"application/pdf"}));
  }
  useImperativeHandle(selectionRef, () => ({collect}));
  useEffect(() => {
    setBusy(true);
    setError("");
    setFiles(undefined);
    setPack(undefined);
    setView(0);
    setEditing(0);
    setChanges({});
    const controller = new AbortController(),
      signal = controller.signal;
    async function prepare() {
      const id = source.agency.wpApplicationId;
      const [company, billing, wp] = await Promise.all([
        get("company", signal),
        get("agency-finance/invoices", signal).catch(() => null),
        id ? get("work-permit-applications/" + encodeURIComponent(String(id)), signal) : null,
      ]);
      if (id && !wp?.application?.application_data) throw Error("Unable to verify the linked application.");
      const next = buildContractData(
        source,
        company.companyProfile ?? {},
        billing?.invoices ?? [],
        wp?.application?.application_data,
      );
      if (!billing) next.warnings.unshift("Invoice lookup unavailable. Check all amounts manually.");
      try {
        const fees = await scanAgreement(
          source.documents ?? [],
          next.data.applicationReference,
          next.data.employer.fullName,
          AbortSignal.any([signal, AbortSignal.timeout(20000)]),
        );
        if (fees) applyAgreementAmounts(next, fees);
      } catch {
        if (signal.aborted) return;
        next.warnings.push("Could not verify fees from the attached service agreement. Check document 3.");
      }
      let original: Blob | undefined;
      if (included.includes(1) && wp?.application?.application_data?.fillablePdfValues) {
        const { loadSavedDraft, exportDraft } = await import("@/lib/workPermitEditablePdf");
        const draft = await loadSavedDraft(
          {
            id: wp.application.id,
            reference: wp.application.application_reference,
            values: wp.application.application_data.fillablePdfValues,
          },
          signal,
        );
        const values = new Map(draft.values);
        for (const [name,value] of Object.entries(next.data.fillablePdfValues ?? {})) {
          if (typeof value === "string" && draft.fields.some(f => f.name === name && !f.box)) values.set(name,value);
        }
        original = await exportDraft(draft.base, values, draft.fields);
      }
      if (signal.aborted) return;
      const rendered = await renderContractPack(next, loadPage, original, included);
      if (!signal.aborted) {
        setRenderedSource(source);
        setPack(next);
        setFiles(rendered);
      }
    }
    prepare()
      .catch((e) => {
        if (!signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [source, included]);
  async function revise() {
    if (!pack) return;
    setBusy(true);
    setError("");
    try {
      const next = { ...pack, values: { ...pack.values, ...changes } };
      const rendered = await renderContractPack(next, loadPage, files?.get(1), included);
      setFiles(rendered);
      setPack(next);
      setEditing(0);
      setChanges({});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check the entered values.");
    } finally {
      setBusy(false);
    }
  }
  const btn =
    "rounded border border-slate-300 bg-white px-3 py-1.5 font-semibold text-teal-800 disabled:opacity-50";
  return (
    <section className="border-t bg-white p-4 text-sm" aria-label="Contract PDF drafts">
      {busy && <p role="status">Preparing selected PDFs…</p>}
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      {error && !files && !busy && (
        <div className="space-y-2">
          <p>Select documents to retry, or clear the selection to save the case without drafts.</p>
          <button type="button" className={btn} onClick={() => setSelected(selected.length ? [] : caseDocumentIds)}>
            {selected.length ? "Clear selection" : "Select all"}
          </button>
          {caseDocumentIds.map((id) => (
            <label key={id} className="block">
              <input
                type="checkbox"
                checked={selected.includes(id)}
                onChange={() =>
                  setSelected((current) =>
                    current.includes(id) ? current.filter((n) => n !== id) : [...current, id],
                  )
                }
              />{" "}
              {id}. {titles[id]}
            </label>
          ))}
          <button
            type="button"
            className={btn}
            disabled={!selected.length}
            onClick={() => setIncluded([...selected])}
          >
            Retry selected
          </button>
        </div>
      )}
      {pack && files && (
        <>
          <h4 className="font-bold text-slate-900">
            {files.size} review drafts for case {pack.data.applicationReference}
          </h4>
          <p className="my-2">
            Saving this contract includes {selected.length} selected review PDFs under their form categories.
            Uncheck any you do not need. Existing attachments stay in place. For signing, use approved templates.
            Regenerating discards local preview edits.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={btn}
              disabled={busy || !!editing}
              onClick={() => setSelected(selected.length === caseDocumentIds.length ? [] : caseDocumentIds)}
            >
              {selected.length === caseDocumentIds.length ? "Clear selection" : "Select all"}
            </button>
            <button
              type="button"
              className={btn}
              disabled={busy || !!editing || !selected.length}
              onClick={() => {
                if (window.confirm("Regenerate from the contract and discard local preview changes?"))
                  setIncluded([...selected]);
              }}
            >
              Generate selected ({selected.length})
            </button>
            <button
              type="button"
              className={btn}
              disabled={busy || !!editing || !selected.length || selected.some((id) => !files.has(id))}
              onClick={saveDrafts}
            >
              Attach selected drafts
            </button>
            <button
              type="button"
              className={btn}
              disabled={busy || !!editing}
              onClick={() => {
                const mapping = {
                  fee: "serviceFee",
                  placement: "placementFee",
                  Deposit: "deposit",
                  Balance: "balanceFee",
                  "Price line 2": "documentFee",
                  "Price line 3": "medicalFee",
                  "Price line 7": "transportFee",
                  "Price line 8": "sipFee",
                  "Price line 9": "insuranceFee",
                };
                const fees = Object.fromEntries(
                  Object.entries(mapping)
                    .filter(
                      ([k, v]) =>
                        !String(source.agency[v] ?? "").trim() &&
                        /^\d+(\.\d{1,2})?$/.test(String(pack.values[k])),
                    )
                    .map(([k, v]) => [v, String(pack.values[k])]),
                );
                if (!Object.keys(fees).length) {
                  setError("No confirmed amounts to copy into empty fee fields.");
                  return;
                }
                if (
                  window.confirm(
                    "Fill empty contract fields and refresh previews?\n" +
                      Object.entries(fees)
                        .map(([k, v]) => k + " S$" + v)
                        .join("\n"),
                  )
                )
                  confirmFees(fees);
              }}
            >
              Copy verified fees to contract
            </button>
          </div>
          <div className="mb-3 rounded border border-amber-200 bg-amber-50 p-3 text-amber-950">
            <h5 className="font-semibold">Check against saved contract</h5>
            {(
              [
                ["salary", "Monthly salary", contractAmount("salary", source.maid.salary)],
                ["fee", "Service fee", contractAmount("serviceFee", source.agency.serviceFee)],
                ["placement", "Placement fee", contractAmount("placementFee", source.agency.placementFee)],
              ] as const
            ).map(([key, title, saved]) => {
              const value = String(pack.values[key] ?? "").trim();
              const status = !value
                ? "Missing"
                : !saved
                  ? "Verify before copying"
                  : Number(saved) === Number(value)
                    ? "Matches saved amount"
                    : "Different from saved amount";
              return (
                <p key={key}>
                  {title} {value && "S$" + value} ({status})
                </p>
              );
            })}
            {missingPrices(pack.values).length > 0 && (
              <p>Unconfirmed pricing includes {missingPrices(pack.values).join(", ")}.</p>
            )}
            {pack.warnings.map((w) => (
              <p key={w}>{w}</p>
            ))}
            <p>
              Blank counts include optional fields and unchecked boxes. Verify amounts and declarations
              before use.
            </p>
          </div>
          {caseDocumentIds.map((id) => {
            const blank = missingFields(pack, id),
              file = files.get(id)!;
            return (
              <div key={id} className="border-t py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="checkbox"
                    aria-label={"Select " + titles[id]}
                    checked={selected.includes(id)}
                    disabled={busy || !!editing}
                    onChange={() =>
                      setSelected((current) =>
                        current.includes(id) ? current.filter((n) => n !== id) : [...current, id],
                      )
                    }
                  />
                  <strong className="mr-auto">
                    {id}. {titles[id]}
                  </strong>
                  {file ? (
                    <span className="text-slate-600" title={blank.join(", ")}>
                      {blank.length} blank
                    </span>
                  ) : (
                    <span>Not generated</span>
                  )}
                  {id !== 1 && (
                    <button
                      type="button"
                      disabled={!file || busy || !!editing}
                      className={btn}
                      onClick={() => setEditing(id)}
                    >
                      Edit fields
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!file || busy || !!editing}
                    className={btn}
                    onClick={() => setView(id)}
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    disabled={!file || busy || !!editing}
                    className={btn}
                    onClick={() =>
                      download(
                        file,
                        pack.data.applicationReference + " - " + id + " " + titles[id] + " - review.pdf",
                      )
                    }
                  >
                    Download
                  </button>
                </div>
                {editing === id && (
                  <div className="mt-3 bg-slate-50 p-3">
                    <p>
                      Shared fields update the supporting forms in this review. The WP draft retains its
                      source values. Contract and WP records stay unchanged.
                    </p>
                    <div className="my-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {Array.from(
                        new Map(
                          pages
                            .filter((p) => p.n === id)
                            .flatMap(list)
                            .map((f) => [f.k, f]),
                        ).values(),
                      )
                        .filter((f) => !derived.has(f.k))
                        .map((f) => {
                          const current = changes[f.k] ?? documentValues(pack, id)[f.k] ?? "";
                          return (
                            <label key={f.k} className="flex flex-col gap-1">
                              {priceLabel(f.k) ?? label(f.k)}
                              {f.box ? (
                                <input
                                  type="checkbox"
                                  className="self-start"
                                  checked={!!current}
                                  disabled={busy}
                                  onChange={(e) => setChanges({ ...changes, [f.k]: e.target.checked })}
                                />
                              ) : (
                                <input
                                  className="rounded border p-2"
                                  disabled={busy}
                                  value={String(current)}
                                  onChange={(e) => setChanges({ ...changes, [f.k]: e.target.value })}
                                />
                              )}
                            </label>
                          );
                        })}
                    </div>
                    <button type="button" className={btn} disabled={busy} onClick={() => void revise()}>
                      Update previews
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      className="ml-4"
                      onClick={() => {
                        setChanges({});
                        setEditing(0);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {view !== 0 && <Viewer title={titles[view]} blob={files.get(view)!} close={() => setView(0)} />}
        </>
      )}
    </section>
  );
}
