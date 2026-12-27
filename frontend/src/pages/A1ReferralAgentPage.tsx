import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Check, CircleAlert, Clock3, FileText, Languages, MessageCircle, Plus, RefreshCw, ShieldCheck, Sparkles, X } from "lucide-react";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import { toast } from "@/components/ui/sonner";

type Language = { language_code: string; audience: string; language: string; scenery: string; voice: string; whatsapp_template_id: string; active_status: boolean };
type Knowledge = { id: string; title: string; topic: string; body: string; status: "draft" | "approved" | "restricted"; approved_by?: string; approved_at?: string; updated_at: string };
type Content = { id: string; parent_content_id?: string; language_code: string; audience: string; format: "poster" | "video" | "jingle"; topic: string; generated_payload: Record<string, unknown>; status: "pending_approval" | "approved" | "rejected" | "edit_requested"; edit_note?: string; approved_by?: string; created_at: string };
type Dashboard = { mode: "proposal_only"; integrations: { geminiConfigured: boolean; wasenderConfigured: boolean; testSendingReady: boolean; testPhoneAllowlist: string[]; sendingEnabled: boolean; assetRenderingConfigured: boolean }; languages: Language[]; knowledge: Knowledge[]; content: Content[] };
type Tab = "Overview" | "Content queue" | "Knowledge" | "Languages";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...init, headers: { ...getAgencyAdminAuthHeaders(), ...(init?.headers ?? {}) } });
  const result = await response.json().catch(() => ({})) as { error?: string } & T;
  if (!response.ok) throw new Error(result.error || `Request failed (${response.status})`);
  return result;
}
const formatLabel = (value: string) => value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const dateLabel = (value?: string) => value ? new Date(value).toLocaleString() : "—";

