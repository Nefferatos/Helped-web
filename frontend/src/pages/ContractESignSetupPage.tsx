import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, CircleAlert, Download, Loader2, RefreshCw, Send } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { InPersonTemplateEditor } from "@/components/InPersonTemplateEditor";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import { adminPath } from "@/lib/routes";

type ContractFile = { name: string; url: string; category: string };
type Contract = { documents?: Array<{ category?: string; fileName?: string; fileUrl?: string }>; employer?: Record<string, unknown> };
type Mapping = { reusable?:boolean; id: string; template_key: string; version: number; required_signer_roles?: string[] };
type SigningRequest = {
  request?: { id: string; status: string };
  documents?: Array<{ id: string; source_name: string; status: string }>;
  signers?: Array<{ signer_role: string; signer_name: string; status: string }>;
};

const clean = (value: unknown) => String(value ?? "").trim();
const uniquePdfFiles = (files: ContractFile[]) => files.filter((file, index) => /\.pdf$/i.test(file.name) && files.findIndex((candidate) => candidate.url === file.url) === index);

export default function ContractESignSetupPage() {
  const { refCode = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const suppliedFiles = (location.state as { documents?: ContractFile[] } | null)?.documents;
  const navigationFiles = useMemo(() => {
    if (Array.isArray(suppliedFiles)) return suppliedFiles;
    try {
      const value = sessionStorage.getItem(`contract-esign-documents:${refCode}`);
      const parsed = value ? JSON.parse(value) as ContractFile[] : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }, [refCode, suppliedFiles]);
  const [documents, setDocuments] = useState<ContractFile[]>(uniquePdfFiles(navigationFiles));
  const [employer, setEmployer] = useState<Record<string, unknown>>({});
  const [mappings, setMappings] = useState<Record<string, Mapping | null>>({});
  const [openEditor, setOpenEditor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [requestId, setRequestId] = useState("");
  const [request, setRequest] = useState<SigningRequest | null>(null);
  const [checking, setChecking] = useState(false);

  const loadContract = useCallback(async () => {
    const response = await fetch(`/api/employers/${encodeURIComponent(refCode)}`, { headers: getAgencyAdminAuthHeaders() });
    const body = await response.json().catch(() => ({})) as { employer?: Contract; error?: string };
    if (!response.ok || !body.employer) throw new Error(body.error || "Could not load this contract.");
    setEmployer(body.employer.employer ?? {});
    if (!navigationFiles.length) {
      setDocuments(uniquePdfFiles((body.employer.documents ?? []).map((file) => ({ name: clean(file.fileName), url: clean(file.fileUrl), category: clean(file.category) })).filter((file) => file.name && file.url)));
    }
  }, [refCode, navigationFiles]);

  const loadMapping = useCallback(async (file: ContractFile) => {
    try {
      const response = await fetch(`/api/in-person-signing/templates?status=APPROVED&fileUrl=${encodeURIComponent(file.url)}`, { headers: getAgencyAdminAuthHeaders() });
      const body = await response.json().catch(() => ({})) as { templates?: Mapping[] };
      const latest = body.templates?.slice().sort((left, right) => right.version - left.version)[0] ?? null;
      setMappings((current) => ({ ...current, [file.url]: response.ok ? latest : null }));
    } catch { setMappings((current) => ({ ...current, [file.url]: null })); }
  }, []);

  useEffect(() => {
    let live = true;
    setLoading(true);
    void loadContract().catch((error) => { if (live) toast.error(error instanceof Error ? error.message : "Could not load the contract."); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [loadContract]);

  useEffect(() => { documents.forEach((file) => void loadMapping(file)); }, [documents, loadMapping]);

  const allMapped = documents.length > 0 && documents.every((file) => !!mappings[file.url] && !mappings[file.url]?.reusable);
  const employerName = clean(employer.name);
  const employerEmail = clean(employer.email);
  const employerPhone = clean(employer.mobileNumber);
  const employerOnlyMappings = documents.every((file) => {
    const roles = mappings[file.url]?.required_signer_roles ?? [];
    return roles.length === 1 && roles[0] === "EMPLOYER";
  });
  const canSend = allMapped && employerOnlyMappings && !!employerName && !!employerEmail && !!employerPhone;

  const refreshRequest = async (id = requestId) => {
    if (!id) return;
    setChecking(true);
    try {
      const response = await fetch(`/api/employer-signing-requests/${encodeURIComponent(id)}`, { headers: getAgencyAdminAuthHeaders() });
      const body = await response.json().catch(() => ({})) as SigningRequest & { error?: string };
      if (!response.ok) throw new Error(body.error || "Could not refresh signing status.");
      setRequest(body);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not refresh signing status."); }
    finally { setChecking(false); }
  };

  const [testPhone, setTestPhone] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState("");
  const testRecipient = testPhone.replace(/[ ()-]/g, "");
  const sendTest = async () => {
    if (testing || sending || !/^\+[1-9]\d{7,14}$/.test(testRecipient)) return;
    if (!window.confirm("Send one test to " + testRecipient + " for contract " + refCode + "? No signing link or PDF will be sent.")) return;
    setTesting(true);
    setTestResult("");
    try {
      const response = await fetch("/api/employer-signing-requests/test-whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() },
        body: JSON.stringify({ contractRefCode: refCode, phone: testRecipient }),
      });
      const result = await response.json() as { accepted?: boolean; error?: string };
      setTestResult(response.ok && result.accepted
        ? "WaSender accepted the test. Check WhatsApp to confirm receipt."
        : result.error || "Acceptance unknown. Check WhatsApp before retrying.");
    } catch {
      setTestResult("Acceptance unknown. Check WhatsApp before retrying.");
    } finally { setTesting(false); }
  };

  const sendToEmployer = async () => {
    if (!canSend) {
      toast.error(!allMapped ? "Assign and activate a signature mapping for every selected PDF first." : !employerPhone || !employerEmail || !employerName ? "Add the employer's name, email, and WhatsApp number in the contract first." : "Each selected mapping must require exactly one signature: the employer's.");
      return;
    }
    setSending(true);
    try {
      const response = await fetch("/api/employer-signing-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() },
        body: JSON.stringify({
          contractRefCode: refCode,
          signingMode: "PARALLEL",
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60_000).toISOString(),
          documents: documents.map((file) => ({ fileUrl: file.url, signingMode: "PARALLEL", signers: [{ role: "EMPLOYER", name: employerName, email: employerEmail, required: true, signingOrder: 1 }] })),
        }),
      });
      const body = await response.json().catch(() => ({})) as { error?: string; warning?: string; requestId?: string; sentCount?: number; failedNotificationCount?: number };
      if (!response.ok || !body.requestId) throw new Error(body.error || "Could not create the signing request.");
      setRequestId(body.requestId);
      await refreshRequest(body.requestId);
      if (body.warning) toast.message(body.warning);
      else toast.success(`E-sign request created for ${documents.length} document${documents.length === 1 ? "" : "s"}. WhatsApp accepted ${body.sentCount ?? 0} message${body.sentCount === 1 ? "" : "s"} with the signing link${documents.length === 1 ? "" : "s"}.`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not send documents for e-signature."); }
    finally { setSending(false); }
  };

  const downloadSigned = async (documentId: string, name: string) => {
    try {
      const response = await fetch(`/api/employer-signing-requests/${encodeURIComponent(requestId)}/download/${encodeURIComponent(documentId)}`, { headers: getAgencyAdminAuthHeaders() });
      if (!response.ok) { const body = await response.json().catch(() => ({})) as { error?: string }; throw new Error(body.error || "Signed PDF is not available yet."); }
      const blob = await response.blob();
      const href = URL.createObjectURL(blob);
      const link = document.createElement("a"); link.href = href; link.download = name; link.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not download the signed PDF."); }
  };

  return <main className="mx-auto max-w-6xl space-y-5 p-4 pb-12 md:p-8">
    <button type="button" onClick={() => navigate(adminPath(`/employment-contracts/${encodeURIComponent(refCode)}`))} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-emerald-700"><ArrowLeft className="h-4 w-4" /> Back to contract</button>
    <header className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Contract e-sign</p>
      <h1 className="mt-1 text-2xl font-bold text-slate-950">Prepare and send documents</h1>
      <p className="mt-2 text-sm text-slate-700">Assign a signature mapping to each selected PDF. The employer receives each signing link through WhatsApp and verifies their identity by email code.</p>
      <p className="mt-2 text-sm font-medium text-slate-700">Recipient: {employerName || "Employer name missing"}{employerPhone ? ` · ${employerPhone}` : " · WhatsApp number missing"}</p>
    </header>

    <details className="rounded-xl border border-slate-200 bg-white p-4">
      <summary className="cursor-pointer font-semibold text-slate-800">Test WhatsApp delivery</summary>
      <p className="my-3 text-sm text-slate-600">Send a test message with a staff-only preview link to an approved test number. This leaves the employer and signing requests unchanged.</p>
      <div className="flex flex-wrap gap-2">
        <input type="tel" autoComplete="off" disabled={testing} aria-label="Test WhatsApp number" placeholder="+ country code and number" className="rounded-md border p-2" value={testPhone} onChange={e=>{setTestPhone(e.target.value);setTestResult("");}} />
        <button type="button" className="rounded-md border border-blue-700 px-4 py-2 font-semibold text-blue-800 disabled:opacity-50" disabled={testing || sending || loading || !/^\+[1-9]\d{7,14}$/.test(testRecipient)} onClick={sendTest}>
          {testing ? "Sending test..." : "Send WhatsApp test"}
        </button>
      </div>
      <p role="status" className="mt-2 text-sm">{testResult}</p>
    </details>

    {loading ? <div className="flex items-center gap-2 rounded-xl border bg-white p-5 text-sm text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> Loading contract documents…</div> : documents.length === 0 ? <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">No selected PDF forms were found. Return to the contract, select the PDFs, then open this page again.</div> : <section className="space-y-3">
      {documents.map((file, index) => {
        const mapping = mappings[file.url];
        return <article key={file.url} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-900">{index + 1}</span><div className="min-w-0"><h2 className="break-words font-bold text-slate-950">{file.name}</h2><p className="text-xs text-slate-600">{file.category}</p></div></div>
            <div className="flex items-center gap-2">{mapping ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800"><CheckCircle2 className="h-3.5 w-3.5" /> {mapping.reusable?"Blank master":"Mapping"} v{mapping.version}</span> : <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900"><CircleAlert className="h-3.5 w-3.5" /> Mapping required</span>}<button type="button" onClick={() => setOpenEditor(openEditor === file.url ? null : file.url)} className="rounded-lg border border-violet-300 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-900">{mapping ? "Edit mapping" : "Assign template"}</button></div>
          </div>
          {openEditor === file.url && <InPersonTemplateEditor contractRefCode={refCode} file={file} onActivated={() => void loadMapping(file)} />}
        </article>;
      })}
    </section>}

    <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="text-sm text-slate-700">{allMapped ? "All selected forms have an active mapping." : "Only completed case PDFs can be sent. Generate blank masters on the contract page for in-person signing."}{allMapped && !employerOnlyMappings && <p className="mt-1 font-semibold text-amber-800">Each mapping must require exactly one employer signature for this send.</p>}{(!employerName || !employerEmail || !employerPhone) && <p className="mt-1 font-semibold text-amber-800">Complete the employer name, email, and WhatsApp number in the contract before sending.</p>}</div>
      <button type="button" disabled={!canSend || sending || testing || loading} onClick={() => void sendToEmployer()} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">{sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send to employer via WhatsApp</button>
    </section>

    {request?.request && <section className="space-y-3 rounded-xl border border-violet-200 bg-violet-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-bold text-violet-950">Signing request: {request.request.status}</h2><p className="text-xs text-violet-800">Request {request.request.id}</p></div><button type="button" disabled={checking} onClick={() => void refreshRequest()} className="inline-flex items-center gap-1.5 rounded-md border border-violet-300 bg-white px-3 py-2 text-xs font-semibold text-violet-950 disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} /> Refresh status</button></div>
      {request.signers?.map((signer, index) => <p key={`${signer.signer_role}-${index}`} className="text-sm text-violet-950">{signer.signer_role}: {signer.status}</p>)}
      <div className="grid gap-2">{request.documents?.map((doc) => <div key={doc.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-violet-200 bg-white p-3"><span className="text-sm font-semibold text-slate-900">{doc.source_name} · {doc.status}</span>{doc.status === "COMPLETED" && <button type="button" onClick={() => void downloadSigned(doc.id, `signed-${doc.source_name}`)} className="inline-flex items-center gap-1.5 rounded-md bg-violet-800 px-3 py-1.5 text-xs font-bold text-white"><Download className="h-3.5 w-3.5" /> Download signed PDF</button>}</div>)}</div>
    </section>}
  </main>;
}
