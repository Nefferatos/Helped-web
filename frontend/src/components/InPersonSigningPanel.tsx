import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import { openEmployerDocument } from "@/lib/employerPdf";
import { IN_PERSON_CONSENT_TEXT, IN_PERSON_CONSENT_VERSION, type InPersonFieldMapping, type InPersonSignerRole } from "../../../shared/in-person-esignature";

type Doc = { name: string; url: string; category: string };
type Template = { id: string; source_storage_ref: string; template_key: string; version: number; fields: InPersonFieldMapping[]; required_signer_roles: InPersonSignerRole[]; require_staff_content_review: boolean };
type Flow = { id: string; doc: Doc; template: Template; roleIndex: number };
type Props = { contractRefCode: string; documents: Doc[]; signerNames: Record<InPersonSignerRole, string> };

const SketchPad = ({ onChange }: { onChange: (dataUrl: string) => void }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const drawn = useRef(false);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const bounds = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(bounds.width * ratio));
    canvas.height = Math.max(1, Math.round(bounds.height * ratio));
    canvas.getContext("2d")?.scale(ratio, ratio);
  }, []);
  const pos = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const clear = () => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    drawn.current = false;
    onChange("");
  };
  return <div>
    <canvas ref={ref} className="h-28 w-full touch-none rounded border border-slate-400 bg-white" aria-label="Draw signature" onPointerDown={(event) => {
      drawing.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      const point = pos(event); const context = event.currentTarget.getContext("2d");
      if (context) { context.beginPath(); context.moveTo(point.x, point.y); context.lineWidth = 2; context.lineCap = "round"; }
    }} onPointerMove={(event) => {
      if (!drawing.current) return;
      const point = pos(event); const context = event.currentTarget.getContext("2d");
      if (context) { context.lineTo(point.x, point.y); context.stroke(); drawn.current = true; }
    }} onPointerUp={(event) => {
      drawing.current = false;
      if (drawn.current) onChange(event.currentTarget.toDataURL("image/png"));
    }} />
    <button type="button" onClick={clear} className="mt-1 text-xs font-semibold text-slate-700 underline">Clear signature</button>
  </div>;
};

