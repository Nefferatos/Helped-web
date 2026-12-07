import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronRight, Heart, Trash2 } from "lucide-react";
import type { MaidProfile } from "@/lib/maids";
import { MaidCard } from "@/ClientPage/MaidSearchPage";
import { clientFetch } from "@/lib/supabaseAuth";
import { getClientToken, getStoredClient } from "@/lib/clientAuth";
import { getSavedShortlistRefs, saveShortlistRefs, subscribeToShortlistRefs } from "@/lib/shortlist";
import { toast } from "@/components/ui/sonner";

const ClientShortlistPage = () => {
  const client = getStoredClient();
  const [refs, setRefs] = useState<string[]>(() => getSavedShortlistRefs());
  const [maids, setMaids] = useState<MaidProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState(client?.name || "");
  const [email, setEmail] = useState(client?.email || "");
  const [phone, setPhone] = useState(client?.phone || "");
  const [requirements, setRequirements] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const submitInFlightRef = useRef(false);
  const authToken = getClientToken();

  useEffect(() => subscribeToShortlistRefs(setRefs), []);
  useEffect(() => {
    let active = true;
    if (!refs.length) { setMaids([]); setLoading(false); return; }
    setLoading(true);
    void Promise.all(refs.map(async (ref) => {
      try {
        const response = await fetch(`/api/maids/${encodeURIComponent(ref)}`);
        if (!response.ok) return null;
        const data = await response.json() as { maid?: MaidProfile };
        return data.maid ?? null;
      } catch { return null; }
    })).then((results) => {
      if (active) setMaids(results.filter((maid): maid is MaidProfile => Boolean(maid)));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refs]);

  const availableRefs = useMemo(() => new Set(maids.map((maid) => maid.referenceCode)), [maids]);
  const toggleShortlist = (ref: string) => saveShortlistRefs(refs.includes(ref) ? refs.filter((item) => item !== ref) : [...refs, ref]);
  const clearAll = () => saveShortlistRefs([]);

  const submitToAgencies = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitInFlightRef.current || submitted) return;
    if (!name.trim() || !email.trim() || !phone.trim()) {
      toast.error("Enter your name, email, and phone number.");
      return;
    }
    if (!maids.length) {
      toast.error("Your saved profiles are no longer available. Refresh your shortlist and try again.");
      return;
    }
    submitInFlightRef.current = true;
    setSubmitting(true);
    try {
      const agencyGroups = new Map<string, MaidProfile[]>();
      for (const maid of maids) {
        const agencyKey = maid.agencyId != null ? `agency:${maid.agencyId}` : `maid:${maid.referenceCode}`;
        agencyGroups.set(agencyKey, [...(agencyGroups.get(agencyKey) ?? []), maid]);
      }

      // One submission per agency prevents every maid in the same agency from
      // generating another copy of the same full-shortlist enquiry.
      for (const agencyMaids of agencyGroups.values()) {
        const message = [
          `I would like to enquire about ${agencyMaids.length === 1 ? "this maid" : `these ${agencyMaids.length} maids`} in my shortlist:`,
          ...agencyMaids.map((maid) => `• ${maid.fullName} (ref ${maid.referenceCode})`),
          requirements.trim() ? `\nMy requirements: ${requirements.trim()}` : "",
        ].filter(Boolean).join("\n");
        const representativeMaid = agencyMaids[0];
        const response = await clientFetch("/api/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: name.trim(), email: email.trim(), phone: phone.trim(), message, maidReferenceCode: representativeMaid.referenceCode }),
        });
        const data = await response.json().catch(() => ({})) as { error?: string };
        if (!response.ok) throw new Error(data.error || `Could not send the enquiry for ${representativeMaid.agencyName || "the agency"}`);
      }
      setSubmitted(true);
      setRequirements("");
      toast.success("Your enquiry was sent to the agencies for your shortlisted maids.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send your enquiry.");
    } finally {
      submitInFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return <main className="min-h-[calc(100vh-72px)] bg-slate-100 px-4 py-5 text-slate-900 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-7xl">
      <nav aria-label="Breadcrumb" className="mb-2 flex items-center gap-1.5 text-sm text-slate-600"><Link to="/client/home" className="hover:text-sky-700">Home</Link><ChevronRight size={14}/><Link to="/client/maids" className="hover:text-sky-700">Maids</Link><ChevronRight size={14}/><span className="font-semibold text-slate-800">Shortlist</span></nav>
      <Link to="/client/maids/search" className="mb-5 inline-flex items-center gap-2 rounded-full bg-sky-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-sky-100 transition hover:bg-sky-700"><ArrowLeft size={17}/>Back to search results</Link>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="min-w-0">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div><h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Your maid shortlist <span className="text-lg font-semibold text-slate-600">· {refs.length} {refs.length === 1 ? "maid" : "maids"}</span></h1><p className="mt-1.5 text-sm text-slate-700">Tap <Heart className="mx-0.5 inline h-4 w-4 fill-rose-500 text-rose-500"/> on a maid to remove her from your shortlist.</p></div>
            {refs.length > 0 && <button type="button" onClick={clearAll} className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-rose-300 hover:text-rose-700"><Trash2 size={15}/>Clear shortlist</button>}
          </div>
          {loading ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">{refs.map((ref) => <div key={ref} className="aspect-[2/3] animate-pulse rounded-xl bg-white"/> )}</div>
            : maids.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center"><Heart className="mx-auto h-8 w-8 text-rose-400"/><h2 className="mt-3 text-lg font-bold">Your shortlist is empty</h2><p className="mt-1 text-sm text-slate-600">Browse profiles and tap the heart to save maids here.</p><Link to="/client/maids/search" className="mt-4 inline-flex rounded-full bg-sky-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-sky-700">Search maids</Link></div>
            : <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3 xl:grid-cols-5">{maids.map((maid) => <MaidCard key={maid.referenceCode} maid={maid} isShortlisted={refs.includes(maid.referenceCode)} onToggleShortlist={toggleShortlist} isLoggedIn={Boolean(authToken)} authToken={authToken} showCategory={false} disableHoverPopup/> )}</div>}
          {!loading && refs.some((ref) => !availableRefs.has(ref)) && <p className="mt-3 text-sm text-slate-600">Some saved profiles are no longer available.</p>}
        </section>

        <aside className="rounded-2xl border border-orange-200 border-t-4 border-t-orange-500 bg-orange-50/70 p-5 shadow-sm">
          <h2 className="text-xl font-bold leading-tight text-slate-900">Contact maid agencies about your shortlisted maids</h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">We’ll send your details to the agencies of the <strong>{maids.length}</strong> {maids.length === 1 ? "maid" : "maids"} in your shortlist. They can follow up with you about these profiles.</p>
          {submitted ? <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">Your enquiry was sent. The agencies will follow up with you.</div> : <form onSubmit={(event) => void submitToAgencies(event)} className="mt-5 space-y-3.5">
            <label className="block text-sm font-semibold text-slate-800">Your name<input required maxLength={200} value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-normal text-slate-900 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"/></label>
            <label className="block text-sm font-semibold text-slate-800">Your email<input required type="email" maxLength={200} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-normal text-slate-900 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"/></label>
            <label className="block text-sm font-semibold text-slate-800">Your phone<input required type="tel" maxLength={50} value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-normal text-slate-900 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"/></label>
            <label className="block text-sm font-semibold text-slate-800">Your requirements<textarea value={requirements} onChange={(event) => setRequirements(event.target.value)} maxLength={3000} placeholder="e.g. start date, family size, off-days, any questions for the agency" className="mt-1.5 min-h-32 w-full resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-normal text-slate-900 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"/></label>
            <button disabled={submitting || !maids.length} className="h-12 w-full rounded-full bg-orange-500 text-sm font-extrabold text-white shadow-md shadow-orange-100 hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50">{submitting ? "Sending…" : "Submit"}</button>
          </form>}
        </aside>
      </div>
    </div>
  </main>;
};

export default ClientShortlistPage;
