import { FormEvent, useEffect, useRef, useState } from "react";
import { Bot, CheckCircle2, LoaderCircle, MessageCircle, Send, ShieldCheck, UserRound } from "lucide-react";
import PublicSiteNavbar from "@/components/PublicSiteNavbar";
import { Button } from "@/components/ui/button";
import { PhoneNumberInput } from "@/components/ui/phone-input";
import { Textarea } from "@/components/ui/textarea";
import { callAiAgent } from "@/lib/aiAgents";
import { toast } from "@/components/ui/sonner";

type ChatMessage = { role: "user" | "assistant"; text: string; time: Date };
type ReferralDetails = { referrerName: string; referrerPhone: string; referredName: string; referredPhone: string; country: string; notes: string; shareContactConsent: boolean; whatsappContactConsent: boolean; website: string };

const initialDetails: ReferralDetails = { referrerName: "", referrerPhone: "", referredName: "", referredPhone: "", country: "", notes: "", shareContactConsent: false, whatsappContactConsent: false, website: "" };
const initialMessage: ChatMessage = { role: "assistant", text: "Hello! I’m the At The Agency AI assistant. I can explain how referrals work while you fill in the secure referral details beside this chat. A referral is sent to our team only after you confirm you have permission to share the person’s details.", time: new Date() };

