import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle, ArrowDownToLine, ArrowRight, BadgeCheck, Check, ChevronLeft, ChevronRight,
  CircleAlert, Clock3, Copy, FileSpreadsheet, Filter, LoaderCircle, MessageCircle, RefreshCw,
  Search, ShieldCheck, Sparkles, Trash2, Upload, Users, X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import QRCode from "qrcode";
import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import { adminPath } from "@/lib/routes";

type ReferralLead = {
  id: string;
  name: string;
  phone: string;
  country: string;
  source: string;
  preferredLanguage: string;
  referrerName?: string;
  referrerPhone?: string;
  notes?: string;
  telegramJoined?: boolean;
  telegramStartedAt?: string | null;
  telegramInviteExpiresAt?: string | null;
  whatsappConsentAt?: string | null;
  whatsappConsentWithdrawnAt?: string | null;
  whatsappConsentSource?: string;
  whatsappOptInExpiresAt?: string | null;
  interestStatus: "new" | "interested" | "not_interested" | "replied";
  leadClassification?: "new_applicant" | "existing_applicant" | "referral" | "general_enquiry" | "unknown";
  leadHunterStatus?: "classified" | "not_configured" | "failed";
  eligibleForNextStep?: boolean;
  staffReviewRequired?: boolean;
  lastDeliveryStatus: "not_sent" | "accepted" | "delivered" | "failed";
  lastMessageAt: string | null;
  possibleDuplicateOf?: string;
  createdAt: string;
};

type ReferralLeadResponse = {
  leads: ReferralLead[];
  total: number;
  page: number;
  pageCount: number;
  countries: string[];
  summary: { total: number; telegramJoined: number; telegramNotStarted: number; interested: number; needsReview: number; whatsappOptedIn: number; imported: number; acceptedByMake: number; failed: number; countries: number };
};

type AutomationInventory = { workflows: Array<{ id: string; configured: boolean; scenarioStatus?: string }> };
type AutomationState = { referral: boolean | null; agent1: boolean | null; broadcast: boolean | null; whatsapp: boolean | null };
type WhatsAppAutomationStatus = { makeConfigured?: boolean; referralWelcomeConfigured?: boolean; automationSecretConfigured?: boolean; aiAutoReplyEnabled?: boolean };
type Segment = "all" | "joined" | "notStarted" | "review";

const normalizeHeader = (value: unknown) => String(value ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
const phoneHeader = (value: string) => /^(phone|phoneno|phonenumber|mobile|mobileno|mobilenumber|whatsapp|whatsappno|whatsappnumber|contact|contactno|contactnumber|contactphone|telephone|tel|maidphone|maidphoneno|maidphonenumber|maidmobile|maidmobilenumber|maidwhatsapp|maidwhatsappno|maidwhatsappnumber|referredphone|referredphonenumber)$/.test(value);
const embeddedPhonePattern = /\+?\d[\d\s().-]*\d/g;
const parseEmbeddedContact = (value: unknown) => {
  const text = String(value ?? "").trim();
  const matches = [...text.matchAll(embeddedPhonePattern)]
    .map((match) => ({ value: match[0], index: match.index ?? 0 }))
    .filter((match) => {
      const digits = match.value.replace(/\D/g, "").length;
      return digits >= 8 && digits <= 15;
    });
  if (matches.length !== 1) return null;
  const phone = matches[0];
  const name = `${text.slice(0, phone.index)} ${text.slice(phone.index + phone.value.length)}`
    .replace(/^[\s,;|:+-]+|[\s,;|:+-]+$/g, "")
    .trim();
  return name ? { name, phone: phone.value.trim() } : null;
};
const csvCell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
const formatDate = (value: string | null) => value ? new Date(value).toLocaleDateString() : "—";

const request = async <T,>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(path, { ...init, headers: { ...getAgencyAdminAuthHeaders(), ...(init?.headers ?? {}) } });
  const responseText = await response.text();
  let data: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(responseText);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) data = parsed as Record<string, unknown>;
  } catch { /* Report the HTTP status when the server did not return JSON. */ }
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : `Request failed (HTTP ${response.status})`);
  if (!responseText.trim()) throw new Error("The referral API returned an empty response.");
  try { return JSON.parse(responseText) as T; } catch { throw new Error("The referral API returned an invalid response."); }
};

const segmentDetails: Record<Segment, { label: string; description: string }> = {
  all: { label: "All leads", description: "Every referral contact in this view." },
  joined: { label: "Joined Telegram", description: "People who started the agency Telegram bot from their invite." },
  notStarted: { label: "Not joined", description: "Invite can be shared; they must start the bot to subscribe." },
  review: { label: "Staff review", description: "Needs a person to review the referral." },
};