export default function A1ReferralAgentPage() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [tab, setTab] = useState<Tab>("Overview");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [topic, setTopic] = useState("");
  const [languageCode, setLanguageCode] = useState("EN");
  const [format, setFormat] = useState<Content["format"]>("poster");
  const [knowledgeDraft, setKnowledgeDraft] = useState({ title: "", topic: "", body: "" });
  const [revisionId, setRevisionId] = useState<string | null>(null);
  const [revisionNote, setRevisionNote] = useState("");
  const [busyId, setBusyId] = useState("");
  const [testPhone, setTestPhone] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const result = await request<Dashboard>("/api/a1");
      setDashboard(result);
      setTestPhone((current) => current || result.integrations.testPhoneAllowlist[0] || "");
    }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not load A1."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const activeLanguages = useMemo(() => dashboard?.languages.filter((item) => item.active_status) ?? [], [dashboard]);
  const pending = dashboard?.content.filter((item) => item.status === "pending_approval") ?? [];
  const approved = dashboard?.content.filter((item) => item.status === "approved") ?? [];
  const approvedKnowledge = dashboard?.knowledge.filter((item) => item.status === "approved") ?? [];

  const generate = async (event: FormEvent) => {
    event.preventDefault();
    setGenerating(true);
    try {
      await request("/api/a1/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic, languageCode, format }) });
      setTopic("");
      await refresh();
      setTab("Content queue");
      toast.success("A1 proposal added to the approval queue.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "A1 could not generate the proposal."); }
    finally { setGenerating(false); }
  };

  const setContentStatus = async (item: Content, status: "approved" | "rejected") => {
    setBusyId(item.id);
    try { await request(`/api/a1/content/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); await refresh(); toast.success(status === "approved" ? "Proposal approved." : "Proposal rejected."); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not update proposal."); }
    finally { setBusyId(""); }
  };

  const revise = async (event: FormEvent) => {
    event.preventDefault();
    if (!revisionId) return;
    setBusyId(revisionId);
    try { await request(`/api/a1/content/${revisionId}/revise`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ editNote: revisionNote }) }); setRevisionId(null); setRevisionNote(""); await refresh(); toast.success("Revised proposal added for review."); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not revise proposal."); }
    finally { setBusyId(""); }
  };

  const addKnowledge = async (event: FormEvent) => {
    event.preventDefault();
    setBusyId("knowledge-new");
    try { await request("/api/a1/knowledge", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(knowledgeDraft) }); setKnowledgeDraft({ title: "", topic: "", body: "" }); await refresh(); toast.success("Knowledge saved as a draft. Approve it before A1 can use it."); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not save knowledge."); }
    finally { setBusyId(""); }
  };

  const updateKnowledge = async (item: Knowledge, status: Knowledge["status"]) => {
    setBusyId(item.id);
    try { await request(`/api/a1/knowledge/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); await refresh(); toast.success(`Knowledge marked ${status}.`); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not update knowledge."); }
    finally { setBusyId(""); }
  };

  const toggleLanguage = async (item: Language) => {
    setBusyId(item.language_code);
    try { await request(`/api/a1/languages/${item.language_code}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active_status: !item.active_status }) }); await refresh(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not update language."); }
    finally { setBusyId(""); }
  };

  const sendTest = async (item: Content) => {
    if (!dashboard?.integrations.testSendingReady) { toast.error("Configure WaSender and the server-side test-number allowlist first."); return; }
    if (!window.confirm(`Send this approved A1 proposal to test number ${testPhone}?`)) return;
    setBusyId(item.id);
    try { await request("/api/a1/test-send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contentId: item.id, phone: testPhone }) }); toast.success("WaSender accepted the A1 test message."); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Test message failed."); }
    finally { setBusyId(""); }
  };

  const tabs: Tab[] = ["Overview", "Content queue", "Knowledge", "Languages"];
  return <main className="min-h-full bg-[#f5faf6] px-4 py-6 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-7xl space-y-5">
      <section className="overflow-hidden rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-3xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em]"><Sparkles size={14}/> At The Agency · A1</div>
            <h1 className="text-3xl font-black tracking-tight text-black sm:text-4xl">Referral campaign studio</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-black">Create a campaign draft, review it, and approve it for the content pool. A1 will not publish or message anyone.</p>
          </div>
          <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-bold text-black"><ShieldCheck className="mr-2 inline" size={17}/> Proposal mode · sending off</div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Pending approval" value={pending.length} icon={<Clock3 size={17}/>} />
          <Metric label="Approved proposals" value={approved.length} icon={<Check size={17}/>} />
          <Metric label="Approved knowledge" value={approvedKnowledge.length} icon={<FileText size={17}/>} />
          <Metric label="Active languages" value={activeLanguages.length} icon={<Languages size={17}/>} />
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-white p-2.5 shadow-sm">
        <div className="flex flex-wrap gap-1">{tabs.map((item) => <button key={item} type="button" onClick={() => setTab(item)} aria-current={tab === item ? "page" : undefined} className={`rounded-xl px-4 py-2.5 text-sm font-bold transition ${tab === item ? "bg-emerald-100 text-black ring-1 ring-emerald-200" : "bg-white text-black hover:bg-emerald-50"}`}>{item}</button>)}</div>
        <button type="button" onClick={() => void refresh()} className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-semibold text-black hover:bg-emerald-50"><RefreshCw size={15}/> Refresh data</button>
      </div>

      {loading && <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-black">Loading A1 configuration…</div>}
      {!loading && dashboard && tab === "Overview" && <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5"><span className="text-xs font-bold uppercase tracking-wider text-black">Step 1 · Create</span><h2 className="mt-1 text-xl font-extrabold text-black">Create a content proposal</h2><p className="mt-1 text-sm text-black">Choose a topic, language, and format. Your draft will appear in the content queue for review.</p></div>
          <form onSubmit={generate} className="space-y-4">
            <label className="block text-sm font-bold text-black">Campaign topic<input required minLength={3} maxLength={240} value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="Example: invite past referrers to share a new applicant referral" className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"/></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-bold text-black">Language<select value={languageCode} onChange={(event) => setLanguageCode(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal">{activeLanguages.map((item) => <option value={item.language_code} key={item.language_code}>{item.language} · {item.audience}</option>)}</select></label>
              <label className="block text-sm font-bold text-black">Format<select value={format} onChange={(event) => setFormat(event.target.value as Content["format"])} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 font-normal"><option value="poster">Poster copy + visual brief</option><option value="video">Short video script + subtitles</option><option value="jingle">Original jingle lyrics + audio brief</option></select></label>
            </div>
            <button disabled={generating || !dashboard.integrations.geminiConfigured || !activeLanguages.length || !approvedKnowledge.length} className="inline-flex h-11 items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-100 px-5 text-sm font-extrabold text-black hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-60"><Sparkles size={16}/>{generating ? "Generating proposal…" : "Generate proposal"}</button>
            {!dashboard.integrations.geminiConfigured && <p className="text-sm text-black">Gemini is not connected yet. Configure the server-side <code>GEMINI_API_KEY</code> Worker secret to enable generation.</p>}
          </form>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <span className="text-xs font-bold uppercase tracking-wider text-black">Step 2 · Check</span><h2 className="mt-1 text-xl font-extrabold text-black">Connections and safeguards</h2>
          <div className="mt-4 space-y-3">
            <StatusRow label="Gemini content generation" ready={dashboard.integrations.geminiConfigured}/>
            <StatusRow label="WaSender credentials detected" ready={dashboard.integrations.wasenderConfigured}/>
            <StatusRow label="Test send restricted to allowlisted numbers" ready={dashboard.integrations.testSendingReady}/>
            <StatusRow label="Generated image, video, and audio rendering" ready={dashboard.integrations.assetRenderingConfigured}/>
            <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-black"><ShieldCheck size={18} className="mt-0.5 shrink-0"/><span>Broadcasting is disabled in A1. Approving content adds it to the approved pool only; it does not send a WhatsApp message.</span></div>
            {!dashboard.integrations.assetRenderingConfigured && <div className="flex items-start gap-3 rounded-xl border border-amber-100 bg-amber-50 p-3 text-sm text-black"><CircleAlert size={18} className="mt-0.5 shrink-0"/><span>A1 currently generates copy and production briefs. Actual poster, video, voice, and music rendering still needs connected generation services.</span></div>}
          </div>
        </section>
      </div>}

      {!loading && dashboard && tab === "Content queue" && <section className="space-y-4">{dashboard.content.length === 0 ? <Empty text="No proposals yet. Generate a proposal from the Overview tab."/> : dashboard.content.map((item) => <ContentCard key={item.id} item={item} busy={busyId === item.id} testPhone={testPhone} testPhones={dashboard.integrations.testPhoneAllowlist} onTestPhone={setTestPhone} onTestSend={sendTest} onStatus={setContentStatus} onRevise={() => { setRevisionId(item.id); setRevisionNote(""); }}/>)}</section>}

      {!loading && dashboard && tab === "Knowledge" && <div className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]">
        <form onSubmit={addKnowledge} className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-lg font-extrabold">Add agency knowledge</h2><p className="mt-1 text-sm text-black">New entries start as drafts and are excluded from generation until approved.</p><div className="mt-4 space-y-3"><input required maxLength={160} value={knowledgeDraft.title} onChange={(e) => setKnowledgeDraft({ ...knowledgeDraft, title: e.target.value })} placeholder="Title" className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"/><input maxLength={120} value={knowledgeDraft.topic} onChange={(e) => setKnowledgeDraft({ ...knowledgeDraft, topic: e.target.value })} placeholder="Topic" className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"/><textarea required minLength={10} maxLength={12000} rows={7} value={knowledgeDraft.body} onChange={(e) => setKnowledgeDraft({ ...knowledgeDraft, body: e.target.value })} placeholder="Paste exact, verified information and conditions" className="w-full rounded-lg border border-slate-200 p-3 text-sm"/><button disabled={busyId === "knowledge-new"} className="inline-flex h-10 items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-100 px-4 text-sm font-bold text-black hover:bg-emerald-200"><Plus size={15}/> Save as draft</button></div></form>
        <div className="space-y-3">{dashboard.knowledge.map((item) => <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-extrabold text-black">{item.title}</h3><Pill value={item.status}/></div><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-black">{item.body}</p><p className="mt-2 text-xs text-black">Updated {dateLabel(item.updated_at)}{item.approved_by ? ` · Approved by ${item.approved_by}` : ""}</p></div><div className="flex shrink-0 gap-2">{item.status !== "approved" && <button disabled={busyId === item.id} onClick={() => void updateKnowledge(item, "approved")} className="rounded-lg border border-emerald-300 bg-emerald-100 px-3 py-2 text-xs font-bold text-black hover:bg-emerald-200">Approve</button>}{item.status !== "restricted" && <button disabled={busyId === item.id} onClick={() => void updateKnowledge(item, "restricted")} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-black">Restrict</button>}{item.status !== "draft" && <button disabled={busyId === item.id} onClick={() => void updateKnowledge(item, "draft")} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-black">Draft</button>}</div></div></article>)}</div>
      </div>}

      {!loading && dashboard && tab === "Languages" && <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 px-5 py-4"><h2 className="text-lg font-extrabold">Language map</h2><p className="mt-1 text-sm text-black">Enable or pause a language without creating a separate workflow.</p></div><div className="divide-y divide-slate-100">{dashboard.languages.map((item) => <div key={item.language_code} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 font-black text-black">{item.language_code}</span><div><p className="font-extrabold text-black">{item.language}<span className="ml-2 text-sm font-normal text-black">{item.audience}</span></p><p className="mt-1 text-xs text-black">{item.scenery} · {item.voice}</p></div></div><button disabled={busyId === item.language_code} onClick={() => void toggleLanguage(item)} className={`rounded-full px-4 py-2 text-xs font-extrabold ${item.active_status ? "bg-emerald-100 text-black" : "bg-slate-100 text-black"}`}>{item.active_status ? "ACTIVE · pause" : "INACTIVE · activate"}</button></div>)}</div></section>}
    </div>
    {revisionId && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/50 p-4"><form onSubmit={revise} className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl"><h2 className="text-lg font-extrabold">Request a revised proposal</h2><p className="mt-1 text-sm text-black">A1 will create a new version and keep this proposal in the review history.</p><textarea autoFocus required minLength={3} maxLength={2000} rows={5} value={revisionNote} onChange={(e) => setRevisionNote(e.target.value)} placeholder="Describe the changes" className="mt-4 w-full rounded-xl border border-slate-200 p-3 text-sm"/><div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setRevisionId(null)} className="rounded-lg px-4 py-2 text-sm font-bold text-black">Cancel</button><button disabled={busyId === revisionId} className="rounded-lg border border-emerald-300 bg-emerald-100 px-4 py-2 text-sm font-bold text-black hover:bg-emerald-200">Generate revision</button></div></form></div>}
  </main>;
}

function Metric({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) { return <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-black"><div className="flex items-center justify-between"><span className="text-xs font-bold uppercase tracking-wider">{label}</span>{icon}</div><p className="mt-2 text-3xl font-black">{value}</p></div>; }
function StatusRow({ label, ready }: { label: string; ready: boolean }) { return <div className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2.5 text-sm"><span className="text-black">{label}</span><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${ready ? "bg-emerald-100 text-black" : "bg-slate-100 text-black"}`}>{ready ? "Connected" : "Not connected"}</span></div>; }
function Pill({ value }: { value: string }) { const style = value === "approved" ? "bg-emerald-100 text-black" : value === "rejected" || value === "restricted" ? "bg-rose-100 text-black" : value === "pending_approval" || value === "draft" ? "bg-amber-100 text-black" : "bg-slate-100 text-black"; return <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide ${style}`}>{formatLabel(value)}</span>; }
function Empty({ text }: { text: string }) { return <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-black">{text}</div>; }

function ContentCard({ item, busy, testPhone, testPhones, onTestPhone, onTestSend, onStatus, onRevise }: { item: Content; busy: boolean; testPhone: string; testPhones: string[]; onTestPhone: (phone: string) => void; onTestSend: (item: Content) => void; onStatus: (item: Content, status: "approved" | "rejected") => void; onRevise: () => void }) {
  const payload = item.generated_payload || {};
  const fields = ["hook", "copy", "visual_direction", "video_script", "lyrics", "audio_direction", "safety_flags"] as const;
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><h3 className="text-lg font-extrabold text-black">{item.topic}</h3><Pill value={item.status}/></div><p className="mt-1 text-xs font-semibold uppercase tracking-wide text-black">{item.format} · {item.language_code} · {item.audience} · {dateLabel(item.created_at)}</p>{item.parent_content_id && <p className="mt-1 text-xs text-black">Revised version of an earlier proposal</p>}</div><div className="flex gap-2">{item.status === "pending_approval" && <><button disabled={busy} onClick={onRevise} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-black">Request edit</button><button disabled={busy} onClick={() => onStatus(item, "rejected")} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-black"><X size={14}/> Reject</button><button disabled={busy} onClick={() => onStatus(item, "approved")} className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-100 px-3 py-2 text-xs font-bold text-black hover:bg-emerald-200"><Check size={14}/> Approve</button></>}</div></div>
    <div className="mt-4 grid gap-3 md:grid-cols-2">{fields.filter((key) => payload[key] != null && String(payload[key]).length > 0).map((key) => <div key={key} className="rounded-xl bg-slate-50 p-3"><p className="text-[11px] font-black uppercase tracking-wide text-black">{formatLabel(key)}</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-black">{Array.isArray(payload[key]) ? (payload[key] as unknown[]).join(" · ") : String(payload[key])}</p></div>)}</div>
    {item.edit_note && <p className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-sm text-black"><b>Edit requested:</b> {item.edit_note}</p>}
    {item.status === "approved" && <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-black"><div className="flex items-center gap-2"><MessageCircle size={16}/> Added to A1’s approved content pool. Campaign dispatch remains off.</div><div className="mt-3 flex flex-wrap items-center gap-2"><label className="text-xs font-bold text-black">Test number<select value={testPhone} onChange={(event) => onTestPhone(event.target.value)} className="ml-2 rounded-lg border border-emerald-200 bg-white px-2 py-1.5 text-sm">{testPhones.length ? testPhones.map((phone) => <option key={phone} value={phone}>{phone}</option>) : <option value="">No test numbers configured</option>}</select></label><button type="button" disabled={busy || !testPhones.length} onClick={() => onTestSend(item)} className="rounded-lg border border-emerald-300 bg-emerald-100 px-3 py-2 text-xs font-extrabold text-black hover:bg-emerald-200 disabled:opacity-50">Send test via WaSender</button><span className="text-xs text-black">Server checks the allowlist again.</span></div></div>}
  </article>;
}