export default function PublicReferralChatPage() {
  const [details, setDetails] = useState(initialDetails);
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
  const [message, setMessage] = useState("");
  const [conversationId, setConversationId] = useState(() => {
    const existing = sessionStorage.getItem("website-referral-chat-id");
    if (existing) return existing;
    const created = crypto.randomUUID();
    sessionStorage.setItem("website-referral-chat-id", created);
    return created;
  });
  const [chatBusy, setChatBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { document.title = "Refer Someone | At The Agency"; }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, chatBusy]);

  const update = (key: keyof ReferralDetails, value: string | boolean) => setDetails((current) => ({ ...current, [key]: value }));

  const sendMessage = async (event?: FormEvent) => {
    event?.preventDefault();
    const text = message.trim();
    if (!text || chatBusy) return;
    const history = messages.slice(-12).map((item) => ({ role: item.role, content: item.text }));
    setMessages((current) => [...current, { role: "user", text, time: new Date() }]);
    setMessage("");
    setChatBusy(true);
    try {
      const result = await callAiAgent("/api/ai/receptionist", { message: text, conversationId, currentPath: "/referral-chat", referralMode: true, history });
      if (result.error) throw new Error(result.error);
      if (result.conversationId && result.conversationId !== conversationId) {
        setConversationId(result.conversationId);
        sessionStorage.setItem("website-referral-chat-id", result.conversationId);
      }
      setMessages((current) => [...current, { role: "assistant", text: result.response || "I’m here to help. Please ask me about the referral process.", time: new Date() }]);
    } catch (error) {
      setMessages((current) => [...current, { role: "assistant", text: error instanceof Error ? error.message : "I couldn’t connect just now. Please try again, or use the referral form beside this chat.", time: new Date() }]);
    } finally { setChatBusy(false); }
  };

  const submitReferral = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting || submitted) return;
    setSubmitting(true);
    try {
      const response = await fetch("/api/public/referrals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(details) });
      const result = await response.json().catch(() => ({})) as { error?: string; whatsappContactConsentProvided?: boolean; whatsappContactConsentRecorded?: boolean; whatsappWelcomeQueued?: boolean };
      if (!response.ok) throw new Error(result.error || "We couldn’t submit your referral. Please check the details and try again.");
      setSubmitted(true);
      setMessages((current) => [...current, { role: "assistant", text: result.whatsappWelcomeQueued
        ? "Thank you. Your referral was sent to the agency team, and a one-time WhatsApp welcome has been queued for the referred person. The AI can reply after they respond."
        : result.whatsappContactConsentRecorded
          ? "Thank you. The referral and WhatsApp permission were recorded, but the welcome message could not be queued. The agency's WhatsApp connection may need attention."
          : result.whatsappContactConsentProvided
            ? "Your referral was saved, but WhatsApp permission could not be connected to the sender. Please ask the agency to check its WhatsApp storage and Make/WASender setup."
            : "Thank you. Your referral was sent to the agency team for review. No WhatsApp message was sent because separate WhatsApp contact permission was not confirmed.", time: new Date() }]);
      toast.success(result.whatsappWelcomeQueued ? "Referral sent and WhatsApp welcome queued." : "Your referral was sent to the agency team.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "We couldn’t submit your referral."); }
    finally { setSubmitting(false); }
  };

  const fieldClass = "mt-1 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-100";
  const labelClass = "block text-sm font-semibold text-slate-800";

  return <div className="min-h-screen bg-[#f2f7f9] text-slate-900">
    <PublicSiteNavbar />
    <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:py-10">
      <div className="mb-6 rounded-3xl bg-gradient-to-r from-[#073b49] via-[#075564] to-[#087783] p-6 text-white shadow-xl sm:p-8">
        <div className="flex items-start gap-4"><span className="rounded-2xl bg-white/10 p-3 text-amber-300"><MessageCircle className="h-7 w-7" /></span><div><p className="text-xs font-bold uppercase tracking-[.2em] text-amber-300">At The Agency · Referral desk</p><h1 className="mt-1 text-3xl font-black sm:text-4xl">Refer someone with confidence</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-teal-50 sm:text-base">Chat with our website AI assistant about the process, then send the referral details securely to the agency team.</p></div></div>
        <div className="mt-5 flex flex-wrap gap-3 text-sm text-white/90"><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2"><Bot className="h-4 w-4 text-amber-300"/>Website AI assistant</span><span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2"><ShieldCheck className="h-4 w-4 text-emerald-300"/>Your consent is required before submission</span></div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.02fr)_minmax(390px,.98fr)]">
        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg" aria-label="Referral AI conversation">
          <div className="flex items-center justify-between border-b border-slate-200 bg-white p-5"><div className="flex items-center gap-3"><span className="rounded-xl bg-teal-800 p-2.5 text-white"><Bot className="h-5 w-5"/></span><div><h2 className="font-bold">Referral assistant</h2><p className="text-xs text-slate-500">At The Agency · AI assistant</p></div></div><span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800"><span className="h-2 w-2 rounded-full bg-emerald-500"/>Online</span></div>
          <div className="flex h-[420px] flex-col gap-4 overflow-y-auto bg-slate-50 p-4 sm:p-6" aria-live="polite">
            {messages.map((item, index) => <div key={`${item.time.getTime()}-${index}`} className={`flex items-end gap-2 ${item.role === "user" ? "justify-end" : "justify-start"}`}>{item.role === "assistant" && <span className="mb-1 rounded-full bg-teal-100 p-2 text-teal-800"><Bot className="h-4 w-4"/></span>}<div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${item.role === "user" ? "rounded-br-sm bg-teal-800 text-white" : "rounded-bl-sm border border-slate-200 bg-white text-slate-800"}`}><p className="whitespace-pre-wrap text-sm leading-6">{item.text}</p><time className={`mt-1 block text-right text-[10px] ${item.role === "user" ? "text-teal-100" : "text-slate-400"}`}>{item.time.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></div>{item.role === "user" && <span className="mb-1 rounded-full bg-slate-200 p-2 text-slate-700"><UserRound className="h-4 w-4"/></span>}</div>)}
            {chatBusy && <div className="flex items-end gap-2"><span className="rounded-full bg-teal-100 p-2 text-teal-800"><Bot className="h-4 w-4"/></span><div className="rounded-2xl rounded-bl-sm border bg-white px-4 py-3 text-sm text-slate-500"><LoaderCircle className="mr-2 inline h-4 w-4 animate-spin"/>Thinking…</div></div>}
            <div ref={endRef}/>
          </div>
          <form onSubmit={(event) => void sendMessage(event)} className="flex items-end gap-2 border-t border-slate-200 bg-white p-3 sm:p-4"><Textarea value={message} onChange={(event) => setMessage(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); } }} maxLength={2000} rows={2} placeholder="Ask about making a referral…" aria-label="Message the referral assistant" className="min-h-[50px] resize-none rounded-xl border-slate-300 text-sm"/><Button type="submit" disabled={chatBusy || !message.trim()} aria-label="Send message" className="h-12 w-12 shrink-0 rounded-xl bg-amber-500 p-0 text-white shadow-md hover:bg-amber-600"><Send className="h-5 w-5"/></Button></form>
          <p className="px-4 pb-3 text-[11px] text-slate-500 sm:px-5">Please use the form for names and phone numbers; don’t post personal contact details in the chat.</p>
        </section>

        <section className="overflow-hidden rounded-3xl border border-teal-100 bg-white shadow-lg" aria-label="Referral details form">
          <div className="bg-gradient-to-r from-amber-400 to-orange-400 px-5 py-4 text-slate-950"><p className="text-xs font-bold uppercase tracking-[.18em]">Secure referral form</p><h2 className="mt-1 text-xl font-black">Send a referral to our team</h2></div>
          {submitted ? <div className="p-8 text-center"><CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600"/><h3 className="mt-4 text-xl font-bold">Referral received</h3><p className="mt-2 text-sm leading-6 text-slate-600">The agency team will review the details. Sharing these details does not subscribe anyone to marketing messages.</p></div> : <form onSubmit={(event) => void submitReferral(event)} className="space-y-4 p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Your name *<input required minLength={2} maxLength={160} autoComplete="name" className={fieldClass} value={details.referrerName} onChange={(event) => update("referrerName", event.target.value)} placeholder="Your full name"/></label><label className={labelClass}>Your phone number *<PhoneNumberInput required defaultCountry={null} autoComplete="tel" value={details.referrerPhone} onChange={(value) => update("referrerPhone", value)} className={fieldClass} inputClassName="text-[15px] text-slate-900 placeholder:text-slate-400" placeholder="Choose country, then enter number" aria-label="Your phone number"/></label></div>
            <div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Person you’re referring *<input required minLength={2} maxLength={160} className={fieldClass} value={details.referredName} onChange={(event) => update("referredName", event.target.value)} placeholder="Their full name"/></label><label className={labelClass}>Their phone number<PhoneNumberInput required={details.whatsappContactConsent} defaultCountry={null} value={details.referredPhone} onChange={(value) => update("referredPhone", value)} className={fieldClass} inputClassName="text-[15px] text-slate-900 placeholder:text-slate-400" placeholder="Optional; choose country code" aria-label="Referred person phone number"/></label></div>
            <label className={labelClass}>Nationality or country<input maxLength={100} className={fieldClass} value={details.country} onChange={(event) => update("country", event.target.value)} placeholder="For example, India"/></label>
            <label className={labelClass}>How do you know them? <span className="font-normal text-slate-500">(optional)</span><Textarea maxLength={1000} rows={3} className="mt-1 rounded-xl border-slate-300 text-sm" value={details.notes} onChange={(event) => update("notes", event.target.value)} placeholder="Add any useful context for the agency"/></label>
            <label className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={details.website} onChange={(event) => update("website", event.target.value)}/></label>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-teal-100 bg-teal-50 p-3 text-sm leading-5 text-slate-800"><input required type="checkbox" checked={details.shareContactConsent} onChange={(event) => update("shareContactConsent", event.target.checked)} className="mt-1 h-4 w-4 accent-teal-800"/><span>I have permission to share the referred person’s details with At The Agency for this referral. *<span className="mt-1 block text-xs text-slate-600">This does not give consent for WhatsApp or marketing messages.</span></span></label>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm leading-5 text-slate-800"><input type="checkbox" checked={details.whatsappContactConsent} onChange={(event) => update("whatsappContactConsent", event.target.checked)} className="mt-1 h-4 w-4 accent-teal-800"/><span>I confirm the referred person has agreed to receive a WhatsApp message from At The Agency about this referral.<span className="mt-1 block text-xs text-slate-600">Optional. If checked, the system queues one welcome message through WASender when the connection is available. The AI replies if they respond and auto-replies are enabled. This does not authorize unrelated marketing.</span></span></label>
            <Button type="submit" disabled={submitting} className="h-12 w-full rounded-xl bg-teal-800 text-base font-bold text-white shadow-md hover:bg-teal-900">{submitting ? <><LoaderCircle className="h-4 w-4 animate-spin"/> Sending referral…</> : "Send referral to agency"}</Button>
            <p className="text-center text-xs leading-5 text-slate-500">Your details go to At The Agency for referral review. Our AI assistant is not a human agent.</p>
          </form>}
        </section>
      </div>
      <p className="mt-6 text-center text-xs text-slate-500">At The Agency · Referral details are reviewed by our team before any follow-up.</p>
    </main>
  </div>;
}
