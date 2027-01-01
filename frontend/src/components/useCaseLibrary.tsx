import { Printer } from "lucide-react";
import { compactRow, compactTitle, ContractPdfActions } from "./ContractPdfActions";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { caseLibrary, caseRenderer } from "@/lib/caseLibrary";
import {
  downloadEmployerDocuments,
  mergeEmployerPdfFiles,
  printEmployerDocument,
  type EmployerDocumentFile,
} from "@/lib/employerPdf";
import type { ContractSource } from "@/lib/contractPack";
import type { DraftPlan } from "@/lib/contractAutomation";
import type { SigningRow } from "./CaseSigning";
import { fillableId, isManualRevision } from "@/lib/contractFillable";

export function useCaseLibrary(
  source: ContractSource,
  plan: DraftPlan,
  reference: string,
  disabled: boolean,
  edit: (file: EmployerDocumentFile) => void,
  signRows: Record<number, SigningRow>,
  sign: (ids: number[]) => void,
) {
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState("");
  const [preview, setPreview] = useState<EmployerDocumentFile>();
  const active = useRef<AbortController | null>(null);
  const cancel = () => {
    active.current?.abort();
    active.current = null;
    setBusy("");
    setPreview(undefined);
  };
  useEffect(() => {
    setPicked([]);
  }, [reference]);
  useEffect(() => {
    cancel();
    return () => active.current?.abort();
  }, [source, plan, disabled, reference]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview.url);
    },
    [preview],
  );
  async function run(
    ids: number[],
    action: "open" | "download" | "print" | "edit",
  ) {
    if (active.current || disabled || !ids.length) return;
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    const files: EmployerDocumentFile[] = [];
    const render = caseRenderer(source, plan, signal);
    try {
      for (const id of ids) {
        setBusy("Preparing " + (files.length + 1) + " of " + ids.length);
        const { blob, name, category } = await render(id);
        signal.throwIfAborted();
        files.push({ name, category, url: URL.createObjectURL(blob) });
      }
      if (action === "open" || action === "edit") {
        const file = files.pop()!;
        setPreview(file);
        if (action === "edit") edit(file);
        return;
      }
      if (action === "download")
        await downloadEmployerDocuments(files, "Forms-" + reference + ".zip");
      else if (files.length === 1) await printEmployerDocument(files[0]);
      else {
        const { bytes } = await mergeEmployerPdfFiles(files);
        signal.throwIfAborted();
        const url = URL.createObjectURL(
          new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
        );
        try {
          await printEmployerDocument({
            name: "Selected.pdf",
            category: "Print",
            url,
          });
        } finally {
          URL.revokeObjectURL(url);
        }
      }
    } catch (e) {
      if (!signal.aborted)
        toast.error(
          e instanceof Error ? e.message : "Unable to prepare forms. Retry.",
        );
    } finally {
      files.forEach((f) => URL.revokeObjectURL(f.url));
      if (active.current === controller) {
        active.current = null;
        setBusy("");
      }
    }
  }
  const all = caseLibrary.map((f) => f.id);
  const stop = disabled || !!busy;
  const style =
    "text-[13px] font-semibold text-blue-800 disabled:text-slate-400 hover:underline";
  const controls = (
    <div className="border-b border-blue-200 px-4 py-3 text-sm">
      <strong>Tick the forms to be e-signed.</strong>{" "}
      <span className="text-slate-600">
        Only approved versions can be signed. Open a name for the latest
        unsigned copy.
      </span>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
        <button
          type="button"
          className={style}
          onClick={() => setPicked(picked.length === all.length ? [] : all)}
        >
          {picked.length === all.length ? "Deselect All" : "Select All"} (
          {picked.length}/{all.length})
        </button>
        {picked.length > 0 && picked.length < all.length && (
          <button type="button" className={style} onClick={() => setPicked([])}>
            Deselect All
          </button>
        )}
        <button
          type="button"
          className={style}
          disabled={stop || !picked.length}
          onClick={() => run(picked, "download")}
        >
          Download Selected Forms
        </button>
        <button
          type="button"
          className={style}
          disabled={stop || !picked.length}
          onClick={() => run(picked, "print")}
        >
          Print Selected Forms
        </button>
        <button
          type="button"
          className={style}
          disabled={stop}
          onClick={() => run(all, "download")}
        >
          Download All Forms (ZIP)
        </button>
        <button
          type="button"
          className={style}
          disabled={stop || !picked.length}
          onClick={() => {
            const invalid = picked.filter(
              (id) =>
                !signRows[id] ||
                signRows[id].missing.length ||
                /signed/i.test(signRows[id].status),
            );
            if (invalid.length)
              return toast.warning(
                "Check approval, required details or existing signatures for " +
                  caseLibrary
                    .filter((f) => invalid.includes(f.id))
                    .map((f) => f.label)
                    .join(", "),
              );
            sign(picked);
          }}
        >
          Sign Selected Forms
        </button>
      </div>
      {busy && (
        <p role="status">
          {busy}{" "}
          <button type="button" className={style} onClick={cancel}>
            Cancel
          </button>
        </p>
      )}
      {preview &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Current case PDF"
            className="fixed inset-0 z-[1050] flex flex-col bg-white"
          >
            <div className="flex flex-wrap gap-4 p-3 text-sm">
              <strong>{preview.name}</strong>
              {fillableId(preview) > 0 && (
                <button
                  type="button"
                  className={style}
                  onClick={() => edit(preview)}
                >
                  Edit Fillable
                </button>
              )}
              <button
                type="button"
                className={style}
                onClick={() =>
                  downloadEmployerDocuments([preview]).catch(() =>
                    toast.error("Download failed."),
                  )
                }
              >
                Download
              </button>
              <button
                type="button"
                className={style}
                onClick={() =>
                  printEmployerDocument(preview).catch(() =>
                    toast.error("Print failed."),
                  )
                }
              >
                Print
              </button>
              <button type="button" className={style} onClick={cancel}>
                Close
              </button>
            </div>
            <iframe
              className="min-h-0 flex-1"
              title={preview.name}
              src={preview.url}
            />
          </div>,
          document.body,
        )}
    </div>
  );
  function links(category: string) {
    const rows = caseLibrary.filter((f) => f.category === category);
    if (!rows.length) return null;
    return (
      <div className="col-span-full mt-1 flex min-w-0 flex-col gap-1">
        {rows.map(({ id, label, worksheet }) => (
          <div key={id} className={compactRow}>
            <input
              type="checkbox"
              className="h-4 w-4 shrink-0 cursor-pointer accent-blue-600"
              aria-label={"Tick " + label}
              checked={picked.includes(id)}
              onChange={() =>
                setPicked((old) =>
                  old.includes(id) ? old.filter((n) => n !== id) : [...old, id],
                )
              }
            />
            <Printer className="h-6 w-6 shrink-0 text-emerald-600 stroke-[1.35]" aria-hidden="true" />
            <button type="button" className={compactTitle} disabled={stop} onClick={() => run([id], "open")}>
              {label}
            </button>
            <span className="text-xs text-slate-600">
              {worksheet ? "Internal worksheet" : (signRows[id]?.status ??
                (id === 14 && !source.maid.referenceCode ? "Blank biodata" : "Review"))}
            </span>
            <ContractPdfActions
              label={label}
              disabled={stop}
              view={() => run([id], "open")}
              edit={id !== 14 && reference ? () => run([id], "edit") : undefined}
              download={() => run([id], "download")}
              print={() => run([id], "print")}
            />
          </div>
        ))}
        {source.documents?.some(
          (f) => f.category === category && isManualRevision(f.name),
        ) && (
          <p className="text-xs text-amber-800">
            Compare the saved manual revision below with current details before
            signing. It has separate edits.
          </p>
        )}
      </div>
    );
  }
  return { links, controls };
}