export default function ReferralLeadsPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [data, setData] = useState<ReferralLeadResponse | null>(null);
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState("");
  const [page, setPage] = useState(1);
  const [segment, setSegment] = useState<Segment>("all");
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [classifying, setClassifying] = useState(false);
  const [clearingImports, setClearingImports] = useState(false);
  const [clearImportsOpen, setClearImportsOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ReferralLead | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [inviteLoadingId, setInviteLoadingId] = useState<string | null>(null);
  const [whatsappInviteLoadingId, setWhatsappInviteLoadingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [automation, setAutomation] = useState<AutomationState>({ referral: null, agent1: null, broadcast: null, whatsapp: null });
  const [automationLoading, setAutomationLoading] = useState(true);
  const [referralChatQr, setReferralChatQr] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: "10" });
      if (search.trim()) params.set("q", search.trim());
      if (country) params.set("country", country);
      if (segment !== "all") params.set("segment", segment);
      setData(await request<ReferralLeadResponse>(`/api/ats/referral-leads?${params}`));
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load referral leads");
    } finally { setLoading(false); }
  }, [country, page, search, segment]);

  const loadAutomation = useCallback(async () => {
    setAutomationLoading(true);
    const [inventoryResult, whatsappResult] = await Promise.allSettled([
      request<AutomationInventory>("/api/dashboard/automations"),
      request<WhatsAppAutomationStatus>("/api/whatsapp-broadcast/status"),
    ]);
    const inventory = inventoryResult.status === "fulfilled" ? inventoryResult.value : null;
    const configured = (id: string) => inventory?.workflows.find((workflow) => workflow.id === id)?.configured ?? null;
    const whatsapp = whatsappResult.status === "fulfilled" ? whatsappResult.value : null;
    setAutomation({
      referral: configured("maid-referral"),
      agent1: configured("agent-1-lead-hunter"),
      broadcast: configured("telegram-broadcast"),
      whatsapp: whatsapp ? Boolean(whatsapp.referralWelcomeConfigured && whatsapp.automationSecretConfigured && whatsapp.aiAutoReplyEnabled) : null,
    });
    setAutomationLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void loadAutomation(); }, [loadAutomation]);
  useEffect(() => {
    void QRCode.toDataURL("https://rinzinagency.com/referral-chat", { width: 240, margin: 2, color: { dark: "#073b49", light: "#ffffff" } })
      .then(setReferralChatQr)
      .catch(() => setReferralChatQr(""));
  }, []);

  const importMatrix = async (matrix: unknown[][], defaultSource: string) => {
      if (matrix.length < 2) throw new Error("Add a header row and at least one contact.");
      const headers = matrix[0].map(normalizeHeader);
      const findColumn = (...names: string[]) => headers.findIndex((header) => names.includes(header));
      let nameColumn = findColumn("name", "fullname", "contactname", "referralname", "maidname", "maidfullname", "referredname", "referredpersonname");
      const phoneColumn = headers.findIndex(phoneHeader);
      const countryColumn = findColumn("country", "nationality", "countryoforigin", "maidnationality");
      const sourceColumn = findColumn("source", "referralsource", "leadsource");
      const languageColumn = findColumn("language", "preferredlanguage", "nativelanguage");
      let rows = matrix.slice(1);
      let embeddedPhoneColumn = -1;
      if (phoneColumn < 0) {
        const headerless = nameColumn < 0;
        const candidateRows = headerless ? matrix : rows;
        const columns = headerless
          ? Math.max(...candidateRows.map((row) => row.length))
          : nameColumn >= 0 ? 1 : 0;
        const candidateColumns = headerless
          ? Array.from({ length: columns }, (_, index) => index)
          : nameColumn >= 0 ? [nameColumn] : [];
        const phoneColumnMatches = candidateColumns.map((column) => ({
          column,
          count: candidateRows.filter((row) => parseEmbeddedContact(row[column])).length,
        })).sort((left, right) => right.count - left.count);
        if (phoneColumnMatches[0]?.count > 0 &&
          (phoneColumnMatches.length === 1 || phoneColumnMatches[0].count > phoneColumnMatches[1].count)) {
          embeddedPhoneColumn = phoneColumnMatches[0].column;
          if (headerless) {
            nameColumn = embeddedPhoneColumn;
            rows = matrix;
          }
        }
      }
      if ((nameColumn < 0 || phoneColumn < 0) && embeddedPhoneColumn < 0) {
        throw new Error("Include Name and Phone columns, or a contact column containing each person’s name and phone number. Headerless name-and-phone entries are also detected automatically.");
      }
      rows = rows.filter((row) => row.some((cell) => String(cell ?? "").trim()));
      const leads = rows.map((row) => {
        const embeddedContact = embeddedPhoneColumn >= 0 ? parseEmbeddedContact(row[embeddedPhoneColumn]) : null;
        return {
          name: embeddedPhoneColumn >= 0
            ? embeddedContact?.name ?? String(row[embeddedPhoneColumn] ?? "").trim()
            : String(row[nameColumn] ?? "").trim(),
          phone: embeddedPhoneColumn >= 0
            ? embeddedContact?.phone ?? ""
            : String(row[phoneColumn] ?? "").trim(),
          country: countryColumn >= 0 ? String(row[countryColumn] ?? "").trim() : "",
          source: sourceColumn >= 0 && String(row[sourceColumn] ?? "").trim()
            ? `${defaultSource} · ${String(row[sourceColumn]).trim()}`
            : defaultSource,
          preferredLanguage: languageColumn >= 0 ? String(row[languageColumn] ?? "").trim() : "",
          whatsappConsent: false,
          whatsappConsentSource: "",
        };
      });
      let imported = 0; let duplicateCount = 0; let invalidCount = 0;
      for (let offset = 0; offset < leads.length; offset += 250) {
        const result = await request<{ imported: number; duplicateCount: number; invalidCount: number }>("/api/ats/referral-leads/import", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ leads: leads.slice(offset, offset + 250), defaultSource }),
        });
        imported += result.imported; duplicateCount += result.duplicateCount; invalidCount += result.invalidCount;
      }
      return { imported, duplicateCount, invalidCount };
  };

  const runAgent1OnPending = async (announce = true) => {
    if (classifying) return;
    setClassifying(true);
    let classified = 0;
    let failed = 0;
    try {
      for (let batch = 0; batch < 50; batch += 1) {
        const result = await request<{ processed: number; classified: number; failed: number; remaining: number }>("/api/ats/referral-leads/classify-pending", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ retryFailed: batch === 0 }),
        });
        classified += result.classified;
        failed += result.failed;
        if (!result.processed || !result.remaining) break;
      }
      await load();
      if (announce && (classified || failed)) toast.success(`Agent 1 classified ${classified} lead${classified === 1 ? "" : "s"}${failed ? `; ${failed} need staff review` : "."}`);
      return { classified, failed };
    } catch (classificationError) {
      if (announce) toast.error(classificationError instanceof Error ? classificationError.message : "Agent 1 could not classify the pending leads.");
      return { classified, failed, error: true };
    } finally { setClassifying(false); }
  };

  const showImportSummary = async (result: { imported: number; duplicateCount: number; invalidCount: number }) => {
    toast.success(`Imported ${result.imported}; skipped ${result.duplicateCount} duplicates and ${result.invalidCount} invalid rows.`);
    setPage(1); setSegment("all"); await load();
    if (result.imported) await runAgent1OnPending();
  };

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!/\.(xlsx|xls|csv)$/i.test(file.name) || file.size > 10 * 1024 * 1024) {
      toast.error("Choose an Excel or CSV file smaller than 10 MB."); event.target.value = ""; return;
    }
    setImporting(true);
    try {
      const XLSX = await import("xlsx");
      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) throw new Error("The spreadsheet does not contain a sheet.");
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: "", raw: false });
      await showImportSummary(await importMatrix(matrix, `Spreadsheet: ${file.name}`));
    } catch (importError) { toast.error(importError instanceof Error ? importError.message : "Could not import this spreadsheet."); }
    finally { setImporting(false); event.target.value = ""; }
  };

  const clearImportedLeads = async () => {
    const importedCount = data?.summary.imported ?? 0;
    if (!importedCount) { toast.error("There are no spreadsheet-imported leads to clear."); return; }
    setClearingImports(true);
    try {
      const result = await request<{ deleted: number }>("/api/ats/referral-leads/imported", { method: "DELETE" });
      toast.success(`Cleared ${result.deleted} spreadsheet-imported leads.`);
      setClearImportsOpen(false);
      setPage(1); setSegment("all");
      await load();
    } catch (clearError) {
      toast.error(clearError instanceof Error ? clearError.message : "Could not clear imported leads.");
    } finally { setClearingImports(false); }
  };

  const deleteLead = async () => {
    if (!deleteTarget || deletingId) return;
    const lead = deleteTarget;
    setDeletingId(lead.id);
    try {
      await request(`/api/ats/referral-leads/${encodeURIComponent(lead.id)}`, { method: "DELETE" });
      toast.success(`${lead.name} was removed from referral leads.`);
      setDeleteTarget(null);
      if ((data?.leads.length ?? 0) === 1 && page > 1) setPage((current) => Math.max(1, current - 1));
      else await load();
    } catch (deleteError) {
      toast.error(deleteError instanceof Error ? deleteError.message : "Could not delete referral lead.");
    } finally { setDeletingId(null); }
  };

  const visibleLeads = useMemo(() => (data?.leads ?? []).filter((lead) => {
    if (segment === "joined") return Boolean(lead.telegramJoined);
    if (segment === "notStarted") return !lead.telegramJoined;
    if (segment === "review") return lead.staffReviewRequired;
    return true;
  }), [data?.leads, segment]);

  const exportTelegramJoined = async () => {
    try {
      const all: ReferralLead[] = [];
      const first = await request<ReferralLeadResponse>(`/api/ats/referral-leads?page=1&pageSize=200&segment=joined`);
      all.push(...first.leads);
      for (let pageNumber = 2; pageNumber <= first.pageCount; pageNumber++) {
        const result = await request<ReferralLeadResponse>(`/api/ats/referral-leads?page=${pageNumber}&pageSize=200&segment=joined`);
        all.push(...result.leads);
      }
      const headings = ["name", "phone", "telegramStartedAt", "language", "country", "source"];
      const csv = [headings, ...all.map((lead) => [lead.name, lead.phone, lead.telegramStartedAt || "", lead.preferredLanguage, lead.country, lead.source])]
        .map((row) => row.map(csvCell).join(",")).join("\r\n");
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = "telegram-started-referral-leads.csv"; anchor.click(); URL.revokeObjectURL(url);
      toast.success(`Exported ${all.length} referrals that started Telegram.`);
    } catch (exportError) { toast.error(exportError instanceof Error ? exportError.message : "Could not export Telegram subscribers."); }
  };

  const prepareBroadcast = () => navigate(adminPath("/whatsapp-broadcast"));

  const updateLead = async (lead: ReferralLead, update: { interestStatus: ReferralLead["interestStatus"] }) => {
    setSavingId(lead.id);
    try {
      await request(`/api/ats/referral-leads/${encodeURIComponent(lead.id)}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(update),
      });
      toast.success("Referral lead updated.");
      await load();
    } catch (updateError) { toast.error(updateError instanceof Error ? updateError.message : "Could not update lead."); }
    finally { setSavingId(null); }
  };

  const createTelegramInvite = async (lead: ReferralLead) => {
    setInviteLoadingId(lead.id);
    try {
      const result = await request<{ inviteLink: string; expiresAt: string }>(`/api/ats/referral-leads/${encodeURIComponent(lead.id)}/telegram-invite`, { method: "POST" });
      await navigator.clipboard.writeText(result.inviteLink);
      toast.success("Telegram invite copied");
      await load();
    } catch (inviteError) {
      toast.error(inviteError instanceof Error ? inviteError.message : "Could not create the Telegram invite.");
    } finally { setInviteLoadingId(null); }
  };

  const createWhatsAppOptInLink = async (lead: ReferralLead) => {
    setWhatsappInviteLoadingId(lead.id);
    try {
      const result = await request<{ inviteLink: string; expiresAt: string }>(`/api/ats/referral-leads/${encodeURIComponent(lead.id)}/whatsapp-opt-in-link`, { method: "POST" });
      await navigator.clipboard.writeText(result.inviteLink);
      toast.success("WhatsApp opt-in link copied. The referred person must open it and agree before WhatsApp contact is enabled.");
      await load();
    } catch (inviteError) {
      toast.error(inviteError instanceof Error ? inviteError.message : "Could not create the WhatsApp opt-in link.");
    } finally { setWhatsappInviteLoadingId(null); }
  };

  const summary = data?.summary;
  const workflowSteps = [
    { title: "Referral intake", detail: "Website form and Telegram /referral submissions save to this list after contact-sharing permission is confirmed.", status: "Connected", ready: true, icon: Users },
    { title: "WhatsApp opt-in", detail: "Share a personal consent link. A one-time welcome is queued after opt-in; AI replies after they message back.", status: "Consent first", ready: true, icon: ShieldCheck },
    { title: "WhatsApp AI replies", detail: automation.whatsapp === null ? "Connection status unavailable." : automation.whatsapp ? "Referral welcome scenario, automation callback, and AI auto-replies are enabled." : "Configure the Referral Welcome Make webhook and callback secret, then enable AI auto-replies in WhatsApp settings.", status: automationLoading ? "Checking" : automation.whatsapp === null ? "Unknown" : automation.whatsapp ? "AI reply ready" : "Needs setup", ready: automation.whatsapp === true, icon: MessageCircle },
    { title: "Agent 1 triage", detail: automation.agent1 === null ? "Connection status unavailable." : automation.agent1 ? "Make webhook configured; scenario run state is not checked here." : "Configure the Agent 1 Make webhook to classify website referrals.", status: automationLoading ? "Checking" : automation.agent1 === null ? "Unknown" : automation.agent1 ? "Webhook ready" : "Needs setup", ready: automation.agent1 === true, icon: Sparkles },
    { title: "Telegram broadcast", detail: automation.broadcast === null ? "Connection status unavailable." : automation.broadcast ? "Only applicants who started the Telegram bot can receive broadcasts." : "Configure the Telegram Make webhook before sending.", status: automationLoading ? "Checking" : automation.broadcast === null ? "Unknown" : automation.broadcast ? "Webhook ready" : "Needs setup", ready: automation.broadcast === true, icon: MessageCircle },
  ];

  return (
    <main className="referral-page mx-auto -mt-6 w-full max-w-[1500px] space-y-6 p-4 text-black sm:-mt-8 sm:p-6 xl:-mt-12 xl:p-8">
      <style>{`
        @keyframes referral-enter { from { opacity:0; transform:translateY(14px) } to { opacity:1; transform:translateY(0) } }
        @keyframes referral-orbit { from { transform:rotate(0deg) } to { transform:rotate(360deg) } }
        .referral-enter { animation:referral-enter .55s cubic-bezier(.2,.8,.2,1) both }
        .referral-delay-1 { animation-delay:70ms } .referral-delay-2 { animation-delay:140ms } .referral-delay-3 { animation-delay:210ms }
        .referral-orbit { animation:referral-orbit 24s linear infinite }
        .referral-row { animation:referral-enter .35s ease both }
        .referral-page input::placeholder { color:#52525b; opacity:1 }
        @media (prefers-reduced-motion: reduce) { .referral-enter,.referral-row,.referral-orbit { animation:none !important } }
      `}</style>

      <header className="referral-enter relative isolate overflow-hidden rounded-[2rem] border border-emerald-100 bg-white p-6 shadow-[0_24px_80px_-44px_rgba(5,120,90,.34)] sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 -z-10 h-72 w-72 rounded-full border border-emerald-100 bg-emerald-50/70" />
        <div aria-hidden="true" className="referral-orbit pointer-events-none absolute right-12 top-10 -z-10 hidden h-40 w-40 rounded-full border border-dashed border-emerald-300/80 lg:block"><span className="absolute -left-2 top-1/2 h-4 w-4 rounded-full bg-emerald-400 ring-4 ring-emerald-100" /></div>
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[.18em] text-black"><Sparkles className="h-4 w-4" /> Referral operations · Agent 1</div>
            <h1 className="mt-4 text-3xl font-black tracking-tight text-black sm:text-5xl">Referral leads</h1>
    <p className="mt-3 max-w-2xl text-base leading-7 text-black">Collect referrals, review Agent 1 triage, and share a personal WhatsApp opt-in link. After the referred person opts in and messages first, the AI can reply through your WASender workflow.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input ref={inputRef} type="file" accept=".csv,.xls,.xlsx" className="hidden" onChange={(event) => void importFile(event)} />
            <Button variant="outline" onClick={() => inputRef.current?.click()} disabled={importing} className="h-11 border-slate-300 bg-white text-black hover:bg-emerald-50">
              {importing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{importing ? "Importing" : "Import leads"}
            </Button>
            <Button variant="outline" onClick={() => void runAgent1OnPending()} disabled={classifying || !data?.summary.imported} className="h-11 border-slate-300 bg-white text-black hover:bg-emerald-50">
              {classifying ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{classifying ? "Running Agent 1…" : "Run Agent 1 on pending"}
            </Button>
            <Button variant="outline" onClick={() => setClearImportsOpen(true)} disabled={clearingImports || !data?.summary.imported} className="h-11 border-rose-300 bg-white text-rose-700 hover:bg-rose-50">
              {clearingImports ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}Clear imported numbers{data?.summary.imported ? ` (${data.summary.imported})` : ""}
            </Button>
            <Button onClick={prepareBroadcast} className="h-11 bg-emerald-200 text-black hover:bg-emerald-300">
              <MessageCircle className="h-4 w-4" />Open WhatsApp<ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="relative mt-7 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
          {workflowSteps.map((step, index) => {
            const Icon = step.icon;
            return <div key={step.title} className={`referral-enter referral-delay-${index + 1} relative flex min-h-[90px] items-center gap-3 rounded-2xl border border-slate-200 bg-white/90 p-4 ${index < 2 ? "" : ""}`}>
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${step.ready ? "bg-emerald-100" : "bg-amber-100"}`}><Icon className="h-5 w-5 text-black" /></span>
              <span className="min-w-0"><span className="flex items-center gap-2 text-sm font-bold text-black">{step.title}{index < 2 && <ArrowRight className="hidden h-3 w-3 text-black sm:block" />}</span><span className="mt-1 block text-xs leading-5 text-black">{step.detail}</span></span>
              <span className={`absolute right-3 top-3 h-2.5 w-2.5 rounded-full ${step.ready ? "bg-emerald-500" : automationLoading && index > 0 ? "animate-pulse bg-amber-400" : "bg-amber-500"}`} aria-label={step.status} title={step.status} />
            </div>;
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-black"><span className="inline-flex items-center gap-1.5"><CircleAlert className="h-3.5 w-3.5" />Webhook configuration is shown here; Make’s live scenario switch and run history are not available to the website.</span><button type="button" onClick={() => void loadAutomation()} className="inline-flex items-center gap-1.5 font-semibold underline decoration-emerald-500 underline-offset-4 hover:text-emerald-800" disabled={automationLoading}><RefreshCw className={`h-3.5 w-3.5 ${automationLoading ? "animate-spin" : ""}`} />Refresh connections</button></div>
      </header>

      <section className="referral-enter flex flex-col gap-5 rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 to-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3"><span className="rounded-xl bg-teal-800 p-2.5 text-white"><MessageCircle className="h-5 w-5" /></span><div><h2 className="font-bold text-black">Website referral chat</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-black">Share this QR code or link. Referrals can chat with the website AI assistant and send their details directly to your agency leads.</p><p className="mt-2 break-all font-mono text-xs text-teal-900">https://rinzinagency.com/referral-chat</p><div className="mt-3 flex flex-wrap gap-2"><Button type="button" size="sm" onClick={() => { void navigator.clipboard.writeText("https://rinzinagency.com/referral-chat").then(() => toast.success("Website referral link copied.")).catch(() => toast.error("Could not copy the link. Please copy it from the text above.")); }} className="bg-teal-800 text-white hover:bg-teal-900"><Copy className="h-4 w-4"/>Copy link</Button><Button asChild size="sm" variant="outline" className="border-teal-300 bg-white text-black"><Link to="/referral-chat" target="_blank">Preview chat<ArrowRight className="h-4 w-4"/></Link></Button>{referralChatQr && <Button asChild size="sm" variant="outline" className="border-teal-300 bg-white text-black"><a href={referralChatQr} download="at-the-agency-referral-chat-qr.png"><ArrowDownToLine className="h-4 w-4"/>Download QR</a></Button>}</div></div></div>
        {referralChatQr ? <a href={referralChatQr} download="at-the-agency-referral-chat-qr.png" className="mx-auto block w-fit rounded-xl border border-slate-200 bg-white p-2 shadow-sm sm:mx-0" aria-label="Download referral chat QR code"><img src={referralChatQr} alt="QR code linking to At The Agency website referral chat" width={144} height={144} className="h-36 w-36"/></a> : <div className="grid h-36 w-36 shrink-0 place-items-center rounded-xl border bg-white text-xs text-slate-500">Preparing QR…</div>}
      </section>

      <AlertDialog open={clearImportsOpen} onOpenChange={(open) => { if (!clearingImports) setClearImportsOpen(open); }}>
        <AlertDialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-2xl border border-rose-100 bg-white p-6 text-slate-900 shadow-2xl">
          <AlertDialogHeader className="space-y-3 text-left">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-700"><AlertTriangle className="h-5 w-5" /></span>
            <AlertDialogTitle className="text-xl font-bold">Clear spreadsheet imports?</AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-6 text-slate-600">
              This will permanently remove <strong className="font-semibold text-slate-900">{data?.summary.imported ?? 0} spreadsheet-imported leads</strong> from this agency. Website referral submissions will be kept. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel disabled={clearingImports} className="mt-0">Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={clearingImports || !data?.summary.imported}
              onClick={(event) => { event.preventDefault(); void clearImportedLeads(); }}
              className="bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-600"
            >
              {clearingImports ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {clearingImports ? "Clearing…" : "Clear imported leads"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => { if (!deletingId) setDeleteTarget(open ? deleteTarget : null); }}>
        <AlertDialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-2xl border border-rose-100 bg-white p-6 text-slate-900 shadow-2xl">
          <AlertDialogHeader className="space-y-3 text-left">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-700"><Trash2 className="h-5 w-5" /></span>
            <AlertDialogTitle className="text-xl font-bold">Delete this referral lead?</AlertDialogTitle>
            <AlertDialogDescription className="text-sm leading-6 text-slate-600">
              Remove <strong className="font-semibold text-slate-900">{deleteTarget?.name}</strong> from this agency’s referral leads. Existing WhatsApp contact and message records are retained.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel disabled={Boolean(deletingId)} className="mt-0">Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={Boolean(deletingId)}
              onClick={(event) => { event.preventDefault(); void deleteLead(); }}
              className="bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-600"
            >
              {deletingId ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {deletingId ? "Deleting…" : "Delete referral lead"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6" aria-label="Referral lead summary">
        {[
          { id: "all" as const, label: "Total leads", value: summary?.total ?? 0, icon: Users, active: segment === "all" },
          { id: "joined" as const, label: "Joined Telegram", value: summary?.telegramJoined ?? 0, icon: BadgeCheck, active: segment === "joined" },
          { id: "notStarted" as const, label: "Not joined", value: summary?.telegramNotStarted ?? 0, icon: Clock3, active: segment === "notStarted" },
          { id: "review" as const, label: "Staff review", value: summary?.needsReview ?? 0, icon: FileSpreadsheet, active: segment === "review" },
          { id: null, label: "WhatsApp opted in", value: summary?.whatsappOptedIn ?? 0, icon: ShieldCheck, active: false },
          { id: null, label: "Interested / replied", value: summary?.interested ?? 0, icon: MessageCircle, active: false },
        ].map((item, index) => {
          const Icon = item.icon;
          const content = <><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50"><Icon className="h-5 w-5 text-black" /></span><span className="min-w-0"><span className="block text-2xl font-black leading-none text-black">{loading && !data ? "—" : item.value}</span><span className="mt-1 block text-xs font-semibold text-black">{item.label}</span></span></>;
          return item.id ? <button key={item.label} type="button" onClick={() => { setPage(1); setSegment(item.id!); }} aria-pressed={item.active} className={`referral-enter referral-delay-${Math.min(index + 1, 3)} flex min-h-[94px] items-center gap-3 rounded-2xl border p-4 text-left transition duration-200 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${item.active ? "border-emerald-500 bg-emerald-50 shadow-sm" : "border-slate-200 bg-white"}`}>{content}</button> : <div key={item.label} className="referral-enter flex min-h-[94px] items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">{content}</div>;
        })}
      </section>

      <Card className="referral-enter referral-delay-2 overflow-hidden border-slate-200 bg-white p-4 text-black shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div><div className="flex items-center gap-2"><Filter className="h-4 w-4 text-black" /><h2 className="text-lg font-bold text-black">Contact list</h2></div><p className="mt-1 text-sm text-black">{data?.total ?? 0} matches · {summary?.countries ?? 0} countries · {segmentDetails[segment].description}</p></div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-black" /><input value={search} onChange={(event) => { setPage(1); setSearch(event.target.value); }} placeholder="Search name, phone, source" aria-label="Search referral leads" className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-black focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100 sm:w-64" /></label>
            <select value={country} onChange={(event) => { setPage(1); setCountry(event.target.value); }} aria-label="Filter by country" className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm text-black focus:border-emerald-600 focus:outline-none"><option value="">All countries</option>{(data?.countries ?? []).map((value) => <option key={value} value={value}>{value}</option>)}</select>
            <Button type="button" variant="outline" size="icon" onClick={() => void load()} aria-label="Refresh leads" disabled={loading} className="h-10 w-10 border-slate-300 text-black"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /></Button>
            <Button type="button" variant="outline" onClick={() => void exportTelegramJoined()} disabled={!summary?.telegramJoined} className="h-10 gap-2 border-slate-300 text-black"><ArrowDownToLine className="h-4 w-4" />Export joined</Button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter leads by status">
          {(Object.keys(segmentDetails) as Segment[]).map((key) => <button key={key} type="button" role="tab" aria-selected={segment === key} onClick={() => { setPage(1); setSegment(key); }} className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${segment === key ? "border-emerald-700 bg-emerald-700 text-white" : "border-slate-300 bg-white text-black hover:bg-emerald-50"}`}>{segmentDetails[key].label}</button>)}
        </div>

        {error ? <div role="alert" className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-black"><span>{error}</span><Button variant="outline" size="sm" onClick={() => void load()} className="border-slate-300 text-black">Try again</Button></div> : null}
        {loading ? <div className="flex items-center justify-center gap-3 py-16 text-black"><LoaderCircle className="h-5 w-5 animate-spin" />Loading referral contacts…</div> : !visibleLeads.length ? <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-16 text-center"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm"><Users className="h-7 w-7 text-black" /></span><p className="mt-4 text-lg font-bold text-black">{data?.total ? `No ${segmentDetails[segment].label.toLowerCase()} on this page` : data?.summary.total ? "No leads match these filters" : "No referral leads yet"}</p><p className="mx-auto mt-2 max-w-md text-sm text-black">{data?.total ? "Choose another status filter or adjust your search." : data?.summary.total ? "Try changing the status, search, or country filters." : "Import a spreadsheet or collect a referral through the website form."}</p>{!data?.summary.total && <Button variant="outline" onClick={() => inputRef.current?.click()} className="mt-4 border-slate-300 text-black"><Upload className="h-4 w-4" />Import your first leads</Button>}</div> : (
          <>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full min-w-[1050px] text-left text-sm text-black">
                <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-black"><tr><th className="px-4 py-3">Contact</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Source & triage</th><th className="px-4 py-3">Telegram</th><th className="px-4 py-3">WhatsApp</th><th className="px-4 py-3">Interest</th><th className="px-4 py-3">Last message</th><th className="px-4 py-3">Actions</th></tr></thead>
                <tbody>
                  {visibleLeads.map((lead, index) => <tr key={lead.id} className="referral-row border-t border-slate-200 align-top transition-colors hover:bg-emerald-50/40" style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}>
                    <td className="px-4 py-4"><p className="font-bold text-black">{lead.name}</p><p className="mt-1 font-mono text-xs text-black">{lead.phone || "No phone"}</p>{lead.referrerName && <p className="mt-2 text-xs text-black">Referred by <strong>{lead.referrerName}</strong>{lead.referrerPhone ? ` · ${lead.referrerPhone}` : ""}</p>}{lead.notes && <p className="mt-1 max-w-64 whitespace-normal text-xs text-black">Note: {lead.notes}</p>}{lead.possibleDuplicateOf && <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-black"><CircleAlert className="h-3 w-3" />Possible duplicate · review {lead.possibleDuplicateOf}</p>}</td>
                    <td className="px-4 py-4"><p className="font-medium text-black">{lead.country || "Unknown"}</p><p className="mt-1 text-xs text-black">{lead.preferredLanguage || "Language not recorded"}</p></td>
                    <td className="px-4 py-4"><p className="max-w-48 truncate font-medium text-black" title={lead.source}>{lead.source || "Unspecified"}</p><p className="mt-1 text-xs text-black">Added {formatDate(lead.createdAt)}</p><span className={`mt-2 inline-flex rounded-full px-2 py-1 text-xs font-bold ${lead.leadHunterStatus === "classified" ? "bg-emerald-100" : lead.leadHunterStatus === "failed" ? "bg-rose-100" : "bg-slate-100"}`}><Sparkles className="mr-1 h-3 w-3" />{lead.leadHunterStatus === "classified" ? `Agent 1 · ${(lead.leadClassification ?? "unknown").replace(/_/g, " ")}` : lead.leadHunterStatus === "failed" ? "Agent 1 · needs retry" : "Agent 1 · not configured"}</span></td>
                    <td className="px-4 py-4">
                      {lead.telegramJoined ? <><span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-black"><Check className="h-3 w-3" />Started bot</span><p className="mt-2 max-w-56 text-xs text-black">{lead.telegramStartedAt ? `Started ${formatDate(lead.telegramStartedAt)}` : "Invite used; identity is unverified"}</p></> : <><span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-black"><Clock3 className="h-3 w-3" />Not started</span><p className="mt-1 max-w-56 text-xs text-black">{lead.telegramInviteExpiresAt && new Date(lead.telegramInviteExpiresAt).getTime() > Date.now() ? `Invite active until ${formatDate(lead.telegramInviteExpiresAt)}` : "Share an invite; applicant must press Start."}</p><Button size="sm" variant="outline" className="mt-2 h-8 border-slate-300 text-black" disabled={inviteLoadingId === lead.id} onClick={() => void createTelegramInvite(lead)}>{inviteLoadingId === lead.id ? <LoaderCircle className="h-3 w-3 animate-spin" /> : <Copy className="h-3 w-3" />}{lead.telegramInviteExpiresAt ? "Copy new invite" : "Create invite"}</Button></>}
                    </td>
                    <td className="px-4 py-4">
                      {lead.whatsappConsentAt && (!lead.whatsappConsentWithdrawnAt || lead.whatsappConsentWithdrawnAt < lead.whatsappConsentAt)
                        ? <><span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-black"><Check className="h-3 w-3" />Opted in</span><p className="mt-2 max-w-56 text-xs text-black">{formatDate(lead.whatsappConsentAt)} · {lead.whatsappConsentSource || "Website opt-in"}</p><p className="mt-1 text-xs text-emerald-800">One-time welcome {lead.lastDeliveryStatus === "accepted" ? "queued" : lead.lastDeliveryStatus === "failed" ? "failed" : "will be queued if connected"}. AI replies after they respond.</p></>
                        : <><span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-black"><Clock3 className="h-3 w-3" />No consent</span><p className="mt-2 max-w-56 text-xs text-black">{lead.whatsappOptInExpiresAt && new Date(lead.whatsappOptInExpiresAt).getTime() > Date.now() ? `Link active until ${formatDate(lead.whatsappOptInExpiresAt)}` : "The referred person must opt in directly."}</p>{lead.phone && <Button size="sm" variant="outline" className="mt-2 h-8 border-slate-300 text-black" disabled={whatsappInviteLoadingId === lead.id} onClick={() => void createWhatsAppOptInLink(lead)}>{whatsappInviteLoadingId === lead.id ? <LoaderCircle className="h-3 w-3 animate-spin" /> : <Copy className="h-3 w-3" />}{lead.whatsappOptInExpiresAt ? "Copy new opt-in link" : "Create opt-in link"}</Button>}</>}
                    </td>
                    <td className="px-4 py-4"><select value={lead.interestStatus} onChange={(event) => void updateLead(lead, { interestStatus: event.target.value as ReferralLead["interestStatus"] })} disabled={savingId === lead.id} aria-label={`Interest status for ${lead.name}`} className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-black focus:border-emerald-600 focus:outline-none"><option value="new">New</option><option value="interested">Interested</option><option value="replied">Replied</option><option value="not_interested">Not interested</option></select></td>
                    <td className="px-4 py-4"><span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold capitalize text-black">{lead.lastDeliveryStatus.replace(/_/g, " ")}</span><p className="mt-2 text-xs text-black">{formatDate(lead.lastMessageAt)}</p></td>
                    <td className="px-4 py-4"><Button type="button" size="icon" variant="ghost" aria-label={`Delete referral lead ${lead.name}`} title="Delete referral lead" disabled={deletingId === lead.id} onClick={() => setDeleteTarget(lead)} className="h-9 w-9 text-rose-700 hover:bg-rose-50 hover:text-rose-800"><Trash2 className="h-4 w-4" /></Button></td>
                  </tr>)}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-black"><span>Page {data?.page ?? 1} of {Math.max(1, data?.pageCount ?? 1)} · {visibleLeads.length} shown</span><div className="flex gap-2"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="border-slate-300 text-black"><ChevronLeft className="h-4 w-4" />Previous</Button><Button variant="outline" size="sm" disabled={page >= (data?.pageCount ?? 1)} onClick={() => setPage((value) => Math.min(data?.pageCount ?? 1, value + 1))} className="border-slate-300 text-black">Next<ChevronRight className="h-4 w-4" /></Button></div></div>
          </>
        )}
      </Card>

      <section className="referral-enter referral-delay-3 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-6">
        <div className="flex items-start gap-3"><ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-black" /><div><h2 className="font-bold text-black">Telegram requires the applicant to start the bot</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-black">Create and share the invite link with the applicant. Their Telegram subscription is recorded only after they press Start. A phone number or prior WhatsApp permission does not make someone reachable on Telegram.</p></div></div>
        <div className="flex flex-wrap gap-2"><Button asChild variant="outline" className="border-slate-300 bg-white text-black"><Link to={adminPath("/telegram-broadcast")}>Open Telegram<ArrowRight className="h-4 w-4" /></Link></Button><Button asChild variant="outline" className="border-slate-300 bg-white text-black"><Link to={adminPath("/ai-marketing")}>Campaign tools</Link></Button></div>
      </section>
    </main>
  );
}
