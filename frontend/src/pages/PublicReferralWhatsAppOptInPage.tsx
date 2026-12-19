import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, LoaderCircle, MessageCircle, ShieldCheck } from "lucide-react";
import PublicSiteNavbar from "@/components/PublicSiteNavbar";
import { Button } from "@/components/ui/button";

type OptInInfo = { name: string; agencyName: string; alreadyConsented: boolean };

export default function PublicReferralWhatsAppOptInPage() {
  const { token = "" } = useParams();
  const [info, setInfo] = useState<OptInInfo | null>(null);
  const [error, setError] = useState("");
  const [consented, setConsented] = useState(false);
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState("");
  const [welcomeQueued, setWelcomeQueued] = useState(false);

  useEffect(() => {
    document.title = "WhatsApp Referral Opt-in | At The Agency";
    let active = true;
    void fetch(`/api/ats/public/referral-whatsapp-opt-in/${encodeURIComponent(token)}`)
      .then(async (response) => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || "This opt-in link is unavailable.");
        if (active) setInfo(result as OptInInfo);
      })
      .catch((loadError) => { if (active) setError(loadError instanceof Error ? loadError.message : "This opt-in link is unavailable."); });
    return () => { active = false; };
  }, [token]);

  const submit = async () => {
    if (!consented || busy) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/ats/public/referral-whatsapp-opt-in/${encodeURIComponent(token)}`, { method: "POST" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Your opt-in could not be saved.");
      setPhone(String(result.phone || ""));
      setWelcomeQueued(result.welcomeMessageAccepted === true);
      setError("");
      setInfo((current) => current ? { ...current, alreadyConsented: true } : current);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Your opt-in could not be saved.");
    } finally { setBusy(false); }
  };

  const whatsappUrl = phone
    ? `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent("Hi At The Agency, I was referred to you and would like to continue on WhatsApp.")}`
    : "";

  return <div className="min-h-screen bg-[#f2f7f9] text-slate-900">
    <PublicSiteNavbar />
    <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <section className="overflow-hidden rounded-3xl border border-teal-100 bg-white shadow-xl">
        <div className="bg-gradient-to-r from-amber-400 to-orange-400 px-6 py-5 text-slate-950">
          <p className="text-xs font-bold uppercase tracking-[.18em]">WhatsApp referral</p>
          <h1 className="mt-1 text-2xl font-black">Continue with At The Agency</h1>
        </div>
        <div className="space-y-5 p-6 sm:p-8">
          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
          {!info && !error && <p className="flex items-center gap-2 text-sm text-slate-600"><LoaderCircle className="h-4 w-4 animate-spin" />Checking your secure link…</p>}
          {info && !phone && <>
            <p className="text-sm leading-6 text-slate-700">{info.name ? `${info.name}, you were` : "You were"} referred to {info.agencyName}. If you choose to opt in, the agency may contact you on WhatsApp about this referral. You can opt out at any time by replying STOP.</p>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-teal-100 bg-teal-50 p-4 text-sm leading-6">
              <input type="checkbox" checked={consented || info.alreadyConsented} disabled={info.alreadyConsented} onChange={(event) => setConsented(event.target.checked)} className="mt-1 h-4 w-4 accent-teal-800" />
              <span>I agree to receive WhatsApp messages from At The Agency about this referral. This is optional and is not consent to unrelated marketing.</span>
            </label>
            {!info.alreadyConsented && <Button type="button" onClick={() => void submit()} disabled={!consented || busy} className="h-12 w-full rounded-xl bg-teal-800 font-bold text-white hover:bg-teal-900">
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}Confirm WhatsApp opt-in
            </Button>}
          </>}
          {phone && <div className="space-y-4 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
            <h2 className="text-xl font-bold">Your opt-in is saved</h2>
            <p className="text-sm leading-6 text-slate-600">{welcomeQueued ? "A one-time welcome message has been queued for your WhatsApp. Reply to it to start the conversation; the AI will respond automatically when auto-replies are enabled." : "Open WhatsApp and send the prefilled message to start the conversation. The AI will respond automatically when auto-replies are enabled."} You can opt out at any time by replying STOP.</p>
            <Button asChild className="h-12 w-full rounded-xl bg-emerald-600 font-bold text-white hover:bg-emerald-700"><a href={whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle className="h-4 w-4" />{welcomeQueued ? "Open WhatsApp conversation" : "Start WhatsApp conversation"}</a></Button>
          </div>}
          <p className="border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">You can decline by closing this page. Your referral details were shared with the agency for referral review; this page records WhatsApp permission separately.</p>
        </div>
      </section>
    </main>
  </div>;
}
