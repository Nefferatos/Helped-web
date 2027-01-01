import { FormTick } from "./FormTick";
import { ink } from "@/lib/formInk";
import { useEffect, useState, useRef } from "react";
import { textLayout, readDraft, loadSavedDraft, downloadSavedDraft, type SavedPdfDraft, type Values } from "@/lib/workPermitEditablePdf";
import { Save, FileUp, Eye, Download } from "lucide-react";

type Draft = Awaited<ReturnType<typeof readDraft>>;
type ContractLayout = {
  title:string;
  updateDetails?: boolean;
  toggleDetails?: (checked:boolean)=>void;
  count:number;
  page:(index:number)=>Promise<Draft>;
};
type EditorProps = {
  inCase?: boolean;
  contractLayout?: ContractLayout;
  initialPdf?: File;
  initialDraft?: Draft;
  trySupporting?: (file: File) => Promise<boolean>;
  saved?: SavedPdfDraft;
  onClose: () => void;
  onSave: (reference: string, values: Values, source?: File) => Promise<void>;
};
export default function WorkPermitPdfEditor({ onClose, onSave, saved, inCase, trySupporting, initialPdf, initialDraft, contractLayout }: EditorProps) {
  const [reference, setReference] = useState(() => saved?.reference ?? (initialPdf ? "WP-" + crypto.randomUUID().slice(0,8).toUpperCase() : ""));
  const source = useRef<File>(initialPdf);
  const [draft, setDraft] = useState<Draft | null>(initialDraft ?? null);
  const [original, setOriginal] = useState(false);
  const [dirty, setDirty] = useState(!!initialDraft && !contractLayout);
  const [pageIndex,setPageIndex]=useState(0);
  function move(index:number) {
    if(!contractLayout || !draft)return;
    void run(async()=>{
      const page=await contractLayout.page(index);
      setDraft({...page,values:draft.values});
      setPageIndex(index);
      paper.current?.parentElement?.parentElement?.scrollTo(0,0);
    });
  }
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
      if (await trySupporting?.(selected)) return;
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
        ← {contractLayout ? "Contract Documents & Forms" : inCase ? "Case documents" : "Work Permit Applications"}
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
        {!saved && !contractLayout && (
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
              {contractLayout ? "Save new revision" : "Save Draft"}
            </button>
          </>
        )}
      </div>
      {contractLayout?.toggleDetails && (
        <label className="flex items-center gap-2 text-sm font-semibold text-blue-950">
          <input type="checkbox" disabled={busy} checked={contractLayout.updateDetails} onChange={e=>contractLayout.toggleDetails?.(e.target.checked)} />
          Update Contract Details when saving. Review shared changes before confirming.
        </label>
      )}
      <p className="text-sm text-slate-600">
        {contractLayout ? contractLayout.title + " · Save creates a separate editable copy under this contract. Original files and signatures are unchanged." : saved
          ? "Downloads use the last saved version. Choose the filled PDF for viewing and printing, or the editable PDF to fill or import again."
          : trySupporting && !draft ? "Import a WP draft or any of the 11 supporting forms. Review the fields before saving to a case." : "Save Draft stores the original PDF and your edits privately in Work Permit Applications."}
      </p>
      {contractLayout && contractLayout.count>1 && <div className="flex items-center gap-3">
        <button className={button} disabled={busy||pageIndex===0} onClick={()=>move(pageIndex-1)}>Previous page</button>
        Page {pageIndex+1} of {contractLayout.count}
        <button className={button} disabled={busy||pageIndex+1>=contractLayout.count} onClick={()=>move(pageIndex+1)}>Next page</button>
      </div>}
      {draft && !contractLayout && (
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
            <div className="relative mx-auto bg-white shadow" style={{ width: contractLayout ? draft.base.width / 2 : 893, height: contractLayout ? draft.base.height / 2 : 1263 }}>
              <div ref={paper} className="absolute inset-0" />
              {!original &&
                draft.fields.map((f,index) => {
                  const val = draft.values.get(f.name);
                  const pos = "size" in f && typeof f.size==="number" ? {...f,size:f.size} : textLayout(f);
                  if (f.box) {
                    const native = "size" in f;
                    const tick=ink({name:f.name,x:0,y:0});
                    const mark = native ? {...tick,x:f.x,y:f.y,w:f.w,h:f.h,points:tick.points.map(([x,y])=>[x*f.w/tick.w,y*f.h/tick.h])} : ink(f);
                    return (
                      <label
                        key={index+"-"+f.name}
                        className="absolute cursor-pointer hover:bg-sky-200/40 focus-within:ring-1 focus-within:ring-sky-500"
                        style={{ left: f.x - 2, top: f.y - 2, width: native ? f.w+4 : 16, height: native ? f.h+4 : 16 }}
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
                          <FormTick mark={{...mark,x:mark.x-f.x+2,y:mark.y-f.y+2}} units={1.5} />
                        )}
                      </label>
                    );
                  }
                  return (
                    <input
                      key={index+"-"+f.name}
                      disabled={busy}
                      autoComplete="off"
                      title={f.name}
                      aria-label={f.name}
                      type="text"
                      value={String(val ?? "")}
                      className={"absolute m-0 rounded-none border-0 p-0 text-black hover:bg-sky-100/50 focus:z-10 focus:bg-white focus:outline focus:outline-1 focus:outline-sky-500 "+(contractLayout?"bg-sky-100/40":"bg-transparent")}
                      style={{
                        left: pos.x,
                        top: pos.y,
                        width: pos.w,
                        height: pos.h,
                        fontFamily: "Arial, sans-serif",
                        fontSize: pos.size,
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
