import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import { openEmployerDocument } from "@/lib/employerPdf";
import { adminPath } from "@/lib/routes";
import { IN_PERSON_CONSENT_TEXT, IN_PERSON_CONSENT_VERSION, type InPersonFieldMapping, type InPersonSignerRole } from "../../../shared/in-person-esignature";

type Doc = { name: string; url: string; category: string };
type Template = { reusable?:boolean; id: string; source_storage_ref: string; template_key: string; version: number; fields: InPersonFieldMapping[]; required_signer_roles: InPersonSignerRole[]; require_staff_content_review: boolean; document_instances?: Array<{ document_storage_ref: string }> };
type Flow = { id: string; doc: Doc; template: Template; roleIndex: number };
type Session = { id: string; template_id: string; status: string };
export type SigningDocumentStatus = { status: "MAPPING_REQUIRED" | "NOT_SIGNED" | "PENDING" | "PARTIALLY_SIGNED" | "SIGNED"; sessionId?: string };
type Props = {
  contractRefCode: string;
  documents: Doc[];
  selectedDocuments: Doc[];
  signerNames: Record<InPersonSignerRole, string>;
  isOpen: boolean;
  onClose: () => void;
  onStatusesChange: (statuses: Record<string, SigningDocumentStatus>) => void;
};

const SketchPad = ({ onChange }: { onChange: (dataUrl: string) => void }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const changed = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const bounds = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(bounds.width * ratio));
    canvas.height = Math.max(1, Math.round(bounds.height * ratio));
    canvas.getContext("2d")?.scale(ratio, ratio);
  }, []);

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const clear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    changed.current = false;
    onChange("");
  };

  return <div>
    <canvas
      ref={canvasRef}
      className="h-28 w-full touch-none rounded border border-slate-400 bg-white"
      aria-label="Draw signature"
      onPointerDown={(event) => {
        drawing.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        const at = point(event);
        const context = event.currentTarget.getContext("2d");
        if (context) { context.beginPath(); context.moveTo(at.x, at.y); context.lineWidth = 2; context.lineCap = "round"; }
      }}
      onPointerMove={(event) => {
        if (!drawing.current) return;
        const at = point(event);
        const context = event.currentTarget.getContext("2d");
        if (context) { context.lineTo(at.x, at.y); context.stroke(); changed.current = true; }
      }}
      onPointerUp={(event) => {
        drawing.current = false;
        if (changed.current) onChange(event.currentTarget.toDataURL("image/png"));
      }}
      onPointerCancel={() => { drawing.current = false; }}
    />
    <button type="button" onClick={clear} className="mt-1 min-h-9 px-2 text-xs font-semibold underline">Clear signature</button>
  </div>;
};

