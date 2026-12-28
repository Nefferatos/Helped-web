import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CircleDollarSign, Pencil, Plus, Trash2 } from "lucide-react";
import { adminPath } from "@/lib/routes";
import { loadPricePlans, savePricePlans, type PricePlan } from "@/lib/pricePlans";

const NATIONALITIES = ["Filipino", "Indonesian", "Indian", "Sri Lankan", "Myanmar", "Others"];
const MAID_TYPES = ["New maid", "Transfer maid", "Ex-Singapore maid", "Ex-Middle East maid", "Ex-Brunei maid", "Ex-Malaysia maid", "Ex-Hong Kong maid", "Ex-Taiwan maid", "Ex-India maid", "APS maid", "Caregiver"];
const FEE_FIELDS = [
  ["serviceFee", "Service Fee", true], ["deposit", "Deposit", false], ["sipFee", "Settling In Program (SIP) Fee", false],
  ["medicalFee", "Medical Fee", false], ["transportFee", "Transport Fee", false], ["documentFee", "Document Fee", false],
  ["poeaFee", "POEA Fee", false], ["placementFee", "Placement Fee (Maid Loan)", true], ["insuranceFee", "Insurance Fee", true],
] as const;
type FeeKey = typeof FEE_FIELDS[number][0];
const blankFees = (): Record<FeeKey, string> => Object.fromEntries(FEE_FIELDS.map(([key]) => [key, ""])) as Record<FeeKey, string>;
const blankPlan = (): PricePlan => ({ id: "", name: "", nationalities: [], maidTypes: [], isDefault: false, fees: blankFees(), note: "", comments: "" });
const money = (value: string) => value ? `$${value}` : "—";