export const InPersonSigningPanel = ({ contractRefCode, documents, signerNames }: Props) => {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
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
  const [completed, setCompleted] = useState<Array<{ id: string; name: string }>>([]);
  const sessionKeysRef = useRef(new Map<string, string>());

  useEffect(() => {
    let live = true;
    void fetch(`/api/in-person-signing/templates?contractRefCode=${encodeURIComponent(contractRefCode)}`, { headers: getAgencyAdminAuthHeaders() })
      .then(async (response) => {
        const body = await response.json().catch(() => ({})) as { templates?: Template[]; error?: string };
        if (!response.ok) throw new Error(body.error || "Could not load approved templates.");
        if (live) setTemplates(body.templates ?? []);
      }).catch((error) => { if (live) toast.error(error instanceof Error ? error.message : "Could not load approved mappings."); });
    return () => { live = false; };
  }, [contractRefCode]);

  useEffect(() => {
    if (!templates.length) return;
    let live = true;
    const resume = async () => {
      const response = await fetch(`/api/in-person-signing/sessions?contractRefCode=${encodeURIComponent(contractRefCode)}`, { headers: getAgencyAdminAuthHeaders() });
      const body = await response.json().catch(() => ({})) as { sessions?: Array<{ id: string; template_id: string; status: string }> };
      if (!response.ok) return;
      const active = (body.sessions ?? []).filter((session) => ["IN_PROGRESS", "FINALIZING"].includes(session.status));
      const resumed: Flow[] = [];
      for (const session of active) {
        const template = templates.find((item) => item.id === session.template_id);
        const doc = documents.find((item) => item.url === template?.source_storage_ref);
        if (!template || !doc) continue;
        const details = await fetch(`/api/in-person-signing/sessions/${encodeURIComponent(session.id)}`, { headers: getAgencyAdminAuthHeaders() });
        const detailBody = await details.json().catch(() => ({})) as { signatures?: Array<{ signer_role: InPersonSignerRole }> };
        const signedRoles = new Set(detailBody.signatures?.map((signature) => signature.signer_role) ?? []);
        let roleIndex = template.required_signer_roles.findIndex((role) => !signedRoles.has(role));
        if (roleIndex < 0) roleIndex = template.required_signer_roles.length;
        resumed.push({ id: session.id, doc, template, roleIndex });
      }
      if (live && resumed.length) setFlow((current) => current.length ? current : resumed);
    };
    void resume().catch(() => undefined);
    return () => { live = false; };
  }, [contractRefCode, documents, templates]);

  const eligible = documents.filter((doc) => templates.some((template) => template.source_storage_ref === doc.url));
  const templateFor = (doc: Doc) => templates.find((template) => template.source_storage_ref === doc.url);
  const current = flow[0];
  const currentRole = current?.template.required_signer_roles[current.roleIndex];
  const currentName = currentRole ? signerNames[currentRole] : "";
  const signerFields = current ? current.template.fields.filter((field) => field.signerRole === currentRole) : [];

  const openSignedPdf = async (sessionId: string, action: "view" | "download" | "print") => {
    try {
      const response = await fetch(`/api/in-person-signing/sessions/${encodeURIComponent(sessionId)}/download`, { headers: getAgencyAdminAuthHeaders() });
      if (!response.ok) throw new Error("Could not retrieve the finalized signed PDF.");
      const url = URL.createObjectURL(await response.blob());
      if (action === "download") {
        const anchor = document.createElement("a"); anchor.href = url; anchor.download = "in-person-signed-contract.pdf"; anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 30_000);
      } else {
        const tab = window.open(url, "_blank", "noopener,noreferrer");
        if (action === "print") tab?.addEventListener("load", () => tab.print(), { once: true });
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      }
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not open the signed PDF."); }
  };

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    if (current) void fetch(`/api/employer-files/view?ref=${encodeURIComponent(current.doc.url)}`, { headers: getAgencyAdminAuthHeaders() })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load the complete contract PDF for review.");
        objectUrl = URL.createObjectURL(await response.blob());
        if (active) setPreviewUrl(objectUrl);
      }).catch((error) => toast.error(error instanceof Error ? error.message : "Could not open contract PDF."));
    else setPreviewUrl("");
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [current?.id, current?.doc.url]);

  const start = async () => {
    const chosen = eligible.filter((doc) => selected.has(doc.url));
    if (!chosen.length) { toast.error("Select at least one approved document."); return; }
    setBusy(true);
    try {
      const items: Flow[] = [];
      for (const doc of chosen) {
        const template = templateFor(doc)!;
        if (template.require_staff_content_review && !contentReviewed) throw new Error("Confirm that staff reviewed and completed the contract content first.");
        const idempotencyKey = sessionKeysRef.current.get(doc.url) ?? crypto.randomUUID().replaceAll("-", "");
        sessionKeysRef.current.set(doc.url, idempotencyKey);
        const response = await fetch("/api/in-person-signing/sessions", {
          method: "POST", headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() },
          body: JSON.stringify({ contractRefCode, templateId: template.id, idempotencyKey, contentReviewConfirmed: contentReviewed }),
        });
        const body = await response.json().catch(() => ({})) as { error?: string; idempotentReplay?: boolean; session?: { id: string; status: string } };
        if (!response.ok || !body.session?.id) throw new Error(body.error || `Could not start signing for ${doc.name}.`);
        if (body.session.status === "COMPLETED") {
          setCompleted((current) => current.some((item) => item.id === body.session!.id) ? current : [...current, { id: body.session!.id, name: doc.name }]);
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
      }
      setFlow(items);
      setIdentityChecked(false); setConsentAccepted(false); setFieldValues({});
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not start the in-person session."); }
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
        body: JSON.stringify({ signerRole: currentRole, identityMethod, identityChecked, consentAccepted, consentVersion: IN_PERSON_CONSENT_VERSION,
          signatureMethod: method, typedSignature, signatureImageDataUrl: drawnSignature, fieldValues }),
      });
      const body = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        if (response.status !== 409) throw new Error(body.error || "Could not record this signature.");
        const details = await fetch(`/api/in-person-signing/sessions/${encodeURIComponent(current.id)}`, { headers: getAgencyAdminAuthHeaders() });
        const detailBody = await details.json().catch(() => ({})) as { signatures?: Array<{ signer_role: InPersonSignerRole }> };
        if (!detailBody.signatures?.some((signature) => signature.signer_role === currentRole)) throw new Error(body.error || "Could not record this signature.");
      }
      const nextRole = current.roleIndex + 1;
      if (nextRole < current.template.required_signer_roles.length) {
        setFlow((items) => [{ ...items[0], roleIndex: nextRole }, ...items.slice(1)]);
      } else {
        setFlow((items) => [{ ...items[0], roleIndex: nextRole }, ...items.slice(1)]);
        const finalize = await fetch(`/api/in-person-signing/sessions/${encodeURIComponent(current.id)}/finalize`, { method: "POST", headers: getAgencyAdminAuthHeaders() });
        const finalBody = await finalize.json().catch(() => ({})) as { error?: string };
        if (!finalize.ok) throw new Error(finalBody.error || "Signatures saved, but PDF finalization failed. Resume this session to retry.");
        setCompleted((items) => [...items, { id: current.id, name: current.doc.name }]);
        setFlow((items) => items.slice(1));
        toast.success(`${current.doc.name} signed and finalized.`);
      }
      setIdentityChecked(false); setConsentAccepted(false); setTypedSignature(""); setDrawnSignature(""); setFieldValues({});
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not record this signature."); }
    finally { setBusy(false); }
  };

  return <section className="mx-4 mb-4 rounded-xl border border-violet-200 bg-violet-50 p-4">
    <h3 className="font-bold text-violet-950">Tick the forms to be e-signed</h3>
    <p className="mt-1 text-xs text-violet-900">In-person signing is available only for documents with an approved field mapping. Each selected PDF has a separate session and consent.</p>
    <p className="mt-1 text-xs font-semibold text-violet-950">Selected documents: {selected.size}</p>
    <div className="mt-3 space-y-2">
      {documents.filter((doc) => /\.pdf$/i.test(doc.name)).map((doc) => {
        const mapping = templateFor(doc);
        return <label key={doc.url} className="flex flex-wrap items-center gap-2 rounded border border-violet-200 bg-white p-2 text-sm">
          <input type="checkbox" disabled={!mapping || busy || Boolean(current)} checked={selected.has(doc.url)} onChange={() => setSelected((old) => { const next = new Set(old); if (next.has(doc.url)) next.delete(doc.url); else next.add(doc.url); return next; })} />
          <span className="min-w-0 flex-1 font-semibold">{doc.name}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${mapping ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-700"}`}>{mapping ? `Approved · v${mapping.version}` : "Template mapping required"}</span>
          {mapping && <button type="button" onClick={(event) => { event.preventDefault(); void openEmployerDocument(doc, false); }} className="text-xs font-semibold underline">Preview</button>}
        </label>;
      })}
    </div>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" disabled={!eligible.length || busy || Boolean(current)} onClick={() => setSelected(new Set(eligible.map((doc) => doc.url)))} className="rounded border border-violet-300 bg-white px-3 py-2 text-xs font-bold disabled:opacity-40">Select all eligible</button>
      <button type="button" disabled={!selected.size || busy || Boolean(current)} onClick={() => void start()} className="rounded bg-violet-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">{busy ? "Working…" : "Sign Now"}</button>
    </div>
    {templates.some((template) => template.require_staff_content_review && selected.has(template.source_storage_ref)) && !current && <label className="mt-3 block text-sm"><input type="checkbox" checked={contentReviewed} onChange={(event) => setContentReviewed(event.target.checked)} /> I reviewed the selected contracts and confirmed their required content is complete.</label>}
    {current && !currentRole && <div className="mt-4 rounded-xl border border-violet-300 bg-white p-4"><p className="font-semibold">All required parties have signed {current.doc.name}.</p><button type="button" disabled={busy} onClick={async () => {
      setBusy(true);
      try {
        const response = await fetch(`/api/in-person-signing/sessions/${encodeURIComponent(current.id)}/finalize`, { method: "POST", headers: getAgencyAdminAuthHeaders() });
        const body = await response.json().catch(() => ({})) as { error?: string };
        if (!response.ok) throw new Error(body.error || "Could not finalize the signed PDF.");
        setCompleted((items) => [...items, { id: current.id, name: current.doc.name }]);
        setFlow((items) => items.slice(1));
        toast.success(`${current.doc.name} signed and finalized.`);
      } catch (error) { toast.error(error instanceof Error ? error.message : "Could not finalize the signed PDF."); }
      finally { setBusy(false); }
    }} className="mt-2 rounded bg-emerald-700 px-4 py-2 text-sm font-bold text-white">{busy ? "Finalizing…" : "Finalize signed PDF"}</button></div>}
    {current && currentRole && <div className="mt-4 rounded-xl border border-violet-300 bg-white p-4">
      <h4 className="text-lg font-bold text-slate-950">{current.doc.name} · {current.template.template_key} v{current.template.version}</h4>
      <p className="mt-1 text-sm font-semibold">Signer: {currentRole} — {currentName || "Name missing from saved contract"}</p>
      <p className="mt-1 text-xs text-slate-600">Review the complete contract with this signer before proceeding.</p>
      {previewUrl && <iframe title={`Complete contract preview for ${currentRole}`} src={previewUrl} className="mt-3 h-80 w-full rounded border" />}
      {signerFields.filter((field) => ["TEXT", "CHECKBOX"].includes(field.type)).map((field) => <label key={field.id} className="mt-3 block text-sm font-semibold">{field.label}{field.required ? " *" : ""}{field.type === "CHECKBOX" ? <input type="checkbox" checked={fieldValues[field.id] === "true"} onChange={(event) => setFieldValues((values) => ({ ...values, [field.id]: String(event.target.checked) }))} className="ml-2" /> : <input value={fieldValues[field.id] ?? ""} onChange={(event) => setFieldValues((values) => ({ ...values, [field.id]: event.target.value }))} className="mt-1 block w-full rounded border px-2 py-2" />}</label>)}
      <label className="mt-3 block text-sm font-semibold">Staff identity check method<select value={identityMethod} onChange={(event) => setIdentityMethod(event.target.value)} className="ml-2 rounded border px-2 py-1">{["NRIC", "PASSPORT", "WORK_PERMIT", "OTHER"].map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select></label>
      <label className="mt-3 block text-sm"><input type="checkbox" checked={identityChecked} onChange={(event) => setIdentityChecked(event.target.checked)} /> I personally checked this signer’s identity in person. No ID number is recorded.</label>
      <fieldset className="mt-3"><legend className="text-sm font-bold">Signature method</legend><label className="mr-4 text-sm"><input type="radio" checked={method === "DRAWN"} onChange={() => setMethod("DRAWN")} /> Draw</label><label className="text-sm"><input type="radio" checked={method === "TYPED"} onChange={() => setMethod("TYPED")} /> Type name</label>
        {method === "DRAWN" ? <SketchPad onChange={setDrawnSignature} /> : <><input value={typedSignature} onChange={(event) => setTypedSignature(event.target.value.slice(0, 120))} className="mt-2 block w-full rounded border px-2 py-2" placeholder="Type full name as shown above" /><p className="mt-1 font-serif text-xl">{typedSignature}</p></>}
      </fieldset>
      <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" checked={consentAccepted} onChange={(event) => setConsentAccepted(event.target.checked)} /><span>{IN_PERSON_CONSENT_TEXT}</span></label>
      <button type="button" disabled={busy || !previewUrl || !currentName} onClick={() => void submitSigner()} className="mt-4 rounded bg-emerald-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-40">{busy ? "Saving…" : "Confirm signature"}</button>
      <button type="button" disabled={busy} onClick={() => setFlow([])} className="ml-2 rounded border px-4 py-2 text-sm font-semibold">Stop signing</button>
    </div>}
    {completed.length > 0 && <div className="mt-4 rounded-lg border border-emerald-300 bg-white p-3"><p className="text-sm font-bold text-emerald-950">Completed in-person documents</p>{completed.map((item) => <div key={item.id} className="mt-2 flex flex-wrap items-center gap-2 text-sm"><span className="mr-auto">{item.name}</span><button type="button" onClick={() => void openSignedPdf(item.id, "view")} className="rounded border px-2 py-1 text-xs font-semibold">View</button><button type="button" onClick={() => void openSignedPdf(item.id, "download")} className="rounded border px-2 py-1 text-xs font-semibold">Download</button><button type="button" onClick={() => void openSignedPdf(item.id, "print")} className="rounded border px-2 py-1 text-xs font-semibold">Print</button></div>)}</div>}
  </section>;
};