export const InPersonSigningWorkflow = ({ contractRefCode, documents, selectedDocuments, signerNames, isOpen, onClose, onStatusesChange }: Props) => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [flow, setFlow] = useState<Flow[]>([]);
  const [previewUrl, setPreviewUrl] = useState("");
  const [identityMethod, setIdentityMethod] = useState("NRIC");
  const [identityChecked, setIdentityChecked] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [method, setMethod] = useState<"DRAWN" | "TYPED">("DRAWN");
  const [typedSignature, setTypedSignature] = useState("");
  const [drawnSignature, setDrawnSignature] = useState("");
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [contentReviewed, setContentReviewed] = useState(false);
  const [documentTotal, setDocumentTotal] = useState(0);
  const [completedInRun, setCompletedInRun] = useState(0);
  const resumedRef = useRef<Flow[]>([]);
  const sessionKeysRef = useRef(new Map<string, string>());
  const current = flow[0];
  const currentRole = current?.template.required_signer_roles[current.roleIndex];
  const currentName = currentRole ? signerNames[currentRole] : "";
  const signerFields = current ? current.template.fields.filter((field) => field.signerRole === currentRole && !field.dataBinding) : [];

  useEffect(() => {
    let live = true;
    const load = async () => {
      setLoading(true);
      try {
        const [templateResponse, sessionResponse] = await Promise.all([
          fetch(`/api/in-person-signing/templates?contractRefCode=${encodeURIComponent(contractRefCode)}`, { headers: getAgencyAdminAuthHeaders() }),
          fetch(`/api/in-person-signing/sessions?contractRefCode=${encodeURIComponent(contractRefCode)}`, { headers: getAgencyAdminAuthHeaders() }),
        ]);
        const templateBody = await templateResponse.json().catch(() => ({})) as { templates?: Template[]; error?: string };
        const sessionBody = await sessionResponse.json().catch(() => ({})) as { sessions?: Array<Session & { source_storage_ref?: string }> ; error?: string };
        if (!templateResponse.ok) throw new Error(templateBody.error || "Could not load signing templates.");
        if (!sessionResponse.ok) throw new Error(sessionBody.error || "Could not load signing sessions.");
        const loadedTemplates = templateBody.templates ?? [];
        const sessions = sessionBody.sessions ?? [];
        if (!live) return;
        setTemplates(loadedTemplates);

        const signedBySession = new Map<string, InPersonSignerRole[]>();
        const statuses: Record<string, SigningDocumentStatus> = {};
        for (const doc of documents.filter((item) => /\.pdf$/i.test(item.name))) {
          const template = loadedTemplates.find((item) => item.source_storage_ref === doc.url || item.document_instances?.some((instance) => instance.document_storage_ref === doc.url));
          if (!template) { statuses[doc.url] = { status: "MAPPING_REQUIRED" }; continue; }
          const docSessions = sessions.filter((session) => session.template_id === template.id && session.source_storage_ref === doc.url);
          const latest = docSessions[0];
          if (!latest) { statuses[doc.url] = { status: "NOT_SIGNED" }; continue; }
          if (latest.status === "COMPLETED") { statuses[doc.url] = { status: "SIGNED", sessionId: latest.id }; continue; }
          if (["IN_PROGRESS", "AWAITING_FINALIZATION", "FINALIZING"].includes(latest.status)) {
            const details = await fetch(`/api/in-person-signing/sessions/${encodeURIComponent(latest.id)}`, { headers: getAgencyAdminAuthHeaders() });
            if (!details.ok) throw new Error("Could not check existing signatures. Reopen signing to retry.");
            const detailBody = await details.json().catch(() => ({})) as { signatures?: Array<{ signer_role: InPersonSignerRole }> };
            const roles = (detailBody.signatures ?? []).map(record => record.signer_role);
            signedBySession.set(latest.id, roles);
            const signedCount = roles.length;
            statuses[doc.url] = { status: signedCount ? "PARTIALLY_SIGNED" : "PENDING", sessionId: latest.id };
          } else statuses[doc.url] = { status: "NOT_SIGNED" };
        }
        onStatusesChange(statuses);

        const activeSessions = sessions.filter((session) => selectedDocuments.some(d=>d.url===session.source_storage_ref) && ["IN_PROGRESS", "AWAITING_FINALIZATION", "FINALIZING"].includes(session.status));
        const resumed: Flow[] = [];
        for (const session of activeSessions) {
          const template = loadedTemplates.find((item) => item.id === session.template_id);
          const doc = selectedDocuments.find(item=>item.url===session.source_storage_ref);
          if (!template || !doc) continue;
          const roles = signedBySession.get(session.id);
          if (!roles) throw new Error("Could not verify the latest session for this PDF.");
          const signedRoles = new Set(roles);
          let roleIndex = template.required_signer_roles.findIndex((role) => !signedRoles.has(role));
          if (roleIndex < 0) roleIndex = template.required_signer_roles.length;
          resumed.push({ id: session.id, doc, template, roleIndex });
        }
        if (live) resumedRef.current = resumed;
        if (live && resumed.length && resumed.length === selectedDocuments.length) {
          setFlow((existing) => existing.length ? existing : resumed);
          setDocumentTotal(resumed.length);
        }
      } catch (error) {
        if (live) toast.error(error instanceof Error ? error.message : "Could not load in-person signing details.");
      } finally { if (live) setLoading(false); }
    };
    if (isOpen) void load();
    return () => { live = false; };
  }, [contractRefCode, documents, selectedDocuments, isOpen, onStatusesChange]);

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    setPreviewUrl(""); setIdentityChecked(false); setConsentAccepted(false); setTypedSignature(""); setDrawnSignature(""); setFieldValues({});
    if (current) void fetch(`/api/employer-files/view?ref=${encodeURIComponent(current.doc.url)}`, { headers: getAgencyAdminAuthHeaders() })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load the complete contract PDF for review.");
        objectUrl = URL.createObjectURL(await response.blob());
        if (active) setPreviewUrl(objectUrl); else URL.revokeObjectURL(objectUrl);
      }).catch((error) => toast.error(error instanceof Error ? error.message : "Could not open contract PDF."));
    else setPreviewUrl("");
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [current]);

  const templatesFor = (doc: Doc) => templates.find((template) => (!template.reusable && template.source_storage_ref === doc.url) || template.document_instances?.some((instance) => instance.document_storage_ref === doc.url));
  const eligibleSelected = selectedDocuments.filter((doc) => Boolean(templatesFor(doc)));
  const needsContentReview = eligibleSelected.some((doc) => templatesFor(doc)?.require_staff_content_review);

  const start = async () => {
    if (!eligibleSelected.length) { toast.error("Select a PDF with an approved signature mapping first."); return; }
    if (needsContentReview && !contentReviewed) { toast.error("Confirm the selected contract content has been reviewed."); return; }
    setBusy(true);
    try {
      const items: Flow[] = [];
      for (const doc of eligibleSelected) {
        const resumed = resumedRef.current.find(item => item.doc.url === doc.url);
        if (resumed) { items.push(resumed); continue; }
        const template = templatesFor(doc)!;
        const idempotencyKey = sessionKeysRef.current.get(doc.url) ?? crypto.randomUUID().replace(/-/g, "");
        sessionKeysRef.current.set(doc.url, idempotencyKey);
        const response = await fetch("/api/in-person-signing/sessions", {
          method: "POST", headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() },
          body: JSON.stringify({ contractRefCode, templateId: template.id, documentStorageRef: doc.url, idempotencyKey, contentReviewConfirmed: contentReviewed }),
        });
        const body = await response.json().catch(() => ({})) as { error?: string; idempotentReplay?: boolean; session?: Session };
        if (!response.ok || !body.session?.id) throw new Error(body.error || `Could not start signing for ${doc.name}.`);
        if (body.session.status === "COMPLETED") {
          onStatusesChange({ [doc.url]: { status: "SIGNED", sessionId: body.session.id } });
          continue;
        }
        let roleIndex = 0;
        if (body.idempotentReplay) {
          const details = await fetch(`/api/in-person-signing/sessions/${encodeURIComponent(body.session.id)}`, { headers: getAgencyAdminAuthHeaders() });
          const detailBody = await details.json().catch(() => ({})) as { signatures?: Array<{ signer_role: InPersonSignerRole }> };
          const signedRoles = new Set(detailBody.signatures?.map((signature) => signature.signer_role) ?? []);
          roleIndex = template.required_signer_roles.findIndex((role) => !signedRoles.has(role));
          if (roleIndex < 0) roleIndex = template.required_signer_roles.length;
        }
        items.push({ id: body.session.id, doc, template, roleIndex });
        onStatusesChange({ [doc.url]: { status: roleIndex ? "PARTIALLY_SIGNED" : "PENDING", sessionId: body.session.id } });
      }
      setDocumentTotal(items.length);
      setCompletedInRun(0);
      setFlow(items);
      setIdentityChecked(false); setConsentAccepted(false); setFieldValues({});
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not start the in-person signing flow."); }
    finally { setBusy(false); }
  };

  const finalizeSession = async (item: Flow) => {
    const response = await fetch(`/api/in-person-signing/sessions/${encodeURIComponent(item.id)}/finalize`, { method: "POST", headers: getAgencyAdminAuthHeaders() });
    const body = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) throw new Error(body.error || "Could not finalize the signed PDF.");
    onStatusesChange({ [item.doc.url]: { status: "SIGNED", sessionId: item.id } });
    setCompletedInRun((count) => count + 1);
    setFlow((items) => items[0]?.id === item.id ? items.slice(1) : items);
    toast.success(`${item.doc.name} signed and finalized.`);
  };

  const finalizeCurrent = async () => {
    if (!current) return;
    setBusy(true);
    try { await finalizeSession(current); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not finalize the signed PDF."); }
    finally { setBusy(false); }
  };

  const submitSigner = async () => {
    if (!current || !currentRole) return;
    if (!identityChecked) { toast.error("Agency staff must confirm the in-person identity check."); return; }
    if (!consentAccepted) { toast.error("The signer must accept the consent before signing."); return; }
    const missing = signerFields.find((field) => field.required && ["TEXT", "CHECKBOX"].includes(field.type) && (fieldValues[field.id] === undefined || (field.type === "TEXT" && !fieldValues[field.id].trim())));
    if (missing) { toast.error(`Complete required field: ${missing.label}`); return; }
    if (method === "DRAWN" && !drawnSignature) { toast.error("Draw a signature before continuing."); return; }
    if (method === "TYPED" && typedSignature.trim() !== currentName.trim()) { toast.error("Type the signer’s full name exactly as shown."); return; }
    setBusy(true);
    try {
      const response = await fetch(`/api/in-person-signing/sessions/${encodeURIComponent(current.id)}/signatures`, {
        method: "POST", headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() },
        body: JSON.stringify({ signerRole: currentRole, identityMethod, identityChecked, consentAccepted, consentVersion: IN_PERSON_CONSENT_VERSION, signatureMethod: method, typedSignature, signatureImageDataUrl: drawnSignature, fieldValues }),
      });
      const body = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(body.error || "Could not record this signature.");
      const nextRole = current.roleIndex + 1;
      if (nextRole < current.template.required_signer_roles.length) {
        onStatusesChange({ [current.doc.url]: { status: "PARTIALLY_SIGNED", sessionId: current.id } });
        setFlow((items) => [{ ...items[0], roleIndex: nextRole }, ...items.slice(1)]);
      } else {
        const finalizingItem = { ...current, roleIndex: nextRole };
        setFlow((items) => [{ ...items[0], roleIndex: nextRole }, ...items.slice(1)]);
        await finalizeSession(finalizingItem).catch((error) => {
          throw new Error(error instanceof Error ? error.message : "Signatures saved, but PDF finalization failed. Resume this session to retry.");
        });
      }
      setIdentityChecked(false); setConsentAccepted(false); setTypedSignature(""); setDrawnSignature(""); setFieldValues({});
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not record this signature."); }
    finally { setBusy(false); }
  };

  const visible = isOpen;
  if (!visible) return null;
  const documentNumber = Math.min(completedInRun + 1, Math.max(documentTotal, 1));

  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-2 sm:p-5" role="presentation">
  <section role="dialog" aria-modal="true" aria-labelledby="in-person-signing-title" className="max-h-[95vh] w-full max-w-4xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 shadow-2xl sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 id="in-person-signing-title" className="text-sm font-bold text-slate-950">In-person e-sign</h3>
        <p className="mt-0.5 text-xs text-slate-600">Review and sign selected PDFs with each party present. No email or OTP is used.</p>
      </div>
      <button type="button" onClick={onClose} disabled={busy} className="min-h-9 rounded border border-slate-300 px-3 text-xs font-semibold text-slate-700">Close</button>
    </div>
    {loading ? <p className="mt-3 text-sm text-slate-600" role="status">Checking selected PDFs…</p> : !current && documentTotal > 0 && completedInRun === documentTotal ? (
      <p role="status" className="mt-4 font-semibold text-emerald-800">All {documentTotal} selected PDFs signed. Close to view the completed documents.</p>
    ) : !current ? <>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs" aria-live="polite">
        <span className="font-semibold text-slate-800">{selectedDocuments.length} selected</span>
        <span className="text-emerald-800">{eligibleSelected.length} ready</span>
        {selectedDocuments.length > eligibleSelected.length && <span className="text-amber-800">{selectedDocuments.length - eligibleSelected.length} need an approved mapping</span>}
      </div>
      {selectedDocuments.filter((doc) => !templatesFor(doc)).length > 0 && <p className="mt-2 text-xs text-slate-600">Some selected PDFs cannot be signed yet. Configure their exact source PDF under <Link to={adminPath(`/employment-contracts/${encodeURIComponent(contractRefCode)}/esign`)} className="font-semibold text-sky-800 underline">Prepare e-signature</Link>.</p>}
      {needsContentReview && <label className="mt-3 flex min-h-10 items-start gap-2 text-xs leading-5 text-slate-800"><input type="checkbox" checked={contentReviewed} onChange={(event) => setContentReviewed(event.target.checked)} className="mt-1 h-4 w-4" />I reviewed the selected contracts and confirmed their required content is complete.</label>}
      <button type="button" onClick={() => void start()} disabled={busy || eligibleSelected.length !== selectedDocuments.length || !eligibleSelected.length || (needsContentReview && !contentReviewed)} className="mt-3 min-h-10 rounded bg-violet-800 px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Starting…" : "Continue to signing"}</button>
    </> : !currentRole ? <div className="mt-3 rounded border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-950"><p className="font-semibold">All signers completed for {current.doc.name}.</p><button type="button" onClick={() => void finalizeCurrent()} disabled={busy} className="mt-2 min-h-9 rounded bg-emerald-800 px-3 text-xs font-bold text-white disabled:opacity-50">{busy ? "Finalizing…" : "Finalize signed PDF"}</button></div> : <>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <div><p className="text-xs font-semibold text-slate-600">Document {documentNumber} of {documentTotal}</p><h4 className="text-sm font-bold text-slate-950">{current.doc.name}</h4></div>
        <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-bold text-violet-900">{currentRole} signing</span>
      </div>
      <ol className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-label="Signing progress">{current.template.required_signer_roles.map((role, index) => <li key={role} className={index < current.roleIndex ? "font-semibold text-emerald-800" : index === current.roleIndex ? "font-semibold text-violet-900" : "text-slate-500"}>{role.replace(/_/g, " ")} · {index < current.roleIndex ? "Completed" : index === current.roleIndex ? "Signing now" : "Pending"}</li>)}</ol>
      <p className="mt-2 text-xs text-slate-700">Signer: <strong>{currentName || currentRole}</strong>. Review the complete document together before signing.</p>
      {previewUrl && <iframe title={`Contract review for ${currentRole}`} src={previewUrl} className="mt-2 h-[min(55vh,28rem)] w-full rounded border border-slate-300" />}
      {signerFields.filter((field) => ["TEXT", "CHECKBOX"].includes(field.type)).map((field) => <label key={field.id} className="mt-2 block text-xs font-semibold text-slate-800">{field.label}{field.required ? " *" : ""}{field.type === "CHECKBOX" ? <input type="checkbox" checked={fieldValues[field.id] === "true"} onChange={(event) => setFieldValues((values) => ({ ...values, [field.id]: String(event.target.checked) }))} className="ml-2 h-4 w-4 align-middle" /> : <input value={fieldValues[field.id] ?? ""} onChange={(event) => setFieldValues((values) => ({ ...values, [field.id]: event.target.value }))} className="mt-1 block min-h-10 w-full rounded border border-slate-300 px-2" />}</label>)}
      <label className="mt-3 block text-xs font-semibold text-slate-800">Staff identity check<select value={identityMethod} onChange={(event) => setIdentityMethod(event.target.value)} className="ml-2 min-h-9 rounded border border-slate-300 px-2">{["NRIC", "PASSPORT", "WORK_PERMIT", "OTHER"].map((value) => <option key={value} value={value}>{value.replace(/_/g, " ")}</option>)}</select></label>
      <label className="mt-2 flex min-h-10 items-start gap-2 text-xs leading-5 text-slate-800"><input type="checkbox" checked={identityChecked} onChange={(event) => setIdentityChecked(event.target.checked)} className="mt-1 h-4 w-4" />I personally checked this signer’s identity in person. No ID number is recorded.</label>
      <fieldset className="mt-2"><legend className="text-xs font-bold text-slate-800">Signature</legend><label className="mr-4 inline-flex min-h-10 items-center gap-1 text-xs"><input type="radio" checked={method === "DRAWN"} onChange={() => setMethod("DRAWN")} />Draw</label><label className="inline-flex min-h-10 items-center gap-1 text-xs"><input type="radio" checked={method === "TYPED"} onChange={() => setMethod("TYPED")} />Type name</label>{method === "DRAWN" ? <SketchPad key={current.id+currentRole} onChange={setDrawnSignature} /> : <><input value={typedSignature} onChange={(event) => setTypedSignature(event.target.value.slice(0, 120))} className="block min-h-10 w-full rounded border border-slate-300 px-2" placeholder="Type the signer’s full name" /><p className="mt-1 font-serif text-xl">{typedSignature}</p></>}</fieldset>
      <label className="mt-3 flex min-h-10 items-start gap-2 text-xs leading-5 text-slate-800"><input type="checkbox" checked={consentAccepted} onChange={(event) => setConsentAccepted(event.target.checked)} className="mt-1 h-4 w-4" /><span>{IN_PERSON_CONSENT_TEXT}</span></label>
      <button type="button" onClick={() => void openEmployerDocument(current.doc, false).catch((error) => toast.error(error instanceof Error ? error.message : "Could not open the contract."))} className="mt-2 min-h-9 rounded border border-slate-300 px-3 text-xs font-semibold">Open full document</button>
      <button type="button" onClick={() => void submitSigner()} disabled={busy || !identityChecked || !consentAccepted || !currentName || !previewUrl} className="ml-2 mt-2 min-h-9 rounded bg-emerald-700 px-4 text-xs font-bold text-white disabled:opacity-40">{busy ? "Saving…" : current.roleIndex + 1 < current.template.required_signer_roles.length ? "Confirm signature · Next signer" : "Confirm signature · Next document"}</button>
    </>}
  </section>
  </div>;
};
