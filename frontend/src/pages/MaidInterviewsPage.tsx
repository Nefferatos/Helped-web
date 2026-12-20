import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BadgeCheck, CalendarDays, Clock3, LoaderCircle, Mail, MessageCircle, RefreshCw, Trash2, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAgencyAdminAuthHeaders, getStoredAgencyAdmin } from "@/lib/agencyAdminAuth";
import type { MaidProfile } from "@/lib/maids";

type Interview = {
  id: string;
  maid_reference_code: string;
  scheduled_at: string;
  duration_minutes: number;
  mode: "video" | "phone" | "in_person";
  meeting_url: string | null;
  status: string;
  notes: string;
  candidate_name: string;
  candidate_email: string;
  candidate_whatsapp: string;
  candidate_invitation_sent_at: string | null;
  outcome: string;
  employer_name: string;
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
  notes: string;
  outcome: string;
  employerName: string;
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
  { value: "in_person", label: "In person" },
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

const MaidInterviewsPage = () => {
  const admin = getStoredAgencyAdmin();
  const [searchParams] = useSearchParams();
  const requestedCandidateReferences = useMemo(() => [...new Set((searchParams.get("references") ?? "").split(",").map((reference) => reference.trim()).filter(Boolean))].slice(0, 5), [searchParams]);
  const hiringRequestId = searchParams.get("requestId") ?? "";
  const [maids, setMaids] = useState<MaidProfile[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [drafts, setDrafts] = useState<Record<string, InterviewDraft>>({});
  const [selectedMaid, setSelectedMaid] = useState("");
  const [scheduledAt, setScheduledAt] = useState(defaultInterviewTime);
  const [mode, setMode] = useState<Interview["mode"]>("video");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [candidateWhatsApp, setCandidateWhatsApp] = useState("");
  const [employerName, setEmployerName] = useState("");
  const [employerEmail, setEmployerEmail] = useState("");
  const [employerContactVerified, setEmployerContactVerified] = useState(false);
  const [meetingUrl, setMeetingUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [coordinationGuidance, setCoordinationGuidance] = useState<Record<string, string>>({});
  const [coordinationDrafts, setCoordinationDrafts] = useState<Record<string, CoordinationDraft>>({});
  const [coordinationLoadingId, setCoordinationLoadingId] = useState<string | null>(null);
  const [interviewSearch, setInterviewSearch] = useState("");
  const [interviewFilter, setInterviewFilter] = useState("all");
  const interviewSummary = useMemo(() => ({
    upcoming: interviews.filter((interview) => !["CANCELLED", "COMPLETED", "PASSED", "FAILED", "NO_SHOW"].includes(interview.status)).length,
    confirmed: interviews.filter((interview) => interview.status === "CONFIRMED").length,
    invitations: interviews.filter((interview) => Boolean(interview.candidate_invitation_sent_at)).length,
  }), [interviews]);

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
        notes: interview.notes ?? "",
        outcome: interview.outcome ?? "",
        employerName: interview.employer_name ?? "",
        employerEmail: interview.employer_email ?? "",
        employerContactVerified: Boolean(interview.employer_contact_verified_at),
      }])));
      setSelectedMaid((current) => {
        if (current && requestedCandidateReferences.includes(current) && maidRows.some((maid) => maid.referenceCode === current)) return current;
        const firstRequested = requestedCandidateReferences.find((reference) => maidRows.some((maid) => maid.referenceCode === reference));
        return firstRequested || current || maidRows[0]?.referenceCode || "";
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load maid interviews");
    } finally {
      setLoading(false);
    }
  }, [admin?.agencyId, requestedCandidateReferences]);

  useEffect(() => { void loadPage(); }, [loadPage]);

  const createInterview = async (sendEmployerInvitation = false) => {
    setCreating(true);
    setError("");
    setNotice("");
    try {
      const result = await api<{ interview: Interview }>("/api/operations-board/maid-interviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maidReferenceCode: selectedMaid,
          scheduledAt: new Date(scheduledAt).toISOString(),
          mode,
          candidateEmail,
          candidateWhatsApp,
          employerName,
          employerEmail,
          employerContactVerified,
          meetingUrl,
          notes,
        }),
      });
      let invitationError = "";
      let employerCalendarAttachment = false;
      let maidInvitationSent = false;
      if (sendEmployerInvitation) {
        try {
          const invitation = await api<{ calendarAttachment?: boolean }>(`/api/operations-board/maid-interviews/${encodeURIComponent(result.interview.id)}/employer-invitation`, { method: "POST" });
          employerCalendarAttachment = Boolean(invitation.calendarAttachment);
        } catch (sendError) {
          invitationError = sendError instanceof Error ? sendError.message : "Unable to send employer invitation";
        }
      }
      let maidInvitationError = "";
      if (sendEmployerInvitation && candidateEmail.trim() && isValidEmail(candidateEmail)) {
        try {
          await api(`/api/operations-board/maid-interviews/${encodeURIComponent(result.interview.id)}/invitation`, { method: "POST" });
          maidInvitationSent = true;
        } catch (sendError) {
          maidInvitationError = sendError instanceof Error ? sendError.message : "Unable to send maid invitation";
        }
      }
      if (invitationError) {
        setError(`Interview scheduled, but the employer invitation was not sent: ${invitationError}`);
      } else if (maidInvitationError) {
        setError(`Interview scheduled and employer invitation sent, but the maid invitation was not sent: ${maidInvitationError}`);
      } else {
        setNotice(sendEmployerInvitation
          ? `Interview scheduled and employer invitation sent to ${employerEmail}.${employerCalendarAttachment ? " An .ics calendar file is attached." : ""}${isValidEmail(candidateEmail) ? ` Maid invitation sent to ${candidateEmail}.` : " Add a valid maid email to send her an invitation too."}`
          : `Interview scheduled for ${result.interview.candidate_name}.`);
      }
      setCandidateEmail("");
      setCandidateWhatsApp("");
      setEmployerName("");
      setEmployerEmail("");
      setEmployerContactVerified(false);
      setMeetingUrl("");
      setNotes("");
      setScheduledAt(defaultInterviewTime());
      const created = {
        ...result.interview,
        employer_invitation_sent_at: sendEmployerInvitation && !invitationError ? new Date().toISOString() : result.interview.employer_invitation_sent_at,
        candidate_invitation_sent_at: maidInvitationSent ? new Date().toISOString() : result.interview.candidate_invitation_sent_at,
      };
      setInterviews((current) => [created, ...current.filter((item) => item.id !== created.id)]);
      setDrafts((current) => ({ ...current, [created.id]: {
        scheduledAt: toLocalDateTimeInput(created.scheduled_at), mode: created.mode, status: created.status,
        candidateEmail: created.candidate_email ?? "", meetingUrl: created.meeting_url ?? "", notes: created.notes ?? "",
        candidateWhatsApp: created.candidate_whatsapp ?? "",
        outcome: created.outcome ?? "", employerName: created.employer_name ?? "", employerEmail: created.employer_email ?? "",
        employerContactVerified: Boolean(created.employer_contact_verified_at),
      } }));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to schedule interview");
    } finally {
      setCreating(false);
    }
  };

  const deleteInterview = async (interview: Interview) => {
    if (!window.confirm(`Delete the interview for ${interview.candidate_name || interview.maid_reference_code}? This removes the interview record.`)) return;
    setSavingId(interview.id);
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
    }
  };

  const updateDraft = (interviewId: string, patch: Partial<InterviewDraft>) => {
    setDrafts((current) => ({ ...current, [interviewId]: { ...current[interviewId], ...patch } }));
  };

  const saveInterview = async (interview: Interview, refresh = true): Promise<boolean> => {
    const draft = drafts[interview.id];
    if (!draft) return false;
    setSavingId(interview.id);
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
          employerEmail: draft.employerEmail,
          employerContactVerified: draft.employerContactVerified,
          meetingUrl: draft.meetingUrl,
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
    }
  };

  const sendInvitation = async (interview: Interview, recipientEmail = interview.candidate_email) => {
    setSavingId(interview.id);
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
    }
  };

  const openWhatsAppCall = (interview: Interview, phone: string) => {
    const digits = whatsappDigits(phone);
    if (digits.length < 8 || digits.length > 15) {
      setError("Enter the maid’s WhatsApp number with country code (8–15 digits).");
      return;
    }
    const date = new Intl.DateTimeFormat("en-SG", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Singapore" }).format(new Date(interview.scheduled_at));
    const meeting = interview.meeting_url ? ` Meeting details: ${interview.meeting_url}` : "";
    const message = `Hello ${interview.candidate_name}, this is At The Agency. We would like to confirm your ${interview.mode.replace(/_/g, " ")} interview on ${date} Singapore time.${meeting} Please reply to confirm. We can start a WhatsApp call here at the scheduled time if agreed.`;
    window.open(`https://wa.me/${digits}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
    setNotice("WhatsApp opened with an interview message ready. Review and send it, then start the call manually in WhatsApp.");
  };

  const sendEmployerInvitation = async (interviewId: string, email: string) => {
    setSavingId(interviewId);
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
    <main className="space-y-6 bg-slate-50 p-4 text-slate-900 md:p-7">
      <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Recruitment</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">Maid interviews</h1>
            <p className="mt-1 text-sm text-slate-600">Schedule interviews, send invitations, and record outcomes in one place.</p>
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

      <section id="schedule-interview" className="scroll-mt-5 overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-emerald-100 bg-emerald-50/70 px-5 py-4 md:px-6">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-700 text-white"><CalendarDays className="h-5 w-5" /></span>
          <div><h2 className="text-lg font-bold">Schedule an interview</h2><p className="text-sm text-slate-600">Start with the three required details. Contact and invitation options are optional.</p></div>
        </div>
        <div className="space-y-5 p-5 md:p-6">
          {requestedCandidateReferences.length > 0 && <div className="rounded-xl border border-violet-200 bg-violet-50 p-4"><p className="text-sm font-semibold text-violet-950">Shortlist from hiring request{hiringRequestId ? ` · ${hiringRequestId.slice(0, 8)}` : ""}</p><p className="mt-1 text-xs text-violet-900">Select a profile to schedule. Verify contact details before sending invitations.</p><div className="mt-3 flex flex-wrap gap-2">{requestedCandidateReferences.map((reference) => { const available = maids.some((maid) => maid.referenceCode === reference); return <button key={reference} type="button" disabled={!available} onClick={() => setSelectedMaid(reference)} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${selectedMaid === reference ? "border-violet-700 bg-violet-700 text-white" : available ? "border-violet-300 bg-white text-violet-950 hover:bg-violet-100" : "border-slate-300 bg-slate-100 text-slate-500"}`}>{reference}{!available ? " · unavailable" : ""}</button>; })}</div></div>}
          <div className="grid gap-4 md:grid-cols-3">
            <label className="text-sm font-semibold">Maid profile <span className="text-rose-600">*</span>
              <select value={selectedMaid} onChange={(event) => setSelectedMaid(event.target.value)} className="mt-1.5 block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100" disabled={loading || maids.length === 0}>
                {maids.length === 0 && <option value="">No maid profiles available</option>}
                {maids.map((maid) => <option key={maid.referenceCode} value={maid.referenceCode}>{maid.fullName} · {maid.referenceCode}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">Date and time <span className="text-rose-600">*</span>
              <input type="datetime-local" value={scheduledAt} min={toLocalDateTimeInput(new Date())} onChange={(event) => setScheduledAt(event.target.value)} className="mt-1.5 block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100" />
              <span className="mt-1 block text-xs font-normal text-slate-500">Set the time in your local time zone.</span>
            </label>
            <label className="text-sm font-semibold">Interview type <span className="text-rose-600">*</span>
              <select value={mode} onChange={(event) => setMode(event.target.value as Interview["mode"])} className="mt-1.5 block h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100">
                {modes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
              {mode === "video" && <span className="mt-1 block text-xs font-normal text-slate-500">A Google Meet link is generated when the invitation is prepared if no link is entered.</span>}
            </label>
          </div>

          <details className="group rounded-xl border border-slate-200 bg-slate-50/70">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
              <span>Optional contact and meeting details</span><span className="text-xs font-medium text-slate-500 group-open:hidden">Show</span><span className="hidden text-xs font-medium text-slate-500 group-open:inline">Hide</span>
            </summary>
            <div className="grid gap-4 border-t border-slate-200 p-4 md:grid-cols-2">
              <label className="text-sm font-semibold">Maid email <span className="font-normal text-slate-500">(optional)</span>
                <input type="email" value={candidateEmail} onChange={(event) => setCandidateEmail(event.target.value)} placeholder="name@example.com" className="mt-1.5 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal" />
                <span className="mt-1 block text-xs font-normal text-slate-500">Included when you choose to send the maid invitation.</span>
              </label>
              <label className="text-sm font-semibold">Maid WhatsApp <span className="font-normal text-slate-500">(optional, with country code)</span>
                <input type="tel" value={candidateWhatsApp} onChange={(event) => setCandidateWhatsApp(event.target.value)} placeholder="e.g. +639171234567" className="mt-1.5 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal" />
                <span className="mt-1 block text-xs font-normal text-slate-500">WhatsApp opens a prepared message; staff sends it and starts any call manually.</span>
              </label>
              <label className="text-sm font-semibold">Employer name <span className="font-normal text-slate-500">(optional)</span>
                <input value={employerName} onChange={(event) => setEmployerName(event.target.value)} maxLength={120} placeholder="Employer name" className="mt-1.5 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal" />
              </label>
              <label className="text-sm font-semibold">Employer email <span className="font-normal text-slate-500">(needed to send employer invitation)</span>
                <input type="email" value={employerEmail} onChange={(event) => { setEmployerEmail(event.target.value); setEmployerContactVerified(false); }} maxLength={254} placeholder="employer@example.com" className="mt-1.5 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal" />
              </label>
              <label className={`flex items-start gap-2 rounded-lg border p-3 text-sm font-normal md:col-span-2 ${employerEmail.trim() && isValidEmail(employerEmail) ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white text-slate-500"}`}>
                <input type="checkbox" className="mt-0.5 accent-emerald-700" checked={employerContactVerified} disabled={!employerEmail.trim() || !isValidEmail(employerEmail)} onChange={(event) => setEmployerContactVerified(event.target.checked)} />
                <span>I verified this employer email and may send the interview details to it.</span>
              </label>
              <label className="text-sm font-semibold">Meeting link <span className="font-normal text-slate-500">(optional)</span>
                <input type="url" value={meetingUrl} onChange={(event) => setMeetingUrl(event.target.value)} placeholder="Paste a Google Meet or other link" className="mt-1.5 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal" />
              </label>
              <label className="text-sm font-semibold">Staff notes <span className="font-normal text-slate-500">(optional)</span>
                <input value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={4000} placeholder="Notes for agency staff" className="mt-1.5 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal" />
              </label>
            </div>
          </details>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500"><span className="text-rose-600">*</span> Required to create the interview. Invitations are sent only when you choose the send option.</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => void createInterview()} disabled={creating || loading || !selectedMaid || !scheduledAt}>
                {creating ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <CalendarDays className="mr-2 h-4 w-4" />}Save only
              </Button>
              <Button type="button" title="Sends the employer invitation and sends the maid invitation too when a valid maid email is provided." onClick={() => void createInterview(true)} disabled={creating || loading || !selectedMaid || !scheduledAt || !employerContactVerified || !isValidEmail(employerEmail)}>
                {creating ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}Schedule and send invitations
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-100 text-blue-700"><BadgeCheck className="h-5 w-5" /></span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Interview pipeline</p>
            <h2 className="text-xl font-bold tracking-tight">All interviews</h2>
            <p className="text-sm text-slate-600">Search, send invitations, or update an interview when needed.</p>
          </div>
        </div>
        <div className="grid gap-3 border-y border-slate-100 py-3 sm:grid-cols-[minmax(0,1fr)_200px]">
          <label className="text-xs font-semibold text-slate-600">Search by maid, reference, or email
            <input value={interviewSearch} onChange={(event) => setInterviewSearch(event.target.value)} placeholder="e.g. APP-102 or Maria" className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-normal text-slate-900" />
          </label>
          <label className="text-xs font-semibold text-slate-600">Show
            <select value={interviewFilter} onChange={(event) => setInterviewFilter(event.target.value)} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900">
              <option value="all">All interviews</option><option value="upcoming">Upcoming</option><option value="completed">Completed / decided</option><option value="cancelled">Cancelled / no-show</option>
            </select>
          </label>
        </div>
        {loading && interviews.length === 0 ? <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-black">Loading interviews…</div>
          : interviews.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-700">No maid interviews yet. Schedule the first one above.</div>
            : visibleInterviews.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-700">No interviews match this search and filter.</div>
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
              const employerInvitationNeedsSending = !interview.employer_invitation_sent_at
                || draft.employerEmail !== interview.employer_email
                || scheduleChanged;
              const maidInvitationNeedsSending = !interview.candidate_invitation_sent_at
                || draft.candidateEmail !== interview.candidate_email
                || scheduleChanged;
              return <article key={interview.id} className={`rounded-xl border border-l-4 ${statusTone} border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-sm font-bold text-emerald-900">{displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}</span>
                    <div>
                      <h3 className="text-base font-bold tracking-tight">{displayName}</h3>
                      <p className="mt-0.5 text-xs text-slate-500">{interview.maid_reference_code} <span className="px-1">·</span>{modes.find((item) => item.value === interview.mode)?.label || interview.mode}</p>
                      <p className="mt-1 flex items-center gap-2 text-sm text-slate-700"><Clock3 className="h-4 w-4 text-blue-600" />{new Date(interview.scheduled_at).toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusBadge}`}>{interview.status.replace(/_/g, " ")}</span>
                    {interview.candidate_invitation_sent_at && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">Maid invited</span>}
                    {interview.employer_invitation_sent_at && <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-800">Employer invited</span>}
                  </div>
                </div>
                {interview.meeting_url && <a className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-800 hover:bg-violet-100" href={interview.meeting_url} target="_blank" rel="noreferrer"><Video className="h-4 w-4" />Open meeting</a>}
                <details className="group mt-3 rounded-lg border border-slate-200 bg-slate-50">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 text-sm font-semibold text-slate-700 [&::-webkit-details-marker]:hidden">
                    <span>Edit interview details, outcome, or notes</span><span className="text-xs text-slate-500 group-open:hidden">Show</span><span className="hidden text-xs text-slate-500 group-open:inline">Hide</span>
                  </summary>
                  <div className="space-y-4 border-t border-slate-200 p-3">
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  <label className="text-sm font-semibold">Date and time
                    <input type="datetime-local" value={draft.scheduledAt} onChange={(event) => updateDraft(interview.id, { scheduledAt: event.target.value })} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal" />
                  </label>
                  <label className="text-sm font-semibold">Format
                    <select value={draft.mode} onChange={(event) => updateDraft(interview.id, { mode: event.target.value as Interview["mode"] })} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal">
                      {modes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-semibold">Status
                    <select value={draft.status} onChange={(event) => updateDraft(interview.id, { status: event.target.value })} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal">
                      {interviewStatuses.map((status) => <option key={status} value={status}>{status.replace(/_/g, " ")}</option>)}
                    </select>
                  </label>
                  <label className="text-sm font-semibold">Maid email
                    <input type="email" value={draft.candidateEmail} onChange={(event) => updateDraft(interview.id, { candidateEmail: event.target.value })} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal" placeholder="name@example.com" />
                  </label>
                  <label className="text-sm font-semibold">Maid WhatsApp number <span className="font-normal text-black">(optional; include country code)</span>
                    <input type="tel" value={draft.candidateWhatsApp} onChange={(event) => updateDraft(interview.id, { candidateWhatsApp: event.target.value })} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal" placeholder="e.g. +639171234567" />
                    <span className="mt-1 block text-xs font-normal text-black">Opens a prepared message; staff sends it and starts the call manually.</span>
                  </label>
                  <label className="text-sm font-semibold">Employer contact name
                    <input value={draft.employerName} onChange={(event) => updateDraft(interview.id, { employerName: event.target.value })} maxLength={120} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal" placeholder="Employer name" />
                  </label>
                  <label className="text-sm font-semibold">Employer email
                    <input type="email" value={draft.employerEmail} onChange={(event) => updateDraft(interview.id, { employerEmail: event.target.value, employerContactVerified: false })} maxLength={254} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal" placeholder="employer@example.com" />
                  </label>
                  <label className={`flex items-start gap-2 rounded-lg border p-3 text-sm font-normal ${draft.employerEmail.trim() && isValidEmail(draft.employerEmail) ? "border-slate-200 bg-slate-50" : "border-slate-100 bg-slate-50/50 text-black"}`}>
                    <input type="checkbox" className="mt-0.5" checked={draft.employerContactVerified} disabled={!draft.employerEmail.trim() || !isValidEmail(draft.employerEmail)} onChange={(event) => updateDraft(interview.id, { employerContactVerified: event.target.checked })} />
                    <span>I verified this employer email and may send interview details to it.</span>
                  </label>
                  <label className="text-sm font-semibold">Meeting link <span className="font-normal text-black">(optional; video invitations create a Google Meet link if left blank)</span>
                    <input type="url" value={draft.meetingUrl} onChange={(event) => updateDraft(interview.id, { meetingUrl: event.target.value })} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal" placeholder="https://..." />
                  </label>
                  <label className="text-sm font-semibold">Interview outcome
                    <input value={draft.outcome} onChange={(event) => updateDraft(interview.id, { outcome: event.target.value })} maxLength={4000} className="mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 font-normal" placeholder="Staff-recorded outcome" />
                  </label>
                  <label className="text-sm font-semibold md:col-span-2 xl:col-span-3">Staff notes
                    <textarea value={draft.notes} onChange={(event) => updateDraft(interview.id, { notes: event.target.value })} maxLength={4000} rows={2} className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 font-normal" />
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
                  <label className="mt-3 block text-xs font-semibold text-black">Availability and approved agency guidance <span className="font-normal">(optional; don’t include contact details)</span>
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
                  <p className="font-semibold">Employer participant: {interview.employer_name || "Employer"} · {interview.employer_email}</p>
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
                  {employerInvitationNeedsSending && <Button type="button" variant="outline" disabled={savingId === interview.id || !draft.employerContactVerified || !isValidEmail(draft.employerEmail)} onClick={() => void saveInterview(interview, false).then((saved) => saved && sendEmployerInvitation(interview.id, draft.employerEmail))}>
                    {savingId === interview.id ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}Save and send employer invitation
                  </Button>}
                  {maidInvitationNeedsSending && <Button type="button" variant="outline" disabled={savingId === interview.id || !draft.candidateEmail.trim() || !isValidEmail(draft.candidateEmail)} onClick={() => void saveInterview(interview, false).then((saved) => saved && sendInvitation(interview, draft.candidateEmail))}>
                    {savingId === interview.id ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}Save and send maid invitation
                  </Button>}
                  <Button type="button" variant="outline" disabled={!draft.candidateWhatsApp.trim()} onClick={() => openWhatsAppCall({ ...interview, scheduled_at: new Date(draft.scheduledAt).toISOString(), mode: draft.mode, meeting_url: draft.meetingUrl }, draft.candidateWhatsApp)}>
                    <MessageCircle className="mr-2 h-4 w-4" />Open WhatsApp chat
                  </Button>
                  <Button type="button" variant="outline" disabled={savingId === interview.id} onClick={() => void deleteInterview(interview)}>
                    {savingId === interview.id ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}Delete interview
                  </Button>
                  <Button type="button" disabled={savingId === interview.id} onClick={() => void saveInterview(interview)}>
                    {savingId === interview.id ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Video className="mr-2 h-4 w-4" />}Save interview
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
