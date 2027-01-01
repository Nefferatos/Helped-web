import type {ContractDelta} from "@/lib/contractPdfChanges";
import {useCaseLibrary} from "./useCaseLibrary";
import {caseLibrary,categoryOrder} from "@/lib/caseLibrary";
import {PRICE_PLAN_FEE_KEYS} from "@/lib/pricePlans";
import { sheetTitle, sheets } from "@/lib/agencySheets";
import AgencyTemplateLibrary from "./AgencyTemplateLibrary";
import {fillableId,isManualRevision,revisionName} from "@/lib/contractFillable";
import {titles as formTitles} from "@/lib/contractPack";
import {emptyAutomation,initialPlan,synchronizeDrafts,type Automation,type DraftPlan} from "@/lib/contractAutomation";
import type {SigningRow} from "./CaseSigning";
import ContractDraftManager from "./ContractDraftManager";
import { refreshedWorkerFields, workerContractFields, caseInputs, type Binding } from "../../../shared/contract-bindings";
import EmployerPicker from "./EmployerPicker";
import CaseSigning from "./CaseSigning";
import { amountReviewMessage, canFillAmount, moneyLabels } from "@/lib/contractAmounts";
import { lazy, Suspense, useEffect, useMemo, useState, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PhoneNumberInput } from "@/components/ui/phone-input";
import { toast } from "@/components/ui/sonner";
import {
  Eye, Download, Upload, Search, X, Check, Plus, User, Loader2,
  ArrowUp, FileText, FileCheck2, Printer, ChevronRight, ChevronLeft,
  Save, Users, Building2, Home, FilePlus2, AlertCircle, Wand2, Lock, RefreshCw,
} from "lucide-react";
import { downloadEmployerDocuments, downloadMergedEmployerPdf, openEmployerDocument, printEmployerDocument, printMergedEmployerPdf } from "@/lib/employerPdf";
import type { ReviewSelection } from "./ContractPackReview";
import { contractFromPermit, uploadPermitForms, wpCategory, reviewCategories, reviewCategory, type ContractWorkspace } from "@/lib/contractPermit";
import { getStoredAgencyAdmin, getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import { findMatchingPricePlan, inferMaidType, loadPricePlans, type PricePlan } from "@/lib/pricePlans";
import { adminPath } from "@/lib/routes";
import { getExperienceBucket } from "@/lib/maids";
import { ContractDraftAutofill } from "@/components/ContractDraftAutofill";
import { extractLabeledContractPdf } from "@/pages/PdfAutofill";

/* ─── types ─── */
type UploadedFile = { name: string; url: string; category: string };
type EmployerContractRecord = {
  maid?: Record<string, unknown>;
  agency?: Record<string, unknown>;
  employer?: Record<string, unknown>;
  spouse?: Record<string, unknown>;
  familyMembers?: Array<Record<string, unknown>>;
  notificationDate?: Record<string, unknown>;
  documents?: Array<{ category?: string; fileUrl?: string; fileName?: string }>;
};
// Keep named-case saves available while the incomplete-draft RPC migration is pending.
const requireEmployerName = import.meta.env.VITE_REQUIRE_CONTRACT_EMPLOYER === "true";
const resetPartyTerms = {
  pricePlanId:"",priceNote:"",priceComments:"",poeaFee:"",arrivalDate:"",deploymentDate:"",
  wpApplicationId: "", wpReference: "", invoiceNumber: "", serviceFee: "", deposit: "",
  sipFee: "", medicalFee: "", transportFee: "", documentFee: "", placementFee: "",
  insuranceFee: "", handlingInHospitalFee: "", extensionFee: "", discountedFee: "", balanceFee: "",
  dateOfEmploymentDay: "", dateOfEmploymentMonth: "", dateOfEmploymentYear: "", dateOfEmployment: "",
};

type MaidSearchResult = {
  whatsappNumber?: string;
  contactNumber?: string;
  phone?: string;
  id?: string | number;
  referenceCode?: string;
  name?: string;
  fullName?: string;
  nationality?: string;
  employmentHistory?: unknown;
  agencyContact?: unknown;
  introduction?: unknown;
  skillsPreferences?: unknown;
  fdw?: Record<string, unknown>;
  photoDataUrl?: string;
  photoDataUrls?: string[];
  /* NEW: populated by the API when the maid is already assigned */
  assignedEmployerRefCode?: string | null;
  assignedEmployerName?: string | null;
  isAssigned?: boolean;
};
type EmploymentContractPageMode = "create" | "edit" | "view";

/* ─── constants ─── */
const PermitForms = lazy(()=>import("@/pages/WorkPermitApplicationsPage"));
const ContractFillableEditor = lazy(()=>import("./ContractFillableEditor"));
const ContractPackReview = lazy(()=>import("./ContractPackReview"));
const DOCUMENT_SECTIONS = [
  { title: "Maid Biodata Form", forms: ["Maid Biodata.pdf"] },
  { title: "Official Receipt", forms: ["Official Receipt.pdf"] },
  { title: "Standard Contract Between Employer & Employment Agency", forms: ["Service Contract Between Employer and Agency - Form 1.pdf", "Service Contract Between Employer and Agency - Form 2.pdf"] },
  { title: "Form A", forms: ["Form A.pdf"] },
  { title: "Form B", forms: ["Form B.pdf"] },
  { title: "Salary Schedule Form", forms: ["Salary Form.pdf"] },
  { title: "Prescribed Authorisation Form for Employment Agency (EA) for Foreign Domestic Worker", forms: ["Authorisation for EA for FDW.pdf"] },
  { title: "Employer Income Tax Declaration", forms: ["Employer Income Tax Declaration.pdf"] },
  { title: "Insurance Form", forms: ["Sompo 141 Insurance.pdf", "Sompo 201 Insurance.pdf", "Logix Domestic Maid Proposal Form.pdf", "Liberty Insurance Form.pdf", "Vantage Maid Proposal Form.pdf", "China Taiping MaidSure Insurance Proposal Form.pdf", "Liberty Maid Insurance.pdf", "HL_Maid Protect.pdf"] },
  { title: "Government Bond Form", forms: ["Bond.pdf"] },
  { title: "Standard Contract Between Maid and Employer", forms: ["Service Contract Between Maid and Employer.pdf"] },
  { title: "Rest Day Agreement Form Between Maid and Employer", forms: ["Rest Day Agreement Form Between Maid and Employer.pdf"] },
  { title: "Application for Internship", forms: ["Application for Internship - GIP.pdf"] },
  { title: "Consent to Transfer Domestic Worker", forms: ["Consent To Transfer Domestic Worker.pdf"] },
  { title: "Handing Taking Over Checklist", forms: ["Handing Taking Over Checklist.pdf"] },
  { title: "Work Permit Renewal Application Form", forms: ["Work Permit Renewal Application Form.pdf"] },
  { title: "Application for Interbank GIRO", forms: ["Application for Interbank GIRO.pdf"] },
  { title: "Form 12B", forms: ["Form 12B.pdf"] },
  { title: "Form S10", forms: ["Form S10.pdf"] },
  { title: "Safety Agreement Form Between Maid and Employer", forms: ["Safety Agreement Form Between Maid and Employer - Tagalog.pdf", "Safety Agreement Form Between Maid and Employer - Indonesian.pdf", "Safety Agreement Form Between Maid and Employer - Burmese.pdf", "Safety Agreement Form Between Maid and Employer - Tamil.pdf"] },
  { title: "Existing Employer's Authorisation Form", forms: ["Existing Employer Authorisation for EA for FDW.pdf"] },
];
const reviewOnlySections = Object.values(reviewCategories)
  .filter(title => !DOCUMENT_SECTIONS.some(section => section.title === title))
  .map(title => ({title}));
const GENERATED_FORMS = DOCUMENT_SECTIONS.map((section) => ({ category: section.title }));
const CATEGORY_NAMES = GENERATED_FORMS.map((f) => f.category);
const NATIONALITY_OPTIONS = ["Singaporean","Singapore","Indian","Filipino","Indonesian","Myanmar","Sri Lankan","Bangladeshi","Malaysian","Chinese"];
const INCOME_OPTIONS = ["$1,000 - $1,499","$1,500 - $1,999","$2,000 - $2,499","$2,500 - $2,999","$3,000 - $3,499","$3,500 - $3,999","$4,000 - $4,499","$4,500 - $4,999","$5,000 - $5,499","$5,500 - $5,999","$6,000 and above"];
const MONTHS = ["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"];

/* ─── helpers ─── */
const toText = (v: unknown) => String(v ?? "").trim();
const getPrimaryPhoto = (maid: Record<string, unknown>) => {
  const arr = Array.isArray(maid.photoDataUrls)
    ? maid.photoDataUrls.filter((v): v is string => typeof v === "string" && v.trim().length > 0) : [];
  return arr[0] || toText(maid.photoDataUrl);
};
const todayIsoDate = () => new Date().toISOString().slice(0, 10);
const getMaidExperienceLabel = (maid: MaidSearchResult) => getExperienceBucket(maid as unknown as import("@/lib/maids").MaidProfile);
const parseNotificationOfAssessment = (value: string) => {
  const parts = value.trim().split(/\s+/);
  if (parts.length < 2) return { month: "", year: "" };
  return { month: parts[0].toUpperCase(), year: parts[1] };
};
const normalizeEmploymentDateParts = (value: string) => {
  const iso = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return { day: iso[3], month: iso[2], year: iso[1] };
  const match = value.trim().match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (match) return { day: match[1], month: match[2], year: match[3] };
  if (/^\d{4}$/.test(value.trim())) return { day: "", month: "", year: value.trim() };
  return { day: "", month: "", year: "" };
};
const fileIdentity = (file: UploadedFile) => `${file.category}::${file.name}::${file.url}`;
const mergeUploadedFiles = (current: UploadedFile[], incoming: UploadedFile[]) => {
  const merged = [...current];
  const seen = new Set(current.map(fileIdentity));
  for (const file of incoming) {
    const key = fileIdentity(file);
    if (!seen.has(key)) { seen.add(key); merged.push(file); }
  }
  return merged;
};
const readUploadedFileResponse = (
  data: {
    error?: string;
    fileUrl?: string;
    fileName?: string;
    category?: string;
    files?: Array<{ url?: string; name?: string; category?: string }>;
  },
  fallbackCategory: string,
) => {
  const firstFile = Array.isArray(data.files) ? data.files[0] : undefined;
  return {
    error: data.error,
    fileUrl: data.fileUrl || firstFile?.url || "",
    fileName: data.fileName || firstFile?.name || "",
    category: data.category || firstFile?.category || fallbackCategory,
  };
};
const appendEmployerUploadFile = (formData: FormData, file: File) => {
  const isXlsx = file.name.toLowerCase().endsWith(".xlsx");
  const xlsxMime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  const uploadFile = isXlsx && file.type !== xlsxMime
    ? new File([file], file.name, { type: xlsxMime })
    : file;
  formData.append("file", uploadFile, file.name);
};

/**
 * Determine if a maid result is already assigned to a DIFFERENT employer.
 * - If editing an existing contract (currentRefCode), the maid already assigned
 *   to that same contract is still selectable.
 * - Any maid whose `isAssigned` flag is true and belongs to a different contract
 *   is blocked.
 */
const isMaidAlreadyAssigned = (
  result: MaidSearchResult,
  currentRefCode: string | undefined
): boolean => {
  if (!result.isAssigned) return false;
  // Allow re-selection if the maid is already on this exact contract
  if (
    currentRefCode &&
    result.assignedEmployerRefCode &&
    result.assignedEmployerRefCode === currentRefCode
  ) {
    return false;
  }
  return true;
};

/* ─── shared styles ─── */
const inp = "h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-[13px] text-gray-900 font-medium outline-none transition-all placeholder:text-gray-800 placeholder:font-medium focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100";
const selTrigger = "h-10 rounded-lg border border-gray-200 bg-gray-50 px-3 text-[13px] text-gray-900 font-medium focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100";
const phoneInp = "h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-[13px] text-gray-900 font-medium transition-all focus-within:bg-white [--phone-input-focus-border:#34d399] [--phone-input-focus-ring:rgba(209,250,229,0.9)]";

/* ─── Two-column field layout ─── */
function Field2({ label, required, hint, children, half }: {
  label: React.ReactNode; required?: boolean; hint?: string; children: React.ReactNode; half?: boolean;
}) {
  return (
    <div className={`flex flex-col gap-1 ${half ? "" : ""}`}>
      <label className="text-[12px] font-bold text-gray-900 uppercase tracking-wide">
        {label}{required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      <div>
        {children}
        {hint && <p className="mt-0.5 text-[11px] text-gray-400">{hint}</p>}
      </div>
    </div>
  );
}

/* ─── Section panel ─── */
function Panel({ title, icon, color = "emerald", children, action }: {
  title: string; icon: React.ReactNode; color?: string; children: React.ReactNode; action?: React.ReactNode;
}) {
  const colors: Record<string, string> = {
    emerald: "from-emerald-600 to-teal-600",
    sky: "from-sky-600 to-blue-600",
    violet: "from-violet-600 to-purple-600",
    amber: "from-amber-500 to-orange-500",
    slate: "from-slate-600 to-gray-700",
  };
  return (
    <div className="rounded-xl border border-gray-200 shadow-sm overflow-hidden bg-white">
      <div className={`bg-gradient-to-r ${colors[color] || colors.emerald} px-4 py-2.5 flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/20">{icon}</div>
          <h3 className="text-[14px] font-bold text-white">{title}</h3>
        </div>
        {action && <div>{action}</div>}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

/* ─── RadioGroup ─── */
function RadioGroup({ name, options, value, onChange, accent = "emerald" }: {
  name: string; options: string[]; value: string; onChange: (v: string) => void; accent?: string;
}) {
  const accentMap: Record<string, string> = {
    emerald: "border-emerald-400 bg-emerald-50 text-emerald-800",
    violet: "border-violet-400 bg-violet-50 text-violet-800",
    amber: "border-amber-400 bg-amber-50 text-amber-800",
  };
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => (
        <label key={opt} className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition-all ${value === opt ? accentMap[accent] || accentMap.emerald : "border-gray-200 text-gray-600 hover:border-gray-300 bg-gray-50"}`}>
          <input type="radio" name={name} checked={value === opt} onChange={() => onChange(opt)} className="sr-only" />
          {value === opt && <Check className="h-3 w-3" />}
          {opt}
        </label>
      ))}
    </div>
  );
}

