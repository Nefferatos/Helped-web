import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Building2, CheckCircle2, CircleAlert, History, RefreshCw } from "lucide-react";
import { getAgencyAdminAuthHeaders, getStoredAgencyAdmin } from "@/lib/agencyAdminAuth";
import { readSafeJson } from "@/lib/safeJson";
import { normalizeAgencyDisplayName } from "@/lib/agencyDisplayName";
import AgencyOperationsCenterPage from "@/pages/AgencyOperationsCenterPage";
import RecruiterCalendar from "@/components/RecruiterCalendar";
import WebsiteAiSimulator from "@/components/ai/WebsiteAiSimulator";
import "./home-dashboard.css";

type ActivityData = { maids: Array<{ createdAt?: string; isPublic?: boolean }>; applicants: Array<{ appliedAt?: string; createdAt?: string }>; enquiries: Array<{ createdAt?: string }>; contracts: Array<{ createdAt?: string }> };
type ChartMonth = { key: string; month: string; "Public Maids": number; "Hidden Maids": number; Applicants: number; Enquiries: number; Contracts: number };
type PortalAction = { id: string; actor: string; created_at: string; status: "completed" | "failed"; payload: { actionLabel?: string } };
const ActivityChart = lazy(() => import("@/components/ActivityChart"));

// Built per request so a rotated/renewed admin token is always sent. A
// module-level snapshot of the headers would go stale after re-login.
const apiRequestInit = (): RequestInit => ({
  headers: { ...getAgencyAdminAuthHeaders() },
  cache: "no-store",
});

const monthKey = (date?: string) => {
  if (!date) return "";
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "" : `${parsed.getFullYear()}-${parsed.getMonth()}`;
};

