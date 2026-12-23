import { useCallback, useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";
import { FileDown, FilePlus2, FileUp, Printer, Mail, MessageCircle, Save, Search, Eye, AlertTriangle, X } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { getAgencyAdminAuthHeaders, getStoredAgencyAdmin } from "@/lib/agencyAdminAuth";
import { adminPath } from "@/lib/routes";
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

export const makeWorkPermitPdf = (application: WorkPermitApplication, agency: { name?: string; licenceNo?: string; representative?: string; eaRegistration?: string } = {}, options: { sample?: boolean } = {}) => {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const left = 14, right = 196, width = 182;
  let y = 14;
  const line = (label: string, value: string, x = left, w = width) => {
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(8); pdf.text(label, x, y);
    pdf.setFont("helvetica", "normal"); pdf.text(value || "—", x + 43, y, { maxWidth: w - 45 });
  };
  const section = (title: string) => { y += 5; pdf.setFillColor(213, 228, 245); pdf.rect(left, y - 4, width, 6, "F"); pdf.setFont("helvetica", "bold"); pdf.setFontSize(9); pdf.text(title, left + 2, y); y += 5; };
  const check = (value: boolean) => value ? "[X]" : "[ ]";
  const nextPage = () => {
    pdf.addPage(); y = 14;
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(10); pdf.text(agencyName, left, y); y += 6;
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(9); pdf.text("Application for Work Permit (Draft) - continued", left, y); y += 7;
    if (options.sample) { pdf.setFontSize(7); pdf.text("SAMPLE - NOT FOR OFFICIAL USE", right, 14, { align: "right" }); }
  };
  const agencyName = agency.name || "Agency";
  pdf.setFont("helvetica", "bold"); pdf.setFontSize(12); pdf.text(agencyName, left, y); y += 7;
  pdf.setFontSize(14); pdf.text("Application for Work Permit (Draft)", left, y); y += 6;
  if (options.sample) { pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); pdf.text("SAMPLE — NOT FOR OFFICIAL USE", right, 14, { align: "right" }); }
  if (application.sourcePdfStorageRef) { pdf.setFontSize(7); pdf.text("Imported source reviewed by agency staff; confirm values against the retained source PDF.", left, y); y += 5; }
  line("Application reference", application.applicationReference); y += 5; line("Date required FDW", application.dateRequired); y += 2;
  section("Employer particulars");
  const personColumn = (title: string, person: WorkPermitPerson, x: number) => {
    const top = y; pdf.setFont("helvetica", "bold"); pdf.setFontSize(9); pdf.text(title, x, top);
    const items = [["Full name", person.fullName], ["Gender", person.gender], ["NRIC / FIN", person.nricFin], ["Residential status", person.residentialStatus], ["Other pass", person.otherPassType], ["Passport no.", person.passportNumber], ["Passport expiry", person.passportExpiryDate], ["Nationality", person.nationality], ["Address", person.address], ["Date of birth", person.dateOfBirth], ["Home telephone", person.homeTelephone], ["Mobile telephone", person.mobileTelephone], ["Occupation", person.occupation], ["Company", person.company], ["Email", person.email]];
    let py = top + 5;
    for (const [label, value] of items) { pdf.setFontSize(7); pdf.setFont("helvetica", "bold"); pdf.text(label, x, py); pdf.setFont("helvetica", "normal"); pdf.text(value || "—", x + 26, py, { maxWidth: 61 }); py += 5; }
    return py;
  };
  const endA = personColumn("Employer", application.employer, left);
  const endB = personColumn("Spouse", application.spouse, 107); y = Math.max(endA, endB) + 1;
  section("Income and residence");
  line("Income evidence", `${check(application.incomeEvidence.noa)} NOA   ${check(application.incomeEvidence.declaration)} Declaration   ${check(application.incomeEvidence.companyLetter)} Company letter   ${check(application.incomeEvidence.others)} Others`); y += 5;
  line("Employer income / year", `${application.employer.income || "—"} / ${application.employer.incomeYear || "—"}`); y += 5;
  line("Spouse income / year", `${application.spouse.income || "—"} / ${application.spouse.incomeYear || "—"}`); y += 5;
  line("Combined monthly income", application.employer.combinedMonthlyIncome); y += 5;
  line("Residence", `${application.employer.residenceType} ${application.employer.residenceRooms ? `(${application.employer.residenceRooms} rooms)` : ""}`); y += 2;
  section("Family members");
  pdf.setFontSize(7); pdf.setFont("helvetica", "bold"); pdf.text("Name", left, y); pdf.text("Relationship", 85, y); pdf.text("BC / IC / FIN", 120, y); pdf.text("Date of birth", 164, y); y += 4;
  if (application.familyStatement) { pdf.setFont("helvetica", "normal"); pdf.text(application.familyStatement, left, y); y += 5; }
  for (const row of application.familyMembers) { if (y > 275) nextPage(); pdf.setFont("helvetica", "normal"); pdf.text(row.fullName || "—", left, y, { maxWidth: 66 }); pdf.text(row.relationship || "—", 85, y, { maxWidth: 30 }); pdf.text(row.bcIcFin || "—", 120, y, { maxWidth: 39 }); pdf.text(row.dateOfBirth || "—", 164, y, { maxWidth: 32 }); y += 5; }
  if (y > 245) nextPage();
  section("Application type and maid particulars");
  line("Type", `${check(application.applicationType === "NEW_MAID")} New Maid   ${check(application.applicationType === "ADDITIONAL_MAID")} Additional Maid   ${check(application.applicationType === "REPLACEMENT_MAID")} Replacement Maid`); y += 5;
  if (application.applicationType !== "NEW_MAID") { line("Existing maid", `${application.existingMaid.name} / ${application.existingMaid.workPermitNumber} / ${application.existingMaid.fin}`); y += 5; }
  const maidFields = [["Full name", application.maid.fullName], ["Application", `${check(application.maid.transfer)} Transfer   ${check(application.maid.overseas)} Overseas`], ["Work Permit / FIN", `${application.maid.workPermitNumber} / ${application.maid.fin}`], ["Previous employer", application.maid.previousEmployerName], ["Placement fee", application.maid.placementFee], ["Citizenship", application.maid.citizenship], ["Province / state", application.maid.provinceState], ["Passport / expiry", `${application.maid.passportNumber} / ${application.maid.passportExpiryDate}`], ["Marital / visit status", `${application.maid.maritalStatus} / ${application.maid.visitPassStatus}`], ["Religion / education", `${application.maid.religion} / ${application.maid.education}`], ["Date of birth", application.maid.dateOfBirth], ["Salary", application.maid.salary], ["Additional compensation", application.maid.additionalCompensation], ["Off-day arrangements", application.maid.offDayArrangement]];
  for (const [label, value] of maidFields) { if (y > 275) nextPage(); line(label, value); y += 5; }
  if (y > 255) nextPage();
  section("Authorization and declaration");
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); const declarationLines = pdf.splitTextToSize(application.declaration.wording, width); pdf.text(declarationLines, left, y); y += declarationLines.length * 4 + 7;
  line("Employer", `${application.declaration.employerName}${application.declaration.employerId ? ` (${application.declaration.employerId})` : ""}`); y += 10;
  pdf.setDrawColor(70); pdf.line(left, y, 76, y); pdf.line(103, y, 164, y); pdf.line(168, y, right, y); y += 4;
  pdf.setFontSize(7); pdf.text("Employer signature (sign separately)", left, y); pdf.text("Signing date", 103, y); pdf.text("Agency representative / stamp", 168, y);
  if (application.declaration.signingDate) { pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); pdf.text(application.declaration.signingDate, 103, y - 5); }
  y += 10;
  section("Additional questions");
  pdf.setFont("helvetica", "bold"); pdf.setFontSize(8); pdf.text("Marriage registered in Singapore with ROM / ROMM?", left, y, { maxWidth: 145 });
  pdf.setFont("helvetica", "normal"); pdf.text(application.additionalQuestions.marriageRegisteredInSingapore, right, y, { align: "right" }); y += 6;
  pdf.setFont("helvetica", "bold"); pdf.text("Child under 7 in household not vaccinated against measles?", left, y, { maxWidth: 145 });
  pdf.setFont("helvetica", "normal"); pdf.text(application.additionalQuestions.childUnderSevenNotVaccinatedForMeasles, right, y, { align: "right" }); y += 8;
  pdf.setFontSize(7); pdf.text(`EA licence ${agency.licenceNo || "—"} | representative ${agency.representative || "—"} | EA registration ${agency.eaRegistration || "—"}`, left, y, { maxWidth: width }); y += 4;
  pdf.text("Generated as an agency draft; not submitted to MOM. Agency stamp/signature is not generated.", left, y, { maxWidth: width });
  return pdf;
};

