import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { BadgeCheck, CalendarDays, Clock3, LoaderCircle, Mail, MessageCircle, RefreshCw, Search, Trash2, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAgencyAdminAuthHeaders, getStoredAgencyAdmin } from "@/lib/agencyAdminAuth";
import { getMaidPhotoCardUrl, type MaidProfile } from "@/lib/maids";

type Interview = {
  id: string;
  maid_reference_code: string;
  scheduled_at: string;
  duration_minutes: number;
  mode: "video" | "phone" | "in_person";
  meeting_url: string | null;
  interview_details: string;
  status: string;
  notes: string;
  candidate_name: string;
  candidate_email: string;
  candidate_whatsapp: string;
  candidate_invitation_sent_at: string | null;
  outcome: string;
  employer_name: string;
  employer_phone: string;
  employer_email: string;
  employer_contact_verified_at: string | null;
  employer_invitation_sent_at: string | null;
  employer_confirmed_at: string | null;
};

type InterviewDraft = {
  scheduledAt: string;
  mode: Interview["mode"];
  status: string;
  candidateEmail: string;
  candidateWhatsApp: string;
  meetingUrl: string;
  interviewDetails: string;
  notes: string;
  outcome: string;
  employerName: string;
  employerPhone: string;
  employerEmail: string;
  employerContactVerified: boolean;
};
type CoordinationDraft = { employerMessage: string; applicantMessage: string; checklist: string[]; knowledgeSources: string[]; requiresStaffReview: true };

const interviewStatuses = ["SCHEDULED", "CONFIRMED", "COMPLETED", "PASSED", "FAILED", "SECOND_INTERVIEW", "CANCELLED", "NO_SHOW"];
const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
const whatsappDigits = (phone: string) => phone.replace(/\D/g, "");
const modes: Array<{ value: Interview["mode"]; label: string }> = [
  { value: "video", label: "Video call" },
  { value: "phone", label: "Phone call" },
  { value: "in_person", label: "At our office" },
];

const toLocalDateTimeInput = (value: string | Date) => {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

const defaultInterviewTime = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(10, 0, 0, 0);
  return toLocalDateTimeInput(date);
};

const api = async <T,>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(path, {
    ...init,
    headers: { ...getAgencyAdminAuthHeaders(), ...(init?.headers ?? {}) },
  });
  const data = await response.json().catch(() => ({})) as { error?: string } & T;
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
};

const MaidCardPhoto = ({ maid }: { maid: MaidProfile }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  useEffect(() => {
    if (!maid.hasPhoto) return;
    let active = true;
    let objectUrl = "";
    const element = containerRef.current;
    if (!element) return;
    const load = async () => {
      try {
        const response = await fetch(getMaidPhotoCardUrl(maid), {
          headers: getAgencyAdminAuthHeaders(),
          cache: "no-store",
        });
        if (!response.ok) return;
        const blobUrl = URL.createObjectURL(await response.blob());
        if (!active) {
          URL.revokeObjectURL(blobUrl);
          return;
        }
        objectUrl = blobUrl;
        setPhotoUrl(blobUrl);
      } catch {
        // Keep the initials fallback if the image cannot be loaded.
      }
    };
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        void load();
      }
    }, { rootMargin: "120px" });
    observer.observe(element);
    return () => {
      active = false;
      observer.disconnect();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [maid]);

  return <div ref={containerRef} aria-hidden="true" className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100 text-sm font-semibold text-black">
    {maid.fullName.slice(0, 1)}
    {photoUrl && <img src={photoUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />}
  </div>;
};