/* ─── DatePicker ─── */
function DatePicker({ day, month, year, onDay, onMonth, onYear }: {
  day: string; month: string; year: string;
  onDay: (v: string) => void; onMonth: (v: string) => void; onYear: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Select value={day || undefined} onValueChange={onDay}>
        <SelectTrigger className={`${selTrigger} w-[68px]`}><SelectValue placeholder="DD" /></SelectTrigger>
        <SelectContent>{Array.from({ length: 31 }, (_, i) => <SelectItem key={i} value={String(i + 1).padStart(2, "0")}>{String(i + 1).padStart(2, "0")}</SelectItem>)}</SelectContent>
      </Select>
      <Select value={month || undefined} onValueChange={onMonth}>
        <SelectTrigger className={`${selTrigger} w-[68px]`}><SelectValue placeholder="MM" /></SelectTrigger>
        <SelectContent>{Array.from({ length: 12 }, (_, i) => <SelectItem key={i} value={String(i + 1).padStart(2, "0")}>{String(i + 1).padStart(2, "0")}</SelectItem>)}</SelectContent>
      </Select>
      <Select value={year || undefined} onValueChange={onYear}>
        <SelectTrigger className={`${selTrigger} w-[88px]`}><SelectValue placeholder="YYYY" /></SelectTrigger>
        <SelectContent>{Array.from({ length: 120 }, (_, i) => <SelectItem key={i} value={String(1910 + i)}>{1910 + i}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}

/* ─── CategoryFileUpload ─── */
const CategoryFileUpload = ({
  category,
  refCode,
  uploads,
  onUpload,
  isSelected,
  onToggleSelection,
  readOnly = false,protectedUrls,editFillable,compact = false,links,
}: {
  compact?: boolean;
  links?: React.ReactNode;
  editFillable?:(file:UploadedFile)=>void;
  protectedUrls?:Set<string|undefined>; category: string; refCode: string; uploads: UploadedFile[];
  onUpload: (updater: (files: UploadedFile[]) => UploadedFile[]) => void;
  isSelected: (file: UploadedFile) => boolean; onToggleSelection: (file: UploadedFile) => void;
  readOnly?: boolean;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setIsUploading(true);
    try {
      const uploaded: UploadedFile[] = [];
      for (const file of files) {
        const fd = new FormData();
        appendEmployerUploadFile(fd, file); fd.append("category", category); fd.append("refCode", refCode);
        const res = await fetch("/api/employer-files", { method: "POST", headers: getAgencyAdminAuthHeaders(), body: fd });
        const data = readUploadedFileResponse(
          (await res.json().catch(() => ({}))) as {
            error?: string;
            fileUrl?: string;
            fileName?: string;
            category?: string;
            files?: Array<{ url?: string; name?: string; category?: string }>;
          },
          category,
        );
        if (!res.ok || !data.fileUrl || !data.fileName) throw new Error(data.error || `Failed to upload ${file.name}`);
        uploaded.push({ name: data.fileName, url: data.fileUrl, category: data.category });
      }
      onUpload((current) => mergeUploadedFiles(current, uploaded));
      toast.success(`${uploaded.length} file${uploaded.length === 1 ? "" : "s"} uploaded`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload file");
    } finally { setIsUploading(false); e.target.value = ""; }
  };

  const removeUpload = (idx: number) => onUpload((current) => current.filter((_, i) => i !== idx));
  const hasUploads = uploads.length > 0;
  const [downloadError, setDownloadError] = useState("");
  const downloadSavedPdf = async (file: UploadedFile) => {
    setDownloadError("");
    try {
      await openEmployerDocument(file, true);
    } catch (error) {
      setDownloadError(error instanceof Error && error.message.startsWith("The stored")
        ? error.message : "Download failed. Check your sign-in and connection, then retry.");
    }
  };

  return (
    <div className="border-b border-slate-100 last:border-b-0">
      <div className={compact ? "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2" : "flex min-h-[72px] max-sm:flex-wrap items-center gap-3 px-4 py-2 sm:px-8"}>
        {compact && (
          <h4 className="text-[14px] font-semibold text-blue-950">{category}</h4>
        )}
        {links}
        {downloadError && <p role="alert" className="col-span-full text-sm text-red-700">{downloadError}</p>}
        {!compact && !hasUploads && (
          <span className="h-10 w-10 shrink-0 rounded border border-slate-300 bg-white shadow-sm" aria-hidden="true" />
        )}
        {!compact && !hasUploads && <Printer className="h-9 w-9 shrink-0 text-emerald-600 stroke-[1.35]" aria-hidden="true" />}
        {uploads.length > 0 && (
          <div className={compact ? "col-span-full mt-1 flex min-w-0 flex-col gap-1" : "flex min-w-0 flex-1 max-sm:basis-full flex-col gap-1"}>
            {uploads.map((u, i) => (
              <div key={i} className={compact ? "flex w-full min-w-0 flex-wrap items-center gap-2 rounded-md bg-slate-50 px-2 py-1.5" : "flex min-h-12 w-full min-w-0 flex-wrap items-center gap-2 rounded border border-blue-100 bg-blue-50/40 px-2.5 py-2"}>
                <input
                  type="checkbox"
                  checked={isSelected(u)}
                  onChange={() => onToggleSelection(u)}
                  aria-label={`Select ${u.name} for document actions`}
                  className={(compact ? "h-4 w-4" : "h-7 w-7")+" shrink-0 cursor-pointer rounded border border-slate-300 bg-white accent-blue-600"}
                />
                <Printer className="h-6 w-6 shrink-0 text-emerald-600 stroke-[1.35]" aria-hidden="true" />
                {!compact && <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />}
                <button type="button" onClick={() => void openEmployerDocument(u, !/\.pdf$/i.test(u.name)).catch((error) => toast.error(error instanceof Error ? error.message : "Failed to open file"))} className={compact ? "min-w-0 flex-[1_1_14rem] break-all text-left text-[14px] leading-5 text-slate-700 hover:underline" : "min-w-0 flex-1 break-words text-left text-[14px] leading-5 font-semibold text-black hover:underline"}>{u.name}</button>
                <button type="button" onClick={() => void openEmployerDocument(u, !/\.pdf$/i.test(u.name)).catch((error) => toast.error(error instanceof Error ? error.message : "Failed to open file"))} className="inline-flex shrink-0 items-center gap-1 rounded border border-sky-200 bg-white px-2 py-1 text-[12px] font-semibold text-gray-900 hover:bg-sky-50">
                  {/\.pdf$/i.test(u.name) ? <><Eye className="h-3.5 w-3.5" />View</> : <><Download className="h-3.5 w-3.5" />Download</>}
                </button>
                {editFillable && !!fillableId(u) && <button type="button" onClick={()=>editFillable(u)}
                  className="inline-flex min-h-8 shrink-0 items-center rounded border border-teal-200 bg-white px-2 py-1 text-[12px] font-semibold text-teal-800 hover:bg-teal-50">Edit Fillable</button>}
                {/\.pdf$/i.test(u.name) && <button type="button" onClick={() => void downloadSavedPdf(u)} className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[12px] font-semibold text-slate-700"><Download className="h-3.5 w-3.5" />Download</button>}
                {/\.pdf$/i.test(u.name) && <button type="button" onClick={() => void printEmployerDocument(u).catch((error) => toast.error(error instanceof Error ? error.message : "Failed to print file"))} className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[12px] font-semibold text-slate-700"><Printer className="h-3.5 w-3.5" />Print</button>}
                {!readOnly && !protectedUrls?.has(u.url) && (
                  <button type="button" aria-label={"Remove "+u.name} onClick={() => removeUpload(i)} className="shrink-0 text-gray-300 hover:text-red-400">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        {!readOnly && (
          <button type="button" onClick={() => inputRef.current?.click()} disabled={isUploading}
            aria-label={(compact && hasUploads ? "Add file to " : "Upload to ")+category} className={compact ? "col-start-2 row-start-1 inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-[13px] font-semibold text-blue-800 hover:bg-blue-50 disabled:opacity-50" : "ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 transition-colors"}>
            {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {hasUploads ? (compact ? "Add file" : "Upload / Replace") : "Upload"}
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept=".pdf,application/pdf,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" multiple className="hidden" onChange={handleFileChange} />
    </div>
  );
};

type ContractSigningDetails = {
  request: { id: string; status: string; created_at?: string };
  documents: Array<{ id: string; source_name: string; status: string }>;
  signers: Array<{ signer_role: string; signer_name: string; status: string }>;
};

const ContractSigningStatus = ({ refCode }: { refCode: string }) => {
  const [details, setDetails] = useState<ContractSigningDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState<{ name: string; url: string } | null>(null);

  const refresh = useCallback(async () => {
    setChecking(true);
    setError("");
    try {
      const listResponse = await fetch(`/api/employer-signing-requests?contractRefCode=${encodeURIComponent(refCode)}`, { headers: getAgencyAdminAuthHeaders(), cache: "no-store" });
      const listBody = await listResponse.json().catch(() => ({})) as { requests?: Array<{ id: string }>; error?: string };
      if (!listResponse.ok) throw new Error(listBody.error || "Could not load e-sign status.");
      const latest = listBody.requests?.[0];
      if (!latest) { setDetails(null); return; }
      const detailResponse = await fetch(`/api/employer-signing-requests/${encodeURIComponent(latest.id)}`, { headers: getAgencyAdminAuthHeaders(), cache: "no-store" });
      const detailBody = await detailResponse.json().catch(() => ({})) as ContractSigningDetails & { error?: string };
      if (!detailResponse.ok || !detailBody.request) throw new Error(detailBody.error || "Could not load the latest e-sign request.");
      setDetails(detailBody);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load e-sign status.");
    } finally {
      setLoading(false);
      setChecking(false);
    }
  }, [refCode]);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (!details || ["COMPLETED", "REVOKED", "EXPIRED"].includes(details.request.status)) return;
    const timer = window.setInterval(() => void refresh(), 30_000);
    return () => window.clearInterval(timer);
  }, [details, refresh]);

  useEffect(() => () => { if (viewing?.url) URL.revokeObjectURL(viewing.url); }, [viewing?.url]);

  const viewSigned = async (documentId: string, name: string) => {
    if (!details) return;
    try {
      const response = await fetch(`/api/employer-signing-requests/${encodeURIComponent(details.request.id)}/download/${encodeURIComponent(documentId)}`, { headers: getAgencyAdminAuthHeaders() });
      if (!response.ok) {
        const body = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(body.error || "The signed PDF is not available yet.");
      }
      const url = URL.createObjectURL(await response.blob());
      setViewing({ name, url });
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not open the signed PDF."); }
  };

  const downloadSigned = async (documentId: string, name: string) => {
    if (!details) return;
    try {
      const response = await fetch(`/api/employer-signing-requests/${encodeURIComponent(details.request.id)}/download/${encodeURIComponent(documentId)}`, { headers: getAgencyAdminAuthHeaders() });
      if (!response.ok) {
        const body = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(body.error || "The signed PDF is not available yet.");
      }
      const href = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = href;
      link.download = `signed-${name}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not download the signed PDF."); }
  };

  const revokeRequest = async () => {
    if (!details || ["COMPLETED", "REVOKED", "EXPIRED"].includes(details.request.status)) return;
    if (!window.confirm("Revoke this partial signing request? Unsigned links will stop working. Completed signatures will remain recorded.")) return;
    try {
      const response = await fetch(`/api/employer-signing-requests/${encodeURIComponent(details.request.id)}/revoke`, {
        method: "POST",
        headers: getAgencyAdminAuthHeaders(),
      });
      const body = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(body.error || "Could not revoke this signing request.");
      toast.success("The partial signing request was revoked. You can send the selected documents again.");
      await refresh();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not revoke this signing request.");
    }
  };

  if (loading) return <div className="my-4 flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-900"><Loader2 className="h-4 w-4 animate-spin" /> Loading e-sign status…</div>;
  if (!details && !error) return null;
  return <>
  <section className="my-4 space-y-3 rounded-xl border border-violet-200 bg-violet-50 p-4" aria-label="Electronic signature status">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="font-bold text-violet-950">E-sign request {details?.request.status ?? "status unavailable"}</h3>{details && <p className="mt-0.5 text-xs text-violet-800">Request {details.request.id}</p>}</div>
      <div className="flex gap-2"><button type="button" disabled={checking} onClick={() => void refresh()} className="inline-flex items-center gap-1.5 rounded-md border border-violet-300 bg-white px-3 py-2 text-xs font-semibold text-violet-950 disabled:opacity-50"><RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} /> Refresh status</button>{details && !["COMPLETED", "REVOKED", "EXPIRED"].includes(details.request.status) && <button type="button" onClick={() => void revokeRequest()} className="rounded-md border border-rose-300 bg-white px-3 py-2 text-xs font-semibold text-rose-800">Revoke partial request</button>}</div>
    </div>
    {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
    {details && <>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-violet-950">{details.signers.map((signer, index) => <span key={`${signer.signer_role}-${index}`}>{signer.signer_role} · {signer.status}</span>)}</div>
      <div className="grid gap-2">{details.documents.map((document) => <div key={document.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-violet-200 bg-white p-3"><span className="text-sm font-semibold text-slate-900">{document.source_name} · {document.status}</span>{document.status === "COMPLETED" && <div className="flex flex-wrap gap-2"><button type="button" onClick={() => void viewSigned(document.id, document.source_name)} className="inline-flex items-center gap-1.5 rounded-md border border-violet-300 bg-white px-3 py-1.5 text-xs font-bold text-violet-900"><Eye className="h-3.5 w-3.5" /> View signed PDF</button><button type="button" onClick={() => void downloadSigned(document.id, document.source_name)} className="inline-flex items-center gap-1.5 rounded-md bg-violet-800 px-3 py-1.5 text-xs font-bold text-white"><Download className="h-3.5 w-3.5" /> Download signed PDF</button></div>}</div>)}</div>
      <p className="text-[11px] text-violet-800">Status refreshes automatically while signing is in progress.</p>
    </>}
  </section>
  {viewing && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/70 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={`Viewing signed PDF: ${viewing.name}`}>
    <div className="flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3"><h2 className="min-w-0 truncate text-sm font-bold text-slate-950">Signed PDF · {viewing.name}</h2><button type="button" onClick={() => setViewing(null)} className="rounded-md border px-3 py-1.5 text-sm font-semibold text-slate-700">Close</button></div>
      <iframe title={`Signed PDF: ${viewing.name}`} src={viewing.url} className="min-h-0 flex-1 bg-slate-100" />
    </div>
  </div>}
  </>;
};

/* ─── BulkUploadModal ─── */
type BulkPendingFile = { id: string; file: File; category: string; status: "pending" | "uploading" | "done" | "error"; errorMsg?: string; parsing?: boolean; imported?: boolean };

const BulkUploadModal = ({ open, onClose, refCode, onUploadComplete, onImportDraft }: {
  open: boolean; onClose: () => void; refCode: string; onUploadComplete: (by: Record<string, UploadedFile[]>) => void;
  onImportDraft: (data: Record<string, unknown>) => void;
}) => {
  const [pendingFiles, setPendingFiles] = useState<BulkPendingFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const handleClose = useCallback(() => { if (isUploading) return; setPendingFiles([]); onClose(); }, [isUploading, onClose]);

  useEffect(() => {
    if (!open) return;
    const orig = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); handleClose(); } };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = orig; window.removeEventListener("keydown", onKey); };
  }, [open, handleClose]);

  const addFiles = (files: File[]) => {
    const added = files.map((file) => ({ id: `${file.name}-${Date.now()}-${Math.random()}`, file, category: "", status: "pending" as const, parsing: file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf") }));
    setPendingFiles((previous) => [...previous, ...added]);
    for (const item of added) {
      if (!item.parsing) continue;
      void extractLabeledContractPdf(item.file).then((draft) => {
        if (!draft) return;
        onImportDraft(draft);
        setPendingFiles((previous) => previous.map((file) => file.id === item.id
          ? { ...file, category: "Standard Contract Between Maid and Employer", parsing: false, imported: true }
          : file));
      }).catch(() => undefined).finally(() => {
        setPendingFiles((previous) => previous.map((file) => file.id === item.id ? { ...file, parsing: false } : file));
      });
    }
  };
  const handleDrop = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); addFiles(Array.from(e.dataTransfer.files)); };
  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => { addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; };
  const updateCategory = (id: string, cat: string) => setPendingFiles((p) => p.map((f) => f.id === id ? { ...f, category: cat } : f));
  const removeFile = (id: string) => setPendingFiles((p) => p.filter((f) => f.id !== id));

  const uploadAll = async () => {
    const pending = pendingFiles.filter((f) => f.status === "pending");
    if (!pending.length) return;
    if (pending.some((f) => !f.category)) {
      toast.error("Assign a document category to every file before uploading.");
      return;
    }
    setIsUploading(true);
    const results: Record<string, UploadedFile[]> = {};
    for (const pf of pending) {
      setPendingFiles((p) => p.map((f) => f.id === pf.id ? { ...f, status: "uploading" } : f));
      try {
        const fd = new FormData(); appendEmployerUploadFile(fd, pf.file); fd.append("category", pf.category); fd.append("refCode", refCode);
        const res = await fetch("/api/employer-files", { method: "POST", headers: getAgencyAdminAuthHeaders(), body: fd });
        const data = readUploadedFileResponse(
          (await res.json().catch(() => ({}))) as {
            error?: string;
            fileUrl?: string;
            fileName?: string;
            category?: string;
            files?: Array<{ url?: string; name?: string; category?: string }>;
          },
          pf.category,
        );
        if (!res.ok || !data.fileUrl || !data.fileName) throw new Error(data.error || `Failed to upload ${pf.file.name}`);
        results[data.category] = [...(results[data.category] ?? []), { name: data.fileName, url: data.fileUrl, category: data.category }];
        setPendingFiles((p) => p.map((f) => f.id === pf.id ? { ...f, status: "done" } : f));
      } catch (err) {
        setPendingFiles((p) => p.map((f) => f.id === pf.id ? { ...f, status: "error", errorMsg: err instanceof Error ? err.message : "Upload failed" } : f));
      }
    }
    setIsUploading(false); onUploadComplete(results); toast.success("Bulk upload complete");
  };

  const pendingCount = pendingFiles.filter((f) => f.status === "pending" && !f.parsing).length;
  const isParsingContract = pendingFiles.some((file) => file.parsing);
  const doneCount = pendingFiles.filter((f) => f.status === "done").length;
  const allDone = pendingFiles.length > 0 && pendingFiles.every((f) => f.status === "done" || f.status === "error");

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) handleClose(); }}>
      <div className="flex max-h-[95vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="border-b border-gray-200 bg-blue-50 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100"><Upload className="h-5 w-5 text-black" /></div>
              <div>
                <h2 className="text-[16px] font-bold text-black">Upload Documents</h2>
                <p className="text-[16px] text-black">Add PDF or Excel (.xlsx) files, then assign a category to each one</p>
              </div>
            </div>
            <button type="button" onClick={handleClose} disabled={isUploading} className="flex h-8 w-8 items-center justify-center rounded-lg text-black hover:bg-blue-100 disabled:opacity-40">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <div onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={handleDrop} onClick={() => bulkInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center gap-2.5 rounded-xl border-2 border-dashed py-8 px-5 transition-all ${isDragging ? "border-emerald-400 bg-emerald-50" : "border-gray-200 bg-gray-50 hover:border-gray-300"}`}>
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${isDragging ? "bg-emerald-100" : "bg-gray-200"}`}>
              <Upload className={`h-5 w-5 ${isDragging ? "text-emerald-600" : "text-gray-400"}`} />
            </div>
            <p className="text-[16px] font-medium text-black">{isDragging ? "Release to add files" : "Click or drag & drop PDF or Excel (.xlsx) files"}</p>
            <input ref={bulkInputRef} type="file" accept=".pdf,application/pdf,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" multiple className="hidden" onChange={handleFileInput} />
          </div>
          {pendingFiles.length > 0 && (
            <div className="space-y-1.5">
              {pendingFiles.map((pf) => (
                <div key={pf.id} className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 ${pf.status === "done" ? "border-emerald-100 bg-emerald-50" : pf.status === "error" ? "border-red-100 bg-red-50" : pf.status === "uploading" ? "border-sky-100 bg-sky-50" : "border-gray-100 bg-white"}`}>
                  <div className="mt-0.5 shrink-0">
                    {pf.status === "done" && <Check className="h-4 w-4 text-emerald-500" />}
                    {pf.status === "error" && <X className="h-4 w-4 text-red-400" />}
                    {pf.status === "uploading" && <Loader2 className="h-4 w-4 animate-spin text-sky-500" />}
                    {pf.status === "pending" && <FileText className="h-4 w-4 text-gray-400" />}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-[16px] font-medium text-black">{pf.file.name}</p>
                    {pf.status === "error" && <p className="text-[16px] text-black">{pf.errorMsg}</p>}
                    {pf.status === "pending" && pf.parsing && <p className="text-[12px] text-sky-700">Checking for contract details locally. No AI is used.</p>}
                    {pf.status === "pending" && pf.imported && <p className="text-[12px] font-semibold text-emerald-700">Contract fields filled locally. Review them before saving.</p>}
                    {pf.status === "pending" && !pf.parsing && (
                      <label className="block">
                        <span className="mb-1 block text-[16px] font-medium text-black">Assign category</span>
                        <select value={pf.category} onChange={(e) => updateCategory(pf.id, e.target.value)}
                          className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-[16px] font-medium text-black focus:border-emerald-400 focus:outline-none">
                          <option value="" disabled>Select a category</option>
                          {CATEGORY_NAMES.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </label>
                    )}
                    {pf.status === "done" && <p className="text-[12px] font-bold text-emerald-700">→ "{pf.category}"</p>}
                    {pf.status === "uploading" && <p className="text-[12px] text-sky-600">Uploading to "{pf.category}"…</p>}
                  </div>
                  {(pf.status === "pending" || pf.status === "error") && (
                    <button type="button" onClick={() => removeFile(pf.id)} className="mt-0.5 shrink-0 text-gray-300 hover:text-red-400">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/80 px-4 py-3">
          <button type="button" onClick={handleClose} disabled={isUploading} className="text-[16px] font-medium text-black hover:text-black disabled:opacity-40">{allDone ? "Close" : "Cancel"}</button>
          <div className="flex items-center gap-2">
            {!allDone && doneCount > 0 && <span className="text-[16px] text-black">{doneCount}/{pendingFiles.length} done</span>}
            <button type="button" onClick={uploadAll} disabled={pendingCount === 0 || isUploading || isParsingContract}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[16px] font-medium transition-all ${pendingCount > 0 && !isUploading ? "bg-emerald-600 text-white hover:bg-emerald-700" : "cursor-not-allowed bg-gray-100 text-black"}`}>
              {isUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              {isUploading ? "Uploading…" : pendingCount === 0 && allDone ? "All Done ✓" : `Upload ${pendingCount} File${pendingCount !== 1 ? "s" : ""}`}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

/* ══════════════════════════════════════════════════════════ */
/*              EmploymentContractPage (2-col)               */
/* ══════════════════════════════════════════════════════════ */
export const EmploymentContractPage = ({ mode = "view" }: { mode?: EmploymentContractPageMode }) => {
  const { refCode } = useParams();
  return <CaseWorkspace key={mode+"-"+(refCode||"new")} mode={mode}/>;
};

const CaseWorkspace = ({mode}:{mode:EmploymentContractPageMode}) => {
  const { refCode } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const isCreateMode = mode === "create";
  const requestedStep = Number(new URLSearchParams(location.search).get("step") || "");
  const hasStepQuery = Number.isInteger(requestedStep) && requestedStep >= 1 && requestedStep <= 4;
  const showStepTabs = isCreateMode || hasStepQuery;

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveValidationError, setSaveValidationError] = useState<"employer-name" | "case-reference" | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [maidSearch, setMaidSearch] = useState("");
  const [maidResults, setMaidResults] = useState<MaidSearchResult[]>([]);
  const [maidSearchLoading, setMaidSearchLoading] = useState(false);
  const maidSelectionRequestRef = useRef(0);
  const [showMaidResults, setShowMaidResults] = useState(false);
  const [selectedMaidExperience, setSelectedMaidExperience] = useState("");
  const permitAccess=Number(getStoredAgencyAdmin()?.agencyId)===1;
  const [editingFile,setEditingFile]=useState<UploadedFile>();
  useEffect(()=>setEditingFile(undefined),[refCode]);
  const [permitOpen,setPermitOpen]=useState(false);
  const [packRequest,setPackRequest]=useState(0);
  const reviewSelection = useRef<ReviewSelection>(null);
  const [automation,setAutomation]=useState(emptyAutomation);
  const [plan,setPlan]=useState(()=>initialPlan(automation));
  const [progress,setProgress]=useState<Record<number,string>>({});
  const [focusDraft,setFocusDraft]=useState(0);
  const [signRows,setSignRows]=useState<Record<number,SigningRow>>({});
  const [chosenDrafts,setChosenDrafts]=useState<number[]>([]);
  const uploadsCache=useRef(new Map<string,UploadedFile>());
  const saving=useRef(false);
  const [saveError,setSaveError]=useState("");
  const generation=useRef<AbortController|null>(null);
  const updatePlan=(value:DraftPlan)=>{setPlan(value);setDirty(true);setChosenDrafts([])};
  useEffect(()=>()=>generation.current?.abort(),[refCode]);
  const [importNotes, setImportNotes] = useState<string[]>([]);
  const [generatedReference,setGeneratedReference] = useState("");
  useEffect(()=>{
    if(!permitOpen&&!editingFile)return;
    const before=document.body.style.overflow;
    document.body.style.overflow="hidden";
    return ()=>{document.body.style.overflow=before};
  },[permitOpen,editingFile]);
  const [bulkUploadOpen, setBulkUploadOpen] = useState(false);
  const [categoryUploads, setCategoryUploads] = useState<Record<string, UploadedFile[]>>({});
  const [activeStep, setActiveStep] = useState<1 | 2 | 3 | 4>(hasStepQuery ? (requestedStep as 1 | 2 | 3 | 4) : 1);

  const [maid, setMaid] = useState({
    referenceCode: "",
    maritalStatus:"", education:"", religion:"", provinceState:"", wpWorkerType:"", wpApplicationType:"",
    dateOfBirth:"", passportExpiryDate:"", homeAddress:"", homeCountryContact:"", contractDuration:"", conditions:"",
    name: "",
    email: "",
    whatsappNumber: "",
    nationality: "",
    workPermitNo: "",
    finNo: "",
    passportNo: "",
    salary: "",
    numberOfOffDays: "",
    compensationNoOffday: "",
    nameOfReplacement: "",
    passportOfMaid: "",
    photoDataUrl: "",
    photoDataUrls: [] as string[],
    numberOfTerms: "",
    communicationToBuy: "",
  });

  const [agency, setAgency] = useState({ arrivalDate:"",deploymentDate:"",branch:"",pricePlanId:"",priceNote:"",priceComments:"",poeaFee:"", wpApplicationId:"",wpReference:"",caseReferenceNumber: isCreateMode ? "" : refCode || "", contractDate: todayIsoDate(), dateOfEmploymentDay: "", dateOfEmploymentMonth: "", dateOfEmploymentYear: "", invoiceNumber: "", serviceFee: "", deposit: "", sipFee: "", medicalFee: "", transportFee: "", documentFee: "", placementFee: "", insuranceFee: "", agencyWitness: "", representativeReg:"", employerSourceRef:"", maidId: "", handlingInHospitalFee: "", extensionFee: "", discountedFee: "", balanceFee: "" });
  const [selectedPricePlanId, setSelectedPricePlanId] = useState("");
  const [pricePlans, setPricePlans] = useState<PricePlan[]>([]);
  const [selectedMaidType, setSelectedMaidType] = useState("");
  const [employer, setEmployer] = useState({ name: "", gender: "", dateOfBirthDay: "", dateOfBirthMonth: "", dateOfBirthYear: "", nationality: "", residentialStatus: "", nric: "", addressLine1: "", addressLine2: "", postalCode: "", typeOfResidence: "", occupation: "", company: "", email: "", residentialPhone: "", mobileNumber: "", monthlyCombinedIncome: "", existingEmployer: "", existingEmployerNric: "", monthlyContribution: "", dateOfEmployment: "" });
  const [notificationDate, setNotificationDate] = useState({ month: "", year: "" });
  const [spouse, setSpouse] = useState({ name: "", gender: "", dateOfBirthDay: "", dateOfBirthMonth: "", dateOfBirthYear: "", nationality: "", residentialStatus: "", nric: "", occupation: "", company: "" });
  const emptyFamilyMember = () => ({ name: "", relationship: "", birthCertIcFin: "", dateOfBirthDay: "", dateOfBirthMonth: "", dateOfBirthYear: "" });
  const [familyMembers, setFamilyMembers] = useState([emptyFamilyMember()]);
  const packSource=useMemo(()=>({agencyId:getStoredAgencyAdmin()?.agencyId,maid,agency,employer,spouse,familyMembers,documents:Object.values(categoryUploads).flat()}),[maid,agency,employer,spouse,familyMembers,categoryUploads]);
  const assignDraftReference = useCallback(() => {
    if (!isCreateMode || agency.caseReferenceNumber.trim()) return;
    const reference = "WP-" + crypto.randomUUID().replaceAll("-","").slice(0, 12).toUpperCase();
    setGeneratedReference(reference);
    setAgency(old => old.caseReferenceNumber.trim() ? old : {...old, caseReferenceNumber:reference});
  },[agency.caseReferenceNumber,isCreateMode]);
  const referenceAssigned=useRef(false);
  useEffect(()=>{
    if(isCreateMode&&!referenceAssigned.current){
      referenceAssigned.current=true;
      assignDraftReference();
    }
  },[isCreateMode,assignDraftReference]);
  const prepareForms=useCallback(()=>{
    if(!permitAccess)return;
    setFocusDraft(0);
    setPackRequest(previous=>previous+1);
    setActiveStep(4);
  },[permitAccess]);
  const [selectedDocs, setSelectedDocs] = useState<Set<string>>(new Set());
  const [isDownloadingSelected, setIsDownloadingSelected] = useState(false);

  // Unsaved-changes guard: becomes true once the user edits any form field.
  const [dirty, setDirty] = useState(false);
  const dirtyArmedRef = useRef(false);
  const applyingPdfRevision = useRef(false);
  const committedUploads = useRef<typeof categoryUploads | null>(null);

  const uploadedDocuments = useMemo(() => Object.values(categoryUploads).flat(), [categoryUploads]);
  const managedUrls=useMemo(()=>new Set([...Object.values(automation.entries).flatMap(e=>[e.file?.url,...(e.history??[])]),...uploadedDocuments.filter(f=>isManualRevision(f.name)).map(f=>f.url)]),[automation,uploadedDocuments]);
  const docKey = fileIdentity;
  const selectedSigningDocuments = useMemo(
    () => uploadedDocuments.filter((file) => selectedDocs.has(docKey(file)) && !managedUrls.has(file.url) && /\.pdf$/i.test(file.name)),
    [uploadedDocuments, selectedDocs,managedUrls],
  );
  const signingPanel = useRef<HTMLDetailsElement>(null);
  const [formSearch,setFormSearch]=useState("");
  const [filesOnly,setFilesOnly]=useState(false);
  const clearFilter=()=>{setFormSearch("");setFilesOnly(false)};
  useEffect(()=>{clearFilter()},[refCode]);
  const query=formSearch.trim().toLowerCase();
  const currentEdit=useRef<UploadedFile>();
  const library=useCaseLibrary(packSource,plan,refCode||"",!permitAccess||isLoading||isSubmitting||!!loadError,
    file=>{
      if(!refCode||isCreateMode||dirty)return toast.warning("Save shared details before editing a copy.");
      currentEdit.current=file;
      setEditingFile(file)
    },signRows,ids=>{
      if(dirty||!maid.name.trim()||!employer.name.trim())return toast.warning("Save employer and worker details before signing.");
      setChosenDrafts(ids);
      if(signingPanel.current){signingPanel.current.open=true;signingPanel.current.scrollIntoView()}
    });
  const savedCategoryOrder=(title:string)=>categoryOrder.indexOf(title)+1||100;
  const matchesForm=(title:string)=>{
    const files=categoryUploads[title]??[];
    if(filesOnly&&!files.length)return false;
    if(!query)return true;
    const id=Object.keys(reviewCategories).find(key=>reviewCategories[Number(key)]===title);
    const alias=id ? formTitles[Number(id)] : "";
    return [title,alias,...caseLibrary.filter(row=>row.category===title).map(row=>row.label),...files.map(file=>file.name)].some(name=>name?.toLowerCase().includes(query));
  };
  const showWpFiles=permitAccess && !!categoryUploads[wpCategory]?.length && matchesForm(wpCategory);
  const formRows=[...DOCUMENT_SECTIONS,...reviewOnlySections.filter(s=>permitAccess||categoryUploads[s.title]?.length)]
    .sort((a,b)=>savedCategoryOrder(a.title)-savedCategoryOrder(b.title))
    .filter(({title})=>matchesForm(title));
  const visibleCategories=new Set(formRows.map(row=>row.title));
  const allDocKeys=uploadedDocuments.filter(file=>!showStepTabs||activeStep===4
    ? visibleCategories.has(file.category)||(showWpFiles&&file.category===wpCategory) : true).map(docKey);
  const hiddenCount=[...selectedDocs].filter(key=>!allDocKeys.includes(key)).length;
  const allSelected = allDocKeys.length > 0 && allDocKeys.every((k) => selectedDocs.has(k));
  const toggleDoc = (key: string) => setSelectedDocs((prev) => { const next = new Set(prev); if (next.has(key)) next.delete(key); else next.add(key); return next; });
  const autoAppliedPricePlanRef = useRef("");
  useEffect(() => { let active = true; void loadPricePlans().then((plans) => { if (active) setPricePlans(plans); }).catch((error: unknown) => { console.warn("Could not load price plans for contract autofill", error); }); return () => { active = false; }; }, []);
  useEffect(() => {
    if (!isCreateMode || agency.pricePlanId || !maid.referenceCode || !pricePlans.length) return;
    const key = `${maid.referenceCode}:${maid.nationality}:${selectedMaidType}`;
    if (autoAppliedPricePlanRef.current === key) return;
    const plan = findMatchingPricePlan(pricePlans, maid.nationality, selectedMaidType);
    if (!plan) return;
    autoAppliedPricePlanRef.current = key;
    setSelectedPricePlanId(plan.id);
    setAgency((current) => ({ ...current,pricePlanId:plan.id,priceNote:plan.note,priceComments:plan.comments, ...Object.fromEntries(PRICE_PLAN_FEE_KEYS.filter((fee) => !toText(current[fee as keyof typeof current]) && plan.fees[fee as keyof PricePlan["fees"]]?.trim()).map((fee) => [fee, plan.fees[fee as keyof PricePlan["fees"]]])) }));
  }, [isCreateMode, agency.pricePlanId, maid.referenceCode, maid.nationality, pricePlans, selectedMaidType]);
  const handleSelectAll = () => setSelectedDocs(allSelected || hiddenCount ? new Set() : new Set(allDocKeys));
  const handleDownloadSelected = async () => {
    const toDownload = uploadedDocuments.filter((f) => selectedDocs.has(docKey(f)));
    if (!toDownload.length) { toast.error("No documents selected."); return; }
    setIsDownloadingSelected(true);
    try {
      await downloadEmployerDocuments(toDownload, `contract-${refCode || agency.caseReferenceNumber || "documents"}.zip`);
      if (toDownload.length > 1) toast.success(`${toDownload.length} documents downloaded in a ZIP file.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not download the selected documents.");
    } finally {
      setIsDownloadingSelected(false);
    }
  };
  const handleOpenESignSetup = () => {
    if (!refCode || isCreateMode) {
      toast.error("Save the contract before preparing forms for e-signature.");
      return;
    }
    if (dirty) {
      toast.error("Save your contract changes before preparing e-signature forms.");
      return;
    }
    if(!employer.name.trim()||!maid.name.trim()){
      toast.warning("Complete and save the employer and worker before signing.");
      return;
    }
    if (!selectedSigningDocuments.length) {
      toast.error("Select at least one PDF form for e-signature.");
      return;
    }
    try {
      sessionStorage.setItem(`contract-esign-documents:${refCode}`, JSON.stringify(selectedSigningDocuments));
    } catch { /* Navigation state below still carries the selection. */ }
    navigate(adminPath(`/employment-contracts/${encodeURIComponent(refCode)}/esign`), {
      state: { documents: selectedSigningDocuments },
    });
  };

  const applyMaidResult = useCallback(async (selectedMaid: MaidSearchResult) => {
    // ── GUARD: block selection of maids already assigned to another employer ──
    if (isMaidAlreadyAssigned(selectedMaid, refCode)) {
      const assignedTo = selectedMaid.assignedEmployerName
        ? `employer "${selectedMaid.assignedEmployerName}" (Ref: ${selectedMaid.assignedEmployerRefCode})`
        : `another employer (Ref: ${selectedMaid.assignedEmployerRefCode || "unknown"})`;
      toast.error(`This maid is already assigned to ${assignedTo}. Please select a different maid.`);
      return; // abort — do not populate the form
    }

    const selectionRequest = ++maidSelectionRequestRef.current;
    if (maid.referenceCode && maid.referenceCode!==selectedMaid.referenceCode && !window.confirm("Replace this worker and clear the previous terms, fees and linked WP draft?")) return;
    let maidRecord = selectedMaid;
    const authHeaders = getAgencyAdminAuthHeaders();
    if (!selectedMaid.referenceCode || !authHeaders.Authorization) { toast.error("Sign in to verify the worker profile."); return; }
    if (selectedMaid.referenceCode && authHeaders.Authorization) {
      try {
        // Search results use blurred public previews. Fetch the selected profile
        // with the staff session so its original photo is shown in this contract.
        const response = await fetch(`/api/maids/${encodeURIComponent(selectedMaid.referenceCode)}`, { headers: authHeaders, cache: "no-store" });
        if (!response.ok) throw Error();
        if (response.ok) {
          const payload = await response.json() as { maid?: MaidSearchResult };
          if(!payload.maid || payload.maid.referenceCode!==selectedMaid.referenceCode) throw Error();
          if (payload.maid) {
            maidRecord = payload.maid;
          }
        }
      } catch {
        toast.error("Could not verify the selected worker. Please retry."); return;
      }
    }
    if (selectionRequest !== maidSelectionRequestRef.current) return;

    if (isMaidAlreadyAssigned(maidRecord, refCode)) {
      toast.error("This worker has been assigned to another employer. Refresh the list.");
      return;
    }
    const profile = maidRecord as unknown as Record<string,unknown>;
    const replacing = Boolean(maid.referenceCode && maid.referenceCode !== maidRecord.referenceCode);
    const refreshing = maid.referenceCode === maidRecord.referenceCode;
    if (refreshing && !window.confirm("Replace this case’s worker identity and contact details with the saved profile? Existing salary, rest days and compensation will be kept.")) return;
    const introduction = (maidRecord.introduction as Record<string, unknown> | undefined) ?? {};

    setSelectedMaidType(inferMaidType({ ...maidRecord, ...(maidRecord.fdw ? maidRecord.fdw as Record<string, unknown> : {}), ...introduction }));

    const photoUrls: string[] = Array.isArray(maidRecord.photoDataUrls)
      ? maidRecord.photoDataUrls.filter((i): i is string => typeof i === "string" && i.trim().length > 0 && !i.includes("/photo-preview"))
      : [];
    const singlePhoto = toText(maidRecord.photoDataUrl);
    const usableSinglePhoto = singlePhoto.includes("/photo-preview") ? "" : singlePhoto;
    if (usableSinglePhoto && !photoUrls.includes(usableSinglePhoto)) photoUrls.unshift(usableSinglePhoto);

    setMaid((c) => ({
      ...c,
      ...(replacing ? { maritalStatus:"", education:"", religion:"", provinceState:"", wpWorkerType:"", wpApplicationType:"", passportExpiryDate:"", contractDuration:"", conditions:"", nameOfReplacement:"", passportOfMaid:"", numberOfTerms:"", communicationToBuy:"" } : {}),
      ...(refreshing ? refreshedWorkerFields(profile, c) : workerContractFields(profile)),
      photoDataUrl: photoUrls[0] ?? usableSinglePhoto,
      photoDataUrls: photoUrls,
    }));
    setAgency((c) => ({ ...c, maidId: maidRecord.id ? String(maidRecord.id) : "", ...(replacing ? resetPartyTerms : {}) }));
    if (replacing) {
      setPlan(old=>({...old,overrides:{}}));setChosenDrafts([]);uploadsCache.current.clear();
      autoAppliedPricePlanRef.current = "";
      setImportNotes([]);
      setSelectedPricePlanId("");
      setSelectedDocs(new Set());
      setPackRequest(0);
    }
    setSelectedMaidExperience(getMaidExperienceLabel(maidRecord));
    setMaidSearch("");
    setShowMaidResults(false);
    toast.success("Maid details added to the employment form");
  }, [refCode, maid.referenceCode]);

  const applyContractDraft = useCallback((data: Record<string, unknown>) => {
    const fillEmpty = <T extends object>(current: T, candidate: unknown): T => {
      if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return current;
      const source = candidate as Record<string, unknown>;
      const next = { ...current } as Record<string, unknown>;
      const existing = current as Record<string, unknown>;
      for (const key of Object.keys(current)) {
        if(key==="wpApplicationId" || key==="wpReference")continue;
        const value = source[key];
        if (value == null) continue;
        if (moneyLabels[key] ? !canFillAmount(key, existing[key], value) : toText(existing[key]).trim()) continue;
        if (typeof value === "string" || typeof value === "number") next[key] = String(value);
      }
      return next as T;
    };

    setMaid((current) => fillEmpty(current, data.maid));
    setAgency((current) => fillEmpty(current, data.agency));
    setEmployer((current) => fillEmpty(current, data.employer));
    setSpouse((current) => fillEmpty(current, data.spouse));
    prepareForms();
    setNotificationDate((current) => fillEmpty(current, data.notificationDate));
    if (Array.isArray(data.familyMembers) && data.familyMembers.length > 0) {
      const draftMembers = data.familyMembers.filter((member): member is Record<string, unknown> => !!member && typeof member === "object" && !Array.isArray(member));
      setFamilyMembers((current) => {
        const hasExistingDetails = current.some((member) => Object.values(member).some((value) => value.trim()));
        if (!hasExistingDetails) {
          return draftMembers.map((member) => fillEmpty(emptyFamilyMember(), member));
        }
        return current.map((member, index) => fillEmpty(member, draftMembers[index]));
      });
    }
    setDirty(true);
  }, [prepareForms]);
  const permitWorkspace:ContractWorkspace={
    applicationId:agency.wpApplicationId,
    employer:employer.name,
    worker:maid.name,
    close:()=>setPermitOpen(false),
    link:(id,data,reference)=>{
      setAgency(old=>({...old,wpApplicationId:id,wpReference:reference||"WP-"+id.slice(0,8)}));
      applyContractDraft(contractFromPermit(data));
      setPermitOpen(false);
      toast.success("WP draft linked. Review the auto-filled fields and save the contract.");
    },
    attach:async files=>{
      const uploads=await uploadPermitForms(files,refCode||agency.caseReferenceNumber);
      setCategoryUploads(old=>({...old,[wpCategory]:mergeUploadedFiles(old[wpCategory]??[],uploads)}));
      setSelectedDocs(new Set(uploads.map(docKey)));
      setDirty(true);
      setPermitOpen(false);
      toast.success("PDFs added and selected. Save the contract before preparing e-signatures.");
    }
  };
  const invoiceDraftAppliedRef = useRef(false);
  useEffect(() => {
    const state = location.state && typeof location.state === "object" ? location.state as { invoiceDraft?: Record<string, unknown> } : null;
    if (!isCreateMode || !state?.invoiceDraft || invoiceDraftAppliedRef.current) return;
    invoiceDraftAppliedRef.current = true;
    applyContractDraft(state.invoiceDraft);
    toast.success("Invoice details loaded. Complete the remaining contract fields before saving.");
  }, [applyContractDraft, isCreateMode, location.state]);

  const handleLocalContractImport = useCallback((data: Record<string, unknown>) => {
    if (data.wpDraft === true) {
      const imported = data as {maid?:Record<string,string>;employer?:Record<string,string>};
      const differs = (a:string,b?:string) => !!a && !!b && a.trim().toLowerCase() !== b.trim().toLowerCase();
      if (differs(maid.name,imported.maid?.name) || differs(employer.name,imported.employer?.name) ||
          differs(employer.nric,imported.employer?.nric) ||
          (/\d{3}/.test(maid.passportNo) && differs(maid.passportNo,imported.maid?.passportNo))) {
        throw Error("The worker or employer differs from this draft. Open the matching case or start a new contract.");
      }
      setMaid(old => ({
        ...old,
        workPermitNo: /^\s*\(?draft\)?\s*$/i.test(old.workPermitNo) ? "" : old.workPermitNo,
        passportNo: /^[.\s]*expiry\s*:?\s*$/i.test(old.passportNo) ? "" : old.passportNo,
        nameOfReplacement: /^particulars of maid$/i.test(old.nameOfReplacement.trim()) ? "" : old.nameOfReplacement,
      }));
      setImportNotes(Array.isArray(data.notices) ? data.notices.filter((n): n is string => typeof n === "string") : []);
      assignDraftReference();
    }
    applyContractDraft(data);
    if (Array.isArray(data.reviewAmounts) && data.reviewAmounts.length)
      toast.warning(amountReviewMessage(data.reviewAmounts));
    const agencyData = data.agency && typeof data.agency === "object" ? data.agency as Record<string, unknown> : {};
    const contractDateFromPdf = toText(agencyData.contractDate).trim();
    if (contractDateFromPdf) {
      setAgency((current) => current.contractDate === todayIsoDate()
        ? { ...current, contractDate: contractDateFromPdf }
        : current);
    }
    const documentReference = toText(agencyData.caseReferenceNumber).trim();
    if (documentReference) {
      setAgency((current) => isCreateMode || !current.caseReferenceNumber.trim()
        ? { ...current, caseReferenceNumber: documentReference }
        : current);
      toast.success(isCreateMode || !agency.caseReferenceNumber.trim()
        ? `Contract fields imported locally. Case reference #${documentReference} is set; review before saving.`
        : `Contract fields imported locally. Existing case reference kept; PDF reference is #${documentReference}.`);
    } else {
      toast.success("Contract fields imported locally. Review them before saving.");
    }
  }, [agency.caseReferenceNumber, applyContractDraft, isCreateMode, assignDraftReference, maid.name, maid.passportNo, employer.name, employer.nric]);

  /* ── Load contract from API ── */
  useEffect(() => {
    if (isCreateMode) { setLoadError(null); setIsLoading(false); return; }
    const load = async () => {
      try {
        setIsLoading(true);
        const res = await fetch(`/api/employers/${encodeURIComponent(refCode)}`, { headers: getAgencyAdminAuthHeaders() });
        const data = (await res.json().catch(() => ({}))) as { employer?: EmployerContractRecord; error?: string };
        if (!res.ok || !data.employer) throw new Error(data.error || "Failed to load employment contract");
        const r = data.employer;
        const stored=r.agency?.documentAutomation as Automation|undefined;
        const current=stored?.entries&&Array.isArray(stored.enabled)&&stored.token ? stored : emptyAutomation();
        setAutomation(current); setPlan(initialPlan(current));
        uploadsCache.current.clear(); setChosenDrafts([]); setSelectedDocs(new Set());setPackRequest(0);
        if (r.maid) {
          const m = r.maid as Record<string, unknown>;
          const storedUrls: string[] = Array.isArray(m.photoDataUrls)
            ? (m.photoDataUrls as unknown[]).filter((v): v is string => typeof v === "string" && v.trim().length > 0)
            : [];
          const singleUrl = toText(m.photoDataUrl);
          if (singleUrl && !storedUrls.includes(singleUrl)) storedUrls.unshift(singleUrl);

          setMaid((p) => ({
            ...p,
            ...(r.maid as Record<string, unknown>),
            name: toText(m.name) || toText(m.fullName),
            compensationNoOffday: toText(m.compensationNoOffday ?? m.compensationForOffDay),
            passportOfMaid: toText(m.passportOfMaid ?? m.passportOfReplacement),
            photoDataUrl: storedUrls[0] ?? "",
            photoDataUrls: storedUrls,
          }));
        }
        if (r.agency) {
          const a = r.agency as Record<string, unknown>;
          const norm = normalizeEmploymentDateParts(toText(a.dateOfEmployment));
          const caseReferenceNumber = toText(a.caseReferenceNumber).trim();
          setSelectedPricePlanId(toText(a.pricePlanId));
          setAgency((p) => ({ ...p, ...(r.agency as Record<string, unknown>), maidId:toText(a.maidId || r.maid?.maidId || r.maid?.id), caseReferenceNumber: /^0+$/.test(caseReferenceNumber) ? "" : caseReferenceNumber, dateOfEmploymentDay: toText(a.dateOfEmploymentDay) || norm.day, dateOfEmploymentMonth: toText(a.dateOfEmploymentMonth) || norm.month, dateOfEmploymentYear: toText(a.dateOfEmploymentYear) || norm.year }));
        }
        if (r.employer) {
          const e = r.employer as Record<string, unknown>;
          setEmployer((p) => ({ ...p, ...(r.employer as Record<string, unknown>), monthlyContribution: toText(e.monthlyContribution) || toText(e.monthlyCombinedIncome) }));
          if (!r.notificationDate) { const nd = parseNotificationOfAssessment(toText(e.notificationOfAssessment)); if (nd.month || nd.year) setNotificationDate(nd); }
        }
        if (r.spouse) setSpouse((p) => ({ ...p, ...(r.spouse as Record<string, unknown>) }));
        if (r.notificationDate) setNotificationDate((p) => ({ ...p, ...(r.notificationDate as Record<string, unknown>) }));
        if (Array.isArray(r.familyMembers) && r.familyMembers.length) {
          setFamilyMembers(r.familyMembers.map((fm) => ({ name: toText(fm.name), relationship: toText(fm.relationship), birthCertIcFin: toText(fm.birthCertIcFin ?? fm.birthCert), dateOfBirthDay: toText(fm.dateOfBirthDay), dateOfBirthMonth: toText(fm.dateOfBirthMonth), dateOfBirthYear: toText(fm.dateOfBirthYear) })));
        }
        if (Array.isArray(r.documents)) {
          setCategoryUploads(r.documents.reduce<Record<string, UploadedFile[]>>((acc, doc) => {
            const url = toText(doc.fileUrl), name = toText(doc.fileName);
            const cat = reviewCategory(toText(doc.category), name);
            if (!cat || !url || !name) return acc;
            acc[cat] = [...(acc[cat] ?? []), { category: cat, url, name }];
            return acc;
          }, {}));
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Failed to load employment contract";
        setLoadError(msg); toast.error(msg);
      } finally { setIsLoading(false); }
    };
    void load();
  }, [isCreateMode, refCode]);

  /* ── Unsaved-changes guard ── */
  // Flag the form dirty whenever any form-data object changes (after hydration).
  useEffect(() => {
    if(applyingPdfRevision.current){applyingPdfRevision.current=false;return;}
    if (!dirtyArmedRef.current) return;
    setDirty(true);
  }, [maid, agency, employer, spouse, familyMembers, notificationDate]);

  // Publishing the server-accepted attachment list is part of saving the case.
  useEffect(() => {
    if (dirtyArmedRef.current && categoryUploads !== committedUploads.current) setDirty(true);
  }, [categoryUploads]);

  // Arm dirty-tracking only once the initial contract data has finished loading,
  // so the state updates from the load don't count as user edits.
  useEffect(() => {
    dirtyArmedRef.current=false;
    if (isLoading) return;
    const id = window.setTimeout(() => { dirtyArmedRef.current = true; }, 0);
    return () => window.clearTimeout(id);
  }, [isLoading]);

  // Warn the user before a tab-close / refresh / navigation loses unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  /* ── Maid search autocomplete ── */
  useEffect(() => {
    const term = maidSearch.trim();
    if (term.length < 2) { setMaidResults([]); return; }
    let cancelled = false;
    const controller = new AbortController();
    const loadMaids = async () => {
      try {
        setMaidSearchLoading(true);
        /*
         * Pass the current contract's refCode so the API can annotate results
         * with `isAssigned`, `assignedEmployerRefCode`, and `assignedEmployerName`.
         * The API should still return assigned maids in the list (so we can show
         * them greyed-out); the frontend decides whether to block selection.
         */
        const params = new URLSearchParams({ search: term });
        if (refCode) params.set("currentRefCode", refCode);
        const response = await fetch(`/api/maids?${params.toString()}`, { signal: controller.signal,headers:getAgencyAdminAuthHeaders() });
        const data = (await response.json().catch(() => ({}))) as { maids?: MaidSearchResult[] };
        if (!response.ok || !Array.isArray(data.maids)) throw new Error();
        if (!cancelled) setMaidResults(data.maids.slice(0, 8));
      } catch { if (!cancelled) setMaidResults([]); }
      finally { if (!cancelled) setMaidSearchLoading(false); }
    };
    void loadMaids();
    return () => { cancelled = true; controller.abort(); };
  }, [maidSearch, refCode]);

  useEffect(() => {
    if (hasStepQuery) { setActiveStep(requestedStep as 1 | 2 | 3 | 4); return; }
    if (isCreateMode) setActiveStep(1);
  }, [hasStepQuery, isCreateMode, requestedStep]);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 320);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = useCallback(() => window.scrollTo({ top: 0, behavior: "smooth" }), []);
  const addFamilyMember = () => setFamilyMembers((p) => [...p, emptyFamilyMember()]);
  const removeFamilyMember = (idx: number) => setFamilyMembers((p) => p.filter((_, i) => i !== idx));
  const updateFamilyMember = (idx: number, field: string, value: string) => setFamilyMembers((p) => p.map((fm, i) => i === idx ? { ...fm, [field]: value } : fm));
  const updateCategoryUploads = (cat: string, updater: (files: UploadedFile[]) => UploadedFile[]) => setCategoryUploads((p) => ({ ...p, [cat]: updater(p[cat] ?? []) }));
  const handleBulkUploadComplete = (by: Record<string, UploadedFile[]>) => {
    setCategoryUploads((p) => { const next = { ...p }; for (const [cat, files] of Object.entries(by)) { next[cat] = mergeUploadedFiles(next[cat] ?? [], files); } return next; });
  };
  const transformFamilyMembers = (members: typeof familyMembers) =>
    members.map(({ name, relationship, dateOfBirthDay: day, dateOfBirthMonth: month, dateOfBirthYear: year }) => ({ name, type: ["Daughter","Son"].includes(relationship) ? "child" : "parent" as const, relationship, dateOfBirth: (day || month || year) ? `${day.padStart(2,"0")}-${month.padStart(2,"0")}-${year}` : "" }));

  const showSaveValidation = (field: "employer-name" | "case-reference", message: string, step: 1 | 3) => {
    setSaveValidationError(field);
    if (showStepTabs) setActiveStep(step);
    toast.error(message);
    const elementId = field === "case-reference" ? "contract-case-reference" : "contract-employer-name";
    window.setTimeout(() => document.getElementById(elementId)?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
  };

  const completeCaseField = (key: Binding, value: string) => {
    if (key === "START_DATE") {
      const {day,month,year} = normalizeEmploymentDateParts(value);
      setAgency(old => ({...old, dateOfEmploymentDay:day, dateOfEmploymentMonth:month, dateOfEmploymentYear:year}));
    } else {
      const target = caseInputs[key];
      if (!target) return;
      const [section, field] = target;
      if (section === "maid") setMaid(old => ({...old, [field]: value}));
      if (section === "employer") setEmployer(old => ({...old, [field]: value}));
      if (section === "agency") setAgency(old => ({...old, [field]: value}));
    }
    setDirty(true);
  };

  const submitContract = async (force:number[]=[],revision?:Blob,delta?:ContractDelta) => {
    if (saving.current || isSubmitting || isLoading || loadError) {
      if(revision)throw Error("Wait for the contract to finish loading before saving.");
      return;
    }
    if (isCreateMode && (!agency.caseReferenceNumber.trim() || /^0+$/.test(agency.caseReferenceNumber.trim()))) {
      showSaveValidation("case-reference", "Enter the case or agency registration number before saving this employer.", 1);
      return;
    }
    const nextMaid={...maid,...delta?.maid};
    const nextEmployer={...employer,...delta?.employer};
    const nextAgency={...agency,...delta?.agency};
    const nextSpouse={...spouse,...delta?.spouse};
    const nextFamily=familyMembers.map((member,i)=>({...member,...delta?.family[i]}));
    const updatedSource={...packSource,maid:nextMaid,employer:nextEmployer,agency:nextAgency,spouse:nextSpouse,familyMembers:nextFamily};
    const incompleteDraft=permitAccess&&(!nextEmployer.name.trim()||!nextMaid.name.trim());
    if(incompleteDraft&&!nextAgency.contractDate.trim()){
      if(revision)throw Error("Enter the contract date first.");
      setActiveStep(1);toast.warning("Enter the contract date to save the draft.");return;
    }
    if ((requireEmployerName || !incompleteDraft) && !nextEmployer.name.trim()) {
      if(revision)throw Error("Enter the employer name on the contract before editing documents.");
      showSaveValidation("employer-name", "Enter the employer's full legal name in Employer Details.", 3);
      return;
    }
    setSaveValidationError(null);
    try {
      saving.current=true;
      setIsSubmitting(true);
      setSaveError("");
      setProgress({});
      const controller=new AbortController();
      generation.current=controller;
      let documents = uploadedDocuments;
      let synced:Automation|undefined;
      if(revision){
        if(!permitAccess || !refCode || !editingFile || dirty || (editingFile!==currentEdit.current && !documents.some(f=>f.url===editingFile.url && f.category===editingFile.category)))
          throw Error("Save shared changes first, then reopen this form.");
        reviewSelection.current?.check();
        const id=fillableId(editingFile);
        if(!id)throw Error("This document cannot be edited.");
        const name=revisionName(id,sheets[id]?sheetTitle(id):id===5?'Vintage Maid insurance proposal':formTitles[id],agency.caseReferenceNumber||refCode,documents);
        const [copy]=await uploadPermitForms([new File([revision],name,{type:"application/pdf"})],refCode);
        controller.signal.throwIfAborted();
        documents=mergeUploadedFiles(documents,[{...copy,category:editingFile.category}]);
        synced={...automation,previous:automation.token,token:crypto.randomUUID()};
      }
      if(!revision||delta){
      if(incompleteDraft){
        synced={...automation,enabled:plan.enabled,previous:automation.token,token:crypto.randomUUID()};
      }else if(permitAccess){
        reviewSelection.current?.check();
        const enabled=[...new Set([...plan.enabled,...force])];
        const {state,added}=await synchronizeDrafts({
          source:{...updatedSource,agency:{...nextAgency,caseReferenceNumber:agency.caseReferenceNumber.trim()||refCode||""}},
          previous:automation,plan:{...plan,enabled,force},signal:controller.signal,cache:uploadsCache.current,
          progress:(id,status)=>setProgress(old=>({...old,[id]:status}))
        });
        controller.signal.throwIfAborted();
        synced=state;
        documents=mergeUploadedFiles(documents,added);
      }
      }
      const maidPayload = {
        ...nextMaid,
        id: undefined, maidId:agency.maidId||undefined,
        photoDataUrl: maid.photoDataUrl || (maid.photoDataUrls[0] ?? ""),
        photoDataUrls: maid.photoDataUrls.length
          ? maid.photoDataUrls
          : maid.photoDataUrl
            ? [maid.photoDataUrl]
            : [],
      };

      const caseReferenceNumber = agency.caseReferenceNumber.trim() || (isCreateMode ? "" : refCode || "");
      const agencyPayload = { ...nextAgency, caseReferenceNumber, incompleteDraft, ...(synced?{documentAutomation:synced}:{}) };
      if(agency.caseReferenceNumber!==caseReferenceNumber) setAgency(agencyPayload);
      const body = {
        existingRefCode: refCode || null,
        refCode: refCode || null,
        maid: maidPayload,
        agency: agencyPayload,
        employer: nextEmployer,
        spouse: nextSpouse,
        familyMembers: nextFamily,
        notificationDate,
        documents: documents.map((f) => ({ category: f.category, fileUrl: f.url, fileName: f.name })),
      };

      const r = await fetch("/api/employers", {
        signal:controller.signal,
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() },
        body: JSON.stringify(body),
      });
      const d = (await r.json().catch(() => ({}))) as { error?: string; employer?: { refCode?: string } };
      if(r.status===409)throw Error(d.error||"The case changed. Reload before saving again.");
      if (!r.ok || !d.employer?.refCode) throw new Error(d.error || "Failed to save employer contract");
      if(delta){
        applyingPdfRevision.current=true;
        setMaid(nextMaid);setEmployer(nextEmployer);setAgency(nextAgency);
        setSpouse(nextSpouse);setFamilyMembers(nextFamily);
      }
      setDirty(false);
      if(synced){
        setAutomation(synced);setPlan(initialPlan(synced));setPackRequest(0);
        uploadsCache.current.clear();
        setChosenDrafts([]);setSelectedDocs(new Set());
        const by:Record<string,UploadedFile[]>={};
        for(const doc of documents)(by[doc.category]??=[]).push(doc);
        committedUploads.current = by;
        setCategoryUploads(by);
        const failures=synced.enabled.filter(id=>synced!.entries[id]?.error);
        if(revision){
          setEditingFile(undefined);
          currentEdit.current=undefined;
          toast.success(delta?"Saved PDF revision and updated Contract Details.":"Saved a new fillable revision under "+editingFile?.category);
          if(delta&&failures.length)toast.warning("Check failed drafts "+failures.join(", ")+" before use.");
        }else if(incompleteDraft)toast.success("Draft saved. Open a form to see available details.");
        else if(failures.length)toast.warning("Case saved. Check failed forms "+failures.join(", ")+" and retry.");
        else toast.success("Case saved and enabled documents synchronized.");
        if(showStepTabs)setActiveStep(4);
      }else toast.success("Employer contract saved successfully!");
      if (showStepTabs||incompleteDraft||revision) navigate(adminPath(`/employment-contracts/${encodeURIComponent(d.employer.refCode)}/edit?step=4`));
      else navigate(adminPath(`/employment-contracts/${encodeURIComponent(d.employer.refCode)}`));
    } catch (e) {
      const message = e instanceof Error ? e.message : "";
      setSaveError(message || "Save failed. Check your connection and retry.");
      if(revision)throw e;
      const normalized = message.toLowerCase();
      if (/employer\.name is required|employer name.*required|full legal name/.test(normalized)) {
        showSaveValidation("employer-name", "Enter the employer's full legal name in Employer Details.", 3);
      } else if (/case.?reference|registration number/.test(normalized) && /required|missing|enter/.test(normalized)) {
        showSaveValidation("case-reference", "Enter the case or agency registration number before saving this employer.", 1);
      } else if (/contract not found/.test(normalized)) {
        toast.error("This contract could not be found. Reload the contract list and open it again.");
      } else {
        toast.error("We couldn't save this employer contract. Your entries are still on the form; please try again. If it keeps happening, contact support.");
      }
    }
    finally { saving.current=false;setIsSubmitting(false); }
  };

  const handleDownloadForms = async () => {
    if (!uploadedDocuments.length) { toast.error("Upload at least one document first"); return; }
    try {
      const { skippedCount } = await downloadMergedEmployerPdf(uploadedDocuments, `employer-${refCode || "temp"}-forms.pdf`);
      toast.success(skippedCount > 0 ? `Merged PDF downloaded. Skipped ${skippedCount} non-PDF.` : "Merged PDF downloaded");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed to download forms"); }
  };

  const handlePrintForms = async () => {
    if (!uploadedDocuments.length) { toast.error("Upload at least one document first"); return; }
    try {
      const { skippedCount } = await printMergedEmployerPdf(uploadedDocuments, { maid, agency, employer, spouse, familyMembers: transformFamilyMembers(familyMembers), notificationDate });
      toast.success(skippedCount > 0 ? `Print preview opened. Skipped ${skippedCount} non-PDF.` : "Print preview opened");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed to print forms"); }
  };

  const ordinal = (n: number) => ["1st","2nd","3rd","4th","5th","6th","7th","8th","9th","10th"][n - 1] ?? `${n}th`;
  const maidPhoto = useMemo(() => getPrimaryPhoto(maid as unknown as Record<string, unknown>), [maid]);
  // Step 1 is agency information; step 2 is the maid profile.
  const showStepOne = !showStepTabs || activeStep === 2;
  const showStepTwo = !showStepTabs || activeStep === 1;
  const showStepThree = !showStepTabs || activeStep === 3;
  const showStepFour = !showStepTabs || activeStep === 4;

  const stepItems = [
    { id: 1 as const, label: "Agency", icon: <Building2 className="h-3.5 w-3.5" />, color: "sky" },
    { id: 2 as const, label: "Maid", icon: <User className="h-3.5 w-3.5" />, color: "emerald" },
    { id: 3 as const, label: "Employer", icon: <Home className="h-3.5 w-3.5" />, color: "violet" },
    { id: 4 as const, label: "Documents", icon: <FilePlus2 className="h-3.5 w-3.5" />, color: "amber" },
  ];

  if (isLoading) return (
    <div className="flex min-h-[40vh] items-center justify-center gap-3">
      <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      <span className="text-[15px] font-semibold text-gray-500">Loading employment contract…</span>
    </div>
  );

  if (loadError) return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4">
        <AlertCircle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
        <div>
          <p className="text-[15px] font-bold text-red-700">Failed to load contract</p>
          <p className="text-[13px] text-red-600 mt-1">{loadError}</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {editingFile && permitAccess && createPortal(<div className="fixed inset-0 z-[1100] overflow-auto overscroll-contain bg-slate-50 text-slate-900" role="dialog" aria-modal="true" aria-label="Edit fillable contract PDF">
        <Suspense fallback={<p>Opening editor…</p>}>
          <ContractFillableEditor file={editingFile} source={packSource} plan={plan} close={()=>setEditingFile(undefined)} save={(pdf,delta)=>submitContract([],pdf,delta)}/>
        </Suspense>
      </div>,document.body)}
      {saveError&&<p role="alert" className="rounded bg-red-50 p-3 text-red-800">{saveError}</p>}
      {isSubmitting&&<div role="status" className="fixed inset-0 z-[1200] grid place-content-center bg-slate-950/40"><div className="rounded-xl bg-white p-6 shadow">Saving contract · {Object.values(progress).filter(v=>v!=="Generating").length} forms processed{Object.keys(progress).filter(id=>progress[Number(id)]==="Generating").map(id=>" · Generating form "+id)}</div></div>}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        .ecp-root, .ecp-root * { font-family: 'Inter', sans-serif; }
        .ecp-root :is(label, p, a, li, td, th, input, textarea, select) {
          font-size: 16px !important;
          color: #000 !important;
        }
        .ecp-root input::placeholder,
        .ecp-root textarea::placeholder {
          color: #1f2937 !important;
          opacity: 1;
        }
        .ecp-root [data-placeholder] {
          color: #1f2937 !important;
        }
        .ecp-root .ecp-document-label {
          font-size: 16px !important;
          color: #000 !important;
        }
        @keyframes ecpFadeUp { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
        .ecp-section { animation: ecpFadeUp 0.22s cubic-bezier(0.16,1,0.3,1) both; }
      `}</style>

      <div className="ecp-root w-full px-4 pt-4 pb-28 space-y-4">

        {/* Breadcrumb + Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link to={adminPath("/employment-contracts")}
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-emerald-700 hover:text-emerald-800 hover:underline mb-2">
              <ChevronLeft className="h-3.5 w-3.5" /> Back to Employment Listing
            </Link>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-md">
                <FileText className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-[19px] font-bold text-gray-900 leading-tight">
                  {isCreateMode ? "Create Employment Contract" : "Employment Contract Workspace"}
                </h2>
              </div>
            </div>
          </div>
          {mode !== "view" && (
            <ContractDraftAutofill onApply={handleLocalContractImport} />
          )}
        </div>

        {/* Step tabs */}
        {showStepTabs && (
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-gray-200 bg-gray-50 p-2">
            {stepItems.map((step) => {
              const isActive = activeStep === step.id;
              const colorMap: Record<string, string> = {
                emerald: isActive ? "bg-emerald-600 text-white shadow-sm" : "text-gray-500 hover:bg-emerald-50 hover:text-emerald-700",
                sky:     isActive ? "bg-sky-600 text-white shadow-sm"     : "text-gray-500 hover:bg-sky-50 hover:text-sky-700",
                violet:  isActive ? "bg-violet-600 text-white shadow-sm"  : "text-gray-500 hover:bg-violet-50 hover:text-violet-700",
                amber:   isActive ? "bg-amber-500 text-white shadow-sm"   : "text-gray-500 hover:bg-amber-50 hover:text-amber-700",
              };
              return (
                <button key={step.id} type="button" onClick={() => setActiveStep(step.id)}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-[13px] font-bold transition-all ${colorMap[step.color]}`}>
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-black ${isActive ? "bg-white/20" : "bg-gray-200"}`}>{step.id}</span>
                  {step.icon}
                  {step.label}
                </button>
              );
            })}
          </div>
        )}

        {/* ═══ STEP 1: MAID ═══ */}
        {showStepOne && (
          <div className="ecp-section space-y-3">
            <Panel title="The Maid Employed" icon={<User className="h-3.5 w-3.5 text-white" />} color="emerald">
              {maid.referenceCode && (
                <div className="mb-2 flex flex-wrap items-center gap-4 text-sm">
                  <a className="text-teal-800 underline" target="_blank" rel="noopener noreferrer"
                    href={adminPath("/maid/" + encodeURIComponent(maid.referenceCode) + "/edit")}>Edit saved worker profile</a>
                  <button type="button" className="rounded border px-3 py-1 text-teal-900"
                    onClick={() => void applyMaidResult({referenceCode: maid.referenceCode})}>Refresh from saved profile</button>
                </div>
              )}
              {/* Maid search bar */}
              <div className="mb-4 flex gap-2">
                <div className="relative flex-1">
                  <input
                    className={`${inp} pr-8`}
                    value={maidSearch}
                    onChange={(e) => { setMaidSearch(e.target.value); setShowMaidResults(true); }}
                    onFocus={() => setShowMaidResults(true)}
                    placeholder="Search maid by name or reference code…"
                  />
                  {maidSearch.length > 0 && (
                    <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setMaidSearch(""); setShowMaidResults(false); }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center justify-center rounded-full p-0.5 text-gray-400 hover:bg-gray-200 hover:text-gray-600 transition-colors">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {/* ── Search dropdown ── */}
                  {showMaidResults && maidSearch.trim().length > 0 && (
                    <div className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl">
                      {maidSearch.trim().length < 2 ? (
                        <div className="px-4 py-3 text-[13px] text-gray-400">Type at least 2 characters…</div>
                      ) : maidSearchLoading ? (
                        <div className="flex items-center gap-2 px-4 py-3 text-[13px] text-gray-400"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Searching…</div>
                      ) : maidResults.length === 0 ? (
                        <div className="px-4 py-3 text-[13px] text-gray-400">No maids found.</div>
                      ) : (
                        maidResults.map((result) => {
                          const assigned = isMaidAlreadyAssigned(result, refCode);
                          return (
                            <div
                              key={`${result.referenceCode}-${result.id ?? "maid"}`}
                              title={assigned ? `Already assigned to ${result.assignedEmployerName || "another employer"} (Ref: ${result.assignedEmployerRefCode || "N/A"})` : undefined}
                            >
                              <button
                                type="button"
                                disabled={assigned}
                                className={`flex w-full items-start gap-2.5 border-b border-gray-100 px-3 py-2.5 text-left last:border-0 transition-colors
                                  ${assigned
                                    ? "cursor-not-allowed opacity-60 bg-gray-50"
                                    : "hover:bg-emerald-50 cursor-pointer"
                                  }`}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => !assigned && applyMaidResult(result)}
                              >
                                {/* Photo */}
                                <div className="shrink-0 overflow-hidden border border-gray-200 bg-gray-50 relative" style={{ width: 36, height: 44, borderRadius: 4 }}>
                                  {getPrimaryPhoto(result as unknown as Record<string, unknown>) ? (
                                    <img src={getPrimaryPhoto(result as unknown as Record<string, unknown>)} alt={result.fullName} className="h-full w-full object-cover object-top" />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center text-gray-300"><User className="h-4 w-4" /></div>
                                  )}
                                  {/* Lock overlay for assigned maids */}
                                  {assigned && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-sm">
                                      <Lock className="h-3.5 w-3.5 text-white" />
                                    </div>
                                  )}
                                </div>

                                {/* Info */}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <p className="text-[13px] font-bold text-gray-900 truncate">{result.fullName || "Unnamed"}</p>
                                    {assigned && (
                                      <span className="inline-flex items-center gap-0.5 rounded-md border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-600 shrink-0">
                                        <Lock className="h-2.5 w-2.5" /> Assigned
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[12px] text-gray-500">{result.nationality} · {getMaidExperienceLabel(result)} exp</p>
                                  {assigned ? (
                                    <p className="text-[11px] text-red-500 font-semibold truncate">
                                      Assigned to: {result.assignedEmployerName || "another employer"}
                                      {result.assignedEmployerRefCode ? ` (Ref: ${result.assignedEmployerRefCode})` : ""}
                                    </p>
                                  ) : (
                                    <p className="text-[12px] text-emerald-700 font-semibold">
                                      Ref: {result.referenceCode} · Salary: {toText((result.introduction as Record<string, unknown>)?.expectedSalary) || "—"}
                                    </p>
                                  )}
                                </div>
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
                <button type="button" onClick={() => setShowMaidResults(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-bold text-white hover:bg-emerald-700 transition-colors shadow-sm">
                  <Search className="h-3.5 w-3.5" /> Search
                </button>
              </div>

              {/* 2-col maid fields */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_120px]">
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  <Field2 label="Maid's Full Name">
                    <input className={inp} value={maid.name} onChange={(e) => setMaid({ ...maid, name: e.target.value })} placeholder="Full name as per passport" />
                  </Field2>
                  {([["dateOfBirth","Worker birth date"],["homeAddress","Home address"],["homeCountryContact","Home-country contact"],["contractDuration","Contract duration"],["conditions","Other agreed conditions"]] as const).map(([key,label])=><Field2 key={key} label={label}><input className={inp} value={maid[key]} onChange={e=>setMaid({...maid,[key]:e.target.value})}/></Field2>)}
                  <Field2 label="Helper Email (OTP verification)">
                    <input type="email" maxLength={254} className={inp} value={maid.email} onChange={(e) => setMaid({ ...maid, email: e.target.value })} placeholder="Helper's own email address" />
                  </Field2>
                  <Field2 label="Helper WhatsApp (e-sign link)">
                    <PhoneNumberInput className={phoneInp} value={maid.whatsappNumber} onChange={(value) => setMaid({ ...maid, whatsappNumber: value })} />
                  </Field2>
                  <Field2 label="Nationality">
                    <Select value={maid.nationality || undefined} onValueChange={(v) => setMaid({ ...maid, nationality: v })}>
                      <SelectTrigger className={selTrigger}><SelectValue placeholder="Select nationality" /></SelectTrigger>
                      <SelectContent>
                        {["Filipino maid","Indian maid","Indonesian maid","Myanmar maid","Sri Lankan maid"].map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </Field2>
                  <Field2 label="Work Permit No.">
                    <input className={inp} value={maid.workPermitNo} onChange={(e) => setMaid({ ...maid, workPermitNo: e.target.value })} placeholder="e.g. G1234567P" />
                  </Field2>
                  <Field2 label="FIN No.">
                    <input className={inp} value={maid.finNo} onChange={(e) => setMaid({ ...maid, finNo: e.target.value })} placeholder="e.g. G1234567P" />
                  </Field2>
                  <Field2 label="Passport No.">
                    <input className={inp} value={maid.passportNo} onChange={(e) => setMaid({ ...maid, passportNo: e.target.value })} placeholder="Passport number" />
                  </Field2>
                  <Field2 label="Passport expiry date">
                    <input type="date" className={inp} value={maid.passportExpiryDate || ""} onChange={(e) => setMaid({...maid,passportExpiryDate:e.target.value})} />
                  </Field2>
                  <Field2 label="Monthly Salary">
                    <input className={inp} value={maid.salary} onChange={(e) => setMaid({ ...maid, salary: e.target.value })} placeholder="e.g. $800" />
                  </Field2>
                  <Field2 label="Number of Off-days">
                    <input className={inp} value={maid.numberOfOffDays} onChange={(e) => setMaid({ ...maid, numberOfOffDays: e.target.value })} placeholder="e.g. 4" />
                  </Field2>
                  <Field2 label="Compensation (No Offday)">
                    <input className={inp} value={maid.compensationNoOffday} onChange={(e) => setMaid({ ...maid, compensationNoOffday: e.target.value })} placeholder="If agreed" />
                  </Field2>
                  <Field2 label="Name of Maid Replaced">
                    <input className={inp} value={maid.nameOfReplacement} onChange={(e) => setMaid({ ...maid, nameOfReplacement: e.target.value })} placeholder="Previous maid's name" />
                  </Field2>
                  <Field2 label="Passport of Maid Replaced">
                    <input className={inp} value={maid.passportOfMaid} onChange={(e) => setMaid({ ...maid, passportOfMaid: e.target.value })} placeholder="Previous passport no." />
                  </Field2>
                </div>
                {/* Photo column */}
                <div className="flex flex-col items-center pt-0.5">
                  <div className="overflow-hidden border border-gray-200 bg-gray-50 shadow-sm" style={{ width: 110, height: 136 }}>
                    {maidPhoto ? (
                      <img src={maidPhoto} alt={maid.name} className="h-full w-full object-cover object-top" />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center text-gray-300">
                        <User className="h-8 w-8" />
                        <span className="mt-1 text-[11px] text-gray-400 font-medium">No photo</span>
                      </div>
                    )}
                  </div>
                      {maid.referenceCode && (
                    <span className="mt-1.5 rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                      Ref: {maid.referenceCode}
                    </span>
                  )}
                </div>
              </div>
            </Panel>

            {showStepTabs && (
              <div className="flex justify-between">
                <button onClick={() => setActiveStep(1)} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-[13px] font-bold text-gray-700 hover:bg-gray-50 transition-colors">
                  <ChevronLeft className="h-4 w-4" /> Back to Agency
                </button>
                <button onClick={() => setActiveStep(3)} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-[13px] font-bold text-white hover:bg-violet-700 transition-colors">
                  Next: Employer Info <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ═══ STEP 1: AGENCY ═══ */}
        {showStepTwo && (
          <div className="ecp-section space-y-3">
            <Panel title="Agency Information" icon={<Building2 className="h-3.5 w-3.5 text-white" />} color="sky">
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <Field2 label="Case / Agency Registration Number">
                  <input id="contract-case-reference" aria-required={isCreateMode} aria-invalid={saveValidationError === "case-reference"} aria-describedby={saveValidationError === "case-reference" ? "contract-case-reference-error" : undefined} className={`${inp} ${saveValidationError === "case-reference" ? "border-red-500 ring-1 ring-red-300" : ""}`} value={agency.caseReferenceNumber} onChange={(e) => { setAgency({ ...agency, caseReferenceNumber: e.target.value }); if (saveValidationError === "case-reference") setSaveValidationError(null); }} placeholder="Enter case or agency registration number" />
                  {saveValidationError === "case-reference" ? <p id="contract-case-reference-error" role="alert" className="mt-1 text-xs font-semibold text-red-700">Enter the case or agency registration number.</p> : <p className="mt-1 text-[11px] text-slate-500">Required when adding a new employer contract.</p>}
                </Field2>
                <Field2 label="Agency branch"><input className={inp} value={agency.branch} onChange={e=>setAgency({...agency,branch:e.target.value})}/></Field2>
                <Field2 label="Maid arrival date"><input type="date" className={inp} value={agency.arrivalDate} onChange={e=>setAgency({...agency,arrivalDate:e.target.value})}/></Field2>
                <Field2 label="Deployment date"><input type="date" className={inp} value={agency.deploymentDate} onChange={e=>setAgency({...agency,deploymentDate:e.target.value})}/></Field2>
                <Field2 label="Contract Date">
                  <input className={inp} value={agency.contractDate} onChange={(e) => setAgency({ ...agency, contractDate: e.target.value })} placeholder="YYYY-MM-DD" />
                </Field2>
                <div className="col-span-2">
                  <Field2 label="Date of Employment">
                    <DatePicker day={agency.dateOfEmploymentDay} month={agency.dateOfEmploymentMonth} year={agency.dateOfEmploymentYear}
                      onDay={(v) => setAgency({ ...agency, dateOfEmploymentDay: v })} onMonth={(v) => setAgency({ ...agency, dateOfEmploymentMonth: v })} onYear={(v) => setAgency({ ...agency, dateOfEmploymentYear: v })} />
                  </Field2>
                </div>

                {/* Fee breakdown sub-grid */}
                <div className="col-span-2">
                  <div className="rounded-lg border border-sky-100 bg-sky-50 p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700 mb-2.5">Fee Breakdown</p>
                    {pricePlans.length > 0 && <div className="mb-3 flex flex-wrap items-end gap-2">
                      <label className="min-w-52 flex-1 text-[11px] font-semibold text-sky-800">Fill fees from a price plan
                        <select value={selectedPricePlanId} onChange={(event) => {
                          const id=event.target.value;
                          setSelectedPricePlanId(id);
                          const selected=pricePlans.find(p=>p.id===id);
                          setAgency(old=>({...old,pricePlanId:id,...(selected?{priceNote:selected.note,priceComments:selected.comments,
                            ...Object.fromEntries(PRICE_PLAN_FEE_KEYS.filter(key=>selected.fees[key]?.trim()).map(key=>[key,selected.fees[key]]))}:{})}));
                        }} className="mt-1 h-9 w-full rounded-md border border-sky-200 bg-white px-2 text-xs font-medium text-slate-700">
                          <option value="">Choose a price plan</option>
                          {pricePlans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}{plan.isDefault ? " (Default)" : ""}</option>)}
                        </select>
                      </label>

                    </div>}
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 sm:grid-cols-4">
                      {[
                        {label:"POEA Fee",key:"poeaFee",ph:"$0.00"},
                        {label:"Price plan note",key:"priceNote",ph:"Note"},
                        {label:"Comments",key:"priceComments",ph:"Comments"},
                        { label: "Invoice Number", key: "invoiceNumber", ph: "1" },
                        { label: "Service Fee", key: "serviceFee", ph: "$0.00" },
                        { label: "Deposit", key: "deposit", ph: "$0.00" },
                        { label: "SIP Fee", key: "sipFee", ph: "$0.00" },
                        { label: "Medical Fee", key: "medicalFee", ph: "$0.00" },
                        { label: "Transport Fee", key: "transportFee", ph: "$0.00" },
                        { label: "Document Fee", key: "documentFee", ph: "$0.00" },
                        { label: "Placement Fee", key: "placementFee", ph: "$0.00" },
                      ].map(({ label, key, ph }) => (
                        <Field2 key={key} label={label}>
                          <input className={`${inp} bg-white`} value={agency[key as keyof typeof agency] as string}
                            onChange={(e) => setAgency({ ...agency, [key]: e.target.value })} placeholder={ph} />
                        </Field2>
                      ))}
                    </div>
                  </div>
                </div>

                <Field2 label="Insurance Fee">
                  <input className={inp} value={agency.insuranceFee} onChange={(e) => setAgency({ ...agency, insuranceFee: e.target.value })} placeholder="$0.00" />
                </Field2>
                <div className="col-span-1">
                  <Field2 label="Agency Witness">
                    <input className={inp} value={agency.agencyWitness} placeholder="Full name as registered" onChange={e=>setAgency({...agency,agencyWitness:e.target.value})}/>
                  </Field2>
                  <Field2 label="EA personnel registration">
                    <input className={inp} value={agency.representativeReg} onChange={e=>setAgency({...agency,representativeReg:e.target.value})}/>
                  </Field2>
                </div>
              </div>
            </Panel>

            {showStepTabs && (
              <div className="flex justify-end">
                <button onClick={() => setActiveStep(2)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-bold text-white hover:bg-emerald-700 transition-colors">
                  Next: Maid Info <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ═══ STEP 3: EMPLOYER, SPOUSE, FAMILY ═══ */}
        {showStepThree && (
          <div className="ecp-section space-y-3">
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">

              {/* Employer */}
              <Panel title="Employer Details" icon={<User className="h-3.5 w-3.5 text-white" />} color="violet">
                {(isCreateMode||!employer.name.trim())&&<EmployerPicker choose={(details,ref,priorSpouse,members)=>{
                  const changedEmployer = Boolean(agency.employerSourceRef && agency.employerSourceRef !== ref);
                  if(!window.confirm(changedEmployer
                    ? "Replace the employer and household and clear the previous fees, employment dates and WP link?"
                    : "Use the selected employer and household details? Confirm they are still current."))return;
                  const keys=["name","gender","dateOfBirthDay","dateOfBirthMonth","dateOfBirthYear","nationality","residentialStatus","nric","addressLine1","addressLine2","postalCode","typeOfResidence","occupation","company","email","residentialPhone","mobileNumber","monthlyCombinedIncome","monthlyContribution"];
                  setEmployer(old=>({...old,...Object.fromEntries(keys.map(k=>[k,toText(details[k])])),
                    existingEmployer:"",existingEmployerNric:"",dateOfEmployment:""}));
                  setSpouse(old=>({...old,...Object.fromEntries(Object.keys(old).map(k=>[k,toText(priorSpouse[k])]))}));
                  setFamilyMembers(members.length ? members.map(member=>({
                    ...emptyFamilyMember(),
                    ...Object.fromEntries(Object.keys(emptyFamilyMember()).map(k=>[k,toText(member[k])])),
                    birthCertIcFin:toText(member.birthCertIcFin ?? member.birthCert)
                  })) : [emptyFamilyMember()]);
                  setAgency(old=>({...old,employerSourceRef:ref,wpApplicationId:"",wpReference:"",
                    ...(changedEmployer ? resetPartyTerms : {}),
                  }));
                  if (changedEmployer) {
      setPlan(old=>({...old,overrides:{}}));setChosenDrafts([]);uploadsCache.current.clear();
                    setMaid(old => ({...old, wpApplicationType:""}));
                    setSelectedPricePlanId("");
                    setSelectedDocs(new Set());
                    setPackRequest(0);
                  }
                  setSaveValidationError(null);
                  toast.success("Employer details copied. Confirm contact information and household details.");
                }}/>}
                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                  <div className="col-span-2">
                    <Field2 label="Full Name" required>
                      <input id="contract-employer-name" aria-required={isCreateMode} aria-invalid={saveValidationError === "employer-name"} aria-describedby={saveValidationError === "employer-name" ? "contract-employer-name-error" : undefined} className={`${inp} ${saveValidationError === "employer-name" ? "border-red-500 ring-1 ring-red-300" : ""}`} value={employer.name} onChange={(e) => { setEmployer({ ...employer, name: e.target.value }); if (saveValidationError === "employer-name") setSaveValidationError(null); }} placeholder="Employer's full legal name" />
                      {saveValidationError === "employer-name" && <p id="contract-employer-name-error" role="alert" className="mt-1 text-xs font-semibold text-red-700">Enter the employer's full legal name.</p>}
                    </Field2>
                  </div>
                  <Field2 label="Gender">
                    <RadioGroup name="emp-gender" options={["Male","Female"]} value={employer.gender} onChange={(v) => setEmployer({ ...employer, gender: v })} accent="violet" />
                  </Field2>
                  <Field2 label="Date of Birth">
                    <DatePicker day={employer.dateOfBirthDay} month={employer.dateOfBirthMonth} year={employer.dateOfBirthYear}
                      onDay={(v) => setEmployer({ ...employer, dateOfBirthDay: v })} onMonth={(v) => setEmployer({ ...employer, dateOfBirthMonth: v })} onYear={(v) => setEmployer({ ...employer, dateOfBirthYear: v })} />
                  </Field2>
                  <Field2 label="Nationality">
                    <Select value={employer.nationality || undefined} onValueChange={(v) => setEmployer({ ...employer, nationality: v })}>
                      <SelectTrigger className={selTrigger}><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{NATIONALITY_OPTIONS.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
                    </Select>
                  </Field2>
                  <Field2 label="Residential Status">
                    <Select value={employer.residentialStatus || undefined} onValueChange={(v) => setEmployer({ ...employer, residentialStatus: v })}>
                      <SelectTrigger className={selTrigger}><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{["Singapore Citizen","Singapore Permanent Resident","Employment Pass","S Pass","Work Permit"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </Field2>
                  <Field2 label="NRIC / FIN / Passport">
                    <input className={inp} value={employer.nric} onChange={(e) => setEmployer({ ...employer, nric: e.target.value })} placeholder="e.g. S1234567A" />
                  </Field2>
                  <Field2 label="Postal Code">
                    <input className={inp} value={employer.postalCode} onChange={(e) => setEmployer({ ...employer, postalCode: e.target.value })} placeholder="6-digit code" />
                  </Field2>
                  <div className="col-span-2">
                    <Field2 label="Address (Line 1)">
                      <input className={inp} value={employer.addressLine1} onChange={(e) => setEmployer({ ...employer, addressLine1: e.target.value })} placeholder="Street address, unit no." />
                    </Field2>
                  </div>
                  <div className="col-span-2">
                    <Field2 label="Address (Line 2)">
                      <input className={inp} value={employer.addressLine2} onChange={(e) => setEmployer({ ...employer, addressLine2: e.target.value })} placeholder="Block / building name (optional)" />
                    </Field2>
                  </div>
                  <div className="col-span-2">
                    <Field2 label="Type of Residence">
                      <div className="flex flex-wrap gap-1.5">
                        {["HDB 2-ROOM","HDB 3-ROOM","HDB 4-ROOM","HDB 5-ROOM","HDB Executive","Condo","Terrace","Bungalow"].map((t) => (
                          <label key={t} className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all ${employer.typeOfResidence === t ? "border-violet-400 bg-violet-50 text-violet-800" : "border-gray-200 text-gray-600 hover:border-gray-300 bg-gray-50"}`}>
                            <input type="radio" name="residence" checked={employer.typeOfResidence === t} onChange={() => setEmployer({ ...employer, typeOfResidence: t })} className="sr-only" />
                            {employer.typeOfResidence === t && <Check className="h-2.5 w-2.5 text-violet-600" />}
                            {t}
                          </label>
                        ))}
                      </div>
                    </Field2>
                  </div>
                  <Field2 label="Occupation">
                    <input className={inp} value={employer.occupation} onChange={(e) => setEmployer({ ...employer, occupation: e.target.value })} placeholder="e.g. Manager" />
                  </Field2>
                  <Field2 label="Company Name">
                    <input className={inp} value={employer.company} onChange={(e) => setEmployer({ ...employer, company: e.target.value })} placeholder="Company name" />
                  </Field2>
                  <div className="col-span-2">
                    <Field2 label="Email Address">
                      <input type="email" className={inp} value={employer.email} onChange={(e) => setEmployer({ ...employer, email: e.target.value })} placeholder="email@example.com" />
                    </Field2>
                  </div>
                  <Field2 label="Residential Phone">
                    <PhoneNumberInput className={phoneInp} value={employer.residentialPhone} onChange={(v) => setEmployer({ ...employer, residentialPhone: v })} />
                  </Field2>
                  <Field2 label="Handphone Number (WhatsApp for e-sign)">
                    <PhoneNumberInput className={phoneInp} value={employer.mobileNumber} onChange={(v) => setEmployer({ ...employer, mobileNumber: v })} />
                  </Field2>
                  <div className="col-span-2">
                    <Field2 label="Monthly Combined Income">
                      <Select value={employer.monthlyContribution || undefined} onValueChange={(v) => setEmployer({ ...employer, monthlyContribution: v })}>
                        <SelectTrigger className={selTrigger}><SelectValue placeholder="-- Select --" /></SelectTrigger>
                        <SelectContent>{INCOME_OPTIONS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                      </Select>
                    </Field2>
                  </div>
                  <div className="col-span-2">
                    <Field2 label="Notification of Assessment" hint="Annual Income or Bank Statement">
                      <div className="flex items-center gap-1.5">
                        <Select value={notificationDate.year || undefined} onValueChange={(v) => setNotificationDate({ ...notificationDate, year: v })}>
                          <SelectTrigger className={`${selTrigger} w-24`}><SelectValue placeholder="Year" /></SelectTrigger>
                          <SelectContent>{Array.from({ length: 20 }, (_, i) => <SelectItem key={i} value={String(2010 + i)}>{2010 + i}</SelectItem>)}</SelectContent>
                        </Select>
                        <Select value={notificationDate.month || undefined} onValueChange={(v) => setNotificationDate({ ...notificationDate, month: v })}>
                          <SelectTrigger className={`${selTrigger} w-36`}><SelectValue placeholder="-- Month --" /></SelectTrigger>
                          <SelectContent>{MONTHS.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </Field2>
                  </div>
                  <Field2 label="Existing Employer">
                    <input className={inp} value={employer.existingEmployer} onChange={(e) => setEmployer({ ...employer, existingEmployer: e.target.value })} placeholder="Previous employer name" />
                  </Field2>
                  <Field2 label="Existing Employer NRIC">
                    <input className={inp} value={employer.existingEmployerNric} onChange={(e) => setEmployer({ ...employer, existingEmployerNric: e.target.value })} placeholder="e.g. S1234567A" />
                  </Field2>
                </div>
              </Panel>

              {/* Spouse */}
              <Panel title="Spouse Details" icon={<Users className="h-3.5 w-3.5 text-white" />} color="violet">
                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                  <div className="col-span-2">
                    <Field2 label="Spouse's Full Name">
                      <input className={inp} value={spouse.name} onChange={(e) => setSpouse({ ...spouse, name: e.target.value })} placeholder="Full legal name" />
                    </Field2>
                  </div>
                  <Field2 label="Gender">
                    <RadioGroup name="sp-gender" options={["Male","Female"]} value={spouse.gender} onChange={(v) => setSpouse({ ...spouse, gender: v })} accent="violet" />
                  </Field2>
                  <Field2 label="Date of Birth">
                    <DatePicker day={spouse.dateOfBirthDay} month={spouse.dateOfBirthMonth} year={spouse.dateOfBirthYear}
                      onDay={(v) => setSpouse({ ...spouse, dateOfBirthDay: v })} onMonth={(v) => setSpouse({ ...spouse, dateOfBirthMonth: v })} onYear={(v) => setSpouse({ ...spouse, dateOfBirthYear: v })} />
                  </Field2>
                  <Field2 label="Nationality">
                    <Select value={spouse.nationality || undefined} onValueChange={(v) => setSpouse({ ...spouse, nationality: v })}>
                      <SelectTrigger className={selTrigger}><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{NATIONALITY_OPTIONS.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
                    </Select>
                  </Field2>
                  <Field2 label="Residential Status">
                    <Select value={spouse.residentialStatus || undefined} onValueChange={(v) => setSpouse({ ...spouse, residentialStatus: v })}>
                      <SelectTrigger className={selTrigger}><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{["Singapore Citizen","Singapore Permanent Resident","Employment Pass","S Pass","Work Permit"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </Field2>
                  <Field2 label="Spouse NRIC / FIN / PP">
                    <input className={inp} value={spouse.nric} onChange={(e) => setSpouse({ ...spouse, nric: e.target.value })} placeholder="e.g. S1234567B" />
                  </Field2>
                  <Field2 label="Occupation">
                    <input className={inp} value={spouse.occupation} onChange={(e) => setSpouse({ ...spouse, occupation: e.target.value })} placeholder="e.g. Housewife" />
                  </Field2>
                  <div className="col-span-2">
                    <Field2 label="Company Name">
                      <input className={inp} value={spouse.company} onChange={(e) => setSpouse({ ...spouse, company: e.target.value })} placeholder="Company name (if applicable)" />
                    </Field2>
                  </div>
                </div>
              </Panel>
            </div>

            {/* Family Members — 2 per row */}
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              {familyMembers.map((fm, idx) => (
                <Panel key={idx} title={`${ordinal(idx + 1)} Family Member`} icon={<User className="h-3.5 w-3.5 text-white" />} color="amber"
                  action={familyMembers.length > 1 ? (
                    <button type="button" onClick={() => removeFamilyMember(idx)}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/30 transition-colors">
                      <X className="h-3 w-3" /> Remove
                    </button>
                  ) : undefined}>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                    <div className="col-span-2">
                      <Field2 label="Full Name">
                        <input className={inp} value={fm.name} onChange={(e) => updateFamilyMember(idx, "name", e.target.value)} placeholder="Full name" />
                      </Field2>
                    </div>
                    <div className="col-span-2">
                      <Field2 label="Relationship">
                        <div className="flex flex-wrap gap-1.5">
                          {["Daughter","Son","Father","Mother","Father-in-Law","Mother-in-Law"].map((opt) => (
                            <label key={opt} className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all ${fm.relationship === opt ? "border-amber-400 bg-amber-50 text-amber-800" : "border-gray-200 text-gray-600 bg-gray-50 hover:border-gray-300"}`}>
                              <input type="radio" name={`fm-type-${idx}`} checked={fm.relationship === opt} onChange={() => updateFamilyMember(idx, "relationship", opt)} className="sr-only" />
                              {fm.relationship === opt && <Check className="h-2.5 w-2.5 text-amber-600" />}
                              {opt}
                            </label>
                          ))}
                        </div>
                      </Field2>
                    </div>
                    <Field2 label="Birth Cert / IC / FIN">
                      <input className={inp} value={fm.birthCertIcFin} onChange={(e) => updateFamilyMember(idx, "birthCertIcFin", e.target.value)} placeholder="ID number" />
                    </Field2>
                    <Field2 label="Date of Birth">
                      <DatePicker day={fm.dateOfBirthDay} month={fm.dateOfBirthMonth} year={fm.dateOfBirthYear}
                        onDay={(v) => updateFamilyMember(idx, "dateOfBirthDay", v)} onMonth={(v) => updateFamilyMember(idx, "dateOfBirthMonth", v)} onYear={(v) => updateFamilyMember(idx, "dateOfBirthYear", v)} />
                    </Field2>
                  </div>
                </Panel>
              ))}

              <button type="button" onClick={addFamilyMember}
                className="col-span-1 xl:col-span-2 flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-amber-300 bg-amber-50 px-4 py-3 text-[13px] font-bold text-amber-700 hover:bg-amber-100 transition-colors">
                <Plus className="h-4 w-4" /> Add Family Member
              </button>
            </div>

            {showStepTabs && (
              <div className="flex justify-between">
                <button onClick={() => setActiveStep(2)} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-[13px] font-bold text-gray-700 hover:bg-gray-50 transition-colors">
                  <ChevronLeft className="h-4 w-4" /> Back
                </button>
                <button onClick={() => setActiveStep(4)} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-[13px] font-bold text-white hover:bg-amber-600 transition-colors">
                  Next: Documents <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ═══ STEP 4: DOCUMENTS ═══ */}
        {(showStepFour || packRequest > 0) && (
          <div hidden={!showStepFour} className="ecp-section w-full space-y-3">
            <div className="-mx-4 w-[calc(100%+2rem)] overflow-hidden rounded-md border border-blue-300 bg-white shadow-sm">
              <div className="flex items-center gap-2 border-b border-blue-300 bg-[#9fc5e8] px-3 py-2 sm:px-4">
                <FilePlus2 className="h-4 w-4 text-blue-900" />
                <h3 className="text-[13px] font-bold text-blue-950">Contract Documents &amp; Forms</h3>
                <span className="ml-auto shrink-0 text-xs font-medium text-blue-950">
                  {uploadedDocuments.length} {uploadedDocuments.length===1?"file":"files"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-b border-blue-200 bg-slate-50 px-4 py-3">
                {permitAccess && <>
                  <button type="button" disabled={isSubmitting} onClick={() => {assignDraftReference(); prepareForms();}}
                    className="rounded-lg bg-blue-800 px-4 py-2 text-[13px] font-semibold text-white hover:bg-blue-900">Auto-fill all 12 documents</button>
                  <button type="button" className="rounded-lg bg-teal-700 px-4 py-2 text-[13px] font-semibold text-white hover:bg-teal-800" disabled={isSubmitting} onClick={()=>setPermitOpen(true)}>
                    {agency.wpApplicationId?"Edit WP draft":"Import WP draft"}
                  </button>
                </>}
                <button type="button" onClick={() => setBulkUploadOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-[13px] font-bold text-white hover:bg-amber-700">
                  <Upload className="h-3.5 w-3.5" /> Bulk upload
                </button>
                {permitAccess && <span className="text-[13px] text-slate-600 sm:ml-auto">
                  {!employer.name.trim()||!maid.name.trim()?"Draft • Missing details stay blank.":plan.enabled.length ? "Saving updates "+plan.enabled.length+" enabled "+(plan.enabled.length===1?"form.":"forms.") : "Automatic drafts are off."}
                </span>}
              </div>
              {permitAccess && <AgencyTemplateLibrary key={refCode} source={packSource} plan={plan} disabled={isSubmitting||isLoading}
                attach={file=>{clearFilter();updateCategoryUploads(file.category,old=>mergeUploadedFiles(old,[file]))}}/>}
              {refCode && !isCreateMode && !isLoading && (
                <details ref={signingPanel} className="scroll-mt-24 border-b border-blue-200">
                  <summary className="cursor-pointer bg-slate-50 px-4 py-2 text-sm font-semibold text-blue-950">
                    In-person signing{chosenDrafts.length ? " ("+chosenDrafts.length+" selected)" : ""}
                  </summary>
                  <CaseSigning onRows={setSignRows} savedToken={automation.token} pickedDrafts={chosenDrafts} resetDrafts={()=>setChosenDrafts([])} source={packSource} onComplete={completeCaseField} key={refCode} reference={refCode} files={uploadedDocuments} selected={selectedSigningDocuments} employer={employer.name} worker={maid.name} representative={agency.agencyWitness} dirty={dirty}/>
                </details>
              )}
              {permitAccess && <div className="border-b border-blue-200 bg-slate-50">
                {generatedReference && generatedReference === agency.caseReferenceNumber && (
                  <p className="px-4 pb-2 text-sm">Generated case reference <strong>{generatedReference}</strong>. Change it in Agency if this case already has a number.</p>
                )}
                {!!importNotes.length && <ul className="mx-4 list-disc rounded bg-amber-50 p-4 pl-8 text-sm text-amber-950">
                  {importNotes.map(note => <li key={note}>{note}</li>)}
                </ul>}
                {packRequest>0&&<Suspense fallback={<p className="p-4">Opening document review…</p>}>
                  <ContractPackReview selectionRef={reviewSelection} key={packRequest} source={packSource} confirmFees={fees=>{setAgency(old=>({...old,...fees}));toast.success("Fees copied. Save the contract to retain them.");}} plan={plan} updatePlan={updatePlan} focus={focusDraft} save={()=>void submitContract()}/>
                </Suspense>}
                {agency.wpApplicationId && <div className="flex flex-wrap items-center gap-3 px-4 py-2 text-sm">
                  <span>Linked WP draft · {agency.wpReference}</span>
                  <button type="button" className="text-sm text-slate-700 underline" onClick={()=>{
                    if(!window.confirm("Unlink the WP draft? Existing contract details and PDF copies will remain. Review them before signing."))return;
                    setAgency(old=>({...old,wpApplicationId:"",wpReference:""}));setSelectedDocs(new Set());
                  }}>Unlink</button>
                </div>}
                {permitOpen && createPortal(<div className="fixed inset-0 z-[1000] overflow-auto overscroll-contain bg-slate-50 text-slate-900" role="dialog" aria-modal="true" aria-label="WP draft and fillable forms">
                  <Suspense fallback={<p className="p-6">Opening WP forms...</p>}>
                    <PermitForms contract={permitWorkspace}/>
                  </Suspense>
                </div>,document.body)}
                {showWpFiles && <>
                  <p className="px-4 text-sm font-semibold">Attached WP and contract documents</p>
                  <p className="px-4 text-xs">Save the contract before sending selected copies for signing.</p>
                  <CategoryFileUpload category={wpCategory} refCode={refCode||agency.caseReferenceNumber||"temp"}
                    uploads={categoryUploads[wpCategory]} onUpload={updater=>updateCategoryUploads(wpCategory,updater)}
                    isSelected={file=>selectedDocs.has(docKey(file))} onToggleSelection={file=>toggleDoc(docKey(file))}/>
                </>}
              </div>}
              {permitAccess && (
                <details className="border-b border-blue-200">
                  <summary className="cursor-pointer bg-slate-50 px-4 py-2 text-sm font-semibold text-blue-950">
                    Automatic drafts
                    {plan.enabled.some(id => automation.entries[id]?.error || automation.entries[id]?.conflicts.length) &&
                      <span className="ml-2 text-amber-800">Review required</span>}
                  </summary>
                  <ContractDraftManager state={automation} plan={plan} change={updatePlan} progress={progress} busy={isSubmitting} dirty={dirty}
                    edit={id=>{setFocusDraft(id);setPackRequest(n=>n+1);window.setTimeout(()=>document.querySelector('[aria-label="Contract PDF drafts"]')?.scrollIntoView(),100)}}
                    save={ids=>void submitContract(ids)} files={uploadedDocuments} reference={refCode}
                    signing={signRows} chosen={chosenDrafts} pick={setChosenDrafts}
                    reviewSigning={()=>{
                      if(signingPanel.current){
                        signingPanel.current.open=true;
                        signingPanel.current.scrollIntoView();
                      }
                    }}/>
                </details>
              )}
              <div className="flex flex-wrap items-center gap-3 border-b bg-slate-50 px-4 py-2">
                <label className="relative min-w-0 flex-[1_1_14rem]">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400"/>
                  <input type="search" aria-label="Search forms and files" placeholder="Search forms and files" value={formSearch} onChange={e=>setFormSearch(e.target.value)}
                    className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-2 text-sm"/>
                </label>
                {(query||filesOnly)&&!!formRows.length&&<button type="button" className="text-sm font-semibold text-blue-800 hover:underline" onClick={clearFilter}>Clear filters</button>}
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={filesOnly} onChange={e=>setFilesOnly(e.target.checked)}/>With files only
                </label>
              </div>
              {permitAccess && !filesOnly && library.controls}
              <div className="divide-y divide-slate-200">
                {!formRows.length&&!showWpFiles&&<p className="p-4 text-sm">No matching forms. <button type="button" onClick={clearFilter} className="text-blue-800 underline">Show all forms</button></p>}
                {formRows.map(section=>(
                  <section key={section.title}>
                    <CategoryFileUpload compact links={permitAccess&&!filesOnly?library.links(section.title):null}
                      protectedUrls={managedUrls}
                      editFillable={permitAccess && refCode && !isCreateMode ? file=>{
                        if(dirty)return toast.warning("Save contract changes before editing a document.");
                        try{reviewSelection.current?.check()}catch{return toast.warning("Apply or cancel the pending preview edits first.")}
                        setEditingFile(file);
                      }:undefined}
                      category={section.title}
                      refCode={refCode || agency.caseReferenceNumber || "temp"}
                      uploads={categoryUploads[section.title] ?? []}
                      onUpload={(updater) => updateCategoryUploads(section.title, updater)}
                      isSelected={(file) => selectedDocs.has(docKey(file))}
                      onToggleSelection={(file) => toggleDoc(docKey(file))}
                    />
                  </section>
                ))}
              </div>
            </div>

            {refCode && !isCreateMode && <ContractSigningStatus refCode={refCode} />}

            <p className="text-center text-[12px] text-gray-400 font-medium">
              PDF and Excel (.xlsx) files are supported for document storage.
            </p>

            {showStepTabs && (
              <div className="flex justify-start">
                <button onClick={() => setActiveStep(3)} className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-[13px] font-bold text-gray-700 hover:bg-gray-50 transition-colors">
                  <ChevronLeft className="h-4 w-4" /> Back
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── Bottom action bar ── */}
        {isCreateMode ? (
          <div className="sticky bottom-0 z-40 -mx-4 px-4 pb-4 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white/95 px-4 py-3 shadow-xl backdrop-blur-md">
              <p className="text-[13px] font-medium text-gray-600">{requireEmployerName ? "Enter the employer name to save. You can add a worker later." : "Save a draft with just the case reference and date. Add the employer and worker later."}</p>
              <button type="button" onClick={() => void submitContract()} disabled={isSubmitting}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-[14px] font-bold text-white shadow-md hover:bg-emerald-700 active:scale-95 disabled:opacity-50 disabled:cursor-default transition-all">
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {isSubmitting ? "Saving…" : "Save Contract"}
              </button>
            </div>
          </div>
        ) : (
          <div className="sticky bottom-0 z-40 -mx-4 px-4 pb-4">
            <div className="rounded-xl border border-gray-200 bg-white/95 shadow-xl backdrop-blur-md px-4 py-3">
              {hiddenCount>0 && <p className="mb-2 text-sm text-amber-800">{hiddenCount} selected file(s) outside this filter. <button type="button" className="underline" onClick={clearFilter}>Show all</button></p>}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className={uploadedDocuments.length?"flex flex-wrap items-center gap-2":"hidden"}>
                  <button type="button" disabled={!allDocKeys.length && !selectedDocs.size} onClick={handleSelectAll}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-[13px] font-bold text-gray-700 hover:border-gray-300 hover:bg-gray-50 transition-colors">
                    <Check className="h-3.5 w-3.5" />
                    {allSelected || hiddenCount ? "Clear selection" : query ? "Select shown" : "Select saved files"}
                  </button>
                  <button type="button" onClick={() => void handleDownloadSelected()} disabled={selectedDocs.size === 0 || isDownloadingSelected}
                    className="inline-flex max-sm:disabled:hidden items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-[13px] font-bold text-sky-700 hover:bg-sky-100 disabled:opacity-40 disabled:cursor-default transition-colors">
                    {isDownloadingSelected ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                    {isDownloadingSelected ? "Preparing…" : "Download saved files"}
                    {selectedDocs.size > 0 && <span className="rounded-full bg-sky-200 px-1.5 py-0.5 text-[11px] font-black">{selectedDocs.size}</span>}
                  </button>
                  <button type="button" onClick={handleOpenESignSetup} disabled={!selectedSigningDocuments.length}
                    className="inline-flex max-sm:disabled:hidden min-h-10 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-[13px] font-bold text-white hover:bg-blue-700 disabled:cursor-default disabled:opacity-40 transition-colors">
                    <FileCheck2 className="h-3.5 w-3.5" /> Send selected files for E-Sign
                    {selectedSigningDocuments.length > 0 && <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[11px] font-black">{selectedSigningDocuments.length}</span>}
                  </button>
                </div>
                <button type="button" onClick={() => void submitContract()} disabled={isSubmitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-[14px] font-bold text-white shadow-md hover:bg-emerald-700 active:scale-95 disabled:opacity-50 disabled:cursor-default transition-all">
                  {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {isSubmitting ? "Saving…" : "Submit & Save"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <BulkUploadModal open={bulkUploadOpen} onClose={() => setBulkUploadOpen(false)} refCode={refCode || agency.caseReferenceNumber || "temp"} onUploadComplete={handleBulkUploadComplete} onImportDraft={handleLocalContractImport} />

      {showBackToTop && (
        <button type="button" onClick={scrollToTop}
          className={`fixed right-6 z-50 flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-[13px] font-bold text-white shadow-xl hover:bg-emerald-700 active:scale-95 transition-all ${isCreateMode ? "bottom-6" : "bottom-20"}`}>
          <ArrowUp className="h-3.5 w-3.5" /> Top
        </button>
      )}
    </>
  );
};

export default EmploymentContractPage;