export default function WorkPermitApplicationsPage() {
  const [rows, setRows] = useState<ApiRow[]>([]);
  const [current, setCurrent] = useState<WorkPermitApplication | null>(null);
  const [recordId, setRecordId] = useState("");
  const [employers, setEmployers] = useState<EmployerRecord[]>([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<string[]>([]);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [section, setSection] = useState("Application Details");
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewKind, setPreviewKind] = useState<"source" | "generated" | "">("");
  const [agencyProfile, setAgencyProfile] = useState<{ companyProfile?: { company_name?: string; license_no?: string; contact_person?: string }; momPersonnel?: Array<{ name?: string; registration_number?: string }> }>({});
  const storedAdmin = getStoredAgencyAdmin();
  const admin = { agencyId: storedAdmin?.agencyId, agencyName: storedAdmin?.agencyName || "Agency" };
  const refresh = useCallback(async () => {
    try { const result = await api<{ applications: ApiRow[] }>("/api/work-permit-applications"); setRows(result.applications); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not load applications"); }
  }, []);
  useEffect(() => { void refresh(); void api<{ employers: EmployerRecord[] }>("/api/employers/list?page=1&pageSize=100").then(r => setEmployers(r.employers || [])).catch(() => {}); void api<typeof agencyProfile>("/api/company").then(setAgencyProfile).catch(() => {}); }, [refresh]);
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  const filtered = useMemo(() => rows.filter(row => (statusFilter === "ALL" || row.status === statusFilter) && `${row.application_reference} ${row.application_data.employer?.fullName || ""} ${row.application_data.maid?.fullName || ""}`.toLowerCase().includes(query.toLowerCase())), [rows, query, statusFilter]);
  const paged = filtered.slice((page - 1) * 12, page * 12);
  const createNew = () => { const blank = { ...blankWorkPermitApplication(Number(admin.agencyId || 1)), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as WorkPermitApplication; setCurrent(blank); setRecordId(""); setSourceFile(null); setReview([]); setSection("Application Details"); };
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
  const importPdf = async (file?: File) => {
    if (!file || file.type !== "application/pdf" || file.size > 10 * 1024 * 1024) { toast.error("Choose a PDF under 10 MB"); return; }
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

  if (current) return <main className="mx-auto max-w-7xl space-y-4 p-4 md:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><button onClick={() => { setCurrent(null); setReview([]); }} className="mb-2 text-sm text-blue-700">← Work Permit Applications</button><h1 className="text-2xl font-bold text-slate-900">{recordId ? "Edit Work Permit application" : "New Work Permit application"}</h1><p className="text-sm text-slate-500">Review all imported or autofilled information. PDF generation does not submit to MOM.</p></div><div className="flex flex-wrap gap-2"><label className="inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm"><FileUp size={16}/>Import PDF<input type="file" accept="application/pdf" hidden onChange={e => { void importPdf(e.target.files?.[0]); e.target.value = ""; }}/></label><button onClick={previewPdf} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><Eye size={16}/>Preview PDF</button><button onClick={() => void downloadPdf()} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><FileDown size={16}/>Generate & Download</button>{recordId && <><button onClick={() => void downloadStoredPdf("source")} className="rounded-md border px-3 py-2 text-sm">Download source PDF</button><button onClick={() => void downloadStoredPdf("generated")} className="rounded-md border px-3 py-2 text-sm">Download saved PDF</button></>}<button onClick={printPdf} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><Printer size={16}/>Print</button><button onClick={shareEmail} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><Mail size={16}/>Email draft</button><button onClick={shareWhatsApp} className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm"><MessageCircle size={16}/>WhatsApp</button><button disabled={busy} onClick={() => void save()} className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"><Save size={16}/>{busy ? "Saving…" : "Save Draft"}</button></div></div>
    {!!review.length && <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm"><div className="flex items-center gap-2 font-semibold"><AlertTriangle size={17}/>Import review required</div><ul className="ml-5 list-disc">{review.map((item, i) => <li key={i}>{item}</li>)}</ul>{sourceFile && <p className="mt-1">Source: {sourceFile.name}. Imported signatures are never reused.</p>}</div>}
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

  return <main className="mx-auto max-w-7xl space-y-4 p-4 md:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Work Permit Applications</h1><p className="text-sm text-slate-500">Create an editable agency draft. Generating a PDF does not submit an application to MOM.</p></div><button onClick={createNew} className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-4 py-2 font-semibold text-white"><FilePlus2 size={18}/>Create Application</button></div><div className="flex flex-wrap gap-2 rounded-lg border bg-white p-3"><label className="flex min-w-60 flex-1 items-center gap-2 rounded border px-3"><Search size={16}/><input value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} placeholder="Search reference, employer or maid" className="h-9 flex-1 outline-none"/></label><select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded border px-3"><option value="ALL">All statuses</option>{["DRAFT", "READY_FOR_REVIEW", "READY_FOR_SUBMISSION"].map(s => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}</select><label className="inline-flex cursor-pointer items-center gap-2 rounded border px-3"><FileUp size={16}/>Import PDF<input type="file" accept="application/pdf" hidden onChange={e => { createNew(); void importPdf(e.target.files?.[0]); }}/></label></div><div className="overflow-x-auto rounded-lg border bg-white"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-100"><tr>{["Application reference", "Employer", "Maid", "Type", "Date required", "Created", "Status", "Updated", "Actions"].map(item => <th className="px-3 py-3 font-semibold" key={item}>{item}</th>)}</tr></thead><tbody>{paged.map(row => <tr key={row.id} className="border-t"><td className="px-3 py-3">{row.application_reference || "—"}</td><td className="px-3 py-3">{row.application_data.employer?.fullName || "—"}</td><td className="px-3 py-3">{row.application_data.maid?.fullName || "—"}</td><td className="px-3 py-3">{row.application_data.applicationType || "—"}</td><td className="px-3 py-3">{row.application_data.dateRequired || "—"}</td><td className="px-3 py-3">{new Date(row.created_at).toLocaleDateString()}</td><td className="px-3 py-3">{row.status.replace(/_/g, " ")}</td><td className="px-3 py-3">{new Date(row.updated_at).toLocaleDateString()}</td><td className="px-3 py-3"><button className="text-blue-700 underline" onClick={() => { setRecordId(row.id); setCurrent(row.application_data); setReview([]); }}>{"Open"}</button></td></tr>)}{!paged.length && <tr><td colSpan={9} className="px-3 py-12 text-center text-slate-500">No Work Permit applications yet</td></tr>}</tbody></table></div><div className="flex justify-between text-sm"><span>{filtered.length} applications</span><div className="space-x-3"><button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="disabled:opacity-30">Previous</button><span>Page {page} / {Math.max(1, Math.ceil(filtered.length / 12))}</span><button disabled={page >= Math.ceil(filtered.length / 12)} onClick={() => setPage(p => p + 1)} className="disabled:opacity-30">Next</button></div></div><p className="text-xs text-slate-500">PDF generation is currently a local download. Print and manual share actions appear after a PDF is generated.</p></main>;
}
