import { useEffect, useState, useRef } from "react";
import { textLayout, ink, readDraft, loadSavedDraft, downloadSavedDraft, type SavedPdfDraft, type Values } from "@/lib/workPermitEditablePdf";
import { Save, FileUp, Eye, Download } from "lucide-react";

let measure: CanvasRenderingContext2D;
function fitText(text: string, width: number, size: number) {
  if (!text) return size;
  measure ??= document.createElement("canvas").getContext("2d");
  measure.font = "bold " + size + "px Arial";
  return Math.max(6, Math.min(size, ((width - 1) * size) / measure.measureText(text).width));
}
type Draft = Awaited<ReturnType<typeof readDraft>>;
type EditorProps = {
  saved?: SavedPdfDraft;
  onClose: () => void;
  onSave: (reference: string, values: Values, source?: File) => Promise<void>;
};
export default function WorkPermitPdfEditor({ onClose, onSave, saved }: EditorProps) {
  const [reference, setReference] = useState(saved?.reference ?? "");
  const source = useRef<File>();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [original, setOriginal] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!draft || !paper.current) return;
    const canvas = original ? draft.source : draft.base;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    paper.current.replaceChildren(canvas);
  }, [draft?.base, original]);
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (!saved) return;
    const controller = new AbortController();
    void run(async () => {
      const loaded = await loadSavedDraft(saved, controller.signal);
      if (controller.signal.aborted) return;
      setDraft(loaded);
    }, controller.signal);
    return () => controller.abort();
  }, [saved?.id]);
  const discard = () => !dirty || window.confirm("Discard unsaved edits?");
  async function run(fn: () => Promise<void>, signal?: AbortSignal) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      if (!signal?.aborted) setError(e instanceof Error ? e.message : "Unable to process PDF.");
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }
  function open(selected: File) {
    if (!discard()) return;
    void run(async () => {
      const next = await readDraft(selected);
      source.current = selected;
      setReference("WP-" + crypto.randomUUID().slice(0, 8).toUpperCase());
      setDraft(next);
      setDirty(true);
      setOriginal(false);
    });
  }
  function saveDraft() {
    void run(async () => {
      await onSave(reference.trim(), draft.values, source.current);
      setDirty(false);
    });
  }
  const button =
    "inline-flex items-center gap-2 rounded-md border bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50";
  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-6">
      <button disabled={busy} onClick={() => discard() && onClose()} className="text-sm text-blue-700">
        ← Work Permit Applications
      </button>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-bold">Fillable PDF editor</h1>
        <input
          type="file"
          accept=".pdf,application/pdf"
          hidden
          ref={file}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) open(f);
          }}
        />
        {!saved && (
          <button className={button} disabled={busy} onClick={() => file.current?.click()}>
            <FileUp size={16} />
            Import PDF
          </button>
        )}
        {draft && (
          <>
            <button className={button} disabled={busy} onClick={() => setOriginal(!original)}>
              <Eye size={16} />
              {original ? "Return to editing" : "View original"}
            </button>
            {saved && (
              <>
                <button className={button} disabled={busy} onClick={() => void run(() => downloadSavedDraft(saved, draft))}>
                  <Download size={16} /> Download filled PDF
                </button>
                <button className={button} disabled={busy} onClick={() => void run(() => downloadSavedDraft(saved, draft, "editable"))}>
                  <Download size={16} /> Download editable PDF
                </button>
              </>
            )}
            <button
              className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
              disabled={busy}
              onClick={saveDraft}
            >
              <Save size={16} />
              Save Draft
            </button>
          </>
        )}
      </div>
      <p className="text-sm text-slate-600">
        {saved
          ? "Downloads use the last saved version. Choose the filled PDF for viewing and printing, or the editable PDF to fill or import again."
          : "Save Draft stores the original PDF and your edits privately in Work Permit Applications."}
      </p>
      {draft && (
        <label className="flex items-center gap-3 text-sm">
          Application reference
          <input
            className="rounded border px-3 py-2"
            maxLength={120}
            value={reference}
            disabled={busy}
            onChange={(e) => {
              setReference(e.target.value);
              setDirty(true);
            }}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-red-800">
          {error}
        </p>
      )}
      {busy && <p role="status">Preparing PDF…</p>}
      {!draft ? (
        saved ? null : (
          <section className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-16 text-center">
            <h2 className="text-lg font-semibold">Edit a 2026 Work Permit draft</h2>
            <p className="mx-auto my-3 max-w-lg text-sm text-slate-600">
              Choose the one-page annotated agency form or a previously downloaded copy. Scans and flattened PDFs
              are unsupported.
            </p>
            <button
              className="rounded-md bg-emerald-700 px-4 py-2 font-semibold text-white"
              disabled={busy}
              onClick={() => file.current?.click()}
            >
              Choose PDF
            </button>
          </section>
        )
      ) : (
        <>
          <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm">
            {original
              ? "Viewing original PDF. Return to editing to change the draft."
              : "Click text or a checkbox to edit it and check each value and tick against the original. The entire signing section, including the date, is read-only."}
          </p>
          <div className="overflow-auto rounded-lg bg-slate-200 p-2" style={{ maxHeight: "75vh" }}>
            <div className="relative mx-auto bg-white shadow" style={{ width: 893, height: 1263 }}>
              <div ref={paper} className="absolute inset-0" />
              {!original &&
                draft.fields.map((f) => {
                  const val = draft.values.get(f.name);
                  const pos = textLayout(f);
                  if (f.box) {
                    const mark = ink(f);
                    return (
                      <label
                        key={f.name}
                        className="absolute cursor-pointer hover:bg-sky-200/40 focus-within:ring-1 focus-within:ring-sky-500"
                        style={{ left: f.x - 2, top: f.y - 2, width: 16, height: 16 }}
                      >
                        <input
                          type="checkbox"
                          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          disabled={busy}
                          title={f.name}
                          aria-label={f.name}
                          checked={!!val}
                          onChange={(e) => {
                            const values = new Map(draft.values);
                            values.set(f.name, e.target.checked);
                            if (e.target.checked && /^(Marriage|Measles) (yes|no)$/.test(f.name)) {
                              const [question, answer] = f.name.split(" ");
                              values.set(question + (answer === "yes" ? " no" : " yes"), false);
                            }
                            setDraft({ ...draft, values });
                            setDirty(true);
                          }}
                        />
                        {!!val && (
                          <svg
                            aria-hidden="true"
                            className="pointer-events-none absolute"
                            style={{ left: mark.x - f.x + 2, top: mark.y - f.y + 2 }}
                            width={mark.w}
                            height={mark.h}
                          >
                            <polyline
                              points={mark.points.map((p) => p.join(",")).join(" ")}
                              stroke="#262e61"
                              strokeWidth={2.775}
                              strokeLinecap="round"
                              fill="none"
                            />
                          </svg>
                        )}
                      </label>
                    );
                  }
                  return (
                    <input
                      key={f.name}
                      disabled={busy}
                      autoComplete="off"
                      title={f.name}
                      aria-label={f.name}
                      type="text"
                      value={String(val ?? "")}
                      className="absolute m-0 rounded-none border-0 bg-transparent p-0 text-black hover:bg-sky-100/50 focus:z-10 focus:bg-white focus:outline focus:outline-1 focus:outline-sky-500"
                      style={{
                        left: pos.x,
                        top: pos.y,
                        width: pos.w,
                        height: pos.h,
                        fontFamily: "Arial, sans-serif",
                        fontSize: fitText(String(val ?? ""), pos.w, pos.size),
                        fontWeight: 700,
                        lineHeight: 1,
                      }}
                      onChange={(e) => {
                        const values = new Map(draft.values);
                        values.set(f.name, e.target.value);
                        setDraft({ ...draft, values });
                        setDirty(true);
                      }}
                    />
                  );
                })}
            </div>
          </div>
        </>
      )}
    </main>
  );
}
