import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import { adminPath } from "@/lib/routes";
import {
  bulkAtsAction,
  deleteAtsApplications,
  fetchAtsApplication,
  fetchAtsApplicationDocument,
  fetchAtsApplications,
  fetchAtsDashboard,
  fetchAtsPresets,
  updateAtsStage,
  type AtsApplicationListItem,
} from "@/lib/ats";
import AtsProfileDraftReviewQueue from "@/components/AtsProfileDraftReviewQueue";
import AtsDataSubjectRequestQueue from "@/components/AtsDataSubjectRequestQueue";
import {
  Activity,
  AlertTriangle,
  Brain,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Cpu,
  ExternalLink,
  Filter,
  FileText,
  Image as ImageIcon,
  Lightbulb,
  Loader2,
  Mail,
  MessageCircle,
  MonitorUp,
  MoveLeft,
  MoveRight,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Users,
  Video,
  X,
  XCircle,
  Zap,
} from "lucide-react";

// âââ Types ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ
type AtsDocument = {
  id: string;
  type: string;
  name: string;
  status: string;
  required: boolean;
  url?: string;
};

type ApplicantWorkflowTarget = {
  id: string;
  name: string;
  email: string;
  status: string;
};
// âââ Constants âââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

const READY_TO_POST_PUBLIC_STAGE = "Ready to Configure Public Profile";

const pipelineStages = [
  "New Applicant",
  "Documents Submitted",
  "Resume Parsed",
  "Screening Interview",
  "Background Check",
  "Approved",
  READY_TO_POST_PUBLIC_STAGE,
  "Placed",
  "Rejected",
] as const;

const applicantListSop = [
  {
    stage: "New Applicant",
    action:
      "Check the basic profile, contact details, and whether the application looks complete enough to review.",
  },
  {
    stage: "Documents Submitted",
    action:
      "Review biodata, resume, and uploads so incomplete or low-quality records are filtered early.",
  },
  {
    stage: "Resume Parsed",
    action:
      "Use score, skills, languages, salary, and work history to decide if this candidate is worth contacting.",
  },
  {
    stage: "Screening Interview",
    action:
      "Contact the candidate and confirm availability, salary fit, and real experience before moving forward.",
  },
  {
    stage: "Background Check",
    action:
      "Verify references and key claims before approving the candidate for profile setup.",
  },
  {
    stage: "Approved",
    action:
      "Mark the candidate as internally qualified and ready for the maid profile handoff.",
  },
  {
    stage: READY_TO_POST_PUBLIC_STAGE,
    action:
      "Open AddMaid, complete the profile, and prepare it before anything goes live to employers or clients.",
  },
  {
    stage: "Placed",
    action:
      "Keep as a completed placement record. No active recruiting action is usually needed.",
  },
  {
    stage: "Rejected",
    action:
      "Keep the record closed unless there is a clear reason to revisit the application later.",
  },
] as const;

const stageHoverGuide: Record<string, { title: string; description: string }> = {
  "All Applicants": {
    title: "All Applicants",
    description:
      "See the full pipeline in one list, then narrow it down by stage, score, or shortlist filters.",
  },
  "New Applicant": {
    title: "New Applicant",
    description:
      "Fresh submission from the public application form. Check completeness and contactability first.",
  },
  "Documents Submitted": {
    title: "Documents Submitted",
    description:
      "Files are in. Review biodata, resume, and attachments before deeper recruiter effort.",
  },
  "Resume Parsed": {
    title: "Resume Parsed",
    description:
      "Use the parsed profile, score, and skills to decide whether the candidate should be contacted.",
  },
  "Screening Interview": {
    title: "Screening Interview",
    description:
      "Contact the candidate and confirm salary, availability, and fit before moving them ahead.",
  },
  "Background Check": {
    title: "Background Check",
    description:
      "Verify references, past experience, and important claims before internal approval.",
  },
  Approved: {
    title: "Approved",
    description: "The candidate is internally qualified and ready for maid-profile handoff.",
  },
  [READY_TO_POST_PUBLIC_STAGE]: {
    title: "Ready to Configure Public Profile",
    description:
      "Open AddMaid, complete the maid profile, and prepare it before anything goes live.",
  },
  Placed: {
    title: "Placed",
    description:
      "Recruitment is completed. Keep this as a final placement record rather than an active candidate.",
  },
  Rejected: {
    title: "Rejected",
    description:
      "The application is closed out and kept mainly for record history unless reopened intentionally.",
  },
};

const quickFilters = [
  {
    label: "Childcare Shortlist",
    key: "childcare",
    filter: { minExperience: 3, childcareExperience: true, hasWhatsApp: true },
  },
  {
    label: "Elderly Care",
    key: "elderly",
    filter: { elderlyCareExperience: true, hasWhatsApp: true },
  },
  {
    label: "Available Now",
    key: "available",
    filter: { availableImmediately: true, hasWhatsApp: true },
  },
  {
    label: "Ready to Configure",
    key: "market",
    filter: {
      status: ["Approved", READY_TO_POST_PUBLIC_STAGE],
      hasWhatsApp: true,
    },
  },
] as const;

const ALL_STAGE_TAB = "All Applicants";
const ATS_TABLE_PAGE_SIZE = 15;

// âââ Helpers âââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

