import {reviewLayout,revisedForms} from "@/lib/agencyReviewLayouts";
import {agencyMark} from "@/lib/pdfBrand";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { FormTick } from "@/components/FormTick";
import { supportingInk } from "@/lib/formInk";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Download, Save } from "lucide-react";
import {
  docs,
  fieldSize,
  pages,
  sharedKeys,
  key,
  list,
  read,
  label,
  derived,
  download,
  generate,
  loadPage,
  type Page,
  type Values,
} from "@/lib/fdwReview";

const button =
  "inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50";
type Props = {
  documentId: number;
  reference: string;
  initial: Values;
  source?: File;
  destinations?: {
    id: string;
    reference: string;
    worker: string;
    employer: string;
    saved: boolean;
    details: () => Values;
  }[];
  onBack: () => void;
  onSave: (values: Values, destination: string) => Promise<void>;
};
export default function FdwFormsReview({
  documentId,
  reference,
  initial,
  onBack,
  onSave,
  source,
  destinations,
}: Props) {
  const [values, setValues] = useState<Values>(initial);
  const [index, setIndex] = useState(() => pages.findIndex((page) => page.n === documentId));
  const [editable, setEditable] = useState(false);
  const [highlight, setHighlight] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(0);
  const [width, setWidth] = useState(700);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [image, setImage] = useState<{ page: string; url: string }>();
  const cache = useRef(new Map<string, Promise<Blob>>());
  const paper = useRef<HTMLDivElement>(null);
  const importFile = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Values | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [search, setSearch] = useState("");
  const [destination, setDestination] = useState("");
  const [original, setOriginal] = useState("");
  const [localFile, setLocalFile] = useState(source);
  useEffect(() => {
    if (!localFile) return;
    const url = URL.createObjectURL(localFile);
    setOriginal(url);
    return () => URL.revokeObjectURL(url);
  }, [localFile]);
  async function importForm(file: File) {
    setBusy(true);
    setPending(null);
    setError("");
    try {
      const { readSupporting } = await import("@/lib/supportingImport");
      const form = await readSupporting(file);
      if (form?.documentId !== documentId)
        throw Error(
          "Choose a matching " + docs[documentId] + " PDF. Use the main Fillable PDF editor for other forms.",
        );
      setLocalFile(file);
      setPending(form.values);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read this form.");
    } finally {
      setBusy(false);
    }
  }

  const current = pages[index],
    fields = list(current),
    scale = zoom || Math.max(0.85, Math.min(1.55, (width - 14) / current.w));
  function load(p: Page) {
    const id = key(p);
    if (!cache.current.has(id))
      cache.current.set(
        id,
        loadPage(p).catch((e) => {
          cache.current.delete(id);
          throw e;
        }),
      );
    return cache.current.get(id)!;
  }
  useEffect(() => {
    const node = paper.current;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let alive = true,
      url = "";
    setError("");
    paper.current.scrollTo(0, 0);
    if (revisedForms.includes(current.n)) return;
    load(current)
      .then((blob) => {
        if (alive) {
          url = URL.createObjectURL(blob);
          setImage({ page: key(current), url });
        }
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [current, retry]);
  useEffect(() => {
    if (!dirty) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const discard = () => !dirty || window.confirm("Discard unsaved changes?");
  function update(k: string, v: string | boolean) {
    setValues((old) => ({ ...old, [k]: v }));
    setDirty(true);
  }
  async function save() {
    setBusy(true);
    setError("");
    try {
      await onSave(values, destination);
      setDirty(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save this document.");
    } finally {
      setBusy(false);
    }
  }
  async function exportFile(n: number) {
    setBusy(true);
    setError("");
    try {
      const bytes = await generate(n, editable, values, load);
      download(
        new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
        (n ? String(n).padStart(2, "0") + " " + docs[n] : "All 11 forms") +
          (editable ? " - fillable" : " - filled") +
          ".pdf",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not export forms.");
    } finally {
      setBusy(false);
    }
  }
  const selected = destinations?.find((row) => row.id === destination);
  const previous = selected?.details();
  const changes = Object.entries(values).filter(
    ([k, v]) => previous && previous[k] !== undefined && previous[k] !== "" && previous[k] !== v,
  );
  const display = (v: string | boolean) =>
    typeof v === "boolean" ? (v ? "Checked" : "Unchecked") : v || "(blank)";
  const matches = destinations?.filter((row) =>
    [row.reference, row.worker, row.employer].join(" ").toLowerCase().includes(search.trim().toLowerCase()),
  );
  const layout = revisedForms.includes(current.n) ? reviewLayout(current) : null;
  const ready = !!layout || image?.page === key(current);
  return (
    <main className="min-h-screen bg-slate-100 text-slate-800" aria-busy={busy}>
      <header className="flex flex-wrap items-center gap-2 bg-[#102f40] px-5 py-4 text-white">
        <button
          className="mr-3 flex items-center gap-2 text-sm"
          disabled={busy}
          onClick={() => discard() && onBack()}
        >
          <ArrowLeft size={16} /> {destinations ? "Work Permit Applications" : "Case documents"}
        </button>
        <h1 className="text-xl font-semibold">{reference}</h1>
        <span className="rounded bg-white/10 px-2 py-1 text-xs uppercase tracking-wider">Unsigned review</span>
        <span className="mr-auto text-xs text-teal-100">
          {destinations ? "Not saved to an application" : dirty ? "Unsaved changes" : "Case draft"}
        </span>
        <button
          className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
          disabled={busy || !ready || !!pending}
          onClick={() => {
            if (destinations) {
              setError("");
              setChoosing(true);
            } else void save();
          }}
        >
          <Save size={16} />
          {busy ? "Working..." : destinations ? "Save document" : "Save changes"}
        </button>
      </header>
      {destinations && (
        <Dialog
          open={choosing}
          onOpenChange={(open) => {
            if (!busy) setChoosing(open);
          }}
        >
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
            <DialogTitle>Save {docs[documentId]} to an application</DialogTitle>
            <DialogDescription>
              Choose the Work Permit application for this worker and employer. Each application holds up to 12
              documents.
            </DialogDescription>
            {!destinations.length ? (
              <p className="rounded-lg bg-slate-50 p-4 text-sm">
                No applications yet. Download your edits as a fillable PDF first. Then save a WP draft or use
                Create Application and import this document again.
              </p>
            ) : (
              <>
                <input
                  type="search"
                  aria-label="Search applications"
                  className="w-full rounded-md border p-2 text-sm"
                  placeholder="Search by worker, employer or WP reference"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setDestination("");
                    setError("");
                  }}
                  disabled={busy}
                />
                <div
                  className="max-h-52 space-y-2 overflow-y-auto"
                  role="radiogroup"
                  aria-label="Work Permit applications"
                >
                  {!matches?.length && (
                    <p className="p-2 text-sm">No matching applications. Try a name or WP reference.</p>
                  )}
                  {matches?.map((row) => (
                    <label
                      key={row.id}
                      className={
                        "flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm " +
                        (destination === row.id ? "border-emerald-600 bg-emerald-50" : "hover:bg-slate-50")
                      }
                    >
                      <input
                        className="accent-emerald-700"
                        type="radio"
                        name="application"
                        checked={destination === row.id}
                        disabled={busy}
                        onChange={() => {
                          setDestination(row.id);
                          setError("");
                        }}
                      />
                      <span className="min-w-0 break-words">
                        <strong className="block">{row.worker || "Worker unassigned"}</strong>Employer{" "}
                        {row.employer || "unassigned"}
                        <span className="block text-xs text-slate-500">
                          {row.reference}
                          {row.saved ? " - Document already saved" : ""}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
                {selected && (
                  <div className="space-y-2 rounded-lg bg-slate-50 p-3 text-sm">
                    <p>
                      {selected.saved ? "Update the existing document" : "Save this document"} for{" "}
                      <strong>
                        {selected.worker || "unassigned worker"} ({selected.reference})
                      </strong>
                      .
                    </p>
                    <p>
                      Shared details also update other supporting forms in this application. The WP draft stays
                      unchanged.
                    </p>
                    {changes.length > 0 && (
                      <div className="max-h-36 overflow-auto">
                        <table className="w-full table-fixed break-words text-left text-xs">
                          <thead>
                            <tr>
                              <th>Field</th>
                              <th>Current</th>
                              <th>New</th>
                            </tr>
                          </thead>
                          <tbody>
                            {changes.map(([k, v]) => (
                              <tr key={k} className="border-t">
                                <td className="py-1">{label(k)}</td>
                                <td>{display(previous![k])}</td>
                                <td>{display(v)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <button className={button} disabled={busy} onClick={() => setChoosing(false)}>
                Cancel
              </button>
              {!!destinations.length && (
                <button
                  disabled={busy || !selected}
                  className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  onClick={() => void save()}
                >
                  {busy ? "Saving..." : selected ? "Save to " + selected.reference : "Select an application"}
                </button>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
      <div className="grid xl:grid-cols-[minmax(0,1fr)_244px]">
        <section className="min-w-0 p-3 lg:p-5">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h2 className="mr-auto text-lg font-bold">{docs[current.n]}</h2>
            {!destinations && (
              <>
                <input
                  hidden
                  type="file"
                  accept=".pdf,application/pdf"
                  ref={importFile}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void importForm(file);
                  }}
                />
                <button className={button} disabled={busy || !ready} onClick={() => importFile.current?.click()}>
                  {documentId === 11 ? "Import Quit Warning PDF" : "Import PDF"}
                </button>
              </>
            )}
            {original && (
              <a className={button} href={original} target="_blank" rel="noopener noreferrer">
                View original
              </a>
            )}
            <select
              aria-label="PDF format"
              className={button}
              value={editable ? "edit" : "print"}
              onChange={(e) => setEditable(e.target.value === "edit")}
            >
              <option value="print">Filled PDF · print</option>
              <option value="edit">Fillable PDF · edit</option>
            </select>
            <button disabled={busy || !!pending} className={button} onClick={() => void exportFile(current.n)}>
              Download form
            </button>
          </div>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
            <button
              className={button}
              aria-label="Previous page"
              disabled={current.i === 1}
              onClick={() => setIndex(index - 1)}
            >
              <ChevronLeft size={15} />
            </button>
            Page {current.i} of {pages.filter((p) => p.n === current.n).length}
            <button
              className={button}
              aria-label="Next page"
              disabled={pages[index + 1]?.n !== documentId}
              onClick={() => setIndex(index + 1)}
            >
              <ChevronRight size={15} />
            </button>
            <span className="mr-auto text-xs text-slate-500">
              {fields.length ? fields.length + " fields" : "Reference page"}
            </span>
            <select className={button} aria-label="Zoom" value={zoom} onChange={(e) => setZoom(+e.target.value)}>
              <option value="0">Fit width</option>
              {[1.2, 1.6, 2].map((z) => (
                <option key={z} value={z}>
                  {z * 100}%
                </option>
              ))}
            </select>
            <label>
              <input type="checkbox" checked={highlight} onChange={() => setHighlight(!highlight)} /> Highlight
              fields
            </label>
          </div>
          {localFile && (
            <p className="mb-2 text-sm">
              Check the mapped fields and marks against the original. Signatures and stamps stay in the original
              PDF. Downloads are unsigned.
            </p>
          )}
          {pending && (
            <div className="mb-3 space-y-3 rounded-lg border bg-white p-4 text-sm">
              <h3 className="font-semibold">Review imported details for {reference}</h3>
              <p>
                Check that the worker and employer match this case. Applying changes replaces these shared values
                across the supporting forms. The PDF and signatures stay on your device.
              </p>
              <table className="w-full text-left">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Current</th>
                    <th>Imported</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(pending).map(([k, value]) => (
                    <tr key={k} className="border-t">
                      <td className="py-1">{label(k)}</td>
                      <td>{String(values[k] ?? "—")}</td>
                      <td>{String(value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex gap-2">
                <button className={button} onClick={() => setPending(null)}>
                  Cancel
                </button>
                <button
                  className={button}
                  onClick={() => {
                    setValues((old) => ({ ...old, ...pending }));
                    setPending(null);
                    setDirty(true);
                  }}
                >
                  Apply details
                </button>
              </div>
            </div>
          )}
          {error && !choosing && (
            <p className="my-2 rounded bg-red-50 p-3 text-red-800" role="alert">
              {error}{" "}
              {!ready && (
                <button className="underline" onClick={() => setRetry(retry + 1)}>
                  Retry
                </button>
              )}
            </p>
          )}
          <div ref={paper} className="max-h-[calc(100dvh-220px)] min-h-80 overflow-auto p-1">
            {ready ? (
              <div
                className="relative mx-auto bg-white shadow-md"
                style={{ width: current.w * scale, height: current.h * scale }}
              >
                {layout ? (
                  <svg viewBox={`0 0 ${current.w} ${current.h}`} className="h-full w-full" role="img" aria-label={docs[current.n]+" page "+current.i}>
                    {layout.shapes.map((r,i)=><rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.color}/>)}
                    {layout.texts.map((t,i)=><text key={i} x={t.x} y={t.y+t.size} fontFamily="Arial, sans-serif" fontSize={t.size} fontWeight={t.bold?700:400} fill={t.color} xmlSpace="preserve">{t.value}</text>)}
                    <image href={agencyMark} x={layout.logoX} y={14} width={112} height={46}/>
                  </svg>
                ) : <img className="h-full w-full" src={image?.url} alt={docs[current.n] + " page " + current.i} />}
                {fields.map((f, i) => {
                  const value = read(values, f.k);
                  if (f.box)
                    return (
                      <label key={key(current) + "-" + i}>
                        <input
                          type="checkbox"
                          title={label(f.k)}
                          aria-label={label(f.k)}
                          checked={!!value}
                          disabled={busy}
                          onChange={(e) => update(f.k, e.target.checked)}
                          className={
                            "absolute m-0 appearance-none cursor-pointer border-0 p-0 focus-visible:outline focus-visible:outline-teal-600 " +
                            (highlight ? "bg-sky-500/10 ring-1 ring-sky-500/25" : "bg-transparent")
                          }
                          style={{
                            left: f.x * scale,
                            top: f.y * scale,
                            width: f.w * scale,
                            height: f.h * scale,
                            appearance: "none",
                            backgroundImage: "none",
                          }}
                        />
                        {!!value && <FormTick mark={supportingInk(f)} zoom={scale} />}
                      </label>
                    );
                  return (
                    <input
                      key={key(current) + "-" + i}
                      title={label(f.k)}
                      aria-label={label(f.k)}
                      disabled={busy}
                      autoComplete="off"
                      readOnly={derived.has(f.k)}
                      maxLength={140}
                      type="text"
                      value={String(value)}
                      onChange={(e) => update(f.k, e.target.value)}
                      className={
                        "absolute m-0 rounded-none border-0 p-0 font-bold leading-none text-black focus:z-10 focus:bg-white focus:outline focus:outline-2 focus:outline-teal-600 " +
                        (highlight ? "bg-sky-500/10 ring-1 ring-sky-500/25" : "bg-transparent")
                      }
                      style={{
                        left: f.x * scale,
                        top: f.y * scale,
                        width: f.w * scale,
                        height: f.h * scale,
                        fontFamily: "Arial",
                        fontSize: fieldSize(current.n, f) * scale,
                      }}
                    />
                  );
                })}
              </div>
            ) : (
              !error && <p role="status">Loading page…</p>
            )}
          </div>
        </section>
        <aside className="bg-white p-4  xl:max-h-[calc(100dvh-72px)] xl:overflow-y-auto">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Shared details</h2>
          <p className="mb-3 text-sm text-slate-600">
            Shared details apply to the 11 supporting forms in this case. Edit the Work Permit draft separately.
            These unsigned templates are for review only.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
            {sharedKeys.map((k) => (
              <label key={k} className="text-xs font-medium text-slate-600">
                {label(k)}
                <input
                  disabled={busy}
                  autoComplete="off"
                  maxLength={140}
                  className="mt-1 block w-full rounded border border-slate-300 p-2 text-sm font-normal text-slate-900"
                  value={String(read(values, k))}
                  onChange={(e) => update(k, e.target.value)}
                />
              </label>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}
