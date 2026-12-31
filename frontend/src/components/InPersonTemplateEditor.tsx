import { bindingLabels } from "../../../shared/contract-bindings";
import { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import PdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?worker";
import { toast } from "sonner";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import type { InPersonFieldMapping, InPersonFieldType, InPersonSignerRole } from "../../../shared/in-person-esignature";

const createPdfWorker = () => new pdfjsLib.PDFWorker({
  port: new PdfWorker(),
} as unknown as ConstructorParameters<typeof pdfjsLib.PDFWorker>[0]);

type ContractFile = { name: string; url: string; category: string };
type Props = { contractRefCode: string; file: ContractFile; onActivated?: () => void };

const restoreSavedFields = (value: unknown): InPersonFieldMapping[] => {
  let entries = value;
  if (typeof entries === "string") {
    try { entries = JSON.parse(entries) as unknown; } catch { return []; }
  }
  if (!Array.isArray(entries)) return [];
  return entries.filter((entry): entry is Record<string, unknown> => !!entry && typeof entry === "object").map((entry) => ({
    id: String(entry.id ?? crypto.randomUUID()),
    pageIndex: Number(entry.pageIndex ?? entry.page_index ?? 0),
    x: Number(entry.x),
    y: Number(entry.y),
    width: Number(entry.width),
    height: Number(entry.height),
    type: String(entry.type ?? "SIGNATURE").toUpperCase() as InPersonFieldType,
    signerRole: (entry.signerRole ?? entry.signer_role) as InPersonSignerRole | undefined,
    label: String(entry.label ?? "Signature"),
    required: entry.required !== false,
    dataBinding: (entry.dataBinding ?? entry.data_binding) as InPersonFieldMapping["dataBinding"],
  }));
};

/** Staff-authenticated editor: coordinates are stored as normalized page fractions. */
export const InPersonTemplateEditor = ({ contractRefCode, file, onActivated }: Props) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [fields, setFields] = useState<InPersonFieldMapping[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [reusable,setReusable]=useState(false);
  const [templateKey, setTemplateKey] = useState(file.name.replace(/\.pdf$/i, "").slice(0, 100));
  const [templateId, setTemplateId] = useState("");
  const [templateStatus, setTemplateStatus] = useState<"NEW" | "PENDING_REVIEW" | "APPROVED">("NEW");
  const [pendingTemplates, setPendingTemplates] = useState<Array<{ id: string; template_key: string; version: number; reusable?:boolean; fields?: InPersonFieldMapping[]; field_mappings?: InPersonFieldMapping[] }>>([]);
  const [approvedTemplates, setApprovedTemplates] = useState<Array<{ id: string; template_key: string; version: number; reusable?:boolean; fields?: InPersonFieldMapping[]; field_mappings?: InPersonFieldMapping[] }>>([]);
  const [requireContentReview, setRequireContentReview] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [fieldType, setFieldType] = useState<InPersonFieldType>("SIGNATURE");
  const [fieldRole, setFieldRole] = useState<InPersonSignerRole>("EMPLOYER");

  useEffect(() => {
    let live = true;
    let pdf: pdfjsLib.PDFDocumentProxy | undefined;
    const load = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/employer-files/view?ref=${encodeURIComponent(file.url)}`, { headers: getAgencyAdminAuthHeaders() });
        if (!response.ok) throw new Error("Could not load this private contract PDF.");
        const bytes = new Uint8Array(await response.arrayBuffer());
        pdf = await pdfjsLib.getDocument({ data: bytes, worker: createPdfWorker() }).promise;
        if (!live) return;
        setPageCount(pdf.numPages);
        const page = await pdf.getPage(1);
        const viewport = page.getViewport({ scale: zoom });
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext("2d")!, viewport }).promise;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not preview this PDF.");
      } finally { if (live) setLoading(false); }
    };
    void load();
    return () => { live = false; void pdf?.destroy(); };
  }, [file.url]);

  useEffect(() => {
    let live = true;
    void Promise.all(["PENDING_REVIEW", "APPROVED"].map((status) => fetch(`/api/in-person-signing/templates?status=${status}&fileUrl=${encodeURIComponent(file.url)}`, { headers: getAgencyAdminAuthHeaders() })))
      .then(async ([pendingResponse, approvedResponse]) => {
        const [pendingBody, approvedBody] = await Promise.all([
          pendingResponse.json().catch(() => ({})) as Promise<{ templates?: typeof pendingTemplates }>,
          approvedResponse.json().catch(() => ({})) as Promise<{ templates?: typeof approvedTemplates }>,
        ]);
        if (!live) return;
        const drafts = pendingResponse.ok ? pendingBody.templates ?? [] : [];
        const approved = approvedResponse.ok ? approvedBody.templates ?? [] : [];
        setPendingTemplates(drafts);
        setApprovedTemplates(approved);
        const saved = drafts.slice().sort((left, right) => right.version - left.version)[0];
        const active = approved.slice().sort((left, right) => right.version - left.version)[0];
        if (saved) {
          setTemplateId(saved.id);
          setReusable(!!saved.reusable);
          setTemplateStatus("PENDING_REVIEW");
          setTemplateKey(saved.template_key);
          setFields(restoreSavedFields(saved.fields ?? saved.field_mappings));
        } else if (active) {
          setTemplateId("");
          setTemplateStatus("NEW");
          setTemplateKey(active.template_key);
          setReusable(!!active.reusable);
          setFields(restoreSavedFields(active.fields ?? active.field_mappings));
        }
      }).catch((error) => { if (live) toast.error(error instanceof Error ? error.message : "Could not load saved signature mappings."); });
    return () => { live = false; };
  }, [file.url]);

  useEffect(() => {
    let live = true;
    const draw = async () => {
      if (!pageCount) return;
      try {
        const response = await fetch(`/api/employer-files/view?ref=${encodeURIComponent(file.url)}`, { headers: getAgencyAdminAuthHeaders() });
        if (!response.ok) throw new Error("PDF preview request failed.");
        const data = new Uint8Array(await response.arrayBuffer());
        const pdf = await pdfjsLib.getDocument({ data, worker: createPdfWorker() }).promise;
        const page = await pdf.getPage(pageIndex + 1);
        const viewport = page.getViewport({ scale: zoom });
        const canvas = canvasRef.current;
        if (live && canvas) {
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          await page.render({ canvasContext: canvas.getContext("2d")!, viewport }).promise;
        }
        await pdf.destroy();
      } catch (error) { if (live) toast.error(error instanceof Error ? error.message : "Could not render the PDF page."); }
    };
    void draw();
    return () => { live = false; };
  }, [file.url, pageCount, pageIndex, zoom]);

  const addField = () => {
    const id = crypto.randomUUID();
    const field: InPersonFieldMapping = {
      id, pageIndex, x: 0.08, y: 0.08, width: fieldType === "SIGNATURE" ? 0.28 : 0.22,
      height: fieldType === "SIGNATURE" ? 0.075 : 0.04, type: fieldType, signerRole: fieldRole,
      label: `${fieldRole} ${fieldType.toLowerCase().replace(/_/g, " ")}`, required: true,
    };
    setFields((current) => [...current, field]);
    setSelected(id);
  };

  const startPointer = (event: React.PointerEvent<HTMLElement>, field: InPersonFieldMapping, resize: boolean) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const initial = { ...field };
    const move = (moveEvent: PointerEvent) => {
      const dx = (moveEvent.clientX - startX) / rect.width;
      const dy = (moveEvent.clientY - startY) / rect.height;
      setFields((current) => current.map((entry) => entry.id !== field.id ? entry : resize
        ? { ...entry, width: Math.max(0.04, Math.min(1 - initial.x, initial.width + dx)), height: Math.max(0.025, Math.min(1 - initial.y, initial.height + dy)) }
        : { ...entry, x: Math.max(0, Math.min(1 - initial.width, initial.x + dx)), y: Math.max(0, Math.min(1 - initial.height, initial.y + dy)) }));
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
  };

  const saveTemplate = async () => {
    if (!templateKey.trim() || fields.length === 0) { toast.error("Name the template and add its fields first."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/in-person-signing/templates", {
        method: "POST", headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() },
        body: JSON.stringify({ contractRefCode, fileUrl: file.url, templateKey: templateKey.trim(), reusable, fields, requireStaffContentReview: requireContentReview }),
      });
      const body = await response.json().catch(() => ({})) as { error?: string; template?: { id: string } };
      if (!response.ok || !body.template?.id) throw new Error(body.error || "Could not save the mapping.");
      setTemplateId(body.template.id);
      setTemplateStatus("PENDING_REVIEW");
      toast.success("Mapping submitted. A different staff member must approve it.");
      onActivated?.();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save the mapping."); }
    finally { setBusy(false); }
  };

  const approveTemplate = async () => {
    setBusy(true);
    try {
      if(reusable && !window.confirm("I checked every page. This is a blank master without personal data, signatures or completed values.")) return;
      const response = await fetch(`/api/in-person-signing/templates/${encodeURIComponent(templateId)}/approve`, { method: "POST", headers: {...getAgencyAdminAuthHeaders(),"Content-Type":"application/json"},body:JSON.stringify({blankVerified:reusable}) });
      const body = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(body.error || "Could not approve the mapping.");
      setTemplateStatus("APPROVED");
      setPendingTemplates((current) => current.filter((template) => template.id !== templateId));
      toast.success("Saved mapping activated and locked as an immutable version.");
      onActivated?.();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not approve the mapping."); }
    finally { setBusy(false); }
  };

  const resetDraft = () => {
    setFields([]);
    setSelected(null);
    setTemplateId("");
    setTemplateStatus("NEW");
    setTemplateKey(file.name.replace(/\.pdf$/i, "").slice(0, 100));
    setRequireContentReview(true);
  };

  const deleteSavedMapping = async (template: (typeof pendingTemplates)[number], approved = false) => {
    const actionLabel = approved ? "Remove approved mapping" : "Discard draft mapping";
    if (!window.confirm(`${actionLabel} ${template.template_key} v${template.version}? Existing signing records will be preserved.`)) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/in-person-signing/templates/${encodeURIComponent(template.id)}`, {
        method: "DELETE", headers: getAgencyAdminAuthHeaders(),
      });
      const body = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(body.error || "Could not discard the draft mapping.");
      setPendingTemplates((current) => current.filter((item) => item.id !== template.id));
      setApprovedTemplates((current) => current.filter((item) => item.id !== template.id));
      if (templateId === template.id) resetDraft();
      toast.success(approved ? "Mapping removed from future choices. Existing signing records are preserved." : "Draft mapping discarded.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not discard the draft mapping."); }
    finally { setBusy(false); }
  };

  return <section className="mt-4 rounded-xl border border-slate-300 bg-white p-4" aria-label="PDF signature field placement editor">
    <h3 className="font-bold text-slate-950">Signature mapping for this document</h3>
    <p className="mt-1 text-sm text-slate-700">Place fields on the original PDF. Coordinates are saved relative to each page, so zoom and screen size do not change placement.</p>
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <input aria-label="Template name" value={templateKey} onChange={(event) => setTemplateKey(event.target.value)} className="min-w-48 rounded border px-2 py-1.5 text-sm" />
      <select aria-label="Field type" value={fieldType} onChange={(event) => setFieldType(event.target.value as InPersonFieldType)} className="rounded border px-2 py-1.5 text-sm">
        {["SIGNATURE", "PRINTED_NAME", "SIGNING_DATE", "TEXT", "CHECKBOX"].map((type) => <option key={type}>{type}</option>)}
      </select>
      <select aria-label="Field signer" value={fieldRole} onChange={(event) => setFieldRole(event.target.value as InPersonSignerRole)} className="rounded border px-2 py-1.5 text-sm">
        {["EMPLOYER", "HELPER", "AGENCY"].map((role) => <option key={role}>{role}</option>)}
      </select>
      <button type="button" onClick={addField} className="rounded bg-emerald-700 px-3 py-1.5 text-sm font-semibold text-white">Add field</button>
      <button type="button" onClick={() => setZoom((value) => Math.max(0.5, value - 0.2))} className="rounded border px-2 py-1">−</button>
      <span className="text-sm">{Math.round(zoom * 100)}%</span>
      <button type="button" onClick={() => setZoom((value) => Math.min(2, value + 0.2))} className="rounded border px-2 py-1">+</button>
      <button type="button" disabled={busy || !pageCount} onClick={() => setPageIndex((page) => Math.max(0, page - 1))} className="rounded border px-2 py-1 disabled:opacity-40">Previous page</button>
      <span className="text-sm">Page {pageCount ? pageIndex + 1 : 0} / {pageCount}</span>
      <button type="button" disabled={busy || pageIndex + 1 >= pageCount} onClick={() => setPageIndex((page) => Math.min(pageCount - 1, page + 1))} className="rounded border px-2 py-1 disabled:opacity-40">Next page</button>
    </div>
    <div className="mt-3 flex flex-col gap-4 lg:flex-row">
      <div className="max-h-[75vh] flex-1 overflow-auto rounded border bg-slate-100 p-3">
        {loading && <p className="p-4 text-sm">Loading private PDF…</p>}
        <div ref={stageRef} className="relative mx-auto w-fit max-w-full shadow" style={{ display: loading ? "none" : "block" }}>
          <canvas ref={canvasRef} className="block max-w-full" />
          {fields.filter((field) => field.pageIndex === pageIndex).map((field) => <div key={field.id} onClick={() => setSelected(field.id)} onPointerDown={(event) => startPointer(event, field, false)} style={{ left: `${field.x * 100}%`, top: `${field.y * 100}%`, width: `${field.width * 100}%`, height: `${field.height * 100}%` }} className={`absolute touch-none cursor-move border-2 bg-amber-100/65 p-0.5 text-[10px] font-bold text-slate-900 ${selected === field.id ? "border-emerald-700" : "border-violet-600"}`}>
            {field.label}<span onPointerDown={(event) => { event.stopPropagation(); startPointer(event, field, true); }} className="absolute -bottom-1 -right-1 h-3 w-3 touch-none cursor-se-resize bg-emerald-700" />
          </div>)}
        </div>
      </div>
      <div className="w-full space-y-2 lg:w-72">
        {fields.map((field) => <div key={field.id} className={`rounded border p-2 text-xs ${selected === field.id ? "border-emerald-700 bg-emerald-50" : "border-slate-200"}`}>
          <button type="button" onClick={() => { setSelected(field.id); setPageIndex(field.pageIndex); }} className="font-semibold">{field.label}</button>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <input aria-label={`Field label ${field.id}`} value={field.label} maxLength={120} onChange={(event) => setFields((current) => current.map((row) => row.id === field.id ? { ...row, label: event.target.value } : row))} className="min-w-0 flex-1 rounded border px-1.5 py-1" />
            {field.type === "TEXT" && <select aria-label={`Contract data for ${field.label}`} value={field.dataBinding ?? ""} onChange={(event) => setFields((current) => current.map((row) => row.id === field.id ? { ...row, dataBinding: (event.target.value || undefined) as InPersonFieldMapping["dataBinding"] } : row))} className="max-w-full rounded border px-1.5 py-1"><option value="">Signing-time text</option>{Object.entries(bindingLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>}
            <label><input type="checkbox" checked={field.required} onChange={(event) => setFields((current) => current.map((row) => row.id === field.id ? { ...row, required: event.target.checked } : row))} /> Required</label>
            <button type="button" onClick={() => setFields((current) => current.filter((row) => row.id !== field.id))} className="text-red-700">Remove</button>
          </div>
        </div>)}
        {pendingTemplates.map((template) => <div key={template.id} className="flex items-center gap-2 rounded border border-amber-300 bg-amber-50 p-2">
          <button type="button" disabled={busy} onClick={() => { setTemplateId(template.id); setTemplateStatus("PENDING_REVIEW"); setTemplateKey(template.template_key); setFields(restoreSavedFields(template.fields ?? template.field_mappings)); }} className="min-w-0 flex-1 text-left text-xs font-semibold text-amber-950">Open saved draft {template.template_key} v{template.version}</button>
          <button type="button" disabled={busy} onClick={() => void deleteSavedMapping(template)} className="shrink-0 rounded border border-rose-300 bg-white px-2 py-1 text-xs font-bold text-rose-800 disabled:opacity-50">Delete draft</button>
        </div>)}
        {approvedTemplates.map((template) => <div key={template.id} className="flex items-center gap-2 rounded border border-emerald-300 bg-emerald-50 p-2">
          <button type="button" disabled={busy} onClick={() => { setTemplateId(""); setTemplateStatus("NEW"); setTemplateKey(template.template_key); setFields(restoreSavedFields(template.fields ?? template.field_mappings)); toast.message(`Copied active version ${template.version}. Saving submits a new version for approval.`); }} className="min-w-0 flex-1 text-left text-xs font-semibold text-emerald-950">Copy active {template.template_key} v{template.version} to new version</button>
          <button type="button" disabled={busy} onClick={() => void deleteSavedMapping(template, true)} className="shrink-0 rounded border border-rose-300 bg-white px-2 py-1 text-xs font-bold text-rose-800 disabled:opacity-50">Delete mapping</button>
        </div>)}
        <p className="text-[11px] leading-4 text-slate-600">{templateStatus === "NEW" && fields.length > 0 ? "Saved mapping fields are loaded below. Saving creates a new immutable version." : "This mapping belongs to this exact PDF. Remote e-sign applies the signature, printed name, and signing date to the saved positions in the document the employer reviews."}</p>
        <label className="block text-xs"><input type="checkbox" checked={requireContentReview} onChange={(event) => setRequireContentReview(event.target.checked)} /> Require staff to confirm content review</label>
        {templateStatus === "NEW" && fields.length > 0 && <button type="button" disabled={busy} onClick={() => { if (window.confirm("Discard the unsaved draft mapping?")) resetDraft(); }} className="w-full rounded border border-rose-300 px-3 py-2 text-sm font-bold text-rose-800 disabled:opacity-50">Discard current draft</button>}
        <label className="block text-sm"><input type="checkbox" checked={reusable} disabled={templateStatus==="PENDING_REVIEW"} onChange={e=>setReusable(e.target.checked)}/> Blank master for reuse across cases. Verify that all pages are free of personal details and signatures.</label>
        <button type="button" disabled={busy || fields.length === 0} onClick={() => void saveTemplate()} className="w-full rounded bg-violet-700 px-3 py-2 text-sm font-bold text-white disabled:opacity-40">Submit mapping for approval</button>
        {templateId && templateStatus === "PENDING_REVIEW" && <button type="button" disabled={busy} onClick={() => void approveTemplate()} className="w-full rounded border border-emerald-700 px-3 py-2 text-sm font-bold text-emerald-900 disabled:opacity-40">Activate saved mapping</button>}
      </div>
    </div>
  </section>;
};