const HomePage = () => {
  const [data, setData] = useState<ActivityData>({ maids: [], applicants: [], enquiries: [], contracts: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [chartFailed, setChartFailed] = useState(false);
  const [syncedAt, setSyncedAt] = useState<Date | null>(null);
  const [portalActions, setPortalActions] = useState<PortalAction[]>([]);
  const [portalActionsUnavailable, setPortalActionsUnavailable] = useState(false);
  const [portalActionsRefreshing, setPortalActionsRefreshing] = useState(false);
  const [activityRequested, setActivityRequested] = useState(false);
  const activitySectionRef = useRef<HTMLElement>(null);
  const activityRequestInFlight = useRef(false);
  const admin = getStoredAgencyAdmin();

  const refresh = useCallback(async (quiet = false) => {
    if (activityRequestInFlight.current) return;
    activityRequestInFlight.current = true;
    if (quiet) setRefreshing(true); else setLoading(true);
    try {
      const response = await fetch("/api/dashboard/activity", apiRequestInit());
      const payload = await readSafeJson<ActivityData & { error?: string }>(response);
      if (!response.ok) throw new Error(payload.error || "Could not load dashboard activity");
      setData({ maids: payload.maids || [], applicants: payload.applicants || [], enquiries: payload.enquiries || [], contracts: payload.contracts || [] });
      setErrors([]);
      setChartFailed(false);
    } catch (error) {
      setData({ maids: [], applicants: [], enquiries: [], contracts: [] });
      setErrors([error instanceof Error ? error.message : "Dashboard activity is unavailable"]);
      setChartFailed(true);
    }
    setSyncedAt(new Date());
    setLoading(false);
    setRefreshing(false);
    activityRequestInFlight.current = false;
  }, []);

  useEffect(() => {
    const section = activitySectionRef.current;
    if (!section) return;
    if (!("IntersectionObserver" in window)) {
      setActivityRequested(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setActivityRequested(true);
        observer.disconnect();
      }
    }, { rootMargin: "400px 0px" });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { if (activityRequested) void refresh(); }, [activityRequested, refresh]);
  const refreshPortalActions = useCallback(async () => {
    setPortalActionsRefreshing(true);
    try {
      const response = await fetch("/api/dashboard/actions", apiRequestInit());
      const payload = await readSafeJson<{ actions?: PortalAction[]; trackingAvailable?: boolean; error?: string }>(response);
      if (!response.ok) throw new Error(payload.error || "Could not load portal actions");
      setPortalActions((payload.actions || []).filter((action) => Boolean(action.payload?.actionLabel)));
      setPortalActionsUnavailable(payload.trackingAvailable === false);
    } catch {
      setPortalActionsUnavailable(true);
    } finally {
      setPortalActionsRefreshing(false);
    }
  }, []);
  useEffect(() => { void refreshPortalActions(); }, [refreshPortalActions]);

  const chartData = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - (5 - index));
      return { key: `${date.getFullYear()}-${date.getMonth()}`, month: date.toLocaleDateString([], { month: "short" }), "Public Maids": 0, "Hidden Maids": 0, Applicants: 0, Enquiries: 0, Contracts: 0 } as ChartMonth;
    });
    data.maids.forEach((maid) => {
      const point = months.find((month) => month.key === monthKey(maid.createdAt));
      if (point) point[maid.isPublic ? "Public Maids" : "Hidden Maids"] += 1;
    });
    const groups = [["applicants", "Applicants"], ["enquiries", "Enquiries"], ["contracts", "Contracts"]] as const;
    groups.forEach(([field, label]) => {
      const records: Array<{ createdAt?: string; appliedAt?: string }> = data[field];
      records.forEach((item) => {
        const point = months.find((month) => month.key === monthKey(item.appliedAt ?? item.createdAt));
        if (point) point[label] += 1;
      });
    });
    return months;
  }, [data]);

  const hasChartData = chartData.some((month) => month["Public Maids"] + month["Hidden Maids"] + month.Applicants + month.Enquiries + month.Contracts > 0);
  // The trend lines differ by stroke pattern, not colour alone, so
  // colour-blind users can still tell them apart.
  const series: Array<[string, string, string]> = [["Public Maids", "#0F766E", ""], ["Hidden Maids", "#14B8A6", "5 3"], ["Contracts", "#0891B2", "6 4"], ["Enquiries", "#2563EB", "2 3"], ["Applicants", "#4F46E5", "8 4 2 4"]];
  const fillId: Record<string, string> = { "Public Maids": "public-maids", "Hidden Maids": "hidden-maids", Contracts: "contracts", Enquiries: "enquiries", Applicants: "applicants" };
  // Screen-reader description for the chart (a colour-only graphic otherwise).
  const chartSummary = series
    .map(([label]) => {
      const key = label as "Public Maids" | "Hidden Maids" | "Contracts" | "Enquiries" | "Applicants";
      return `${label} ${chartData.reduce((sum, month) => sum + month[key], 0)}`;
    })
    .join(", ");
  const updatedAtLabel = syncedAt ? syncedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "when data loads";
  const agencyDisplayName = normalizeAgencyDisplayName(admin?.agencyName) || "At The Agency";
  return <main className="admin-dashboard">
    <header className="dash-head">
      <div className="dash-head-copy">
        <p className="dash-kicker"><Building2 size={15}/> Agency overview</p>
        <h1>Good day, {agencyDisplayName}</h1>
        <p>Your agency at a glance. Updated {updatedAtLabel}.</p>
      </div>
      <div className="dash-hero-art" aria-hidden="true">
        <svg viewBox="0 0 360 150" role="presentation">
          <path d="M8 136c63-61 103-59 149-31 37 23 67 16 101-19 28-29 61-39 102-33" fill="none" stroke="white" strokeOpacity=".35" strokeWidth="2" />
          <text x="180" y="83" textAnchor="middle" fill="white" fontFamily="Georgia, serif" fontSize="48" fontWeight="700" letterSpacing="5">RINZIN</text>
          <path d="M91 99h178" stroke="white" strokeOpacity=".6" strokeWidth="2" strokeLinecap="round" />
          <text x="180" y="122" textAnchor="middle" fill="white" fillOpacity=".9" fontFamily="Arial, sans-serif" fontSize="13" fontWeight="600" letterSpacing="4">AT THE AGENCY</text>
        </svg>
      </div>
      <button className="dash-refresh" onClick={() => { setActivityRequested(true); void refresh(true); }} disabled={refreshing}><RefreshCw size={15} className={refreshing ? "animate-spin" : ""}/>{refreshing ? "Refreshing" : "Refresh data"}</button>
    </header>
    {errors.length > 0 && <div className="dash-error" role="alert">Some figures could not be loaded. {Array.from(new Set(errors)).join(" · ")}</div>}
    <section className="dash-full-operations dash-panel" aria-label="Operations Center">
      <AgencyOperationsCenterPage embedded />
    </section>
    <WebsiteAiSimulator />
    <section className="dash-panel" aria-label="Recruiter calendar">
      <RecruiterCalendar />
    </section>
    <section className="dash-portal-actions" aria-labelledby="dash-portal-actions-title">
      <div className="dash-portal-actions-head"><div><p className="dash-kicker"><History size={14}/> Staff activity</p><h2 id="dash-portal-actions-title">Recent portal actions</h2><p>See what staff changed in applicant, maid, enquiry, and placement records.</p></div><button type="button" className="dash-automation-refresh" onClick={() => void refreshPortalActions()} disabled={portalActionsRefreshing}><RefreshCw size={15} className={portalActionsRefreshing ? "animate-spin" : ""}/>{portalActionsRefreshing ? "Refreshing" : "Refresh actions"}</button></div>
      {portalActionsUnavailable ? <p className="dash-automation-empty" role="alert">Portal action history is currently unavailable. Refresh to try again.</p> : portalActions.length === 0 ? <p className="dash-automation-empty">No staff actions are recorded yet. Adding or updating a maid, reviewing applicants, and managing enquiries will appear here.</p> : <ol className="dash-portal-actions-list">{portalActions.map((action) => <li key={action.id}><span className={`dash-action-result ${action.status === "completed" ? "is-complete" : "is-failed"}`}>{action.status === "completed" ? <CheckCircle2 size={14}/> : <CircleAlert size={14}/>} {action.status === "completed" ? "Completed" : "Failed"}</span><span className="dash-action-description"><strong>{action.payload.actionLabel}</strong><span>By {action.actor.replace(/^user:/, "") || "agency staff"}</span></span><time dateTime={action.created_at}>{new Date(action.created_at).toLocaleString()}</time></li>)}</ol>}
    </section>
    <section className="dash-content">
      <article ref={activitySectionRef} className="dash-panel dash-activity-panel"><div className="dash-panel-head"><div><h2>Agency activity</h2><p className="dash-panel-sub">Public and hidden maid profiles, plus other records added over the last six months</p></div><div className="dash-legend">{series.map(([label,color])=><span key={label}><i className="dash-dot" style={{background:color}}/>{label}</span>)}</div></div>{!activityRequested || loading ? <div className="dash-chart" aria-busy="true"/> : !hasChartData ? <div className="dash-empty">{chartFailed ? "Activity data could not be loaded. Use Refresh data to try again." : "No records added in the last six months yet. New maids, contracts, enquiries and applicants will show up here."}</div> : <Suspense fallback={<div className="dash-chart" aria-busy="true"/>}><ActivityChart chartData={chartData} series={series} fillId={fillId} chartSummary={chartSummary}/></Suspense>}</article>
    </section>
  </main>;
};

export default HomePage;
