import {confirmPermitNames,type ContractWorkspace } from "@/lib/contractPermit";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { FileDown, FilePlus2, FileUp, Printer, Mail, MessageCircle, Save, Search, Eye, AlertTriangle, X } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { getAgencyAdminAuthHeaders, getStoredAgencyAdmin } from "@/lib/agencyAdminAuth";
import type { ImportedForm } from "@/lib/supportingImport";
import { inheritedValues, saveCaseForm, savedCount } from "@/lib/workPermitCase";
import { adminPath } from "@/lib/routes";
import { inventoryWorkPermitDraftFields } from "@/lib/workPermitDraftFields";
import { makeWorkPermitPdf } from "@/lib/workPermitDraftPdf";
import { applyWorkPermitDraftExtraction, buildWorkPermitDraftPrompt, WORK_PERMIT_DRAFT_SYSTEM_PROMPT } from "@/lib/workPermitDraftAutofill";
import { extractDocumentForForm } from "@/pages/PdfAutofill";
export { makeWorkPermitPdf } from "@/lib/workPermitDraftPdf";
import { blankWorkPermitApplication, validateWorkPermitApplication, type WorkPermitApplication, type WorkPermitPerson } from "../../../shared/work-permit-application";

type ApiRow = { id: string; agency_id: number; application_reference: string; employer_id: string | null; maid_id: string | null; placement_id: string | null; status: string; version: number; application_data: WorkPermitApplication; created_at: string; updated_at: string };
type EmployerRecord = { refCode?: string; employer?: Record<string, unknown>; spouse?: Record<string, unknown>; maid?: Record<string, unknown>; agency?: Record<string, unknown> };
const api = async <T,>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(path, { ...init, headers: { ...getAgencyAdminAuthHeaders(), ...(init?.headers ?? {}) } });
  const body = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
  return body;
};
const textValue = (value: unknown) => typeof value === "string" || typeof value === "number" ? String(value) : "";
const mapPerson = (source: Record<string, unknown> = {}) => ({
  gender: textValue(source.gender), fullName: textValue(source.name ?? source.fullName), nricFin: textValue(source.nric ?? source.fin ?? source.nricFin),
  passportNumber: textValue(source.passportNumber ?? source.passport), passportExpiryDate: textValue(source.passportExpiryDate),
  nationality: textValue(source.nationality), address: textValue(source.address), dateOfBirth: textValue(source.dateOfBirth ?? source.dob),
  homeTelephone: textValue(source.homePhone ?? source.telephone), mobileTelephone: textValue(source.mobile ?? source.mobilePhone),
  occupation: textValue(source.occupation ?? source.job), company: textValue(source.company), email: textValue(source.email),
});

const FdwFormsReview = lazy(()=>import("./FdwFormsReview"));
const WorkPermitCase = lazy(() => import("@/components/WorkPermitCase"));
const WorkPermitPdfEditor = lazy(() => import("@/components/WorkPermitPdfEditor"));