const formatDate = (value?: string) => {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const toDateTimeLocalInput = (value: string | Date) => {
  const date = value instanceof Date ? value : new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
};

const makeWhatsAppHref = (value?: string) => {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : "";
};

const makeEmailComposeHref = (value?: string) => {
  const email = String(value ?? "").trim();
  return email
    ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}`
    : "";
};

const getDocumentKind = (name?: string, url?: string) => {
  const target = `${name ?? ""} ${url ?? ""}`.toLowerCase();
  if (/\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/.test(target)) return "image";
  if (/\.pdf(\?|$)/.test(target)) return "pdf";
  if (/\.(mp4|mov|webm|ogg)(\?|$)/.test(target)) return "video";
  if (/\.(doc|docx)(\?|$)/.test(target)) return "document";
  return "file";
};

const getApplicantDisplayName = (item: AtsApplicationListItem) =>
  item.profile.fullName?.trim() ||
  item.maidReferenceCode ||
  item.applicationCode ||
  "Unnamed applicant";

const getStageDisplayLabel = (stage: string) =>
  stage === "Resume Parsed" ? "Resume Reviewed" : stage;

const buildPublicProfileSetupPath = (item: {
  id: string;
  applicationCode?: string;
  maidReferenceCode?: string;
  profile?: {
    fullName?: string;
    email?: string;
    contactNumber?: string;
    whatsappNumber?: string;
    nationality?: string;
    yearsOfExperience?: number;
    expectedSalary?: number | null;
    employmentPreference?: string;
    languageSkills?: string[];
    childcareExperience?: number;
    newbornCareExperience?: number;
    elderlyCareExperience?: number;
    availableDate?: string;
  };
}) => {
  const params = new URLSearchParams({ source: "ats", applicationId: item.id });
  if (item.applicationCode) params.set("applicationCode", item.applicationCode);
  if (item.maidReferenceCode) params.set("maidReferenceCode", item.maidReferenceCode);
  if (item.profile?.fullName) params.set("candidateName", item.profile.fullName);
  if (item.profile?.email) params.set("email", item.profile.email);
  if (item.profile?.contactNumber) params.set("contactNumber", item.profile.contactNumber);
  if (item.profile?.whatsappNumber) params.set("whatsappNumber", item.profile.whatsappNumber);
  if (item.profile?.nationality) params.set("nationality", item.profile.nationality);
  if (typeof item.profile?.yearsOfExperience === "number")
    params.set("yearsOfExperience", String(item.profile.yearsOfExperience));
  if (typeof item.profile?.expectedSalary === "number")
    params.set("expectedSalary", String(item.profile.expectedSalary));
  if (item.profile?.employmentPreference)
    params.set("employmentPreference", item.profile.employmentPreference);
  if (item.profile?.languageSkills?.length)
    params.set("languageSkills", item.profile.languageSkills.join(", "));
  if (typeof item.profile?.childcareExperience === "number")
    params.set("childcareExperience", String(item.profile.childcareExperience));
  if (typeof item.profile?.newbornCareExperience === "number")
    params.set("newbornCareExperience", String(item.profile.newbornCareExperience));
  if (typeof item.profile?.elderlyCareExperience === "number")
    params.set("elderlyCareExperience", String(item.profile.elderlyCareExperience));
  if (item.profile?.availableDate) params.set("availableDate", item.profile.availableDate);
  return `${adminPath("/add-maid")}?${params.toString()}`;
};

const getNextApplicantAction = (item: AtsApplicationListItem) => {
  const hasDirectContact = Boolean(
    item.profile.contactNumber || item.profile.email
  );
  switch (item.status) {
    case "New Applicant":
      return {
        title: "Review intake",
        detail:
          "Confirm profile completeness, contact access, and submission quality before moving forward.",
        cta: "Mark documents received",
        nextStage: "Documents Submitted",
      };
    case "Documents Submitted":
      return {
        title: "Review documents",
        detail:
          "Review the biodata, resume, uploads, and work history, then mark the document review complete.",
        cta: "Mark resume reviewed",
        nextStage: "Resume Parsed",
      };
    case "Resume Parsed":
      return {
        title: hasDirectContact ? "Start outreach" : "Fix contact details",
        detail: hasDirectContact
          ? "Use the score and profile notes to decide whether this candidate should enter screening."
          : "This profile needs a working WhatsApp number or email before follow-up can begin.",
        cta: hasDirectContact ? "Move to screening" : "Open profile",
        nextStage: hasDirectContact ? "Screening Interview" : undefined,
      };
    case "Screening Interview":
      return {
        title: "Complete screening",
        detail:
          "Capture fit, availability, and salary alignment immediately after the first contact.",
        cta: "Move to background check",
        nextStage: "Background Check",
      };
    case "Background Check":
      return {
        title: "Finish verification",
        detail:
          "Approve only after references, prior employment, and key claims have been reviewed.",
        cta: "Approve candidate",
        nextStage: "Approved",
      };
    case "Approved":
      return {
        title: "Configure public profile",
        detail:
          "This candidate is qualified. Move the profile into the public-profile setup stage so the agency can configure it before publishing.",
        cta: "Move to Profile Setup",
        nextStage: READY_TO_POST_PUBLIC_STAGE,
      };
    case READY_TO_POST_PUBLIC_STAGE:
      return {
        title: item.publicProfilePublished
          ? "Public profile is live"
          : "Awaiting public profile setup",
        detail: item.publicProfilePublished
          ? "This applicant’s maid profile is published and visible on the public website."
          : "This candidate is ready for the agency to configure the public profile before it is posted live.",
        cta: "Open profile",
      };
    case "Placed":
      return {
        title: "Placement complete",
        detail:
          "No new shortlist action is needed unless there is a follow-up admin task to finish.",
        cta: "Open profile",
      };
    case "Rejected":
      return {
        title: "Closed out",
        detail:
          "Keep the record for history and reopen only when there is a valid business reason.",
        cta: "Open profile",
      };
    default:
      return {
        title: "Review applicant",
        detail: "Open the profile and decide the next recruiter action.",
        cta: "Open profile",
      };
  }
};

const statusTone = (status: AtsApplicationListItem["status"]) => {
  switch (status) {
    case "New Applicant": return "border-sky-200 bg-sky-50 text-sky-800";
    case "Documents Submitted": return "border-cyan-200 bg-cyan-50 text-cyan-800";
    case "Resume Parsed": return "border-violet-200 bg-violet-50 text-violet-800";
    case "Screening Interview": return "border-amber-200 bg-amber-50 text-amber-800";
    case "Background Check": return "border-orange-200 bg-orange-50 text-orange-800";
    case "Approved": return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case READY_TO_POST_PUBLIC_STAGE: return "border-fuchsia-200 bg-fuchsia-50 text-fuchsia-800";
    case "Placed": return "border-teal-200 bg-teal-50 text-teal-800";
    case "Rejected": return "border-rose-200 bg-rose-50 text-rose-800";
    default: return "border-slate-200 bg-slate-50 text-slate-700";
  }
};

// âââ Sub-components âââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

// âââ Main Component âââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

const AtsRecruitmentPage = () => {
  const navigate = useNavigate();
  const { applicantId } = useParams<{ applicantId?: string }>();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deleteApplicantsOpen, setDeleteApplicantsOpen] = useState(false);
  const [deletingApplicants, setDeletingApplicants] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [sopModalOpen, setSopModalOpen] = useState(false);
  const [decisionTarget, setDecisionTarget] = useState<(ApplicantWorkflowTarget & { decision: "approve" | "reject" }) | null>(null);
  const [decisionNote, setDecisionNote] = useState("");
  const [sendApplicantEmail, setSendApplicantEmail] = useState(true);
  const [workflowSaving, setWorkflowSaving] = useState(false);
  const [activeDocumentIndex, setActiveDocumentIndex] = useState(0);
  const [activeDocumentFileUrl, setActiveDocumentFileUrl] = useState("");
  const [documentLoadError, setDocumentLoadError] = useState("");
  const [activeQuickFilter, setActiveQuickFilter] = useState<string | null>(null);
  const [activeStageTab, setActiveStageTab] = useState<string>(ALL_STAGE_TAB);
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const [filters, setFilters] = useState<Record<string, unknown>>({});
  const [sort, setSort] = useState("applicationDate:desc");

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search), 250);
    return () => window.clearTimeout(timeout);
  }, [search]);

  // âââ Queries ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

  const dashboardQuery = useQuery({
    queryKey: ["ats-dashboard"],
    queryFn: fetchAtsDashboard,
  });
  const applicationsQuery = useQuery({
    queryKey: ["ats-applications", debouncedSearch, sort, JSON.stringify(filters)],
    queryFn: () =>
      fetchAtsApplications({ q: debouncedSearch, filters, sort, page: 1, pageSize: 120 }),
    staleTime: 30_000,
    placeholderData: (previousData) => previousData,
  });
  const presetsQuery = useQuery({
    queryKey: ["ats-presets"],
    queryFn: fetchAtsPresets,
  });
  const detailQuery = useQuery({
    queryKey: ["ats-application", selectedId],
    enabled: Boolean(selectedId),
    queryFn: () => fetchAtsApplication(selectedId!),
  });

  // A selected applicant has a dedicated URL, making the review workspace
  // refreshable and navigable like a page rather than a transient popup.
  useEffect(() => {
    if (!applicantId) return;
    setSelectedId(applicantId);
    setActiveDocumentIndex(0);
    setProfileModalOpen(true);
  }, [applicantId]);

  // This checks for configured credentials or a webhook, not live service availability.
  const aiHealthQuery = useQuery({
    queryKey: ["ats-ai-health"],
    queryFn: async () => {
      const response = await fetch("/api/ai/screen-applicant", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAgencyAdminAuthHeaders(),
        },
        body: JSON.stringify({ healthCheck: true }),
      });
      if (!response.ok) throw new Error("Could not check AI configuration");
      const data: unknown = await response.json();
      if (
        typeof data !== "object" ||
        data === null ||
        !("configured" in data) ||
        typeof data.configured !== "boolean"
      ) {
        throw new Error("AI configuration check returned an invalid response");
      }
      return { configured: data.configured };
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    refetchInterval: 5 * 60 * 1000, // Re-check every 5 minutes
    retry: 1,
  });

  const aiStatus = aiHealthQuery.data;
  const aiIsConfigured = aiStatus?.configured ?? false;
  const aiStatusUnavailable = aiHealthQuery.isError;
  const aiIsLoading = aiHealthQuery.isLoading;

  const stageMutation = useMutation({
    mutationFn: ({
      applicationId,
      stage,
      reason,
    }: {
      applicationId: string;
      stage: string;
      reason?: string;
    }) => updateAtsStage(applicationId, stage, reason),
    onSuccess: () => {
      toast.success("Candidate stage updated");
      void queryClient.invalidateQueries({ queryKey: ["ats-dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["ats-applications"] });
      if (selectedId)
        void queryClient.invalidateQueries({
          queryKey: ["ats-application", selectedId],
        });
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : "Failed to update stage"
      ),
  });

  const bulkMutation = useMutation({
    mutationFn: bulkAtsAction,
    onSuccess: (data) => {
      toast.success(`Updated ${data.updated} candidates`);
      setSelectedIds([]);
      void queryClient.invalidateQueries({ queryKey: ["ats-dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["ats-applications"] });
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : "Bulk action failed"
      ),
  });

  const workflowTargetFromApplicant = (applicant: AtsApplicationListItem): ApplicantWorkflowTarget => ({
    id: applicant.id,
    name: getApplicantDisplayName(applicant),
    email: applicant.profile.email?.trim() || "",
    status: applicant.status,
  });

  const refreshApplicantData = () => {
    void queryClient.invalidateQueries({ queryKey: ["ats-dashboard"] });
    void queryClient.invalidateQueries({ queryKey: ["ats-applications"] });
    if (selectedId) void queryClient.invalidateQueries({ queryKey: ["ats-application", selectedId] });
  };

  const deliverApplicantEmail = async (payload: {
    to: string;
    candidateName: string;
    type: string;
    subject: string;
    body: string;
    scheduledDate?: string;
    scheduledTime?: string;
    scheduledTime24?: string;
    meetingUrl?: string;
    interviewMode?: string;
    applicationId?: string;
    interviewId?: string;
    durationMinutes?: number;
    calendarEventId?: string;
    sheetRowNumber?: number;
  }): Promise<{ meetLink?: string; eventUrl?: string; eventId?: string; sheetRowNumber?: number; calendarSynced?: boolean; calendarEventSaved?: boolean }> => {
    const response = await fetch("/api/ai/hr-interview/email", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() },
      body: JSON.stringify({ ...payload, position: "Domestic helper recruitment" }),
    });
    const data = await response.json().catch(() => ({})) as { error?: string; meetLink?: string; eventUrl?: string; eventId?: string; sheetRowNumber?: number; calendarSynced?: boolean; calendarEventSaved?: boolean };
    if (!response.ok) throw new Error(data.error || "Email could not be sent. Check the interview email Make workflow.");
    return data;
  };

  const openDecisionDialog = (applicant: AtsApplicationListItem, decision: "approve" | "reject") => {
    setDecisionTarget({ ...workflowTargetFromApplicant(applicant), decision });
    setDecisionNote("");
    setSendApplicantEmail(Boolean(applicant.profile.email?.trim()));
  };

  const saveDecisionAndEmail = async () => {
    if (!decisionTarget) return;
    setWorkflowSaving(true);
    const approved = decisionTarget.decision === "approve";
    let decisionSaved = false;
    try {
      await bulkAtsAction({ applicationIds: [decisionTarget.id], action: decisionTarget.decision });
      decisionSaved = true;
      const resultingStage = approved ? "Approved" : "Rejected";
      setActiveStageTab((current) => current === decisionTarget.status ? resultingStage : current);
      if (sendApplicantEmail && decisionTarget.email) {
        await deliverApplicantEmail({
          to: decisionTarget.email,
          candidateName: decisionTarget.name,
          // These values match the filters in helped-hr-interview-email.blueprint.json.
          type: approved ? "pass" : "fail",
          subject: approved ? "Your application has been approved" : "Update on your application",
          body: approved
            ? `Dear ${decisionTarget.name},\n\nWe are pleased to confirm that your application has been approved. Our recruitment team will contact you about the next steps.${decisionNote.trim() ? `\n\nNote: ${decisionNote.trim()}` : ""}\n\nBest regards,\nRecruitment Team`
            : `Dear ${decisionTarget.name},\n\nThank you for your application. After review, we are unable to proceed at this time.${decisionNote.trim() ? `\n\nNote: ${decisionNote.trim()}` : ""}\n\nWe appreciate your interest and wish you well.\n\nBest regards,\nRecruitment Team`,
        });
      }
toast.success(sendApplicantEmail && decisionTarget.email ? `${approved ? "Approval" : "Rejection"} saved and email sent` : `${approved ? "Approval" : "Rejection"} saved`);
      setDecisionTarget(null);
      refreshApplicantData();
    } catch (error) {
      if (decisionSaved) {
toast.warning(`${approved ? "Approval" : "Rejection"} was saved, but the email was not sent.`);
        setDecisionTarget(null);
        refreshApplicantData();
      } else {
        toast.error(error instanceof Error ? error.message : "Could not save the applicant decision");
      }
    } finally {
      setWorkflowSaving(false);
    }
  };

  // âââ Derived state âââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

  const dashboard = dashboardQuery.data;
  const applications = useMemo(
    () =>
      (applicationsQuery.data?.data ?? []).filter(
        (item) => item.source !== "synced_from_maid"
      ),
    [applicationsQuery.data?.data]
  );
  const detail = detailQuery.data;
  const documents = (detail?.documents ?? []) as AtsDocument[];

  const selectedCount = selectedIds.length;
  const activeFilterCount = useMemo(
    () =>
      Object.entries(filters).filter(([, value]) =>
        Array.isArray(value) ? value.length > 0 : Boolean(value)
      ).length,
    [filters]
  );

  const grouped = useMemo(() => {
    const map = new Map<string, AtsApplicationListItem[]>();
    pipelineStages.forEach((stage) => map.set(stage, []));
    applications.forEach((item) => {
      const bucket = map.get(item.status) ?? [];
      bucket.push(item);
      map.set(item.status, bucket);
    });
    return map;
  }, [applications]);

  const displayedApplications = useMemo(
    () =>
      activeStageTab === ALL_STAGE_TAB
        ? applications
        : applications.filter((item) => item.status === activeStageTab),
    [activeStageTab, applications]
  );
  const totalPages = Math.max(
    1,
    Math.ceil(displayedApplications.length / ATS_TABLE_PAGE_SIZE)
  );
  const paginatedApplications = useMemo(() => {
    const start = (currentPage - 1) * ATS_TABLE_PAGE_SIZE;
    return displayedApplications.slice(start, start + ATS_TABLE_PAGE_SIZE);
  }, [currentPage, displayedApplications]);

  const visibleSelectedCount = useMemo(
    () =>
      paginatedApplications.filter((item) => selectedIds.includes(item.id)).length,
    [paginatedApplications, selectedIds]
  );
  const automatedRecommendations = useMemo(
    () => [
      {
        key: "auto-screen",
        label: "Interview Queue",
        detail: `${
          applications.filter(
            (item) =>
              item.status === "Resume Parsed" ||
              item.status === "Screening Interview"
          ).length
        } applicants waiting for recruiter follow-up`,
        filter: {
          status: ["Resume Parsed", "Screening Interview"],
          hasWhatsApp: true,
        },
      },
      {
        key: "auto-market",
        label: "Public Posting Queue",
        detail: `${
          applications.filter(
            (item) =>
              item.status === "Approved" ||
              item.status === READY_TO_POST_PUBLIC_STAGE
          ).length
        } applicants waiting for public profile setup before posting`,
        filter: { status: ["Approved", READY_TO_POST_PUBLIC_STAGE] },
      },
    ],
    [applications]
  );

  // âââ Handlers ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

  const toggleSelect = (id: string) =>
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );

  const toggleStageFilter = (stage: string) =>
    setFilters((current) => {
      const currentStages = Array.isArray(current.status)
        ? (current.status as string[])
        : [];
      const nextStages = currentStages.includes(stage)
        ? currentStages.filter((item) => item !== stage)
        : [...currentStages, stage];
      return { ...current, status: nextStages };
    });

  const handleQuickFilter = (key: string, filter: Record<string, unknown>) => {
    if (activeQuickFilter === key) {
      setActiveQuickFilter(null);
      setFilters({});
    } else {
      setActiveQuickFilter(key);
      setFilters(filter);
    }
  };

  const handleAiApplyFilter = (filter: Record<string, unknown>) => {
    setActiveQuickFilter(null);
    setFilters(filter);
    setShowFilters(true);
  };

  const clearAllFilters = () => {
    setActiveQuickFilter(null);
    setFilters({});
    setSearch("");
  };

  const openProfileModal = (applicationId: string) => {
    navigate(adminPath(`/recruitment/applicant/${encodeURIComponent(applicationId)}`));
  };

  const closeApplicantReview = () => {
    setProfileModalOpen(false);
    navigate(adminPath("/recruitment"));
  };

  const activeDocument = documents[activeDocumentIndex] ?? null;
  useEffect(() => {
    let objectUrl = "";
    setActiveDocumentFileUrl("");
    setDocumentLoadError("");
    if (!activeDocument?.url || !selectedId || !detail) return;
    let cancelled = false;
    void fetchAtsApplicationDocument(selectedId, activeDocument.id)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setActiveDocumentFileUrl(objectUrl);
      })
      .catch((error: unknown) => {
        if (!cancelled) setDocumentLoadError(error instanceof Error ? error.message : "Could not load document");
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [activeDocument?.id, activeDocument?.url, selectedId, detail]);
  const activeDocumentKind = getDocumentKind(
    activeDocument?.name,
    activeDocument?.url
  );
  const canPreviewActiveDocument = Boolean(
    activeDocumentFileUrl &&
      ["image", "pdf", "video"].includes(activeDocumentKind)
  );

  // âââ Effects ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

  useEffect(() => {
    setActiveDocumentIndex(0);
  }, [selectedId]);

  useEffect(() => {
    if (activeDocumentIndex >= documents.length && documents.length > 0) {
      setActiveDocumentIndex(documents.length - 1);
    }
  }, [activeDocumentIndex, documents.length]);

  useEffect(() => {
    setSelectedIds((current) =>
      current.filter((id) =>
        displayedApplications.some((item) => item.id === id)
      )
    );
  }, [displayedApplications]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeStageTab, filters, search, sort]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const selectAllVisible = () =>
    setSelectedIds((current) =>
      Array.from(
        new Set([...current, ...paginatedApplications.map((item) => item.id)])
      )
    );
  const clearSelection = () => setSelectedIds([]);

  const confirmDeleteApplicants = async () => {
    if (selectedIds.length === 0) return;
    setDeletingApplicants(true);
    try {
      const result = await deleteAtsApplications(selectedIds);
      toast.success(`Deleted ${result.deleted} applicant${result.deleted === 1 ? "" : "s"}`);
      setSelectedIds([]);
      setDeleteApplicantsOpen(false);
      if (selectedId && selectedIds.includes(selectedId)) {
        setSelectedId(null);
        setProfileModalOpen(false);
      }
      refreshApplicantData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete applicants");
    } finally {
      setDeletingApplicants(false);
    }
  };

  // âââ Render âââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

  return (
    <div className="space-y-5">
      {/* ââ SOP Modal ââââââââââââââââââââââââââââââââââââââââââââââââââââââ */}
      <Dialog open={sopModalOpen} onOpenChange={setSopModalOpen}>
        <DialogContent className="flex max-h-[86vh] max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-100 bg-white p-0 shadow-[0_32px_80px_rgba(15,23,42,0.15)]">
          {/* Header */}
          <div className="relative shrink-0 overflow-hidden border-b border-slate-100 px-6 py-5">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(16,185,129,0.07),_transparent_55%)]" />
            <DialogHeader className="relative">
              <DialogTitle className="flex items-center gap-2.5 text-lg font-black text-slate-900">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500 shadow-[0_0_14px_rgba(16,185,129,0.35)]">
                  <Lightbulb className="h-4 w-4 text-white" />
                </div>
                Applicants List Workflow
              </DialogTitle>
              <DialogDescription className="text-sm text-slate-500">
                Recruiter SOP for moving an applicant from submission to
                placement or closure.
              </DialogDescription>
            </DialogHeader>
            <div className="relative mt-3 flex items-center gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-2.5">
              <div className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
              <p className="text-xs font-medium text-slate-600">
                Apply - review - contact - verify - approve - configure profile - place or close
              </p>
            </div>
          </div>

          {/* Scrollable body */}
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {applicantListSop.map((item, index) => (
                <div
                  key={item.stage}
                  className="rounded-xl border border-slate-100 bg-white p-4 shadow-sm transition-all hover:border-emerald-100 hover:shadow-md"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-sm">
                      <span className="text-[11px] font-black text-white">
                        {index + 1}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold leading-snug text-slate-900">
                        {item.stage}
                      </p>
                      <p className="mt-1.5 text-[11px] leading-5 text-slate-500">
                        {item.action}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button
                className="bg-emerald-500 text-white shadow-[0_0_12px_rgba(16,185,129,0.25)] hover:bg-emerald-600"
                onClick={() => setSopModalOpen(false)}
              >
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ââ Page Header ââââââââââââââââââââââââââââââââââââââââââââââââââââ */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="space-y-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                Recruitment
              </p>
              <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
                Applicants
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-500">
                Review, contact, and move applicants through the hiring process.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:max-w-xl">
              {[
                {
                  label: "All applicants",
                  value: dashboard?.totalApplicants ?? 0,
                  icon: Users,
                  color: "text-slate-700 bg-slate-100",
                },
                {
                  label: "Need review",
                  value: applications.filter((item) => ["New Applicant", "Documents Submitted", "Resume Parsed"].includes(item.status)).length,
                  icon: Activity,
                  color: "text-amber-700 bg-amber-100",
                },
                {
                  label: "Ready for profile",
                  value: dashboard?.readyForMatching ?? 0,
                  icon: Sparkles,
                  color: "text-emerald-700 bg-emerald-100",
                },
              ].map((metric) => (
                <div
                  key={metric.label}
                  className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className={`rounded-lg p-2 ${metric.color}`}>
                      <metric.icon className="h-3.5 w-3.5" />
                    </div>
                    <p className="text-right text-lg font-black leading-none text-slate-950 tabular-nums">
                      {metric.value}
                    </p>
                  </div>
                  <p className="mt-2.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    {metric.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2 xl:justify-end">
            {/* AI Status Indicator */}
            <div
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                aiIsLoading
                  ? "border-slate-200 bg-slate-50 text-slate-500"
                  : aiIsConfigured && !aiStatusUnavailable
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
              title={
                aiIsLoading
                  ? "Checking whether AI credentials or a screening webhook are configured"
                  : aiStatusUnavailable
                    ? "Could not check AI configuration"
                    : aiIsConfigured
                      ? "AI credentials or a screening webhook are configured; live service availability is not checked"
                      : "No AI credentials or screening webhook are configured"
              }
            >
              {aiIsLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : aiIsConfigured && !aiStatusUnavailable ? (
                <Zap className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {aiIsLoading
                  ? "Checking AI setup..."
                  : aiStatusUnavailable
                    ? "AI status unavailable"
                    : aiIsConfigured
                      ? "AI Configured"
                      : "AI Not Configured"}
              </span>
              {!aiIsLoading && (
                <button
                  type="button"
                  onClick={() => void aiHealthQuery.refetch()}
                  className="ml-0.5 rounded p-0.5 text-current opacity-50 hover:opacity-100 transition-opacity"
                  aria-label="Re-check AI status"
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* <Button asChild variant="outline" size="sm" className="bg-white/80">
              <Link to="/apply-as-maid">Open Portal</Link>
            </Button> */}
            <Button size="sm" variant="outline" onClick={() => navigate(adminPath("/dashboard"))} className="bg-white">
              <CalendarDays className="mr-1.5 h-3.5 w-3.5" />
              Calendar
            </Button>
            <Button
              size="sm"
              onClick={() =>
                selectedId &&
                stageMutation.mutate({
                  applicationId: selectedId,
                  stage: READY_TO_POST_PUBLIC_STAGE,
                })
              }
              disabled={!selectedId || stageMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
              Set up profile
            </Button>
          </div>
        </div>
      </section>

      <section className="grid gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4 md:grid-cols-3">
        {[
          { step: "1", title: "Review the profile", detail: "Check experience, documents, score, and contact details before making a decision." },
          { step: "2", title: "Continue screening", detail: "Record the screening outcome and move qualified applicants to background verification." },
          { step: "3", title: "Approve or reject", detail: "Choose the decision. The website updates the stage, then sends the matching applicant email through the configured agency email route." },
        ].map((item) => (
          <div key={item.step} className="flex gap-3 rounded-xl bg-white/80 p-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-black text-white">{item.step}</span>
            <div><p className="text-sm font-bold text-slate-900">{item.title}</p><p className="mt-0.5 text-xs leading-5 text-slate-600">{item.detail}</p></div>
          </div>
        ))}
      </section>

      <AtsProfileDraftReviewQueue />
      <AtsDataSubjectRequestQueue />

      {/* ââ Applicants Table Card âââââââââââââââââââââââââââââââââââââââââââ */}
      <section>
        <Card className="overflow-hidden border border-slate-200 bg-white shadow-sm">
          {/* Search & Sort */}
          <div className="border-b border-slate-100 p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  className="h-10 rounded-xl border-slate-200 bg-slate-50 pl-9 pr-9 text-sm"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, nationality, language, email, or WhatsApp..."
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <select
                  className="h-10 min-w-[180px] rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-300"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="applicationDate:desc">Newest first</option>
                  <option value="applicationDate:asc">Oldest first</option>
                  <option value="experience:desc">Most experience</option>
                  <option value="clientMatchScore:desc">Best client match</option>
                  <option value="expectedSalary:asc">Lowest salary</option>
                  <option value="name:asc">Name A-Z</option>
                </select>
                <Button
                  variant="outline"
                  className="h-10 rounded-xl"
                  onClick={() => setShowFilters((c) => !c)}
                >
                  <Filter className="mr-1.5 h-4 w-4" />
                  Filters
                  {activeFilterCount > 0 && (
                    <Badge className="ml-2 border-0 bg-emerald-100 px-1.5 text-[10px] text-emerald-700">
                      {activeFilterCount}
                    </Badge>
                  )}
                  <ChevronDown
                    className={`ml-2 h-4 w-4 transition-transform ${showFilters ? "rotate-180" : ""}`}
                  />
                </Button>
              </div>
            </div>

            {/* Filters panel */}
            {showFilters && (
              <div className="mt-4 space-y-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
                {/* Quick filters */}
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                      Quick filters
                    </p>
                    {(activeFilterCount > 0 || search) && (
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-600"
                      >
                        <XCircle className="h-3 w-3" />
                        Clear all
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {quickFilters.map(({ label, key, filter }) => {
                      const isActive = activeQuickFilter === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            handleQuickFilter(
                              key,
                              filter as Record<string, unknown>
                            )
                          }
                          className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                            isActive
                              ? "bg-emerald-600 text-white shadow-sm"
                              : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Automated recommendations */}
                <div>
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                    Automated recommendations
                  </p>
                  <div className="grid gap-2 lg:grid-cols-3">
                    {automatedRecommendations.map((rec) => (
                      <button
                        key={rec.key}
                        type="button"
                        onClick={() => {
                          setActiveQuickFilter(rec.key);
                          setFilters(rec.filter);
                        }}
                        className="rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-sm"
                      >
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                          <span className="text-sm font-semibold text-slate-900">
                            {rec.label}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-5 text-slate-500">
                          {rec.detail}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowMoreFilters((c) => !c)}
                  >
                    <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />
                    {showMoreFilters ? "Hide more filters" : "More filters"}
                  </Button>
                </div>

                {showMoreFilters && (
                  <div className="space-y-4 border-t border-slate-200 pt-4">
                    <div>
                      <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        Pipeline stages
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {pipelineStages.map((stage) => {
                          const active =
                            Array.isArray(filters.status) &&
                            (filters.status as string[]).includes(stage);
                          const count = grouped.get(stage)?.length ?? 0;
                          return (
                            <button
                              key={stage}
                              type="button"
                              onClick={() => toggleStageFilter(stage)}
                              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                                active
                                  ? "bg-emerald-600 text-white shadow-sm"
                                  : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
                              }`}
                            >
                              {stage}
                              <span
                                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                                  active
                                    ? "bg-emerald-500"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {(presetsQuery.data?.presets ?? []).length > 0 && (
                      <div>
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Saved presets
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {presetsQuery.data?.presets.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => setFilters(preset.filters)}
                              className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-emerald-300 hover:text-emerald-700"
                            >
                              {preset.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Stage tabs + SOP header */}
          <div className="border-b border-slate-100 bg-slate-50/60 px-4 py-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Applicants by stage
                </p>
                <p className="text-xs text-slate-500">
                  Faster scanning, bulk selection, and quick recruiter actions.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <HoverCard openDelay={100}>
                  <HoverCardTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 bg-white/80"
                      onClick={() => setSopModalOpen(true)}
                    >
                      <Lightbulb className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                      Workflow SOP
                    </Button>
                  </HoverCardTrigger>
                  <HoverCardContent
                    align="end"
                    className="w-72 rounded-2xl border-emerald-100 bg-white p-4 shadow-xl"
                  >
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-700">
                      Quick preview
                    </p>
                    <p className="mt-1.5 text-sm font-bold text-slate-900">
                      Applicants list in one line
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Apply, review, contact, verify, approve, configure
                      profile, then place or close.
                    </p>
                    <div className="mt-3 space-y-2">
                      {applicantListSop.slice(0, 4).map((item) => (
                        <div
                          key={item.stage}
                          className="flex items-start gap-2 text-xs leading-5 text-slate-600"
                        >
                          <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
                          <span>
                            <span className="font-semibold text-slate-800">
                              {item.stage}:
                            </span>{" "}
                            {item.action}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-[10px] text-slate-400">
                      Click to open the full SOP.
                    </p>
                  </HoverCardContent>
                </HoverCard>
                <Badge
                  variant="outline"
                  className="border-slate-200 bg-white text-slate-700"
                >
                  {applicationsQuery.data?.pageInfo.total ?? applications.length} total applicants
                </Badge>
                <Badge
                  variant="outline"
                  className="border-slate-200 bg-white text-slate-700"
                >
                  {displayedApplications.length} visible
                </Badge>
                {selectedCount > 0 && (
                  <Badge className="border-0 bg-emerald-600 text-white">
                    {visibleSelectedCount} selected
                  </Badge>
                )}
              </div>
            </div>

            {/* Stage tabs */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[ALL_STAGE_TAB, ...pipelineStages].map((stage) => {
                const isActive = activeStageTab === stage;
                const count =
                  stage === ALL_STAGE_TAB
                    ? applications.length
                    : grouped.get(stage)?.length ?? 0;
                const guide = stageHoverGuide[stage] ?? {
                  title: getStageDisplayLabel(stage),
                  description:
                    "Open this stage to review matching applicants and decide the next action.",
                };
                return (
                  <HoverCard key={stage} openDelay={160}>
                    <HoverCardTrigger asChild>
                      <button
                        type="button"
                        onClick={() => setActiveStageTab(stage)}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                          isActive
                            ? "border-emerald-600 bg-emerald-600 text-white shadow-sm"
                            : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
                        }`}
                      >
                        <span>{getStageDisplayLabel(stage)}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                            isActive
                              ? "bg-emerald-500 text-white"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    </HoverCardTrigger>
                    <HoverCardContent
                      align="start"
                      className="w-64 rounded-xl border-slate-200 bg-white p-3 shadow-xl"
                    >
                      <p className="text-sm font-bold text-slate-900">
                        {guide.title}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-600">
                        {guide.description}
                      </p>
                      <p className="mt-2 text-[10px] text-slate-400">
                        {count} applicant{count === 1 ? "" : "s"} in this
                        stage.
                      </p>
                    </HoverCardContent>
                  </HoverCard>
                );
              })}
            </div>
          </div>

          {/* Select-all + bulk actions bar */}
          <div className="flex flex-col gap-2 border-b border-slate-100 bg-slate-50/50 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex items-center gap-3 text-sm font-semibold text-slate-900">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-400"
                checked={
                  visibleSelectedCount === displayedApplications.length &&
                  displayedApplications.length > 0
                }
                onChange={() =>
                  visibleSelectedCount === displayedApplications.length
                    ? clearSelection()
                    : selectAllVisible()
                }
              />
              <span className="text-slate-700">
                {getStageDisplayLabel(activeStageTab)}
              </span>
              <span className="text-xs font-normal text-slate-400">
                {displayedApplications.length} applicants | Page {currentPage}{" "}
                of {totalPages}
              </span>
            </label>

            {visibleSelectedCount > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { label: "Approve", action: "approve" },
                    { label: "Request Documents", action: "request_documents" },
                    { label: "Reject", action: "reject" },
                  ] as const
                ).map(({ label, action }) => (
                  <Button
                    key={action}
                    size="sm"
                    variant={action === "reject" ? "destructive" : "outline"}
                    className="h-7 text-xs"
                    onClick={() =>
                      bulkMutation.mutate({
                        applicationIds: selectedIds,
                        action,
                      })
                    }
                    disabled={bulkMutation.isPending}
                  >
                    {label}
                  </Button>
                ))}
                <Button
                  size="sm"
                  variant="destructive"
                  className="h-7 text-xs"
                  onClick={() => setDeleteApplicantsOpen(true)}
                  disabled={bulkMutation.isPending || deletingApplicants}
                >
                  <Trash2 className="mr-1 h-3 w-3" />
                  Delete selected
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs"
                  onClick={clearSelection}
                >
                  <X className="mr-1 h-3 w-3" />
                  Clear selection
                </Button>
              </div>
            )}
          </div>

          {/* Table */}
          <div className="p-4">
            {applicationsQuery.isError && !applicationsQuery.data ? (
              <div role="alert" className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
                <AlertTriangle className="h-6 w-6 text-rose-600" />
                <p className="text-sm font-semibold text-rose-900">
                  {applicationsQuery.error instanceof Error
                    ? applicationsQuery.error.message
                    : "Could not load applicants."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void applicationsQuery.refetch()}
                  disabled={applicationsQuery.isFetching}
                >
                  <RefreshCw className={`mr-2 h-4 w-4 ${applicationsQuery.isFetching ? "animate-spin" : ""}`} />
                  {applicationsQuery.isFetching ? "Retrying..." : "Try again"}
                </Button>
              </div>
            ) : applicationsQuery.isLoading ? (
              /* Loading skeleton */
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-4 rounded-xl border border-slate-100 p-4 animate-pulse">
                    <div className="h-4 w-4 rounded bg-slate-200" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-40 rounded bg-slate-200" />
                      <div className="h-3 w-24 rounded bg-slate-100" />
                    </div>
                    <div className="h-6 w-20 rounded-full bg-slate-200" />
                    <div className="h-6 w-16 rounded-full bg-slate-100" />
                    <div className="h-8 w-24 rounded-lg bg-slate-200" />
                  </div>
                ))}
                </div>
                <div role="status" aria-live="polite" className="flex w-full items-center justify-center gap-2 py-2">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
                  <p className="text-xs text-slate-400">Loading applicants...</p>
                </div>
              </div>
            ) : displayedApplications.length === 0 ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50 text-slate-400">
                <Users className="h-8 w-8 opacity-30" />
                <p className="text-sm font-medium">
                  No applicants match this stage or your current filters
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-semibold text-emerald-600 underline underline-offset-2"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {/* Two-column applicant cards make the list easier to scan on larger screens. */}
                <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2">
                  {paginatedApplications.map((item) => {
                    const nextAction = getNextApplicantAction(item);
                    const isSelected = selectedIds.includes(item.id);
                    return (
                      <article
                        key={item.id}
                        className={`rounded-xl border p-3.5 transition-colors ${
                          selectedId === item.id ? "border-emerald-300 bg-emerald-50/60" : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${getApplicantDisplayName(item)}`}
                            className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-emerald-600 focus:ring-emerald-400"
                            checked={isSelected}
                            onChange={() => toggleSelect(item.id)}
                          />
                          <div className="flex shrink-0 items-center gap-1.5">
                            {item.profile.passportSizePhotoUrl ? (
                              <img
                                src={item.profile.passportSizePhotoUrl}
                                alt={`${getApplicantDisplayName(item)} passport-size photo`}
                                title="Passport-size photo"
                                className="h-16 w-12 rounded-lg border border-slate-200 object-cover"
                              />
                            ) : (
                              <div className="flex h-16 w-12 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[10px] text-slate-400">
                                No photo
                              </div>
                            )}
                            {item.profile.fullBodyPhotoUrl && (
                              <img
                                src={item.profile.fullBodyPhotoUrl}
                                alt={`${getApplicantDisplayName(item)} full-body photo`}
                                title="Full-body photo"
                                className="h-16 w-10 rounded-lg border border-slate-200 object-cover"
                              />
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => openProfileModal(item.id)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-slate-950 hover:text-emerald-700">{getApplicantDisplayName(item)}</p>
                                <p className="mt-0.5 truncate text-xs text-slate-500">{item.maidReferenceCode || item.applicationCode} | {item.profile.nationality}</p>
                              </div>
                            </div>
                          </button>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          <Badge variant="outline" className={`text-[10px] ${statusTone(item.status)}`}>{getStageDisplayLabel(item.status)}</Badge>
                          {(item.profile.requiresWorkPermitCard || item.profile.workPermitCardUrl) && (
                            <Badge
                              variant="outline"
                              className={`text-[10px] ${
                                item.profile.workPermitCardUrl
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "border-amber-200 bg-amber-50 text-amber-700"
                              }`}
                            >
                              Work Permit card {item.profile.workPermitCardUrl ? "uploaded" : "missing"}
                            </Badge>
                          )}
                          {item.publicProfilePublished && (
                            <Badge variant="outline" className="text-[10px] border-emerald-200 bg-emerald-50 text-emerald-700">
                              Public profile live
                            </Badge>
                          )}
                          {item.profile.strengthsTags.slice(0, 2).map((tag) => (
                            <span key={tag} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">{tag}</span>
                          ))}
                        </div>

                        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-y border-slate-100 py-3 text-xs">
                          <div className="min-w-0"><dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Contact</dt><dd className="mt-0.5 truncate font-medium text-slate-700">{item.profile.contactNumber || "Not provided"}</dd></div>
                          <div className="min-w-0"><dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Experience</dt><dd className="mt-0.5 text-slate-700">{item.profile.yearsOfExperience} years</dd></div>
                          <div className="min-w-0"><dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Languages</dt><dd className="mt-0.5 truncate text-slate-700">{item.profile.languageSkills.slice(0, 2).join(", ") || "Not listed"}</dd></div>
                          <div className="min-w-0"><dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Applied</dt><dd className="mt-0.5 text-slate-700">{formatDate(item.appliedAt)}</dd></div>
                        </dl>

                        <div className="mt-3">
                          <p className="text-xs font-semibold text-slate-900">{nextAction.title}</p>
                          <p className="mt-0.5 text-xs leading-5 text-slate-500">{nextAction.detail}</p>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button size="sm" className="h-8 text-xs" onClick={() => item.status === "Background Check" ? openDecisionDialog(item, "approve") : nextAction.nextStage ? stageMutation.mutate({ applicationId: item.id, stage: nextAction.nextStage! }) : openProfileModal(item.id)} disabled={stageMutation.isPending}>{stageMutation.isPending ? <><Loader2 className="mr-1 h-3 w-3 animate-spin" />Updating stage</> : item.status === "Background Check" ? "Approve & email" : nextAction.cta}</Button>
                          <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => openProfileModal(item.id)}>View profile</Button>
                          {!['Placed', 'Rejected', READY_TO_POST_PUBLIC_STAGE, 'New Applicant', 'Documents Submitted'].includes(item.status) && <Button size="sm" variant="outline" className="h-8 text-xs border-rose-200 text-rose-700 hover:bg-rose-50" onClick={() => openDecisionDialog(item, "reject")} disabled={workflowSaving}>Reject & email</Button>}
                          {item.status === READY_TO_POST_PUBLIC_STAGE && !item.publicProfilePublished && <Button asChild size="sm" className="h-8 text-xs bg-fuchsia-600 hover:bg-fuchsia-700"><Link to={buildPublicProfileSetupPath(item)}>Set up public profile</Link></Button>}
                          {makeWhatsAppHref(item.profile.contactNumber) && <Button asChild size="sm" variant="outline" className="h-8 text-xs"><a href={makeWhatsAppHref(item.profile.contactNumber)} target="_blank" rel="noreferrer"><MessageCircle className="mr-1 h-3 w-3" />WhatsApp</a></Button>}
                          {makeEmailComposeHref(item.profile.email) && <Button asChild size="sm" variant="outline" className="h-8 text-xs"><a href={makeEmailComposeHref(item.profile.email)} target="_blank" rel="noreferrer"><Mail className="mr-1 h-3 w-3" />Email applicant</a></Button>}
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="hidden">
                  <table className="w-full table-fixed text-left">
                    <thead className="bg-slate-50">
                      <tr className="border-b border-slate-200">
                        <th className="w-10 px-4 py-3 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Sel
                        </th>
                        <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Applicant
                        </th>
                        <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Stage
                        </th>
                        <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Contact
                        </th>
                        <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Skills
                        </th>
                        <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Profile
                        </th>
                        <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Next Action
                        </th>
                        <th className="px-4 py-3 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedApplications.map((item) => {
                        const nextAction = getNextApplicantAction(item);
                        return (
                          <tr
                            key={item.id}
                            className={`border-b border-slate-100 align-top transition-colors hover:bg-emerald-50/30 ${
                              selectedId === item.id
                                ? "bg-emerald-50/50"
                                : "bg-white"
                            }`}
                          >
                            {/* Checkbox */}
                            <td className="px-4 py-3.5">
                              <input
                                type="checkbox"
                                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-400"
                                checked={selectedIds.includes(item.id)}
                                onChange={() => toggleSelect(item.id)}
                              />
                            </td>

                            {/* Applicant name */}
                            <td className="px-4 py-3.5">
                              <HoverCard openDelay={200}>
                                <HoverCardTrigger asChild>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openProfileModal(item.id)
                                    }
                                    className="max-w-[220px] text-left"
                                  >
                                    <p className="text-sm font-bold leading-snug text-slate-950 hover:text-emerald-700">
                                      {getApplicantDisplayName(item)}
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                      {item.maidReferenceCode ||
                                        item.applicationCode}{" "}
                                      | {item.profile.nationality}
                                    </p>
                                    <div className="mt-1.5 flex flex-wrap gap-1">
                                      {item.profile.strengthsTags
                                        .slice(0, 2)
                                        .map((tag) => (
                                          <span
                                            key={tag}
                                            className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600"
                                          >
                                            {tag}
                                          </span>
                                        ))}
                                    </div>
                                  </button>
                                </HoverCardTrigger>
                                <HoverCardContent
                                  align="start"
                                  className="w-[300px] rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
                                >
                                  <div className="space-y-3">
                                    <div className="flex items-start justify-between gap-3">
                                      <div>
                                        <p className="text-sm font-bold text-slate-950">
                                          {getApplicantDisplayName(item)}
                                        </p>
                                        <p className="text-[11px] text-slate-500">
                                          {item.profile.nationality}  | {" "}
                                          {item.profile.yearsOfExperience} yrs
                                          exp
                                        </p>
                                      </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                                      {[
                                        [
                                          "Contact",
                                          item.profile.contactNumber ||
                                            "No WhatsApp",
                                        ],
                                        [
                                          "Salary",
                                          item.profile.expectedSalary ?? "N/A",
                                        ],
                                        [
                                          "Languages",
                                          item.profile.languageSkills
                                            .slice(0, 2)
                                            .join(", ") || "-",
                                        ],
                                        [
                                          "Care",
                                          `Childcare ${item.profile.childcareExperience}/5 | Elderly ${item.profile.elderlyCareExperience}/5 stars`,
                                        ],
                                      ].map(([label, val]) => (
                                        <div
                                          key={String(label)}
                                          className="rounded-xl bg-slate-50 p-2"
                                        >
                                          <p className="font-semibold text-slate-700">
                                            {label}
                                          </p>
                                          <p className="mt-0.5 text-slate-500">
                                            {val}
                                          </p>
                                        </div>
                                      ))}
                                    </div>
                                    <p className="text-[11px] leading-5 text-slate-600">
                                      {item.score?.explanation ||
                                        "Waiting for recruiter review."}
                                    </p>
                                  </div>
                                </HoverCardContent>
                              </HoverCard>
                            </td>

                            {/* Stage */}
                            <td className="px-4 py-3.5">
                              <Badge
                                variant="outline"
                                className={`text-[10px] ${statusTone(
                                  item.status
                                )}`}
                              >
                                {getStageDisplayLabel(item.status)}
                              </Badge>
                            </td>

                            {/* Contact */}
                            <td className="px-4 py-3.5">
                              <div className="max-w-[160px] space-y-0.5 text-xs">
                                <p className="font-semibold text-slate-800 truncate">
                                  {item.profile.contactNumber || "No WhatsApp"}
                                </p>
                                <p className="text-slate-500 truncate">
                                  {item.profile.email || "No email"}
                                </p>
                              </div>
                            </td>

                            {/* Skills */}
                            <td className="px-4 py-3.5">
                              <div className="max-w-[170px] space-y-0.5 text-xs text-slate-600">
                                <p className="truncate">
                                  {item.profile.languageSkills
                                    .slice(0, 2)
                                    .join(", ") || "No languages listed"}
                                </p>
                                <p className="text-slate-400 truncate">
                                  {item.profile.cookingSkills
                                    .slice(0, 2)
                                    .join(", ") || "No cooking skills listed"}
                                </p>
                              </div>
                            </td>

                            {/* Profile summary */}
                            <td className="px-4 py-3.5">
                              <div className="max-w-[200px] space-y-0.5 text-xs text-slate-600">
                                <p className="font-medium text-slate-700 truncate">
                                  Salary {item.profile.expectedSalary ?? "N/A"}{" "}
                                  | {formatDate(item.appliedAt)}
                                </p>
                                <p className="text-slate-400 truncate">
                                  {item.profile.yearsOfExperience} yrs  | {" "}
                                  Childcare {item.profile.childcareExperience}/5  | {" "}
                                  Elderly {item.profile.elderlyCareExperience}/5 stars
                                </p>
                              </div>
                            </td>

                            {/* Next action */}
                            <td className="px-4 py-3.5">
                              <div className="max-w-[200px] text-xs">
                                <p className="font-semibold text-slate-900">
                                  {nextAction.title}
                                </p>
                                <p className="mt-0.5 line-clamp-2 text-slate-500">
                                  {nextAction.detail}
                                </p>
                              </div>
                            </td>

                            {/* Actions */}
                            <td className="w-[190px] px-4 py-3.5">
                              <div className="flex flex-col items-stretch gap-1.5">
                                {nextAction.nextStage ? (
                                  <Button
                                    size="sm"
                                    className="min-h-7 h-auto w-full whitespace-normal break-words px-2 py-1.5 text-left text-xs leading-tight"
                                    onClick={() =>
                                      stageMutation.mutate({
                                        applicationId: item.id,
                                        stage: nextAction.nextStage!,
                                      })
                                    }
                                    disabled={stageMutation.isPending}
                                  >
                                    {stageMutation.isPending ? <><Loader2 className="mr-1 h-3 w-3 animate-spin" />Updating stage...</> : nextAction.cta}
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="min-h-7 h-auto w-full whitespace-normal break-words px-2 py-1.5 text-left text-xs leading-tight"
                                    onClick={() => openProfileModal(item.id)}
                                  >
                                    {nextAction.cta}
                                  </Button>
                                )}
                                {item.status === READY_TO_POST_PUBLIC_STAGE && !item.publicProfilePublished && (
                                  <Button
                                    asChild
                                    size="sm"
                                    className="min-h-7 h-auto w-full whitespace-normal break-words px-2 py-1.5 text-xs leading-tight bg-fuchsia-600 hover:bg-fuchsia-700"
                                  >
                                    <Link
                                      to={buildPublicProfileSetupPath(item)}
                                    >
                                      Set up public profile
                                    </Link>
                                  </Button>
                                )}
                                {makeWhatsAppHref(
                                  item.profile.contactNumber
                                ) && (
                                  <Button
                                    asChild
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-xs"
                                  >
                                    <a
                                      href={makeWhatsAppHref(
                                        item.profile.contactNumber
                                      )}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      <MessageCircle className="mr-1 h-3 w-3" />
                                      WhatsApp
                                    </a>
                                  </Button>
                                )}
                                {makeEmailComposeHref(item.profile.email) && (
                                  <Button
                                    asChild
                                    size="sm"
                                    variant="outline"
                                    className="min-h-7 h-auto w-full px-2 py-1.5 text-xs leading-tight"
                                  >
                                    <a
                                      href={makeEmailComposeHref(item.profile.email)}
                                      target="_blank"
                                      rel="noreferrer"
                                      title={`Email ${item.profile.email}`}
                                    >
                                      <Mail className="mr-1 h-3 w-3" />
                                      Email
                                    </a>
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-slate-500">
                    Showing{" "}
                    {(currentPage - 1) * ATS_TABLE_PAGE_SIZE + 1}-
                    {Math.min(
                      currentPage * ATS_TABLE_PAGE_SIZE,
                      displayedApplications.length
                    )}{" "}
                    of {displayedApplications.length}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() =>
                        setCurrentPage((p) => Math.max(p - 1, 1))
                      }
                      disabled={currentPage === 1}
                    >
                      Previous
                    </Button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (page) => (
                        <button
                          key={page}
                          type="button"
                          onClick={() => setCurrentPage(page)}
                          className={`h-7 min-w-7 rounded-lg px-2 text-xs font-semibold transition ${
                            page === currentPage
                              ? "bg-emerald-600 text-white"
                              : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
                          }`}
                        >
                          {page}
                        </button>
                      )
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      onClick={() =>
                        setCurrentPage((p) => Math.min(p + 1, totalPages))
                      }
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>
      </section>

      <Dialog open={deleteApplicantsOpen} onOpenChange={(open) => !deletingApplicants && setDeleteApplicantsOpen(open)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-700">
              <Trash2 className="h-5 w-5" /> Delete selected applicants?
            </DialogTitle>
            <DialogDescription>
              This permanently removes {selectedIds.length} selected applicant record{selectedIds.length === 1 ? "" : "s"} and their related recruitment data. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteApplicantsOpen(false)} disabled={deletingApplicants}>Cancel</Button>
            <Button variant="destructive" onClick={() => void confirmDeleteApplicants()} disabled={deletingApplicants}>
              {deletingApplicants ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
              {deletingApplicants ? "Deleting..." : "Permanently delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(decisionTarget)} onOpenChange={(open) => !open && !workflowSaving && setDecisionTarget(null)}>
        <DialogContent className="max-w-lg rounded-2xl border-slate-200 bg-white p-0 overflow-hidden">
          <div className={`border-b px-6 py-5 ${decisionTarget?.decision === "approve" ? "border-emerald-100 bg-emerald-50" : "border-rose-100 bg-rose-50"}`}>
            <DialogTitle className="flex items-center gap-2 text-lg font-black text-slate-950">{decisionTarget?.decision === "approve" ? <CheckCircle2 className="h-5 w-5 text-emerald-700" /> : <XCircle className="h-5 w-5 text-rose-700" />}{decisionTarget?.decision === "approve" ? "Approve applicant" : "Reject applicant"}</DialogTitle>
            <DialogDescription className="mt-1 text-sm text-slate-600">This updates the applicant's stage. You can send the matching email at the same time.</DialogDescription>
          </div>
          <div className="space-y-4 px-6 py-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5"><p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Applicant</p><p className="mt-0.5 text-sm font-bold text-slate-900">{decisionTarget?.name}</p></div>
            <div className={`rounded-xl border p-3 ${decisionTarget?.decision === "approve" ? "border-emerald-100 bg-emerald-50" : "border-rose-100 bg-rose-50"}`}><p className="text-xs font-bold text-slate-900">What happens when you confirm?</p><ol className="mt-1.5 space-y-1 text-xs leading-5 text-slate-600"><li>1. The applicant stage changes to <strong>{decisionTarget?.decision === "approve" ? "Approved" : "Rejected"}</strong>.</li><li>2. {decisionTarget?.decision === "approve" ? "Make receives a pass result and sends the shortlisted email." : "Make receives a fail result and sends the application-update email."}</li></ol></div>
            <label className="block text-sm font-semibold text-slate-800">Note for the email <span className="font-normal text-slate-400">(optional)</span><textarea className="mt-1.5 min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" placeholder={decisionTarget?.decision === "approve" ? "For example: Please prepare your documents for the next step." : "For example: We will keep your details for future opportunities."} value={decisionNote} onChange={(event) => setDecisionNote(event.target.value)} /></label>
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800"><input type="checkbox" className="mt-0.5 h-4 w-4" checked={sendApplicantEmail} disabled={!decisionTarget?.email} onChange={(event) => setSendApplicantEmail(event.target.checked)} /><span><span className="font-bold">Send applicant email</span><span className="mt-0.5 block text-xs text-slate-500">{decisionTarget?.email ? `Send the ${decisionTarget?.decision === "approve" ? "approval" : "rejection"} email to ${decisionTarget.email} using the configured agency email route.` : "No email is saved for this applicant."}</span></span></label>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4"><Button variant="outline" onClick={() => setDecisionTarget(null)} disabled={workflowSaving}>Cancel</Button><Button variant={decisionTarget?.decision === "reject" ? "destructive" : "default"} className={decisionTarget?.decision === "approve" ? "bg-emerald-600 hover:bg-emerald-700" : ""} onClick={() => void saveDecisionAndEmail()} disabled={workflowSaving}>{workflowSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}{decisionTarget?.decision === "approve" ? "Approve" : "Reject"}{sendApplicantEmail && decisionTarget?.email ? " & send" : ""}</Button></div>
        </DialogContent>
      </Dialog>

      {/* ââ AI Recruiting Assistant âââââââââââââââââââââââââââââââââââââââââ */}
      {/* ââ Profile Modal âââââââââââââââââââââââââââââââââââââââââââââââââââ */}
      <Dialog open={profileModalOpen} onOpenChange={(open) => open ? setProfileModalOpen(true) : closeApplicantReview()}>
        {/*
          Key fixes:
          - flex + flex-col so children fill height predictably
          - max-h-[90vh] + h-[90vh] to give it a fixed, known height
          - inner panels use flex-1 + overflow-hidden / overflow-y-auto correctly
          - [&>button]:hidden to suppress DialogContent's default close button
            (we render our own)
        */}
        <DialogContent className="applicant-review-page flex h-[100dvh] max-h-none w-screen max-w-none flex-col overflow-hidden rounded-none border-0 bg-slate-50 p-0 shadow-none [&>button]:hidden">
          <style>{`
            .applicant-review-page [class*="text-slate-"] { color: #172033 !important; }
            .applicant-review-page [class*="text-emerald-7"],
            .applicant-review-page [class*="text-emerald-8"],
            .applicant-review-page [class*="text-emerald-9"] { color: #065f46 !important; }
            .applicant-review-page [class*="text-rose-"] { color: #be123c !important; }
            .applicant-review-page .applicant-document-viewer [class*="text-slate-"] { color: #cbd5e1 !important; }
          `}</style>
          {/* Modal header â always visible, never scrolls */}
            <div className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
            <div className="min-w-0 flex-1 basis-56">
              <DialogTitle className="text-base font-black leading-tight text-slate-950">
                {String(
                  detail?.profile?.fullName ||
                    detail?.application.profile.fullName ||
                    "Applicant Profile"
                )}
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs leading-snug text-slate-500">
                {detail
                  ? `${String(
                      detail.profile?.nationality ||
                        detail.application.profile.nationality
                    )} | ${String(
                      detail.application.applicationCode
                    )} | ${String(detail.application.status)}`
                      : "Full recruiter view - documents and quick actions."}
              </DialogDescription>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {detail?.application.status === READY_TO_POST_PUBLIC_STAGE && (
                <Button asChild size="sm" className="h-8 text-xs bg-fuchsia-600 hover:bg-fuchsia-700">
                  <Link to={buildPublicProfileSetupPath(detail.application)}>
                    Configure Public Profile
                  </Link>
                </Button>
              )}
              <button
                type="button"
                onClick={closeApplicantReview}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                aria-label="Back to applicants"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Modal body â three-panel layout, fills remaining height */}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
            {/* Left: contact summary + document list */}
            <div className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-slate-50 lg:w-72 lg:overflow-hidden lg:border-b-0 lg:border-r">
              {/* Contact quick-links â fixed */}
              {detail && (
                <div className="shrink-0 space-y-2 border-b border-slate-100 bg-white p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Quick contact
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <a
                      href={
                        makeWhatsAppHref(
                          String(
                            detail.profile?.contactNumber ||
                              detail.application.profile.contactNumber ||
                              ""
                          )
                        ) || undefined
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-xl border bg-slate-50 p-2.5 text-[11px] transition hover:border-emerald-300"
                    >
                      <p className="flex items-center gap-1 font-semibold text-slate-700">
                        <MessageCircle className="h-3 w-3 text-emerald-500" />
                        WhatsApp
                      </p>
                      <p className="mt-0.5 truncate text-slate-500">
                        {String(
                          detail.profile?.contactNumber ||
                            detail.application.profile.contactNumber ||
                            "-"
                        )}
                      </p>
                    </a>
                    <a
                      href={
                        detail.profile?.email || detail.application.profile.email
                          ? `mailto:${String(detail.profile?.email || detail.application.profile.email)}`
                          : undefined
                      }
                      className="rounded-xl border bg-slate-50 p-2.5 text-[11px] transition hover:border-emerald-300"
                    >
                      <p className="flex items-center gap-1 font-semibold text-slate-700">
                        <Mail className="h-3 w-3 text-emerald-500" />
                        Email
                      </p>
                      <p className="mt-0.5 truncate text-slate-500">
                        {String(detail.profile?.email || detail.application.profile.email || "-")}
                      </p>
                    </a>
                  </div>
                  {detail.score?.explanation && (
                    <p className="text-[11px] leading-4 text-slate-500 line-clamp-3">
                      {detail.score.explanation}
                    </p>
                  )}
                </div>
              )}

              {/* Document list â scrollable */}
              <div className="min-h-0 flex-1 overflow-y-auto p-3">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Documents ({documents.length})
                </p>
                {documents.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    No documents uploaded yet.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {documents.map((doc, index) => {
                      const kind = getDocumentKind(doc.name, doc.url);
                      const isActive = activeDocumentIndex === index;
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => setActiveDocumentIndex(index)}
                          className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left transition ${
                            isActive
                              ? "border-emerald-400 bg-emerald-50"
                              : "border-slate-200 bg-white hover:border-emerald-200 hover:bg-slate-50"
                          }`}
                        >
                          <div
                            className={`shrink-0 rounded-lg p-1.5 ${
                              isActive
                                ? "bg-emerald-100 text-emerald-600"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {kind === "image" ? (
                              <ImageIcon className="h-3 w-3" />
                            ) : kind === "video" ? (
                              <Video className="h-3 w-3" />
                            ) : (
                              <FileText className="h-3 w-3" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold leading-snug text-slate-900">
                              {doc.name}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {doc.type} | {doc.status}
                            </p>
                          </div>
                          {kind === "image" && doc.url && (
                            <img
                              src={doc.url}
                              alt={`${doc.name} preview`}
                              className="h-10 w-8 shrink-0 rounded border border-slate-200 object-cover"
                            />
                          )}
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                              isActive
                                ? "bg-emerald-500 text-white"
                                : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            {index + 1}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Center: document viewer */}
            <div className="flex min-h-[34rem] min-w-0 flex-1 flex-col overflow-hidden lg:min-h-0">
              {/* Doc nav bar â fixed */}
              <div className="flex shrink-0 flex-col gap-3 border-b border-slate-100 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="min-w-0 flex-1 text-xs leading-snug text-slate-600">
                  {activeDocument
                    ? `${activeDocumentIndex + 1} / ${documents.length} - ${activeDocument.name}`
                    : "Select a document from the list"}
                </p>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() =>
                      setActiveDocumentIndex((c) => Math.max(c - 1, 0))
                    }
                    disabled={activeDocumentIndex <= 0}
                  >
                    <MoveLeft className="mr-1 h-3 w-3" />
                    Prev
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() =>
                      setActiveDocumentIndex((c) =>
                        Math.min(c + 1, documents.length - 1)
                      )
                    }
                    disabled={
                      documents.length === 0 ||
                      activeDocumentIndex >= documents.length - 1
                    }
                  >
                    Next
                    <MoveRight className="ml-1 h-3 w-3" />
                  </Button>
                  {activeDocument?.url && (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                    >
                      <a
                        href={activeDocumentFileUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MonitorUp className="mr-1 h-3 w-3" />
                        Open
                      </a>
                    </Button>
                  )}
                </div>
              </div>

              {/* Viewer area â fills remaining height */}
              <div className="applicant-document-viewer flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-slate-900 p-4">
                {!activeDocument ? (
                  <div className="text-center text-slate-500">
                    <FileText className="mx-auto h-10 w-10 opacity-25" />
                    <p className="mt-3 text-sm">
                      Select a document from the list
                    </p>
                  </div>
                ) : documentLoadError ? (
                  <div className="max-w-sm rounded-xl bg-white p-5 text-center text-sm text-rose-700" role="alert">
                    The submitted file could not be opened. {documentLoadError}
                  </div>
                ) : !activeDocumentFileUrl ? (
                  <div className="text-center text-sm text-slate-300" role="status">Loading submitted document…</div>
                ) : canPreviewActiveDocument ? (
                  activeDocumentKind === "image" ? (
                    <img
                      src={activeDocumentFileUrl}
                      alt={activeDocument.name}
                      className="max-h-full max-w-full rounded-xl object-contain"
                    />
                  ) : activeDocumentKind === "video" ? (
                    <video
                      src={activeDocumentFileUrl}
                      controls
                      className="max-h-full max-w-full rounded-xl"
                    />
                  ) : (
                    <iframe
                      title={activeDocument.name}
                      src={activeDocumentFileUrl}
                      className="h-full w-full rounded-xl bg-white"
                    />
                  )
                ) : (
                  <div className="max-w-xs rounded-2xl bg-white p-6 text-center shadow-lg">
                    <FileText className="mx-auto h-10 w-10 text-slate-300" />
                    <h4 className="mt-3 text-sm font-bold text-slate-900">
                      {activeDocument.name}
                    </h4>
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      This file type can't be previewed inline. Open it in a
                      new tab to review.
                    </p>
                    {activeDocumentFileUrl && (
                      <Button asChild className="mt-4 h-8 text-xs">
                        <a
                          href={activeDocumentFileUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <ExternalLink className="mr-1.5 h-3 w-3" />
                          Open File
                        </a>
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right: score breakdown + history */}
            <div className="flex w-full shrink-0 flex-col border-t border-slate-200 bg-white lg:w-72 lg:overflow-hidden lg:border-l lg:border-t-0">
              <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-4">
                {detail ? (
                  <>
                    {/* Strengths / Weaknesses */}
                    {((detail.score?.strengths ?? []).length > 0 ||
                      (detail.score?.weaknesses ?? []).length > 0) && (
                      <div className="space-y-3 rounded-xl border border-slate-100 p-3">
                        {(detail.score?.strengths ?? []).length > 0 && (
                          <div>
                            <p className="mb-1.5 text-xs font-semibold text-slate-700">
                              Strengths
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {(detail.score?.strengths ?? []).map((s) => (
                                <span
                                  key={s}
                                  className="rounded-full border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-700"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {(detail.score?.weaknesses ?? []).length > 0 && (
                          <div>
                            <p className="mb-1.5 text-xs font-semibold text-slate-700">
                              To Improve
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {(detail.score?.weaknesses ?? []).map((w) => (
                                <span
                                  key={w}
                                  className="rounded-full border border-rose-100 bg-rose-50 px-2 py-0.5 text-[10px] text-rose-600"
                                >
                                  {w}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Status history */}
                    <div className="rounded-xl border border-slate-100 p-3">
                      <p className="mb-2 text-xs font-semibold text-slate-700">
                        Status History
                      </p>
                      <div className="space-y-2">
                        {detail.history.map((item) => (
                          <div
                            key={item.id}
                            className="rounded-lg bg-slate-50 px-2.5 py-2 text-[11px]"
                          >
                            <div className="font-semibold text-slate-800 leading-snug">
                              {item.fromStage
                                ? `${item.fromStage} -> ${item.toStage}`
                                : item.toStage}
                            </div>
                            <div className="mt-0.5 text-slate-400">
                              {item.actor} | {formatDate(item.createdAt)}
                            </div>
                            {item.reason && (
                              <div className="mt-0.5 text-slate-500">
                                {item.reason}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-400">Loading profile...</p>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AtsRecruitmentPage;

