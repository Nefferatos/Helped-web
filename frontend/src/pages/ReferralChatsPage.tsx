import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Bot, Check, Copy, LoaderCircle, MessageCircle, RefreshCw, Send, UserRound, Users } from "lucide-react";
import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";

type Referral = { id: string; name: string; phone: string; country: string; preferredLanguage: string; telegramJoined?: boolean; telegramStartedAt?: string | null };
type LeadList = { leads: Referral[]; summary?: { telegramJoined?: number; telegramNotStarted?: number } };
type ChatMessage = { id?: string; sender_type: string; message_text: string; created_at: string };
type Conversation = { id: string; telegram_chat_id: string; conversation_status: string; last_message_at: string | null; telegram_messages: ChatMessage[] };
type ChatResult = { lead: Referral; conversation: Conversation };

const headers = (json = false) => ({ ...getAgencyAdminAuthHeaders(), ...(json ? { "Content-Type": "application/json" } : {}) });
async function parseResponse<T>(response: Response): Promise<T> {
  const body = await response.json().catch(() => ({})) as { error?: string };
  if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
  return body as T;
}

export default function ReferralChatsPage() {
  const [leads, setLeads] = useState<Referral[]>([]);
  const [summary, setSummary] = useState<LeadList["summary"]>();
  const [selectedId, setSelectedId] = useState("");
  const [chat, setChat] = useState<ChatResult | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "joined" | "not-started">("all");
  const [loading, setLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [working, setWorking] = useState(false);
  const [inviteLink, setInviteLink] = useState("");
  const [reply, setReply] = useState("");

  const loadLeads = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const response = await fetch("/api/ats/referral-leads?page=1&pageSize=200&segment=all", { headers: headers(), cache: "no-store" });
      const result = await parseResponse<LeadList>(response);
      setLeads(result.leads || []);
      setSummary(result.summary);
      setSelectedId((current) => current || result.leads?.[0]?.id || "");
    } catch (error) {
      if (!quiet) toast.error(error instanceof Error ? error.message : "Could not load referral contacts.");
    } finally { if (!quiet) setLoading(false); }
  }, []);

  const loadChat = useCallback(async (leadId: string, quiet = false) => {
    if (!leadId) { setChat(null); return; }
    const lead = leads.find((item) => item.id === leadId);
    if (!lead?.telegramJoined) { setChat(null); setInviteLink(""); return; }
    if (!quiet) setChatLoading(true);
    try {
      const response = await fetch(`/api/ats/referral-leads/${encodeURIComponent(leadId)}/telegram-conversation`, { headers: headers(), cache: "no-store" });
      setChat(await parseResponse<ChatResult>(response));
    } catch (error) {
      if (!quiet) toast.error(error instanceof Error ? error.message : "Could not load this conversation.");
    } finally { if (!quiet) setChatLoading(false); }
  }, [leads]);

  useEffect(() => { void loadLeads(); }, [loadLeads]);
  useEffect(() => { setChat(null); void loadChat(selectedId); }, [selectedId, loadChat]);
  useEffect(() => {
    if (!leads.find((lead) => lead.id === selectedId)?.telegramJoined) return;
    const timer = window.setInterval(() => { void loadChat(selectedId, true); }, 5000);
    return () => window.clearInterval(timer);
  }, [leads, selectedId, loadChat]);

  const visibleLeads = useMemo(() => leads.filter((lead) => {
    const matchesFilter = filter === "all" || (filter === "joined" ? lead.telegramJoined : !lead.telegramJoined);
    const matchesQuery = !query.trim() || `${lead.name} ${lead.phone} ${lead.country}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesFilter && matchesQuery;
  }), [filter, leads, query]);
  const selectedLead = leads.find((lead) => lead.id === selectedId) || null;

  const createInvite = async () => {
    if (!selectedLead) return;
    setWorking(true);
    try {
      const response = await fetch(`/api/ats/referral-leads/${encodeURIComponent(selectedLead.id)}/telegram-invite`, { method: "POST", headers: headers(true), body: JSON.stringify({}) });
      const result = await parseResponse<{ inviteLink: string }>(response);
      setInviteLink(result.inviteLink);
      try { await navigator.clipboard.writeText(result.inviteLink); toast.success("Invite copied. Share it with the referral so they can start the chat."); }
      catch { toast.success("Invite created. Copy it below and share it with the referral."); }
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not create the Telegram invite."); }
    finally { setWorking(false); }
  };

  const assignConversation = async () => {
    if (!chat) return;
    const nextStatus = chat.conversation.conversation_status === "human" ? "active" : "human";
    setWorking(true);
    try {
      await parseResponse(await fetch(`/api/telegram/conversations/${encodeURIComponent(chat.conversation.id)}`, { method: "PATCH", headers: headers(true), body: JSON.stringify({ conversationStatus: nextStatus }) }));
      toast.success(nextStatus === "human" ? "You took over. AI replies are paused." : "AI agent replies resumed.");
      await loadChat(selectedId, true);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not update the conversation."); }
    finally { setWorking(false); }
  };

  const sendReply = async (event: FormEvent) => {
    event.preventDefault();
    if (!chat || !reply.trim() || working) return;
    setWorking(true);
    try {
      await parseResponse(await fetch(`/api/telegram/conversations/${encodeURIComponent(chat.conversation.id)}/messages`, { method: "POST", headers: headers(true), body: JSON.stringify({ message: reply.trim() }) }));
      setReply("");
      await loadChat(selectedId, true);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not send your reply."); }
    finally { setWorking(false); }
  };

  return <main className="mx-auto max-w-[1500px] space-y-5 p-4 md:p-7">
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-teal-950 via-teal-900 to-cyan-900 p-6 text-white shadow-lg">
      <div><p className="mb-1 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-teal-200"><Bot className="h-4 w-4" /> Agency conversations</p><h1 className="text-2xl font-bold">Referral Chats</h1><p className="mt-1 text-sm text-teal-100">Talk with referrals after they start your Telegram invite. The Make AI agent handles replies until your team takes over.</p></div>
      <Button variant="secondary" onClick={() => { void loadLeads(); if (selectedId) void loadChat(selectedId); }} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh</Button>
    </header>
    <div className="grid gap-4 sm:grid-cols-3">
      <Card><CardContent className="flex items-center gap-3 p-4"><Users className="h-9 w-9 rounded-xl bg-teal-50 p-2 text-teal-700"/><div><p className="text-sm text-slate-500">Referral contacts</p><b className="text-xl">{summary ? (summary.telegramJoined || 0) + (summary.telegramNotStarted || 0) : leads.length}</b></div></CardContent></Card>
      <Card><CardContent className="flex items-center gap-3 p-4"><MessageCircle className="h-9 w-9 rounded-xl bg-emerald-50 p-2 text-emerald-700"/><div><p className="text-sm text-slate-500">Started a chat</p><b className="text-xl">{summary?.telegramJoined ?? leads.filter((lead) => lead.telegramJoined).length}</b></div></CardContent></Card>
      <Card><CardContent className="flex items-center gap-3 p-4"><Bot className="h-9 w-9 rounded-xl bg-amber-50 p-2 text-amber-700"/><div><p className="text-sm text-slate-500">Invite not started</p><b className="text-xl">{summary?.telegramNotStarted ?? leads.filter((lead) => !lead.telegramJoined).length}</b></div></CardContent></Card>
    </div>
    <Card className="overflow-hidden"><div className="grid min-h-[650px] lg:grid-cols-[340px_minmax(0,1fr)]">
      <aside className="border-b bg-slate-50 lg:border-b-0 lg:border-r"><div className="space-y-3 border-b bg-white p-4"><h2 className="font-bold">Referral contacts</h2><input className="h-10 w-full rounded-lg border bg-white px-3 text-sm" placeholder="Search name, phone, country" value={query} onChange={(event) => setQuery(event.target.value)} /><div className="flex gap-2">{(["all", "joined", "not-started"] as const).map((value) => <button key={value} onClick={() => setFilter(value)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${filter === value ? "bg-teal-800 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>{value === "all" ? "All" : value === "joined" ? "Chat started" : "Not started"}</button>)}</div></div>
        <div className="max-h-[580px] overflow-y-auto p-2">{loading ? <div className="flex justify-center p-10"><LoaderCircle className="h-5 w-5 animate-spin text-teal-700" /></div> : visibleLeads.map((lead) => <button key={lead.id} onClick={() => setSelectedId(lead.id)} className={`mb-1 w-full rounded-xl border p-3 text-left transition ${selectedId === lead.id ? "border-teal-300 bg-teal-50 shadow-sm" : "border-transparent bg-white hover:border-slate-200 hover:bg-slate-100"}`}><span className="flex items-center justify-between gap-2"><b className="truncate text-sm">{lead.name || "Unnamed referral"}</b><span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${lead.telegramJoined ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{lead.telegramJoined ? "Chat started" : "Invite needed"}</span></span><span className="mt-1 block truncate text-xs text-slate-500">{[lead.country, lead.phone].filter(Boolean).join(" · ") || "Referral contact"}</span></button>)}{!loading && !visibleLeads.length && <p className="p-6 text-center text-sm text-slate-500">No referral contacts match.</p>}</div>
      </aside>
      <section className="flex min-w-0 flex-col bg-white">{!selectedLead ? <div className="m-auto p-8 text-center text-slate-500">Add or import a referral to start.</div> : <>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4"><div className="flex items-center gap-3"><span className="rounded-xl bg-teal-100 p-3 text-teal-800"><MessageCircle className="h-5 w-5"/></span><div><h2 className="font-bold">{selectedLead.name || "Referral conversation"}</h2><p className="text-sm text-slate-500">{[selectedLead.country, selectedLead.preferredLanguage].filter(Boolean).join(" · ") || "Referral"}</p></div></div>{chat && <div className="flex items-center gap-2"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${chat.conversation.conversation_status === "human" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>{chat.conversation.conversation_status === "human" ? "Staff is replying" : "Make AI active"}</span><Button variant="outline" size="sm" disabled={working} onClick={() => void assignConversation()}>{chat.conversation.conversation_status === "human" ? <><Bot className="mr-2 h-4 w-4"/>Resume AI</> : <><UserRound className="mr-2 h-4 w-4"/>Take over</>}</Button></div>}</div>
        {!selectedLead.telegramJoined ? <div className="m-auto max-w-lg p-8 text-center"><span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-cyan-50 text-cyan-800"><MessageCircle className="h-7 w-7"/></span><h3 className="text-lg font-bold">Invite them to start a chat</h3><p className="mt-2 text-sm leading-6 text-slate-600">Create a personal Telegram invite and share it with this referral. They need to open it and press Start before the AI agent or your team can reply.</p><Button className="mt-5 bg-teal-800 hover:bg-teal-900" onClick={() => void createInvite()} disabled={working}><MessageCircle className="mr-2 h-4 w-4"/>{working ? "Creating invite…" : "Create invite link"}</Button>{inviteLink && <div className="mt-4 flex items-center gap-2 rounded-xl border bg-slate-50 p-2"><a className="min-w-0 flex-1 truncate text-left text-sm text-sky-700 underline" href={inviteLink} target="_blank" rel="noreferrer">{inviteLink}</a><Button size="icon" variant="outline" aria-label="Copy invite link" onClick={() => { void navigator.clipboard.writeText(inviteLink).then(() => toast.success("Invite copied.")); }}><Copy className="h-4 w-4"/></Button></div>}</div> : <>
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 md:p-6">{chatLoading && !chat ? <div className="flex justify-center p-12"><LoaderCircle className="h-6 w-6 animate-spin text-teal-700"/></div> : chat?.conversation.telegram_messages?.length ? chat.conversation.telegram_messages.map((message, index) => { const fromReferral = message.sender_type === "applicant"; const fromAi = message.sender_type === "ai"; return <div key={message.id || `${message.created_at}-${index}`} className={`flex ${fromReferral ? "justify-start" : "justify-end"}`}><article className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${fromReferral ? "rounded-bl-sm border bg-white" : fromAi ? "rounded-br-sm bg-teal-800 text-white" : "rounded-br-sm bg-sky-700 text-white"}`}><p className="mb-1 text-[11px] font-bold uppercase opacity-75">{fromReferral ? selectedLead.name || "Referral" : fromAi ? "Make AI agent" : "Agency team"}</p><p className="whitespace-pre-wrap break-words text-sm leading-6">{message.message_text}</p><time className="mt-1 block text-right text-[10px] opacity-70">{new Date(message.created_at).toLocaleString()}</time></article></div>; }) : <div className="m-auto max-w-md p-8 text-center text-sm text-slate-500">Telegram chat has started. Messages will appear here as the referral writes.</div>}</div>
          <footer className="border-t bg-white p-4"><div className="mb-3 flex items-center gap-2 text-xs text-slate-500"><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60"/><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"/></span>Refreshes automatically every 5 seconds</div>{chat?.conversation.conversation_status === "human" ? <form className="flex gap-2" onSubmit={(event) => void sendReply(event)}><textarea className="min-h-12 flex-1 resize-y rounded-xl border p-3 text-sm" maxLength={4096} placeholder="Reply as the agency…" value={reply} onChange={(event) => setReply(event.target.value)} /><Button type="submit" disabled={working || !reply.trim()} className="self-end bg-teal-800 hover:bg-teal-900"><Send className="mr-2 h-4 w-4"/>Send</Button></form> : <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"><Check className="mr-2 inline h-4 w-4"/>The Make AI agent is handling replies. Choose <b>Take over</b> to pause AI and respond as the agency.</p>}</footer>
        </>}
      </>}</section>
    </div></Card>
  </main>;
}