const MaidInterviewsPage = () => {
  const admin = getStoredAgencyAdmin();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedCandidateReferences = useMemo(() => [...new Set((searchParams.get("references") ?? "").split(",").map((reference) => reference.trim()).filter(Boolean))].slice(0, 5), [searchParams]);
  const hiringRequestId = searchParams.get("requestId") ?? "";
  const [maids, setMaids] = useState<MaidProfile[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [drafts, setDrafts] = useState<Record<string, InterviewDraft>>({});
  const [selectedMaids, setSelectedMaids] = useState<string[]>([]);
  const [scheduledAt, setScheduledAt] = useState(defaultInterviewTime);
  const [mode, setMode] = useState<Interview["mode"]>("video");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [candidateWhatsApp, setCandidateWhatsApp] = useState("");
  const [employerName, setEmployerName] = useState("");
  const [employerPhone, setEmployerPhone] = useState("");
  const [employerEmail, setEmployerEmail] = useState("");
  const [employerContactVerified, setEmployerContactVerified] = useState(false);
  const [meetingUrl, setMeetingUrl] = useState("");
  const [interviewDetails, setInterviewDetails] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savingAction, setSavingAction] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [coordinationGuidance, setCoordinationGuidance] = useState<Record<string, string>>({});
  const [coordinationDrafts, setCoordinationDrafts] = useState<Record<string, CoordinationDraft>>({});
  const [coordinationLoadingId, setCoordinationLoadingId] = useState<string | null>(null);
  const [interviewSearch, setInterviewSearch] = useState("");
  const [maidSearch, setMaidSearch] = useState("");
  const [interviewFilter, setInterviewFilter] = useState("all");
  const scheduleCardRef = useRef<HTMLElement | null>(null);
  const [scheduleCardHeight, setScheduleCardHeight] = useState<number | null>(null);
  const interviewSummary = useMemo(() => ({
    upcoming: interviews.filter((interview) => !["CANCELLED", "COMPLETED", "PASSED", "FAILED", "NO_SHOW"].includes(interview.status)).length,
    confirmed: interviews.filter((interview) => interview.status === "CONFIRMED").length,
    invitations: interviews.filter((interview) => Boolean(interview.candidate_invitation_sent_at)).length,
  }), [interviews]);

  useEffect(() => {
    const scheduleCard = scheduleCardRef.current;
    if (!scheduleCard) return;

    const syncCardHeight = () => {
      setScheduleCardHeight(window.matchMedia("(min-width: 1280px)").matches
        ? Math.ceil(scheduleCard.getBoundingClientRect().height)
        : null);
    };
    const observer = new ResizeObserver(syncCardHeight);
    observer.observe(scheduleCard);
    window.addEventListener("resize", syncCardHeight);
    syncCardHeight();

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", syncCardHeight);
    };
  }, []);

  const maidByReference = useMemo(
    () => new Map(maids.map((maid) => [maid.referenceCode, maid])),
    [maids],
  );

  const visibleInterviews = useMemo(() => {
    const query = interviewSearch.trim().toLowerCase();
    return interviews.filter((interview) => {
      const status = interview.status.toUpperCase();
      const isClosed = ["CANCELLED", "COMPLETED", "PASSED", "FAILED", "NO_SHOW"].includes(status);
      const matchesFilter = interviewFilter === "all"
        || (interviewFilter === "upcoming" && !isClosed)
        || (interviewFilter === "completed" && ["COMPLETED", "PASSED", "FAILED"].includes(status))
        || (interviewFilter === "cancelled" && ["CANCELLED", "NO_SHOW"].includes(status));
      const maidName = maidByReference.get(interview.maid_reference_code)?.fullName || interview.candidate_name;
      const matchesSearch = !query || `${maidName} ${interview.maid_reference_code} ${interview.candidate_email} ${interview.employer_name}`.toLowerCase().includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [interviewFilter, interviewSearch, interviews, maidByReference]);

  const visibleMaids = useMemo(() => {
    const query = maidSearch.trim().toLowerCase();
    return maids.filter((maid) => !query || `${maid.fullName} ${maid.referenceCode} ${maid.nationality ?? ""}`.toLowerCase().includes(query));
  }, [maidSearch, maids]);

  const toggleMaid = (reference: string) => {
    setSelectedMaids((current) => current.includes(reference)
      ? current.filter((item) => item !== reference)
      : current.length < 10 ? [...current, reference] : current);
  };

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const maidParams = new URLSearchParams({ visibility: "public", page: "1", pageSize: "500", noPhotos: "1" });
      if (admin?.agencyId) maidParams.set("agencyId", String(admin.agencyId));
      const [maidResult, interviewResult] = await Promise.all([
        api<{ maids: MaidProfile[] }>(`/api/maids?${maidParams}`),
        api<{ interviews: Interview[] }>("/api/operations-board/maid-interviews"),
      ]);
      const maidRows = maidResult.maids ?? [];
      const interviewRows = interviewResult.interviews ?? [];
      setMaids(maidRows);
      setInterviews(interviewRows);
      setDrafts(Object.fromEntries(interviewRows.map((interview) => [interview.id, {
        scheduledAt: toLocalDateTimeInput(interview.scheduled_at),
        mode: interview.mode,
        status: interview.status,
        candidateEmail: interview.candidate_email ?? "",
        candidateWhatsApp: interview.candidate_whatsapp ?? "",
        meetingUrl: interview.meeting_url ?? "",
        interviewDetails: interview.interview_details ?? "",
        notes: interview.notes ?? "",
        outcome: interview.outcome ?? "",
        employerName: interview.employer_name ?? "",
        employerPhone: interview.employer_phone ?? "",
        employerEmail: interview.employer_email ?? "",
        employerContactVerified: Boolean(interview.employer_contact_verified_at),
      }])));
      setSelectedMaids((current) => {
        if (current.length) return current.filter((reference) => maidRows.some((maid) => maid.referenceCode === reference));
        return requestedCandidateReferences.filter((reference) => maidRows.some((maid) => maid.referenceCode === reference)).slice(0, 10);
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load maid interviews");
    } finally {
      setLoading(false);
    }
  }, [admin?.agencyId, requestedCandidateReferences]);

  useEffect(() => { void loadPage(); }, [loadPage]);

  const createInterview = async () => {
    setError("");
    setNotice("");
    if (!selectedMaids.length) { setError("Add at least one maid to book the interview."); return; }
    if (!scheduledAt || Number.isNaN(new Date(scheduledAt).getTime()) || new Date(scheduledAt).getTime() <= Date.now()) { setError("Choose a valid interview date and time in the future."); return; }
    if (candidateEmail.trim() && !isValidEmail(candidateEmail)) { setError("Enter a valid maid email address."); return; }
    if (employerEmail.trim() && (!isValidEmail(employerEmail) || !employerContactVerified)) { setError("Verify the employer email before booking."); return; }
    if (candidateWhatsApp.trim() && !/^\+?[\d\s().-]{8,24}$/.test(candidateWhatsApp)) { setError("Enter a valid supplier WhatsApp number with country code."); return; }
    if (employerPhone.trim() && !/^\+?[\d\s().-]{8,24}$/.test(employerPhone)) { setError("Enter a valid employer phone number."); return; }
    if (mode !== "video" && !interviewDetails.trim()) { setError(mode === "phone" ? "Add the phone call instructions." : "Add the office address."); return; }
    setCreating(true);
    const createdInterviews: Interview[] = [];
    const failures: string[] = [];
    const failedReferences: string[] = [];
    try {
      for (const maidReferenceCode of selectedMaids) {
        try {
          const result = await api<{ interview: Interview }>("/api/operations-board/maid-interviews", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              maidReferenceCode,
              scheduledAt: new Date(scheduledAt).toISOString(),
              mode,
              candidateEmail,
              candidateWhatsApp,
              employerName,
              employerPhone,
              employerEmail,
              employerContactVerified,
              meetingUrl,
              interviewDetails,
              notes,
            }),
          });
          createdInterviews.push(result.interview);
        } catch (saveError) {
          failedReferences.push(maidReferenceCode);
          failures.push(`${maidByReference.get(maidReferenceCode)?.fullName || maidReferenceCode}: ${saveError instanceof Error ? saveError.message : "Unable to schedule"}`);
        }
      }
      if (!createdInterviews.length) {
        setError(failures[0] || "Select at least one maid to book an interview.");
        return;
      }
      setNotice(`${createdInterviews.length} interview${createdInterviews.length === 1 ? "" : "s"} booked.${failures.length ? ` Could not book: ${failures.join("; ")}` : ""}`);
      if (failures.length) setError("Some interviews were not booked. Review the message above.");
      if (failures.length) {
        setSelectedMaids(failedReferences);
      } else {
        setCandidateEmail("");
        setCandidateWhatsApp("");
        setEmployerName("");
        setEmployerPhone("");
        setEmployerEmail("");
        setEmployerContactVerified(false);
        setMeetingUrl("");
        setInterviewDetails("");
        setNotes("");
        setScheduledAt(defaultInterviewTime());
        setSelectedMaids([]);
      }
      setInterviews((current) => [...createdInterviews, ...current.filter((item) => !createdInterviews.some((created) => created.id === item.id))]);
      setDrafts((current) => ({ ...current, ...Object.fromEntries(createdInterviews.map((created) => [created.id, {
        scheduledAt: toLocalDateTimeInput(created.scheduled_at), mode: created.mode, status: created.status,
        candidateEmail: created.candidate_email ?? "", meetingUrl: created.meeting_url ?? "", interviewDetails: created.interview_details ?? "", notes: created.notes ?? "",
        candidateWhatsApp: created.candidate_whatsapp ?? "", outcome: created.outcome ?? "",
        employerName: created.employer_name ?? "", employerPhone: created.employer_phone ?? "",
        employerEmail: created.employer_email ?? "", employerContactVerified: Boolean(created.employer_contact_verified_at),
      }])) }));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to schedule interview");
    } finally {
      setCreating(false);
    }
  };

  const deleteInterview = async (interview: Interview) => {
    if (!window.confirm(`Delete the interview for ${interview.candidate_name || interview.maid_reference_code}? This removes the interview record.`)) return;
    setSavingId(interview.id);
    setSavingAction(`${interview.id}:delete`);
    setError("");
    setNotice("");
    try {
      await api(`/api/operations-board/maid-interviews/${encodeURIComponent(interview.id)}`, { method: "DELETE" });
      setInterviews((current) => current.filter((item) => item.id !== interview.id));
      setDrafts((current) => { const next = { ...current }; delete next[interview.id]; return next; });
      setNotice("Interview deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete interview");
    } finally {
      setSavingId(null);
      setSavingAction(null);
    }
  };

  const updateDraft = (interviewId: string, patch: Partial<InterviewDraft>) => {
    setDrafts((current) => ({
      ...current,
      [interviewId]: {
        ...current[interviewId],
        ...(patch.mode && patch.mode !== current[interviewId]?.mode ? { interviewDetails: "" } : {}),
        ...patch,
      },
    }));
  };

  const openEmployerWhatsApp = () => {
    const digits = whatsappDigits(employerPhone);
    if (digits.length < 8 || digits.length > 15) {
      setError("Enter the employer phone with country code (8–15 digits) to open WhatsApp.");
      return;
    }
    const maidNames = selectedMaids.map((reference) => maidByReference.get(reference)?.fullName || reference).join(", ");
    const date = new Intl.DateTimeFormat("en-SG", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Singapore" }).format(new Date(scheduledAt));
    const detailsLabel = mode === "in_person" ? "Office address" : "Phone call details";
    const message = `Hello ${employerName || ""}, your interview with ${maidNames} is scheduled for ${date} Singapore time.${interviewDetails.trim() ? ` ${detailsLabel}: ${interviewDetails.trim()}` : ""}`;
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
    setNotice("WhatsApp opened with the interview details ready for your review and sending.");
  };

  const saveInterview = async (interview: Interview, refresh = true, action = "save"): Promise<boolean> => {
    const draft = drafts[interview.id];
    if (!draft) return false;
    setSavingId(interview.id);
    setSavingAction(`${interview.id}:${action}`);
    setError("");
    setNotice("");
    try {
      const scheduleChanged = draft.scheduledAt !== toLocalDateTimeInput(interview.scheduled_at);
      await api(`/api/operations-board/maid-interviews/${encodeURIComponent(interview.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(scheduleChanged ? { scheduledAt: new Date(draft.scheduledAt).toISOString() } : {}),
          mode: draft.mode,
          status: draft.status,
          candidateEmail: draft.candidateEmail,
          candidateWhatsApp: draft.candidateWhatsApp,
          employerName: draft.employerName,
          employerPhone: draft.employerPhone,
          employerEmail: draft.employerEmail,
          employerContactVerified: draft.employerContactVerified,
          meetingUrl: draft.meetingUrl,
          interviewDetails: draft.interviewDetails,
          notes: draft.notes,
          outcome: draft.outcome,
        }),
      });
      setNotice("Interview details saved.");
      if (refresh) await loadPage();
      return true;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save interview");
      return false;
    } finally {
      setSavingId(null);
      setSavingAction(null);
    }
  };

  const sendInvitation = async (interview: Interview, recipientEmail = interview.candidate_email) => {
    setSavingId(interview.id);
    setSavingAction(`${interview.id}:maid-invitation`);
    setError("");
    setNotice("");
    try {
      const result = await api<{ sent: boolean; meetingUrl?: string | null; calendarAttachment?: boolean }>(
        `/api/operations-board/maid-interviews/${encodeURIComponent(interview.id)}/invitation`,
        { method: "POST" },
      );
      const calendarMessage = result.calendarAttachment ? " An .ics calendar file is attached." : "";
      setNotice(result.meetingUrl
        ? `Invitation sent to ${recipientEmail}; the meeting link was saved.${calendarMessage}`
        : `Invitation sent to ${recipientEmail}.${calendarMessage}`);
      setInterviews((current) => current.map((item) => item.id === interview.id
        ? { ...item, candidate_invitation_sent_at: new Date().toISOString(), meeting_url: result.meetingUrl ?? item.meeting_url }
        : item));
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Unable to send interview invitation");
    } finally {
      setSavingId(null);
      setSavingAction(null);
    }
  };

  const openWhatsAppCall = (interview: Interview, phone: string) => {
    const digits = whatsappDigits(phone);
    if (digits.length < 8 || digits.length > 15) {
      setError("Enter the maid’s WhatsApp number with country code (8–15 digits).");
      return;
    }
    const date = new Intl.DateTimeFormat("en-SG", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Singapore" }).format(new Date(interview.scheduled_at));
    const details = interview.interview_details?.trim() ? ` Interview details: ${interview.interview_details.trim()}.` : "";
    const meeting = interview.meeting_url ? ` Meeting link: ${interview.meeting_url}.` : "";
    const message = `Hello, please help ${interview.candidate_name} prepare for the ${interview.mode.replace(/_/g, " ")} interview on ${date} Singapore time.${details}${meeting} Please make sure she is ready at the scheduled time.`;
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
    setNotice("WhatsApp opened with an interview message ready. Review and send it, then start the call manually in WhatsApp.");
  };

  const sendEmployerInvitation = async (interviewId: string, email: string) => {
    setSavingId(interviewId);
    setSavingAction(`${interviewId}:employer-invitation`);
    setError("");
    setNotice("");
    try {
      const result = await api<{ calendarAttachment?: boolean }>(`/api/operations-board/maid-interviews/${encodeURIComponent(interviewId)}/employer-invitation`, { method: "POST" });
      setNotice(`Employer invitation sent to ${email}.${result.calendarAttachment ? " An .ics calendar file is attached." : ""}`);
      setInterviews((current) => current.map((item) => item.id === interviewId
        ? { ...item, employer_invitation_sent_at: new Date().toISOString() }
        : item));
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Unable to send employer invitation");
    } finally {
      setSavingId(null);
      setSavingAction(null);
    }
  };

  const prepareCoordinationDraft = async (interview: Interview) => {
    setCoordinationLoadingId(interview.id);
    setError("");
    setNotice("");
    try {
      const result = await api<{ draft: CoordinationDraft; aiUsed: boolean; knowledgeRetrieved: boolean }>(
        `/api/operations-board/maid-interviews/${encodeURIComponent(interview.id)}/coordination-draft`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ availabilityAndGuidance: coordinationGuidance[interview.id] || "" }),
        },
      );
      setCoordinationDrafts((current) => ({ ...current, [interview.id]: result.draft }));
      setNotice(`${result.aiUsed ? "Coordination drafts are ready" : "Template coordination drafts are ready"} for staff review.${result.knowledgeRetrieved ? " Approved agency guidance was retrieved." : " No matching approved guidance was found."}`);
    } catch (draftError) {
      setError(draftError instanceof Error ? draftError.message : "Could not prepare interview coordination drafts");
    } finally {
      setCoordinationLoadingId(null);
    }
  };

  return (
    <main className="space-y-6 bg-[#fffaf5] p-4 text-black md:p-7">
      <nav aria-label="Breadcrumb" className="text-lg"><span className="font-medium">Book Interview</span></nav>
      <header className="hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Recruitment</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">Maid interviews</h1>
            <p className="mt-1 text-sm">Schedule interviews, send invitations, and record outcomes in one place.</p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => void loadPage()} disabled={loading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh
            </Button>
            <Button type="button" onClick={() => document.getElementById("schedule-interview")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
              <CalendarDays className="mr-2 h-4 w-4" />Schedule interview
            </Button>
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3"><p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Upcoming</p><p className="mt-1 text-2xl font-bold text-emerald-950">{interviewSummary.upcoming}</p></div>
          <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3"><p className="text-xs font-semibold uppercase tracking-wide text-blue-800">Confirmed</p><p className="mt-1 text-2xl font-bold text-blue-950">{interviewSummary.confirmed}</p></div>
          <div className="rounded-xl border border-violet-100 bg-violet-50 px-4 py-3"><p className="text-xs font-semibold uppercase tracking-wide text-violet-800">Maid invitations sent</p><p className="mt-1 text-2xl font-bold text-violet-950">{interviewSummary.invitations}</p></div>
        </div>
      </header>

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">{notice}</div>}

      <div className="grid items-stretch gap-4 xl:grid-cols-2">
      <section ref={scheduleCardRef} id="schedule-interview" className="scroll-mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 bg-white px-5 py-4 md:px-6">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600 text-white"><CalendarDays className="h-5 w-5" /></span>
          <div><h2 className="text-lg font-bold">Book an interview</h2><p className="text-sm text-black">Set the details, then choose a maid from the list.</p></div>
        </div>
        <div className="space-y-5 p-5 md:p-6">
          {requestedCandidateReferences.length > 0 && <div className="rounded-xl border border-violet-200 bg-violet-50 p-4"><p className="text-sm font-semibold text-violet-950">Shortlist from hiring request{hiringRequestId ? ` · ${hiringRequestId.slice(0, 8)}` : ""}</p><p className="mt-1 text-xs text-violet-900">Select up to 10 profiles to schedule at this time.</p><div className="mt-3 flex flex-wrap gap-2">{requestedCandidateReferences.map((reference) => { const available = maids.some((maid) => maid.referenceCode === reference); const selected = selectedMaids.includes(reference); return <button key={reference} type="button" disabled={!available} aria-pressed={selected} onClick={() => toggleMaid(reference)} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${selected ? "border-violet-700 bg-violet-700 text-white" : available ? "border-violet-300 bg-white text-violet-950 hover:bg-violet-100" : "border-slate-300 bg-slate-100 text-black"}`}>{reference}{!available ? " · unavailable" : ""}</button>; })}</div></div>}
          <div className="hidden">
            <label className="text-sm font-semibold">Maid profile <span className="text-rose-600">*</span>
              <select value={selectedMaids[0] || ""} onChange={(event) => setSelectedMaids(event.target.value ? [event.target.value] : [])} className="mt-1.5 block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100" disabled={loading || maids.length === 0}>
                {maids.length === 0 && <option value="">No maid profiles available</option>}
                {maids.map((maid) => <option key={maid.referenceCode} value={maid.referenceCode}>{maid.fullName} · {maid.referenceCode}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">Date and time <span className="text-rose-600">*</span>
              <input type="datetime-local" value={scheduledAt} min={toLocalDateTimeInput(new Date())} onChange={(event) => setScheduledAt(event.target.value)} className="mt-1.5 block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100" />
              <span className="mt-1 block text-xs font-normal text-black">Set the time in your local time zone.</span>
            </label>
            <label className="text-sm font-semibold">Interview type <span className="text-rose-600">*</span>
              <select value={mode} onChange={(event) => setMode(event.target.value as Interview["mode"])} className="mt-1.5 block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100">
                {modes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
              {mode === "video" && <span className="mt-1 block text-xs font-normal text-black">A Google Meet link is generated when the invitation is prepared if no link is entered.</span>}
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">Employer name
              <input value={employerName} onChange={(event) => setEmployerName(event.target.value)} maxLength={120} className="mt-2 block h-12 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" />
            </label>
            <label className="text-sm font-medium">Phone
              <input type="tel" value={employerPhone} onChange={(event) => setEmployerPhone(event.target.value)} maxLength={40} placeholder="e.g. +65 9123 4567" className="mt-2 block h-12 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" />
            </label>
            <label className="text-sm font-medium">Date <span className="text-rose-600">*</span>
              <input type="date" value={scheduledAt.slice(0, 10)} min={toLocalDateTimeInput(new Date()).slice(0, 10)} onChange={(event) => setScheduledAt(`${event.target.value}T${scheduledAt.slice(11, 16) || "10:00"}`)} className="mt-2 block h-12 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" />
            </label>
            <label className="text-sm font-medium">Time <span className="text-rose-600">*</span>
              <input type="time" value={scheduledAt.slice(11, 16)} onChange={(event) => setScheduledAt(`${scheduledAt.slice(0, 10)}T${event.target.value}`)} className="mt-2 block h-12 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" />
            </label>
          </div>
          <fieldset><legend className="mb-2 text-sm font-medium">How</legend><div className="flex flex-wrap gap-2">{modes.map((item) => <button key={item.value} type="button" onClick={() => { setMode(item.value); setInterviewDetails(""); }} aria-pressed={mode === item.value} className={`rounded-lg border px-4 py-3 text-sm font-semibold ${mode === item.value ? "border-blue-500 bg-blue-50 text-blue-700 ring-1 ring-blue-500" : "border-slate-200 text-black hover:bg-slate-50"}`}>{item.label}</button>)}</div>{mode === "video" && <p className="mt-2 text-xs text-black">A Google Meet link is generated when an invitation is prepared if the link is blank.</p>}</fieldset>
          {mode === "phone" && <label className="block text-sm font-medium">Phone call details
            <input value={interviewDetails} onChange={(event) => setInterviewDetails(event.target.value)} maxLength={500} placeholder="Who calls whom, e.g. we call you on 9123 4567" className="mt-2 block h-11 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" />
            <span className="mt-1 block text-xs text-black">These instructions are included in the interview invitation.</span>
          </label>}
          {mode === "in_person" && <label className="block text-sm font-medium">Office location
            <input value={interviewDetails} onChange={(event) => setInterviewDetails(event.target.value)} maxLength={500} placeholder="Enter the office address" className="mt-2 block h-11 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" />
            <span className="mt-1 block text-xs text-black">Open WhatsApp to send the address to the employer.</span>
            <button type="button" onClick={openEmployerWhatsApp} disabled={!employerPhone.trim()} className="mt-2 rounded-md bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 disabled:cursor-not-allowed disabled:opacity-50">Open WhatsApp to employer</button>
          </label>}
          {mode === "video" && <label className="block text-sm font-medium">Video meeting link
            <input type="url" value={meetingUrl} onChange={(event) => setMeetingUrl(event.target.value)} placeholder="Zoom / Google Meet / WhatsApp video link" className="mt-2 block h-11 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" />
            <span className="mt-1 block text-xs text-black">Paste the link; it is included in the invitation.</span>
          </label>}
          <label className="block text-sm font-medium">Maid supplier's WhatsApp <span className="font-normal text-black">(if the maid is overseas)</span>
            <input type="tel" value={candidateWhatsApp} onChange={(event) => setCandidateWhatsApp(event.target.value)} placeholder="e.g. +63 917 123 4567" className="mt-2 block h-11 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" />
            <span className="mt-1 block text-xs text-black">To send the supplier the time, so the maid is ready for the call.</span>
          </label>
          <label className="block text-sm font-medium">Note
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={4000} rows={3} className="mt-2 block w-full rounded-lg border border-slate-300 px-3 py-2 font-normal placeholder:text-black" />
          </label>

          <details className="group rounded-xl border border-slate-200 bg-slate-50/70">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-black [&::-webkit-details-marker]:hidden">
              <span>Optional contact and meeting details</span><span className="text-xs font-medium text-black group-open:hidden">Show</span><span className="hidden text-xs font-medium text-black group-open:inline">Hide</span>
            </summary>
            <div className="grid gap-4 border-t border-slate-200 p-4 md:grid-cols-2">
              <label className="text-sm font-semibold">Maid email <span className="font-normal text-black">(optional)</span>
                <input type="email" value={candidateEmail} onChange={(event) => setCandidateEmail(event.target.value)} placeholder="name@example.com" className="mt-1.5 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal placeholder:text-black" />
                <span className="mt-1 block text-xs font-normal text-black">Included when you choose to send the maid invitation.</span>
              </label>
              <label className="text-sm font-semibold">Employer email <span className="font-normal text-black">(needed to send employer invitation)</span>
                <input type="email" value={employerEmail} onChange={(event) => { setEmployerEmail(event.target.value); setEmployerContactVerified(false); }} maxLength={254} placeholder="employer@example.com" className="mt-1.5 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal placeholder:text-black" />
              </label>
              <label className={`flex items-start gap-2 rounded-lg border p-3 text-sm font-normal md:col-span-2 ${employerEmail.trim() && isValidEmail(employerEmail) ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white text-black"}`}>
                <input type="checkbox" className="mt-0.5 accent-emerald-700" checked={employerContactVerified} disabled={!employerEmail.trim() || !isValidEmail(employerEmail)} onChange={(event) => setEmployerContactVerified(event.target.checked)} />
                <span>I verified this employer email and may send the interview details to it.</span>
              </label>
            </div>
          </details>

          <div className="hidden">
            <p className="text-xs text-black"><span className="text-rose-600">*</span> Required to create the interview. Invitations are sent only when you choose the send option.</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => void createInterview()} disabled={creating || loading || !selectedMaids.length || !scheduledAt}>
                {creating ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <CalendarDays className="mr-2 h-4 w-4" />}Book interview
              </Button>
              <Button type="button" title="Save interview details, then send invitations from the interview list." onClick={() => void createInterview()} disabled={creating || loading || !selectedMaids.length || !scheduledAt}>
                {creating ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}Schedule and send invitations
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Choose a maid" style={scheduleCardHeight ? { height: scheduleCardHeight } : undefined} className="flex min-h-[520px] flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-7 xl:min-h-0">
        <h2 className="text-2xl font-semibold">Maids <span className="ml-1 rounded-md bg-blue-600 px-2 py-0.5 text-base text-white">{selectedMaids.length}</span></h2>
        <p className="text-sm text-black">Up to 10 for one interview.</p>
        {selectedMaids.length === 0
          ? <p className="my-6 text-sm text-black">No maid yet. Search below and click to add.</p>
          : <div className="my-4 space-y-2">{selectedMaids.map((reference) => {
              const maid = maidByReference.get(reference);
              if (!maid) return null;
              return <div key={maid.referenceCode} className="flex items-center gap-3 rounded-lg border border-slate-200 p-2.5">
                <MaidCardPhoto maid={maid} />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{maid.fullName}</p><p className="truncate text-xs text-black">{maid.referenceCode} · {maid.nationality}{maid.age ? ` · ${maid.age} years` : ""}</p></div>
                <button type="button" aria-label={`Remove ${maid.fullName}`} onClick={() => toggleMaid(maid.referenceCode)} className="flex items-center gap-1.5 rounded-md bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-100"><Trash2 aria-hidden="true" className="h-4 w-4" />Remove</button>
              </div>;
            })}</div>}
        <label className="relative block">
          <span className="sr-only">Search maids</span>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
          <input value={maidSearch} onChange={(event) => setMaidSearch(event.target.value)} placeholder="Add a maid: type her name or ref code" className="h-12 w-full rounded-lg border border-slate-300 py-2 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
        </label>
        <div className="mt-3 h-0 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
          {loading ? <p className="p-4 text-sm text-black">Loading maids…</p> : visibleMaids.filter((maid) => !selectedMaids.includes(maid.referenceCode)).length === 0 ? <p className="p-4 text-sm text-black">No matching maid profiles.</p> : visibleMaids.filter((maid) => !selectedMaids.includes(maid.referenceCode)).map((maid) => {
            return <div key={maid.referenceCode} className="flex items-center gap-3 rounded-lg border border-slate-200 p-2.5">
              <MaidCardPhoto maid={maid} />
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{maid.fullName}</p><p className="truncate text-xs text-black">{maid.referenceCode} · {maid.nationality}{maid.age ? ` · ${maid.age} years` : ""}</p></div>
              <button type="button" disabled={selectedMaids.length >= 10} onClick={() => toggleMaid(maid.referenceCode)} className="rounded-md bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50">+ Add</button>
            </div>;
          })}
        </div>
      </section>
      </div>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" className="h-12 px-6" onClick={() => navigate(-1)}>Back</Button>
        <Button type="button" className="h-12 bg-blue-600 px-8 text-white hover:bg-blue-700" onClick={() => void createInterview()} disabled={creating || loading || !selectedMaids.length || !scheduledAt}>
          {creating ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : null}Book interview
        </Button>
      </div>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-100 text-blue-700"><BadgeCheck className="h-5 w-5" /></span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Interview pipeline</p>
            <h2 className="text-xl font-bold tracking-tight">All interviews</h2>
            <p className="text-sm text-black">Search, send invitations, or update an interview when needed.</p>
          </div>
        </div>
        <div className="grid gap-3 border-y border-slate-100 py-3 sm:grid-cols-[minmax(0,1fr)_200px]">
          <label className="text-xs font-semibold text-black">Search by maid, reference, or email
            <input value={interviewSearch} onChange={(event) => setInterviewSearch(event.target.value)} placeholder="e.g. APP-102 or Maria" className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal text-slate-900" />
          </label>
          <label className="text-xs font-semibold text-black">Show
            <select value={interviewFilter} onChange={(event) => setInterviewFilter(event.target.value)} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900">
              <option value="all">All interviews</option><option value="upcoming">Upcoming</option><option value="completed">Completed / decided</option><option value="cancelled">Cancelled / no-show</option>
            </select>
          </label>
        </div>
        {loading && interviews.length === 0 ? <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-black">Loading interviews…</div>
          : interviews.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-black">No maid interviews yet. Schedule the first one above.</div>
            : visibleInterviews.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-black">No interviews match this search and filter.</div>
            : <div className="space-y-3">{visibleInterviews.map((interview) => {
              const draft = drafts[interview.id];
              if (!draft) return null;
              const maid = maidByReference.get(interview.maid_reference_code);
              const displayName = maid?.fullName || interview.candidate_name || "Maid profile unavailable";
              const statusTone = interview.status === "CONFIRMED"
                ? "border-l-emerald-500"
                : interview.status === "CANCELLED" || interview.status === "FAILED" || interview.status === "NO_SHOW"
                  ? "border-l-rose-400"
                  : interview.status === "COMPLETED" || interview.status === "PASSED"
                    ? "border-l-violet-500"
                    : "border-l-amber-400";
              const statusBadge = interview.status === "CONFIRMED"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : interview.status === "CANCELLED" || interview.status === "FAILED" || interview.status === "NO_SHOW"
                  ? "border-rose-200 bg-rose-50 text-rose-800"
                  : interview.status === "COMPLETED" || interview.status === "PASSED"
                    ? "border-violet-200 bg-violet-50 text-violet-800"
                    : "border-amber-200 bg-amber-50 text-amber-800";
              const scheduleChanged = draft.scheduledAt !== toLocalDateTimeInput(interview.scheduled_at);
              const interviewDetailsChanged = draft.interviewDetails !== interview.interview_details;
              const employerInvitationNeedsSending = !interview.employer_invitation_sent_at
                || draft.employerEmail !== interview.employer_email
                || interviewDetailsChanged
                || scheduleChanged;
              const maidInvitationNeedsSending = !interview.candidate_invitation_sent_at
                || draft.candidateEmail !== interview.candidate_email
                || interviewDetailsChanged
                || scheduleChanged;
              return <article key={interview.id} className={`rounded-xl border border-l-4 ${statusTone} border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-sm font-bold text-emerald-900">{displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>
                    <div>
                      <h3 className="text-base font-bold tracking-tight">{displayName}</h3>
                      <p className="mt-0.5 text-xs text-black">{interview.maid_reference_code} <span className="px-1">·</span>{modes.find((item) => item.value === interview.mode)?.label || interview.mode}</p>
                      <p className="mt-1 flex items-center gap-2 text-sm text-black"><Clock3 className="h-4 w-4 text-blue-600" />{new Date(interview.scheduled_at).toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusBadge}`}>{interview.status.replace(/_/g, " ")}</span>
                    {interview.candidate_invitation_sent_at && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">Maid invited</span>}
                    {interview.employer_invitation_sent_at && <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-800">Employer invited</span>}
                    {interview.employer_invitation_sent_at && <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${interview.employer_confirmed_at ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>{interview.employer_confirmed_at ? `Employer confirmed · ${new Date(interview.employer_confirmed_at).toLocaleString()}` : "Awaiting employer response"}</span>}
                  </div>
                </div>
                {interview.meeting_url && <a className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-800 hover:bg-violet-100" href={interview.meeting_url} target="_blank" rel="noreferrer"><Video className="h-4 w-4" />Open meeting</a>}
                {interview.interview_details && <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900">{interview.mode === "phone" ? "Phone call details" : interview.mode === "in_person" ? "Office location" : "Interview details"}: {interview.interview_details}</p>}
                <details className="group mt-3 rounded-lg border border-slate-200 bg-slate-50">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 text-sm font-semibold text-black [&::-webkit-details-marker]:hidden">
                    <span>Edit interview details, outcome, or notes</span><span className="text-xs text-black group-open:hidden">Show</span><span className="hidden text-xs text-black group-open:inline">Hide</span>
                  </summary>
                  <div className="space-y-4 border-t border-slate-200 p-3">
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  <label className="text-sm font-semibold">Date and time
                    <input type="datetime-local" value={draft.scheduledAt} onChange={(event) => updateDraft(interview.id, { scheduledAt: event.target.value })} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" />
                  </label>
                  <label className="text-sm font-semibold">Format
                    <select value={draft.mode} onChange={(event) => updateDraft(interview.id, { mode: event.target.value as Interview["mode"] })} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal placeholder:text-black">
                      {modes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-semibold">Status
                    <select value={draft.status} onChange={(event) => updateDraft(interview.id, { status: event.target.value })} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal placeholder:text-black">
                      {interviewStatuses.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-semibold">Maid email
                    <input type="email" value={draft.candidateEmail} onChange={(event) => updateDraft(interview.id, { candidateEmail: event.target.value })} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" placeholder="name@example.com" />
                  </label>
                  <label className="text-sm font-semibold">Maid supplier WhatsApp <span className="font-normal text-black">(optional; include country code)</span>
                    <input type="tel" value={draft.candidateWhatsApp} onChange={(event) => updateDraft(interview.id, { candidateWhatsApp: event.target.value })} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" placeholder="e.g. +639171234567" />
                    <span className="mt-1 block text-xs font-normal text-black">Opens a prepared message for the supplier; staff reviews and sends it.</span>
                  </label>
                  <label className="text-sm font-semibold">Employer contact name
                    <input value={draft.employerName} onChange={(event) => updateDraft(interview.id, { employerName: event.target.value })} maxLength={120} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" placeholder="Employer name" />
                  </label>
                  <label className="text-sm font-semibold">Employer phone
                    <input type="tel" value={draft.employerPhone} onChange={(event) => updateDraft(interview.id, { employerPhone: event.target.value })} maxLength={40} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" placeholder="e.g. +65 9123 4567" />
                  </label>
                  <label className="text-sm font-semibold">Employer email
                    <input type="email" value={draft.employerEmail} onChange={(event) => updateDraft(interview.id, { employerEmail: event.target.value, employerContactVerified: false })} maxLength={254} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" placeholder="employer@example.com" />
                  </label>
                  <label className={`flex items-start gap-2 rounded-lg border p-3 text-sm font-normal ${draft.employerEmail.trim() && isValidEmail(draft.employerEmail) ? "border-slate-200 bg-slate-50" : "border-slate-100 bg-slate-50/50 text-black"}`}>
                    <input type="checkbox" className="mt-0.5" checked={draft.employerContactVerified} disabled={!draft.employerEmail.trim() || !isValidEmail(draft.employerEmail)} onChange={(event) => updateDraft(interview.id, { employerContactVerified: event.target.checked })} />
                    <span>I verified this employer email and may send interview details to it.</span>
                  </label>
                  {draft.mode === "video" ? <label className="text-sm font-semibold">Meeting link <span className="font-normal text-black">(optional; video invitations create a Google Meet link if left blank)</span>
                    <input type="url" value={draft.meetingUrl} onChange={(event) => updateDraft(interview.id, { meetingUrl: event.target.value })} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" placeholder="https://..." />
                  </label> : <label className="text-sm font-semibold">{draft.mode === "phone" ? "Phone call details" : "Office location"}
                    <input value={draft.interviewDetails} onChange={(event) => updateDraft(interview.id, { interviewDetails: event.target.value })} maxLength={500} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" placeholder={draft.mode === "phone" ? "Who calls whom and which number" : "Enter the office address"} />
                  </label>}
                  <label className="text-sm font-semibold">Interview outcome
                    <input value={draft.outcome} onChange={(event) => updateDraft(interview.id, { outcome: event.target.value })} maxLength={4000} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal placeholder:text-black" placeholder="Staff-recorded outcome" />
                  </label>
                  <label className="text-sm font-semibold md:col-span-2 xl:col-span-3">Staff notes
                    <textarea value={draft.notes} onChange={(event) => updateDraft(interview.id, { notes: event.target.value })} maxLength={4000} rows={2} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-normal placeholder:text-black" />
                  </label>
                </div>
                <section className="mt-4 rounded-xl border border-violet-200 bg-violet-50/60 p-4" aria-label="AI interview coordination assistant">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="font-semibold text-black">Agent 4 · Interview coordination</h4>
                      <p className="mt-1 text-xs text-black">Prepare reviewable drafts and a staff checklist. Nothing is sent and the interview status is not changed.</p>
                    </div>
                    <Button type="button" variant="outline" disabled={coordinationLoadingId === interview.id || savingId === interview.id} onClick={() => void prepareCoordinationDraft(interview)}>
                      {coordinationLoadingId === interview.id ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
                      Prepare coordination drafts
                    </Button>
                  </div>
                  <label className="mt-3 block text-xs font-semibold text-black">Availability and approved agency guidance <span className="font-normal placeholder:text-black">(optional; don’t include contact details)</span>
                    <textarea maxLength={2000} rows={2} value={coordinationGuidance[interview.id] || ""} onChange={(event) => setCoordinationGuidance((current) => ({ ...current, [interview.id]: event.target.value }))} placeholder="Add confirmed availability windows or approved interview instructions" className="mt-1 w-full rounded-lg border border-violet-200 bg-white p-2 text-sm font-normal text-black" />
                  </label>
                  {coordinationDrafts[interview.id] && <div className="mt-3 space-y-3">
                    <p role="status" className="text-xs font-semibold text-black">Staff review required before sending.</p>
                    <label className="block text-xs font-semibold text-black">Employer draft<textarea readOnly rows={3} value={coordinationDrafts[interview.id].employerMessage} className="mt-1 w-full rounded-lg border border-violet-200 bg-white p-2 text-sm font-normal text-black" /></label>
                    <label className="block text-xs font-semibold text-black">Applicant draft<textarea readOnly rows={3} value={coordinationDrafts[interview.id].applicantMessage} className="mt-1 w-full rounded-lg border border-violet-200 bg-white p-2 text-sm font-normal text-black" /></label>
                    {coordinationDrafts[interview.id].knowledgeSources.length > 0 && <p className="text-xs text-black">Grounded in: {coordinationDrafts[interview.id].knowledgeSources.join(", ")}</p>}
                    <div className="text-xs text-black"><p className="font-semibold">Staff checklist</p><ul className="mt-1 list-disc pl-5">{coordinationDrafts[interview.id].checklist.map((item, index) => <li key={`${interview.id}-coord-${index}`}>{item}</li>)}</ul></div>
                  </div>}
                </section>
                {interview.employer_email && <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                  <p className="font-semibold">Employer participant: {interview.employer_name || "Employer"}{interview.employer_phone ? ` · ${interview.employer_phone}` : ""}{interview.employer_email ? ` · ${interview.employer_email}` : ""}</p>
                  <p className="mt-1 text-xs text-black">
                    {interview.employer_contact_verified_at ? "Email verified by agency staff" : "Email not verified"} · {interview.employer_invitation_sent_at
                      ? `Invitation sent ${new Date(interview.employer_invitation_sent_at).toLocaleString()}`
                      : "Invitation not sent"}
                    {interview.employer_confirmed_at ? ` · Attendance confirmed ${new Date(interview.employer_confirmed_at).toLocaleString()}` : ""}
                  </p>
                </div>}
                  </div>
                </details>
                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  {employerInvitationNeedsSending && <Button type="button" variant="outline" disabled={savingId === interview.id || !draft.employerContactVerified || !isValidEmail(draft.employerEmail)} onClick={() => void saveInterview(interview, false, "employer-invitation").then((saved) => saved && sendEmployerInvitation(interview.id, draft.employerEmail))}>
                    {savingAction === `${interview.id}:employer-invitation` ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}Save and send employer invitation
                  </Button>}
                  {maidInvitationNeedsSending && <Button type="button" variant="outline" disabled={savingId === interview.id || !draft.candidateEmail.trim() || !isValidEmail(draft.candidateEmail)} onClick={() => void saveInterview(interview, false, "maid-invitation").then((saved) => saved && sendInvitation(interview, draft.candidateEmail))}>
                    {savingAction === `${interview.id}:maid-invitation` ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}Save and send maid invitation
                  </Button>}
                  <Button type="button" variant="outline" disabled={!draft.candidateWhatsApp.trim()} onClick={() => openWhatsAppCall({ ...interview, scheduled_at: new Date(draft.scheduledAt).toISOString(), mode: draft.mode, meeting_url: draft.meetingUrl, interview_details: draft.interviewDetails }, draft.candidateWhatsApp)}>
                    <MessageCircle className="mr-2 h-4 w-4" />Open supplier WhatsApp
                  </Button>
                  <Button type="button" variant="outline" disabled={savingId === interview.id} onClick={() => void deleteInterview(interview)}>
                    {savingAction === `${interview.id}:delete` ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}Delete interview
                  </Button>
                  <Button type="button" disabled={savingId === interview.id} onClick={() => void saveInterview(interview)}>
                    {savingAction === `${interview.id}:save` ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Video className="mr-2 h-4 w-4" />}Save interview
                  </Button>
                </div>
                {interview.candidate_invitation_sent_at && <p className="mt-3 text-right text-xs text-black">Invitation sent {new Date(interview.candidate_invitation_sent_at).toLocaleString()}</p>}
              </article>;
            })}</div>}
      </section>
    </main>
  );
};

export default MaidInterviewsPage;
