import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, ClipboardList, Heart, KeyRound, MessageCircle, Search, ShieldAlert, X } from "lucide-react";
import { getStoredClient, clearClientAuth } from "@/lib/clientAuth";
import { clientFetch, logoutClientPortal } from "@/lib/supabaseAuth";
import { getSavedShortlistRefs, saveShortlistRefs, subscribeToShortlistRefs } from "@/lib/shortlist";
import { fetchClientUnreadChatCount } from "@/lib/chat";

const Panel = ({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
    <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-bold text-slate-900">{title}</h2>{action}</div>{children}
  </section>
);

const ClientPortalHome = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const client = getStoredClient();
  const [shortlistCount, setShortlistCount] = useState(() => getSavedShortlistRefs().length);
  const [unread, setUnread] = useState(0);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [preferences, setPreferences] = useState({
    maidType: client?.maidPreferences?.maidType || "Any",
    nationality: client?.maidPreferences?.nationality || "Any",
    ageGroup: client?.maidPreferences?.ageGroup || "Any",
    language: client?.maidPreferences?.language || "Any",
    otherRequirements: client?.maidPreferences?.otherRequirements || "",
    emailAlerts: client?.maidPreferences?.emailAlerts ?? false,
    alertFrequency: client?.maidPreferences?.alertFrequency || "Daily",
  });
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [preferencesMessage, setPreferencesMessage] = useState("");

  useEffect(() => {
    const unsubscribe = subscribeToShortlistRefs((refs) => setShortlistCount(refs.length));
    void fetchClientUnreadChatCount().then((result) => setUnread(result.unreadCount)).catch(() => {});
    void clientFetch("/api/client-auth/preferences").then(async (response) => {
      if (!response.ok) return;
      const data = await response.json() as { preferences?: Partial<typeof preferences> };
      if (data.preferences) setPreferences((current) => ({ ...current, ...data.preferences }));
    }).catch(() => {});
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!location.hash) return;
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [location.hash]);

  const savePreferences = async () => {
    setSavingPreferences(true); setPreferencesMessage("");
    try {
      const response = await clientFetch("/api/client-auth/preferences", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(preferences),
      });
      const data = await response.json().catch(() => ({})) as { error?: string; alertDeliveryConfigured?: boolean };
      if (!response.ok) throw new Error(data.error || "Could not save preferences");
      setPreferencesMessage(preferences.emailAlerts && data.alertDeliveryConfigured === false
        ? "Requirements saved, but email delivery is not configured yet. Please contact the agency."
        : "Your maid requirements have been saved.");
    } catch (error) {
      setPreferencesMessage(error instanceof Error ? error.message : "Could not save preferences");
    } finally { setSavingPreferences(false); }
  };

  const deleteAccount = async () => {
    if (confirmation.trim() !== "DELETE") return;
    setDeleting(true); setDeleteError("");
    try {
      const response = await clientFetch("/api/client-auth/me", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirmation: "DELETE" }) });
      const data = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not delete your account. Please try again.");
      saveShortlistRefs([]);
      clearClientAuth();
      await logoutClientPortal("/employer-login");
      navigate("/employer-login", { replace: true });
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "Could not delete your account.");
    } finally { setDeleting(false); }
  };

  return <main className="min-h-[calc(100vh-72px)] bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-sky-800 to-sky-600 px-6 py-6 text-white shadow-sm">
        <div><p className="text-sm font-semibold text-sky-100">EMPLOYER DASHBOARD</p><h1 className="mt-1 text-2xl font-extrabold">Hi {client?.name || "there"} 👋</h1><p className="mt-1 text-sm text-sky-100">Your maid search and account details, all in one place.</p></div>
        <Link to="/client/maids" className="rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600"><Search className="mr-2 inline" size={16}/>Search maids</Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link to="/client/support-chat" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-sky-300"><p className="text-sm text-slate-600">Messages</p><p className="mt-1 text-2xl font-extrabold">{unread} unread</p></Link>
        <Link to="/client/shortlist" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-sky-300"><p className="text-sm text-slate-600">My shortlist</p><p className="mt-1 text-2xl font-extrabold">{shortlistCount} saved</p></Link>
      </div>

      <Panel title="Messages with maid agencies" action={<Link className="text-sm font-semibold text-sky-700" to="/client/support-chat">Open messages →</Link>}>
        <div className="grid gap-3 sm:grid-cols-2"><Link to="/client/support-chat" className="rounded-xl border border-slate-100 bg-slate-50 p-4"><p className="font-bold text-slate-900">Agency and support chats</p><p className="mt-1 text-sm text-slate-600">{unread ? `${unread} unread message${unread === 1 ? "" : "s"}` : "You’re all caught up"}</p></Link><Link to="/client/enquiry" className="rounded-xl border border-slate-100 bg-slate-50 p-4"><p className="font-bold text-slate-900">Enquiry</p><p className="mt-1 text-sm text-slate-600">Send a question directly to the agency.</p></Link></div>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="New maids matching your requirements" action={<Link className="text-sm font-semibold text-sky-700" to="/client/maids">See more maids →</Link>}>
          <p className="text-sm text-slate-600">Browse available maid profiles and contact an agency to discuss your hiring needs.</p><Link to="/client/maids" className="mt-3 inline-flex items-center gap-2 rounded-full bg-sky-50 px-4 py-2 text-sm font-bold text-sky-800"><Search size={16}/>Browse maid profiles</Link>
        </Panel>
        <Panel title="My shortlist" action={<Link className="text-sm font-semibold text-sky-700" to="/client/shortlist">See shortlist →</Link>}>
          <p className="text-sm text-slate-600">{shortlistCount ? `${shortlistCount} profile${shortlistCount === 1 ? "" : "s"} saved for comparison.` : "No maids saved yet. Add a profile to your shortlist while browsing."}</p><Link to="/client/shortlist" className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-sky-700"><Heart size={16}/>Open my shortlist</Link>
        </Panel>
        <Panel title="My maid alerts" action={<Link className="text-sm font-semibold text-sky-700" to="/client/maids">Browse maids →</Link>}>
          <p className="text-sm text-slate-600">Get email when newly listed or updated public profiles match your saved requirements. Choose Daily or Weekly delivery; agency replies appear in Messages.</p>
        </Panel>
        <Panel title="My maid requirements" className="xl:col-span-2">
          <div id="requirements" className="grid scroll-mt-24 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {([
              ["Maid type", "maidType", ["Any", "New", "Transfer", "Ex-Singapore"]],
              ["Nationality", "nationality", ["Any", "Filipino", "Indonesian", "Myanmar", "Indian", "Sri Lankan"]],
              ["Age group", "ageGroup", ["Any", "21–25", "26–30", "31–35", "36–40", "41 and above"]],
              ["Language", "language", ["Any", "English", "Mandarin", "Hindi", "Tamil", "Bahasa"]],
            ] as const).map(([label, field, options]) => <label key={field} className="text-sm font-semibold text-slate-800">{label}<select value={preferences[field]} onChange={(event) => setPreferences((current) => ({ ...current, [field]: event.target.value }))} className="mt-1.5 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-normal outline-none focus:border-sky-500">{options.map((option) => <option key={option}>{option}</option>)}</select></label>)}
            <label className="text-sm font-semibold text-slate-800 sm:col-span-2 lg:col-span-4">Other requirements<textarea value={preferences.otherRequirements} onChange={(event) => setPreferences((current) => ({ ...current, otherRequirements: event.target.value }))} placeholder="e.g. family of four, 2 young children, start in November" className="mt-1.5 min-h-20 w-full rounded-lg border border-slate-300 p-3 font-normal outline-none focus:border-sky-500" maxLength={2000}/></label>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 p-3">
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-900"><input type="checkbox" checked={preferences.emailAlerts} onChange={(event) => setPreferences((current) => ({ ...current, emailAlerts: event.target.checked }))} className="h-4 w-4 accent-emerald-700"/>Email me maid alerts that match these requirements</label>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">Frequency<select value={preferences.alertFrequency} onChange={(event) => setPreferences((current) => ({ ...current, alertFrequency: event.target.value }))} className="h-9 rounded-lg border border-slate-300 bg-white px-2 font-normal"><option>Daily</option><option>Weekly</option></select></label>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3"><button type="button" onClick={() => void savePreferences()} disabled={savingPreferences} className="rounded-full bg-orange-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-60">{savingPreferences ? "Saving…" : "Save requirements"}</button><Link to="/client/enquiry" className="text-sm font-semibold text-sky-700">Send an enquiry →</Link>{preferencesMessage && <p role="status" className="text-sm font-semibold text-slate-700">{preferencesMessage}</p>}</div>
        </Panel>
        <Panel title="My contact details" action={<Link className="text-sm font-semibold text-sky-700" to="/client/profile">Edit details →</Link>}>
          <dl className="grid gap-3 text-sm sm:grid-cols-2"><div><dt className="font-semibold text-slate-600">Email</dt><dd className="break-all">{client?.email || "—"}</dd></div><div><dt className="font-semibold text-slate-600">Full name</dt><dd>{client?.name || "—"}</dd></div><div><dt className="font-semibold text-slate-600">Country</dt><dd>Singapore</dd></div><div><dt className="font-semibold text-slate-600">Phone</dt><dd>{client?.phone || "—"}</dd></div></dl>
        </Panel>
        <Panel title="Change password" action={<Link className="text-sm font-semibold text-sky-700" to="/client/change-password">Change →</Link>}>
          <div className="flex items-start gap-3 text-sm text-slate-600"><KeyRound size={18} className="mt-0.5 shrink-0 text-sky-700"/><p>Change your password to keep your employer account secure.</p></div>
        </Panel>
      </div>

      <Panel title="Delete my account" className="border-rose-200" action={<button onClick={() => { setDeleteOpen(true); setConfirmation(""); setDeleteError(""); }} className="rounded-full border border-rose-300 px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-50"><ShieldAlert className="mr-2 inline" size={16}/>Delete my account</button>}>
        <p className="text-sm text-slate-600">Permanently remove your employer login, saved shortlist, messages, requests, and enquiries. Placement and contract records are retained for business recordkeeping.</p>
      </Panel>
    </div>

    {deleteOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4"><section role="dialog" aria-modal="true" aria-labelledby="delete-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><h2 id="delete-title" className="text-xl font-extrabold text-slate-900">Delete your employer account?</h2><p className="mt-2 text-sm leading-6 text-slate-600">This cannot be undone. Type DELETE to confirm.</p></div><button aria-label="Close" onClick={() => setDeleteOpen(false)} className="rounded-full p-2 hover:bg-slate-100"><X size={20}/></button></div><label className="mt-5 block text-sm font-bold">Confirmation<input value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-rose-500" autoComplete="off"/></label>{deleteError && <p role="alert" className="mt-3 text-sm font-semibold text-rose-700">{deleteError}</p>}<div className="mt-5 flex justify-end gap-3"><button onClick={() => setDeleteOpen(false)} className="rounded-full border border-slate-300 px-4 py-2 text-sm font-bold">Cancel</button><button disabled={confirmation.trim() !== "DELETE" || deleting} onClick={() => void deleteAccount()} className="rounded-full bg-rose-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{deleting ? "Deleting…" : "Delete account"}</button></div></section></div>}
  </main>;
};

export default ClientPortalHome;