export default function PricePlansPage() {
  const [plans, setPlans] = useState<PricePlan[]>([]);
  const [draft, setDraft] = useState<PricePlan | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  useEffect(() => { let active = true; void loadPricePlans().then((loaded) => { if (active) setPlans(loaded); }).catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load price plans."); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, []);
  const persist = async (next: PricePlan[]) => { setSaving(true); setError(""); try { const saved = await savePricePlans(next); setPlans(saved); return true; } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to save price plans."); return false; } finally { setSaving(false); } };
  const feeSummary = useMemo(() => FEE_FIELDS.filter(([key]) => draft?.fees[key]).length, [draft]);
  const save = () => {
    if (!draft?.name.trim()) { setError("Enter a price plan name."); return; }
    const saved = { ...draft, name: draft.name.trim(), id: draft.id || crypto.randomUUID() };
    const next = [...plans.filter((item) => item.id !== saved.id && !(saved.isDefault && item.isDefault)), saved];
    void persist(next).then((saved) => { if (saved) setDraft(null); });
  };
  const remove = (id: string) => { if (window.confirm("Delete this price plan?")) void persist(plans.filter((item) => item.id !== id)); };
  const toggle = (key: "nationalities" | "maidTypes", value: string) => setDraft((current) => current && ({ ...current, [key]: current[key].includes(value) ? current[key].filter((item) => item !== value) : [...current[key], value] }));

  return <div className="min-h-full bg-[#fffaf5] px-4 py-7 sm:px-8 lg:px-12">
    <div className="mx-auto max-w-6xl space-y-5">
      <h1 className="text-2xl font-semibold text-black"><span className="text-black">Home - </span>Price Plans</h1>
      <section className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm">
        <button onClick={() => setShowHelp((value) => !value)} className="text-left">
          <span className="block font-semibold text-black">What is a price plan?</span><span className="text-sm text-black">Price plan example — click to show or fold</span>
        </button>
        {showHelp && <p className="mt-4 max-w-3xl text-sm leading-6 text-black">A price plan stores your agency’s usual fees for a maid nationality and type. Choose a plan when preparing an employer contract to use its fees as a starting point; contract amounts can still be adjusted for each case.</p>}
      </section>
      <section className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-black">Price Plans</h2>
        <p className="mt-1 text-sm text-black">Your standard fees, shown for reference. They can be edited for each employer contract.</p>
        <div className="mt-4 flex flex-wrap gap-2"><Link to={adminPath("/employment-contracts")} className="rounded-md bg-blue-50 px-4 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-100">Employer Contracts</Link><button onClick={() => { setDraft(blankPlan()); setError(""); }} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><Plus size={16}/>Add Price Plan</button></div>
        {loading ? <p className="py-10 text-center text-sm text-black">Loading price plans…</p> : plans.length === 0 ? <p className="py-10 text-center text-sm text-black">No price plans yet. Add one to keep your standard fees together.</p> : <div className="mt-5 grid gap-3 md:grid-cols-2">{plans.map((plan) => <article key={plan.id} className="rounded-lg border border-slate-200 p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold text-black">{plan.name}{plan.isDefault && <span className="ml-2 rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700">Default</span>}</h3><p className="mt-1 text-xs text-black">{[plan.nationalities.join(", ") || "Any nationality", plan.maidTypes.join(", ") || "Any maid type"].join(" · ")}</p></div><div className="flex gap-1"><button aria-label={`Edit ${plan.name}`} onClick={() => setDraft(plan)} className="rounded p-2 text-black hover:bg-slate-100"><Pencil size={16}/></button><button aria-label={`Delete ${plan.name}`} onClick={() => remove(plan.id)} className="rounded p-2 text-red-500 hover:bg-red-50"><Trash2 size={16}/></button></div></div><div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-black">{FEE_FIELDS.filter(([key]) => plan.fees[key]).map(([key, label]) => <div key={key} className="flex justify-between gap-2"><span>{label}</span><b className="text-black">{money(plan.fees[key])}</b></div>)}</div>{plan.note && <p className="mt-3 text-xs text-black">{plan.note}</p>}</article>)}</div>}
      </section>
      {draft && <section className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm"><h2 className="font-semibold text-black">{draft.id ? "Edit Price Plan" : "Add Price Plan"}</h2>
        <label className="mt-4 block text-sm font-medium text-black">Price Plan Name</label><div className="mt-1 flex flex-wrap items-center gap-4"><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="e.g. Myanmar New, Transfer, Filipino" className="h-11 min-w-64 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-black placeholder:text-black outline-none focus:border-blue-400 focus:bg-white"/><button type="button" role="switch" aria-checked={draft.isDefault} onClick={() => setDraft({ ...draft, isDefault: !draft.isDefault })} className="flex items-center gap-2 text-sm text-black"><span aria-hidden="true" className={`relative h-7 w-11 rounded-full transition-colors ${draft.isDefault ? "bg-blue-600" : "bg-slate-200"}`}><span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${draft.isDefault ? "translate-x-5" : "translate-x-1"}`}/></span>Use as the default price plan</button></div><p className="mt-1 text-xs text-black">Agencies usually price differently by nationality and by new vs transfer.</p>
        <div className="mt-6 grid gap-6 lg:grid-cols-2"><fieldset><legend className="mb-2 text-sm font-medium">Applies to nationalities</legend><div className="flex flex-wrap gap-x-4 gap-y-2">{NATIONALITIES.map((value) => <label key={value} className="flex items-center gap-2 text-sm text-black"><input type="checkbox" checked={draft.nationalities.includes(value)} onChange={() => toggle("nationalities", value)}/>{value}</label>)}</div><p className="mt-2 text-xs text-black">Leave all unticked to apply to any nationality.</p></fieldset><fieldset><legend className="mb-2 text-sm font-medium">Applies to maid types</legend><div className="flex flex-wrap gap-x-4 gap-y-2">{MAID_TYPES.map((value) => <label key={value} className="flex items-center gap-2 text-sm text-black"><input type="checkbox" checked={draft.maidTypes.includes(value)} onChange={() => toggle("maidTypes", value)}/>{value}</label>)}</div><p className="mt-2 text-xs text-black">Leave all unticked to apply to any maid type.</p></fieldset></div>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{FEE_FIELDS.map(([key, label, oftenVaries]) => <label key={key} className="text-sm font-medium text-black">{label} (S$)<input inputMode="decimal" value={draft.fees[key]} onChange={(event) => setDraft({ ...draft, fees: { ...draft.fees, [key]: event.target.value } })} className="mt-1 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 outline-none focus:border-blue-400 focus:bg-white"/><span className="mt-1 block text-xs font-normal text-black">{oftenVaries ? "Often differs per case — this only pre-fills the field." : "Leave blank to leave it empty on the contract."}</span></label>)}</div>
        <label className="mt-5 block text-sm font-medium text-black">Note<input value={draft.note} onChange={(event) => setDraft({ ...draft, note: event.target.value })} placeholder="e.g. Excludes insurance and placement loan" className="mt-1 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 outline-none focus:border-blue-400 focus:bg-white"/></label><label className="mt-4 block text-sm font-medium text-black">Additional Comments<textarea value={draft.comments} onChange={(event) => setDraft({ ...draft, comments: event.target.value })} placeholder="Anything else that should appear with this price plan on a quotation." rows={3} className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 outline-none focus:border-blue-400 focus:bg-white"/></label>
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}<p className="mt-2 text-xs text-black">{feeSummary} fee{feeSummary === 1 ? "" : "s"} entered.</p><div className="mt-5 flex gap-2"><button disabled={saving} onClick={save} className="rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{saving ? "Saving…" : "Save Price Plan"}</button><button disabled={saving} onClick={() => setDraft(null)} className="rounded-md bg-slate-100 px-4 py-2.5 text-sm font-medium text-black hover:bg-slate-200">Cancel</button></div>
      </section>}
      {error && !draft && <p role="alert" className="text-sm text-red-600">{error}</p>}<p className="flex items-center gap-2 pb-4 text-xs text-black"><CircleDollarSign size={14}/>Price plans sync across devices for this agency account.</p>
    </div>
  </div>;
}