export default function WorkPermitApplicationsPage({contract}:{contract?:ContractWorkspace}={}) {
  const [caseId,setCaseId] = useState(contract?.applicationId||"");
  const [loadingCases,setLoadingCases]=useState(true);
  const [sort,setSort] = useState("updated");
  const [downloadingId, setDownloadingId] = useState("");
  const [editingPdf, setEditingPdf] = useState(false);
  const [pdfRow, setPdfRow] = useState<ApiRow | null>(null);
  const [rows, setRows] = useState<ApiRow[]>([]);
  const [current, setCurrent] = useState<WorkPermitApplication | null>(null);
  const [recordId, setRecordId] = useState("");
  const [employers, setEmployers] = useState<EmployerRecord[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<string[]>([]);
  const [sourceFieldInventory, setSourceFieldInventory] = useState<ReturnType<typeof inventoryWorkPermitDraftFields>>([]);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [section, setSection] = useState("Application Details");
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewKind, setPreviewKind] = useState<"source" | "generated" | "">("");
  const [agencyProfile, setAgencyProfile] = useState<{ companyProfile?: { company_name?: string; license_no?: string; contact_person?: string }; momPersonnel?: Array<{ name?: string; registration_number?: string }> }>({});
  const storedAdmin = getStoredAgencyAdmin();
  const admin = { agencyId: storedAdmin?.agencyId, agencyName: storedAdmin?.agencyName || "Agency" };
  const caseAccess = Number(admin.agencyId) === 1;
  const activeCase = rows.find(row=>row.id===caseId);
  const refresh = useCallback(async () => {
    setLoadingCases(true);
    try {
      if(contract?.applicationId){
        const {application}=await api<{application:ApiRow}>("/api/work-permit-applications/"+encodeURIComponent(contract.applicationId));
        setRows([application]);setCaseId(application.id);
      }else{
        const result=await api<{applications:ApiRow[]}>("/api/work-permit-applications");setRows(result.applications);
      }
    }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not load applications"); }
    finally {setLoadingCases(false)}
  }, [contract?.applicationId]);
  useEffect(() => { void refresh(); void api<{ employers: EmployerRecord[] }>("/api/employers/list?page=1&pageSize=100").then(r => setEmployers(r.employers || [])).catch(() => {}); void api<typeof agencyProfile>("/api/company").then(setAgencyProfile).catch(() => {}); }, [refresh]);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  const filtered = useMemo(() => rows.filter(row => (statusFilter === "ALL" || row.status === statusFilter) && `${row.application_reference} ${row.application_data.employer?.fullName || ""} ${row.application_data.maid?.fullName || ""}`.toLowerCase().includes(query.toLowerCase())), [rows, query, statusFilter]);
  const sorted = useMemo(()=>[...filtered].sort((a,b)=>sort==="oldest"?a.created_at.localeCompare(b.created_at):sort==="newest"?b.created_at.localeCompare(a.created_at):b.updated_at.localeCompare(a.updated_at)),[filtered,sort]);
  const paged = sorted.slice((page - 1) * 12, page * 12);
  const createNew = () => { setCaseId(''); const blank = { ...blankWorkPermitApplication(Number(admin.agencyId || 1)), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as WorkPermitApplication; setCurrent(blank); setRecordId(""); setSourceFile(null); setReview([]); setSourceFieldInventory([]); setSection("Application Details"); };
  const update = (path: string, value: unknown) => setCurrent(old => { if (!old) return old; const next = structuredClone(old); const parts = path.split("."); let target = next as unknown as Record<string, unknown>; for (const part of parts.slice(0, -1)) target = target[part] as Record<string, unknown>; target[parts.at(-1)!] = value; return next; });
  const uploadPrivatePdf = async (file: File, kind: "source" | "generated", id = recordId) => {
    if (!id) return;
    const form = new FormData(); form.append("kind", kind); form.append("file", file);
    await api(`/api/work-permit-applications/${encodeURIComponent(id)}/documents`, { method: "POST", body: form });
  };
  const save = async () => {
    if (!current) return;
    const errors = validateWorkPermitApplication(current as WorkPermitApplication);
    if (errors.length) { toast.error(errors[0]); setSection(errors[0].includes("Maid") ? "Maid Particulars" : "Employer and Spouse Particulars"); return; }
    setBusy(true);
    try {
      const payload = { applicationReference: current.applicationReference, employerId: current.employerReference, maidId: current.maidReference, placementId: current.placementId, status: current.status, applicationData: current };
      const result = recordId ? await api<{ application: ApiRow }>(`/api/work-permit-applications/${encodeURIComponent(recordId)}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...payload, version: current.version }) }) : await api<{ application: ApiRow }>("/api/work-permit-applications", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
      setRows(old => [result.application, ...old.filter(row => row.id !== result.application.id)]);
      setRecordId(result.application.id); setCurrent({ ...result.application.application_data, id: result.application.id, version: result.application.version, agencyId: result.application.agency_id, createdAt: result.application.created_at, updatedAt: result.application.updated_at });
      if (sourceFile) { try { await uploadPrivatePdf(sourceFile, "source", result.application.id); } catch (error) { toast.error(error instanceof Error ? `Draft saved, but source PDF upload failed: ${error.message}` : "Draft saved, but source PDF upload failed"); } }
      toast.success("Work Permit draft saved"); await refresh();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save draft"); }
    finally { setBusy(false); }
  };
  const buildPdf = () => { if (!current) return null; return makeWorkPermitPdf(current, { name: agencyProfile.companyProfile?.company_name || admin.agencyName, licenceNo: agencyProfile.companyProfile?.license_no, representative: current.agencyRepresentativeName, eaRegistration: current.agencyEaRegistrationNumber }); };
  const downloadPdf = async () => {
    const pdf = buildPdf();
    if (!pdf) return;
    const blob = pdf.output("blob");
    pdf.save(`${current?.applicationReference || "work-permit-draft"}.pdf`);
    if (!recordId) { toast.info("Save this draft first to keep its generated PDF in private storage."); return; }
    try {
      await uploadPrivatePdf(new File([blob], "work-permit-generated.pdf", { type: "application/pdf" }), "generated");
      toast.success("Generated PDF downloaded and stored privately");
    } catch (error) {
      toast.error(error instanceof Error ? "Downloaded, but private save failed." : "Downloaded, but private save failed.");
    }
  };
  const previewPdf = () => { const pdf = buildPdf(); if (!pdf) return; if (previewUrl) URL.revokeObjectURL(previewUrl); const url = URL.createObjectURL(pdf.output("blob")); setPreviewUrl(url); setPreviewKind("generated"); };
  const printPdf = () => { const pdf = buildPdf(); if (!pdf) return; const url = URL.createObjectURL(pdf.output("blob")); const popup = window.open(url, "_blank", "noopener,noreferrer"); if (popup) setTimeout(() => popup.print(), 800); else toast.error("Allow pop-ups to print the generated PDF."); setTimeout(() => URL.revokeObjectURL(url), 60_000); };
  const downloadStoredPdf = async (kind: "source" | "generated") => { if (!recordId) return; try { const response = await fetch(`/api/work-permit-applications/${encodeURIComponent(recordId)}/documents/${kind}`, { headers: getAgencyAdminAuthHeaders() }); if (!response.ok) { const payload = await response.json().catch(() => ({})) as { error?: string }; throw new Error(payload.error || `Download failed (${response.status})`); } const url = URL.createObjectURL(await response.blob()); const link = document.createElement("a"); link.href = url; link.download = `work-permit-${kind}.pdf`; link.click(); URL.revokeObjectURL(url); } catch (error) { toast.error(error instanceof Error ? error.message : "PDF download failed"); } };
  const shareEmail = () => { window.location.href = `mailto:?subject=${encodeURIComponent(`Work Permit application ${current?.applicationReference || "draft"}`)}&body=${encodeURIComponent("Please download the Work Permit draft from Helped-web and attach it manually before sending.")}`; };
  const shareWhatsApp = () => { const phone = String(current?.employer.mobileTelephone || "").replace(/[^0-9]/g, ""); const url = `https://wa.me/${phone}?text=${encodeURIComponent("Please find the Work Permit draft. I will attach the downloaded PDF separately.")}`; window.open(url, "_blank", "noopener,noreferrer"); };
  const [initialPdf,setInitialPdf]=useState<File>();
  const [initialDraft,setInitialDraft]=useState<Awaited<ReturnType<typeof import("@/lib/workPermitEditablePdf").readDraft>>>();
  const [imported,setImported]=useState<ImportedForm|null>(null);
  const trySupporting=async(file:File)=>{
    const {readSupporting}=await import("@/lib/supportingImport");
    const form=await readSupporting(file);
    if(!form)return false;
    setInitialPdf(undefined);setInitialDraft(undefined);
    setImported(form);
    setEditingPdf(false);
    return true;
  };
  const importPdf = async (file?: File) => {
    if (!file) return;
    if(caseAccess&&!contract){
      try {
        if(await trySupporting(file))return;
        if(!current && file.size<=10*1024*1024){
          const {readDraft}=await import("@/lib/workPermitEditablePdf");
          const draft=await readDraft(file).catch(()=>null);
          if(draft){
            setInitialPdf(file);
            setInitialDraft(draft);
            setEditingPdf(true);
            return;
          }
        }
      }
      catch(e){toast.error(e instanceof Error?e.message:"Unable to read PDF.");return;}
    }
    if (file.type !== "application/pdf" || file.size > 10 * 1024 * 1024) { toast.error("Choose a PDF under 10 MB"); return; }
    createNew();
    setSourceFile(file); const warnings = ["PDF fields are imported conservatively. Verify every extracted value before saving."];
    try {
      const pdfjs = await import("pdfjs-dist");
      const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      const pages: Array<{ text: string; y: number; x: number }> = [];
      for (let i = 1; i <= Math.min(doc.numPages, 25); i++) { const pageDoc = await doc.getPage(i); const content = await pageDoc.getTextContent(); for (const item of content.items) if ("str" in item && item.str.trim()) { const tx = item.transform as number[]; pages.push({ text: item.str.trim(), x: tx[4], y: tx[5] }); } }
      const joined = pages.map(p => p.text).join(" ");
      const inventory = inventoryWorkPermitDraftFields(joined);
      setSourceFieldInventory(inventory);
      const detectedCount = inventory.filter(item => item.detected).length;
      warnings.push(`${detectedCount} of ${inventory.length} exact source mappings matched. Review every extracted value against the original PDF.`);
      try {
        const extracted = await extractDocumentForForm(file, WORK_PERMIT_DRAFT_SYSTEM_PROMPT, buildWorkPermitDraftPrompt, "pdf_autofill");
        setCurrent(old => old ? applyWorkPermitDraftExtraction(old, extracted) : old);
        warnings.push("Values were mapped to the exact Work Permit fields. Review the original PDF and every filled field before saving.");
      } catch (error) {
        warnings.push(error instanceof Error ? `Automatic value extraction was unavailable: ${error.message}. The source PDF and exact field mapping are still available for manual review.` : "Automatic value extraction was unavailable. The source PDF and exact field mapping are still available for manual review.");
      }
      const name = pages.find(p => /^name$/i.test(p.text));
      if (!joined.trim()) warnings.push("No selectable text found; this may be scanned. Enter values manually; no paid OCR is used.");
      if (name) warnings.push("Repeated Name label detected; section-position review is required.");
      if (pages.some(p => /☒|✓|✔|☑/.test(p.text))) warnings.push("Checkbox marks were detected as text. Confirm each selected option visually.");
      if (/AS\s+PER\s+MOM\s+RECORD/i.test(joined)) setCurrent(old => old ? { ...old, familyStatement: "AS PER MOM RECORD" } : old);
      setReview(warnings); toast.info("Review extracted fields and PDF manually before saving");
      const data = await file.arrayBuffer(); const url = URL.createObjectURL(new Blob([data], { type: "application/pdf" })); setPreviewUrl(old => { if (old) URL.revokeObjectURL(old); return url; }); setPreviewKind("source");
    } catch { setReview([...warnings, "Could not read PDF text. Review the original and enter values manually."]); }
  };
  const chooseEmployer = (ref: string) => {
    const record = employers.find(item => item.refCode === ref); if (!record) return;
    const employer = mapPerson(record.employer), spouse = mapPerson(record.spouse), maid = record.maid || {};
    setCurrent(old => old ? { ...old, employerReference: ref, maidReference: textValue(maid.reference ?? maid.refCode), employer: { ...old.employer, ...employer }, spouse: { ...old.spouse, ...spouse }, maid: { ...old.maid, fullName: textValue(maid.name ?? maid.fullName), passportNumber: textValue(maid.passportNumber ?? maid.passport), dateOfBirth: textValue(maid.dateOfBirth ?? maid.dob), citizenship: textValue(maid.nationality), salary: textValue(maid.salary) }, fieldSources: { ...old.fieldSources, "employer.*": "EMPLOYER_PROFILE", "spouse.*": "EMPLOYER_PROFILE", "maid.*": "MAID_PROFILE" } } : old);
  };
  const sections = ["Application Details", "Employer and Spouse Particulars", "Income and Residence", "Family Members", "Application Type", "Maid Particulars", "Declaration", "Additional Questions"];
  const field = (label: string, path: string, type = "text", placeholder = "") => <label className="grid gap-1 text-sm text-slate-700">{label}<input type={type} value={String(path.split(".").reduce((v: unknown, key) => (v as Record<string, unknown>)?.[key], current as unknown) ?? "")} placeholder={placeholder} onChange={e => update(path, e.target.value)} className="h-9 rounded-md border border-slate-300 bg-white px-2.5" /></label>;
  const select = (label: string, path: string, options: Array<[string, string]>) => <label className="grid gap-1 text-sm text-slate-700">{label}<select value={String(path.split(".").reduce((v: unknown, key) => (v as Record<string, unknown>)?.[key], current as unknown) ?? "")} onChange={e => update(path, e.target.value)} className="h-9 rounded-md border border-slate-300 bg-white px-2.5">{options.map(([value, title]) => <option key={value} value={value}>{title}</option>)}</select></label>;
  const checkbox = (label: string, path: string) => <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(path.split(".").reduce((v: unknown, key) => (v as Record<string, unknown>)?.[key], current as unknown))} onChange={e => update(path, e.target.checked)} />{label}</label>;
  const personFields = (prefix: "employer" | "spouse") => <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{field("Full name", `${prefix}.fullName`)}{field("Gender", `${prefix}.gender`)}{field("NRIC / FIN", `${prefix}.nricFin`)}{select("Residential status", `${prefix}.residentialStatus`, [["", "Select"], ["SINGAPOREAN", "Singaporean"], ["PR", "Permanent Resident"], ["EMPLOYMENT_PASS", "Employment Pass"], ["OTHER", "Other"]])}{field("Other pass type", `${prefix}.otherPassType`)}{field("Passport number", `${prefix}.passportNumber`)}{field("Passport expiry", `${prefix}.passportExpiryDate`, "date")}{field("Nationality", `${prefix}.nationality`)}{prefix === "employer" && field("Residential address", `${prefix}.address`)}{field("Date of birth", `${prefix}.dateOfBirth`, "date")}{prefix === "employer" && field("Home telephone", `${prefix}.homeTelephone`)}{field("Mobile telephone", `${prefix}.mobileTelephone`)}{field("Job / occupation", `${prefix}.occupation`)}{field("Company", `${prefix}.company`)}{field("Email", `${prefix}.email`, "email")}</div>;

  const closePdf = () => {
    setEditingPdf(false);
    setPdfRow(null);
    setInitialPdf(undefined);setInitialDraft(undefined);
  };
  const savePdf = async (reference: string, values: Map<string, string | boolean>, source?: File) => {
    const previous = pdfRow?.application_data ?? blankWorkPermitApplication(Number(admin.agencyId || 1));
    const selected = ["New", "Additional", "Replacement"].filter(key => values.get(key));
    const applicationData = {
      ...previous,
      applicationReference: reference,
      employer: { ...previous.employer, fullName: textValue(values.get("Employer name")) },
      maid: { ...previous.maid, fullName: textValue(values.get("Maid name")) },
      applicationType: selected.length === 1 ? selected[0].toUpperCase() + "_MAID" : "UNANSWERED",
      fillablePdfValues: Object.fromEntries(values),
    };
    const payload = {
      applicationReference: reference, applicationData, version: pdfRow?.version, status: previous.status,
      employerId: previous.employerReference, maidId: previous.maidReference, placementId: previous.placementId,
    };
    const path = "/api/work-permit-applications";
    let result: { application: ApiRow };
    if (pdfRow) {
      result = await api(path + "/" + encodeURIComponent(pdfRow.id), {
        method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(payload),
      });
    } else {
      if (!source) throw Error("Choose a source PDF before saving.");
      const form = new FormData();
      form.append("payload", JSON.stringify(payload));
      form.append("source", source, "work-permit-source.pdf");
      result = await api(path, { method: "POST", body: form });
    }
    const saved = result.application;
    setRows(old => [saved, ...old.filter(row => row.id !== saved.id)]);
    setQuery("");
    setStatusFilter("ALL");
    setPage(1);
    closePdf();
    if(contract&&!pdfRow)setQuery(saved.application_reference);
    if(contract&&pdfRow) setCaseId(saved.id);
    toast.success("Work Permit draft saved");
  };
  const downloadFillable = async (row: ApiRow) => {
    setDownloadingId(row.id);
    try {
      const { downloadSavedDraft } = await import("@/lib/workPermitEditablePdf");
      await downloadSavedDraft({
        id: row.id, reference: row.application_reference, values: row.application_data.fillablePdfValues,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not download the saved draft.");
    } finally {
      setDownloadingId("");
    }
  };
  const openApplication = (row: ApiRow) => {
    if (row.application_data.fillablePdfValues) {
      setPdfRow(row);
      setEditingPdf(true);
      return;
    }
    setSourceFile(null);
    setSourceFieldInventory([]);
    setPreviewKind("");
    setPreviewUrl("");
    setSection("Application Details");
    setRecordId(row.id);
    setCurrent(row.application_data);
    setReview([]);
  };
  const saveForms = async (row: ApiRow,applicationData:WorkPermitApplication) => {
      const reference=row.application_reference;
      const result=await api<{application:ApiRow}>("/api/work-permit-applications/"+encodeURIComponent(row.id),{
        method:"PUT",headers:{"content-type":"application/json"},
        body:JSON.stringify({applicationReference:row.application_reference,employerId:row.employer_id,maidId:row.maid_id,placementId:row.placement_id,status:row.status,version:row.version,applicationData})
      });
      setRows(old=>old.map(item=>item.id===row.id?result.application:item));
      toast.success("Document saved to "+reference);
    };

  if(caseAccess && imported){
    const agency=agencyProfile.companyProfile?.company_name||admin.agencyName;
    const licence=agencyProfile.companyProfile?.license_no||"";
    const destinations=rows.map(row=>({
      id:row.id,
      reference:row.application_reference || "WP-"+row.id.slice(0,8),
      worker:row.application_data.maid.fullName,
      employer:row.application_data.employer.fullName,
      saved:!!row.application_data.supportingForms?.savedAt?.[imported.documentId],
      details:()=>({...inheritedValues(row.application_data,agency,licence),...row.application_data.supportingForms?.values})
    }));
    return <Suspense fallback={<p>Opening form...</p>}>
      <FdwFormsReview documentId={imported.documentId} initial={imported.values} source={imported.file}
        reference="Imported PDF" destinations={destinations} onBack={()=>setImported(null)}
        onSave={async(values,id)=>{
          const row=rows.find(r=>r.id===id);
          if(!row)throw Error("Choose a case before saving.");
          const data=row.application_data;
          const defaults=inheritedValues(data,agency,licence);
          const existing={...defaults,...data.supportingForms?.values};
          await saveForms(row,saveCaseForm(data,imported.documentId,{...existing,...values},defaults));
          setImported(null);setCurrent(null);setCaseId(id);
        }}/>
    </Suspense>;
  }
  if (caseAccess && activeCase && !current && !editingPdf) {
    const row = activeCase;
    const data = row.application_data;
    const agency = agencyProfile.companyProfile?.company_name || admin.agencyName;
    const licence = agencyProfile.companyProfile?.license_no || "";
    const reference = row.application_reference || "WP-" + row.id.slice(0,8);
    const wpBlob = async () => {
      if (data.fillablePdfValues) {
        const {loadSavedDraft,exportDraft}=await import("@/lib/workPermitEditablePdf");
        const draft=await loadSavedDraft({id:row.id,reference,values:data.fillablePdfValues});
        return exportDraft(draft.base,draft.values,draft.fields);
      }
      return makeWorkPermitPdf(data,{name:agency,licenceNo:licence,representative:data.agencyRepresentativeName,eaRegistration:data.agencyEaRegistrationNumber}).output("blob");
    };
    return <Suspense fallback={<p className="p-6">Loading case documents...</p>}>
      <WorkPermitCase contract={contract} key={row.id} data={data} reference={reference} agency={agency} licence={licence} onBack={contract?contract.close:()=>setCaseId("")} editWp={()=>openApplication(row)} wpBlob={wpBlob} save={next=>saveForms(row,next)}/>
    </Suspense>;
  }
  if (editingPdf) return (
    <Suspense fallback={<p className="p-6">Loading PDF editor...</p>}>
      <WorkPermitPdfEditor initialPdf={initialPdf} initialDraft={initialDraft} trySupporting={caseAccess&&!contract?trySupporting:undefined} inCase={!!activeCase} onClose={closePdf} onSave={savePdf}
        saved={pdfRow ? { id: pdfRow.id, reference: pdfRow.application_reference, values: pdfRow.application_data.fillablePdfValues } : undefined} />
    </Suspense>
  );

  if(contract&&!current){
    return <main className="mx-auto max-w-3xl space-y-4 p-6">
      <button className="text-sm text-blue-700" onClick={contract.close}>Back to contract</button>
      <h1 className="text-xl font-semibold">Choose a WP draft</h1>
      <p>Contract for {contract.worker||"unassigned worker"} / {contract.employer||"unassigned employer"}. Check both names. Linking fills blank contract fields only.</p>
      {loadingCases?<p>Loading drafts...</p>:contract.applicationId?<div>Linked draft unavailable. <button className="underline" onClick={refresh}>Retry</button></div>:<>
      <div className="flex flex-wrap gap-2">
      <input type="search" aria-label="Search WP drafts" className="min-w-0 flex-1 rounded border p-2" placeholder="Worker, employer or WP reference" value={query} onChange={e=>setQuery(e.target.value)}/>
      <button className="rounded border bg-white px-3 py-2 text-blue-700" onClick={()=>setEditingPdf(true)}>Import WP draft PDF</button></div>
      {!filtered.length&&<p>No matching drafts. Import a WP draft PDF or try another name.</p>}
      {filtered.map(row=><div key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-white p-4">
        <div><strong>{row.application_reference}</strong><p>Worker {row.application_data.maid.fullName||"unassigned"} / Employer {row.application_data.employer.fullName||"unassigned"}</p></div>
        <button className="rounded bg-teal-700 px-3 py-2 text-sm font-semibold text-white" onClick={()=>{if(confirmPermitNames(contract,row.application_data.maid.fullName,row.application_data.employer.fullName)){contract.link(row.id,row.application_data,row.application_reference);setCaseId(row.id)}}}>Link and auto-fill</button>
      </div>)}</>}
    </main>
  }
  if (current) return <main className="mx-auto max-w-7xl space-y-4 p-4 md:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><button onClick={() => { setCurrent(null); setReview([]); }} className="mb-2 text-sm text-blue-700">← Work Permit Applications</button><h1 className="text-2xl font-bold text-slate-900">{recordId ? "Edit Work Permit application" : "New Work Permit application"}</h1><p className="text-sm text-slate-500">Review all imported or autofilled information. PDF generation does not submit to MOM.</p></div><div className="flex flex-wrap gap-2"><label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm"><FileUp size={16}/>Import PDF<input type="file" accept="application/pdf" hidden onChange={e => { void importPdf(e.target.files?.[0]); e.target.value = ""; }}/></label><button onClick={previewPdf} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><Eye size={16}/>Preview PDF</button><button onClick={() => void downloadPdf()} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><FileDown size={16}/>Generate & Download</button>{recordId && <><button onClick={() => void downloadStoredPdf("source")} className="rounded-md border px-3 py-2 text-sm">Download source PDF</button><button onClick={() => void downloadStoredPdf("generated")} className="rounded-md border px-3 py-2 text-sm">Download saved PDF</button></>}<button onClick={printPdf} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><Printer size={16}/>Print</button><button onClick={shareEmail} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><Mail size={16}/>Email draft</button><button onClick={shareWhatsApp} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><MessageCircle size={16}/>WhatsApp</button><button disabled={busy} onClick={() => void save()} className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"><Save size={16}/>{busy ? "Saving…" : "Save Draft"}</button></div></div>
    {!!review.length && <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm"><div className="flex items-center gap-2 font-semibold"><AlertTriangle size={17}/>Import review required</div><ul className="ml-5 list-disc">{review.map((item, i) => <li key={i}>{item}</li>)}</ul>{sourceFile && <p className="mt-1">Source: {sourceFile.name}. Imported signatures are never reused.</p>}</div>}
    {!!sourceFieldInventory.length && <details open className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm"><summary className="cursor-pointer font-semibold">Uploaded draft field inventory — {sourceFieldInventory.filter(item => item.detected).length} of {sourceFieldInventory.length} labels detected</summary><p className="mt-2 text-xs text-slate-600">Exact source section, label, and column mapping for this draft layout. The text check confirms a label is present; it does not extract the filled value. Review each value against the PDF before saving.</p><div className="mt-3 max-h-96 overflow-auto rounded border bg-white"><table className="w-full text-left text-xs"><thead className="sticky top-0 bg-slate-100"><tr><th className="p-2">Draft section</th><th className="p-2">Exact source label</th><th className="p-2">Source column</th><th className="p-2">Editable field</th><th className="p-2">Text check</th></tr></thead><tbody>{sourceFieldInventory.map((item, index) => <tr key={`${item.section}-${item.sourceLabels.join("-")}-${item.sourceColumn || "all"}-${index}`} className="border-t"><td className="p-2">{item.section}</td><td className="p-2">{item.sourceLabels.join(" / ")}</td><td className="p-2">{item.sourceColumn || "Full row"}</td><td className="p-2 font-mono">{item.target}</td><td className={`p-2 font-semibold ${item.detected ? "text-emerald-700" : "text-amber-700"}`}>{item.detected ? "Detected" : "Check PDF visually"}</td></tr>)}</tbody></table></div></details>}
    <div className={`grid gap-4 ${previewKind === "source" ? "xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" : "xl:grid-cols-[200px_minmax(0,1fr)]"}`}><nav className={`flex gap-1 overflow-x-auto rounded-lg border bg-white p-2 xl:flex-col ${previewKind === "source" ? "xl:order-2" : ""}`}>{previewKind === "source" && previewUrl && <div className="mb-2 w-full"><div className="mb-2 text-sm font-semibold">Original PDF · review source</div><iframe title="Original imported Work Permit PDF" src={previewUrl} className="h-[62vh] w-full rounded border"/></div>}{sections.map(item => <button key={item} onClick={() => setSection(item)} className={`whitespace-nowrap rounded-md px-3 py-2 text-left text-sm ${section === item ? "bg-blue-100 font-semibold text-blue-900" : "hover:bg-slate-100"}`}>{item}</button>)}</nav><section className="min-w-0 rounded-lg border bg-white p-4 md:p-5">
      {section === "Application Details" && <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3"><label className="grid gap-1 text-sm">Select employer / existing record<select className="h-9 rounded-md border px-2" value={current.employerReference} onChange={e => chooseEmployer(e.target.value)}><option value="">Select record to autofill</option>{employers.map(e => <option value={e.refCode} key={e.refCode}>{e.refCode} · {textValue(e.employer?.name)}</option>)}</select></label>{field("Application reference", "applicationReference")}{field("Employer reference", "employerReference")}{field("Maid reference", "maidReference")}{field("Placement ID (optional)", "placementId")}{field("Date required FDW", "dateRequired", "date")}{select("Application status", "status", [["DRAFT", "Draft"], ["READY_FOR_REVIEW", "Ready for review"], ["READY_FOR_SUBMISSION", "Ready for submission"]])}<p className="col-span-full text-xs text-slate-500">Selecting an existing employer record copies available employer, spouse and linked maid details into this draft only. It does not update master profiles.</p>{current.placementId && <a className="col-span-full text-sm font-medium text-blue-700 underline" href={adminPath(`/operations/placements/${encodeURIComponent(current.placementId)}`)}>Open linked placement and MOM application tracker</a>}</div>}
      {section === "Employer and Spouse Particulars" && <div className="grid gap-6 xl:grid-cols-2"><div><h2 className="mb-3 font-semibold">Employer</h2>{personFields("employer")}</div><div><h2 className="mb-3 font-semibold">Spouse</h2>{personFields("spouse")}</div></div>}
      {section === "Income and Residence" && <div className="space-y-4"><h2 className="font-semibold">Income evidence</h2><div className="flex flex-wrap gap-5">{checkbox("Notice of Assessment", "incomeEvidence.noa")}{checkbox("Declaration", "incomeEvidence.declaration")}{checkbox("Company letter", "incomeEvidence.companyLetter")}{checkbox("Others", "incomeEvidence.others")}</div><div className="grid gap-3 md:grid-cols-3">{field("Other supporting document", "incomeEvidence.otherDescription")}{field("Income frequency", "incomeEvidence.frequency")}{field("Employer income", "employer.income")}{field("Employer income year", "employer.incomeYear")}{field("Spouse income", "spouse.income")}{field("Spouse income year", "spouse.incomeYear")}{field("Combined monthly income", "employer.combinedMonthlyIncome")}{select("Residence type", "employer.residenceType", [["", "Select"], ["HDB", "HDB"], ["CONDO", "Condominium"], ["TERRACE", "Terrace"], ["BUNGALOW", "Bungalow"], ["OTHER", "Other"]])}{field("HDB rooms", "employer.residenceRooms", "number")}</div></div>}
      {section === "Family Members" && <div className="space-y-3"><div className="flex justify-between"><div><h2 className="font-semibold">Family members excluding employer and spouse</h2><p className="text-xs text-slate-500">“AS PER MOM RECORD” stays a statement and is not added as a person.</p></div><button onClick={() => update("familyMembers", [...current.familyMembers, { fullName: "", relationship: "", bcIcFin: "", dateOfBirth: "" }])} className="rounded border px-3 py-2 text-sm">Add family member</button></div>{field("Preserved statement", "familyStatement")}<div className="space-y-2">{current.familyMembers.map((_, i) => <div key={i} className="grid gap-2 rounded border p-2 md:grid-cols-[1.2fr_1fr_1fr_1fr_40px]">{(["fullName", "relationship", "bcIcFin", "dateOfBirth"] as const).map(key => <input key={key} aria-label={`${key} ${i + 1}`} type={key === "dateOfBirth" ? "date" : "text"} placeholder={key} value={current.familyMembers[i][key]} onChange={e => { const next = [...current.familyMembers]; next[i] = { ...next[i], [key]: e.target.value }; update("familyMembers", next); }} className="h-9 rounded border px-2 text-sm"/>)}<button aria-label="Remove family member" onClick={() => update("familyMembers", current.familyMembers.filter((_, index) => index !== i))}><X size={17}/></button></div>)}</div></div>}
      {section === "Application Type" && <div className="grid gap-4 md:grid-cols-2">{select("Application type", "applicationType", [["UNANSWERED", "Select"], ["NEW_MAID", "New Maid"], ["ADDITIONAL_MAID", "Additional Maid"], ["REPLACEMENT_MAID", "Replacement Maid"]])}{field("Existing maid name", "existingMaid.name")}{field("Existing maid Work Permit number", "existingMaid.workPermitNumber")}{field("Existing maid FIN", "existingMaid.fin")}</div>}
      {section === "Maid Particulars" && <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{checkbox("Transfer maid", "maid.transfer")}{checkbox("Overseas maid", "maid.overseas")}{field("Work Permit number", "maid.workPermitNumber")}{field("FIN", "maid.fin")}{field("Previous employer", "maid.previousEmployerName")}{field("Placement fee", "maid.placementFee")}{field("Full name", "maid.fullName")}{field("Citizenship", "maid.citizenship")}{field("Province / state", "maid.provinceState")}{field("Passport number", "maid.passportNumber")}{field("Passport expiry", "maid.passportExpiryDate", "date")}{select("Marital status", "maid.maritalStatus", [["", "Select"], ["MARRIED", "Married"], ["SINGLE", "Single"], ["DIVORCED", "Divorced"], ["SEPARATED", "Separated"]])}{select("Visit / pass status", "maid.visitPassStatus", [["", "Select"], ["SOCIAL", "Social"], ["WP HOLDER", "WP Holder"], ["NIS", "NIS"]])}{select("Religion", "maid.religion", [["", "Select"], ["BUDDHIST", "Buddhist"], ["CHRISTIAN", "Christian"], ["MUSLIM", "Muslim"], ["HINDU", "Hindu"], ["OTHER", "Other"]])}{field("Date of birth", "maid.dateOfBirth", "date")}{select("Education", "maid.education", [["", "Select"], ["PRIMARY", "Primary"], ["SEC 4", "Sec 4"], ["COLLEGE", "College"], ["UNIVERSITY", "University"], ["OTHER", "Other"]])}{field("Salary", "maid.salary")}{field("Additional compensation", "maid.additionalCompensation")}{field("Off-day arrangements", "maid.offDayArrangement")}</div>}
      {section === "Declaration" && <div className="space-y-3">{field("Employer name", "declaration.employerName")}{field("Employer identification reference", "declaration.employerId")}<label className="grid gap-1 text-sm text-slate-700">Agency representative<select value={current.agencyRepresentativeName} onChange={e => update("agencyRepresentativeName", e.target.value)} className="h-9 rounded-md border bg-white px-2.5"><option value="">Select authorized representative</option>{(agencyProfile.momPersonnel || []).map(person => <option key={person.registration_number || person.name} value={person.name}>{person.name} · {person.registration_number}</option>)}</select></label>{field("EA registration number", "agencyEaRegistrationNumber")}<label className="grid gap-1 text-sm">Approved declaration wording<textarea value={current.declaration.wording} onChange={e => update("declaration.wording", e.target.value)} rows={4} className="rounded border p-2"/></label>{checkbox("Employer acknowledged FDW employment history", "declaration.acknowledgedEmploymentHistory")}<p className="text-sm text-slate-500">Signature remains blank. Do not reuse an imported or stored signature.</p>{field("Signing date", "declaration.signingDate", "date")}</div>}
      {section === "Additional Questions" && <div className="grid gap-4 md:grid-cols-2">{select("Marriage registered in Singapore with ROM / ROMM?", "additionalQuestions.marriageRegisteredInSingapore", [["UNANSWERED", "Unanswered"], ["YES", "Yes"], ["NO", "No"], ["NOT_APPLICABLE", "Not applicable"]])}{select("Child under 7 in household not vaccinated against measles?", "additionalQuestions.childUnderSevenNotVaccinatedForMeasles", [["UNANSWERED", "Unanswered"], ["YES", "Yes"], ["NO", "No"], ["NOT_APPLICABLE", "Not applicable"]])}</div>}
    </section></div>
    {previewUrl && previewKind === "generated" && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3"><div className="flex h-[92vh] w-full max-w-5xl flex-col rounded-lg bg-white p-3"><div className="flex justify-between pb-2"><strong>Work Permit PDF preview</strong><button onClick={() => { URL.revokeObjectURL(previewUrl); setPreviewUrl(""); setPreviewKind(""); }} aria-label="Close preview"><X/></button></div><iframe title="Work Permit PDF preview" src={previewUrl} className="min-h-0 flex-1"/></div></div>}
  </main>;

  return <main className="mx-auto max-w-7xl space-y-4 p-4 md:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Work Permit Applications</h1><p className="text-sm text-slate-500">{caseAccess ? "One row per case. Open a case to manage its Work Permit draft and 11 supporting forms." : "Create an editable agency draft. Generating a PDF does not submit an application to MOM."}</p></div><button onClick={() => setEditingPdf(true)} className="ml-auto inline-flex items-center gap-2 rounded-md border border-emerald-700 bg-white px-4 py-2 font-semibold text-emerald-800"><FileUp size={18}/>Fillable PDF editor</button><button onClick={createNew} className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-4 py-2 font-semibold text-white"><FilePlus2 size={18}/>Create Application</button></div><div className="flex flex-wrap gap-2 rounded-lg border bg-white p-3"><label className="flex min-w-60 flex-1 items-center gap-2 rounded border px-3"><Search size={16}/><input value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} placeholder="Search reference, employer or maid" className="h-9 flex-1 outline-none"/></label><select className="rounded border px-3" aria-label="Sort cases" value={sort} onChange={e=>{setSort(e.target.value);setPage(1)}}>
    <option value="updated">Recently updated</option><option value="newest">Newest first</option><option value="oldest">Oldest first</option>
    </select><select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded border px-3"><option value="ALL">All statuses</option>{["DRAFT", "READY_FOR_REVIEW", "READY_FOR_SUBMISSION"].map(s => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}</select><label className="inline-flex cursor-pointer items-center gap-2 rounded border px-3"><FileUp size={16}/>Import PDF<input type="file" accept="application/pdf" hidden onChange={e => { void importPdf(e.target.files?.[0]); e.target.value=""; }}/></label></div><div className="overflow-x-auto rounded-lg border bg-white"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-100"><tr>{["Application reference", "Employer", "Maid", "Type", "Date required", caseAccess?"Documents":"Created", "Status", "Updated", "Actions"].map(item => <th className="px-3 py-3 font-semibold" key={item}>{item}</th>)}</tr></thead><tbody>{paged.map(row => <tr key={row.id} className="border-t"><td className="px-3 py-3">{row.application_reference || "—"}</td><td className="px-3 py-3">{row.application_data.employer?.fullName || "—"}</td><td className="px-3 py-3">{row.application_data.maid?.fullName || "—"}</td><td className="px-3 py-3">{row.application_data.applicationType || "—"}</td><td className="px-3 py-3">{row.application_data.dateRequired || "—"}</td><td className="px-3 py-3">{caseAccess ? savedCount(row.application_data)+" / 12 saved" : new Date(row.created_at).toLocaleDateString()}</td><td className="px-3 py-3">{row.status.replace(/_/g, " ")}</td><td className="px-3 py-3">{new Date(row.updated_at).toLocaleDateString()}</td><td className="px-3 py-3"><button className="text-blue-700 underline" onClick={() => caseAccess ? setCaseId(row.id) : openApplication(row)}>{caseAccess?"Open case":"Open"}</button>
    {row.application_data.fillablePdfValues && (
      <button className="ml-3 text-blue-700 underline disabled:opacity-50" disabled={!!downloadingId}
        onClick={() => void downloadFillable(row)}>
        {downloadingId === row.id ? "Preparing..." : "Download WP"}
      </button>
    )}</td></tr>)}{!paged.length && <tr><td colSpan={9} className="px-3 py-12 text-center text-slate-500">No Work Permit applications yet</td></tr>}</tbody></table></div><div className="flex justify-between text-sm"><span>{filtered.length} applications</span><div className="space-x-3"><button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="disabled:opacity-30">Previous</button><span>Page {page} / {Math.max(1, Math.ceil(filtered.length / 12))}</span><button disabled={page >= Math.ceil(filtered.length / 12)} onClick={() => setPage(p => p + 1)} className="disabled:opacity-30">Next</button></div></div><p className="text-xs text-slate-500">Generating a PDF does not submit an application to MOM.</p></main>;
}
