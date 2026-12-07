import { useEffect, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import {
  clearSupabaseSessionStorage,
  hasActiveClientSession,
  isClientLogoutPending,
  syncClientProfileFromSession,
} from "@/lib/supabaseAuth";
import { buildEmployerLoginPath } from "@/lib/clientNavigation";
import { getClientToken } from "@/lib/clientAuth";

const ProtectedClientRoute = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const [status, setStatus] = useState<"checking" | "allowed" | "denied">("checking");

  useEffect(() => {
    let cancelled = false;

    // In-app employer navigation already has a session token in memory. Let
    // the next protected page render immediately, and refresh the profile in
    // the background instead of blocking the whole screen on another session
    // and /me round trip.
    if (getClientToken() && !isClientLogoutPending()) {
      setStatus("allowed");
      void syncClientProfileFromSession();
      return () => { cancelled = true; };
    }

    const validate = async () => {
      try {
        if (isClientLogoutPending()) {
          throw new Error("Logout in progress");
        }

        const isAuthenticated = await hasActiveClientSession();
        if (!isAuthenticated) {
          throw new Error("No active Supabase session");
        }

        if (!cancelled) setStatus("allowed");
        void syncClientProfileFromSession();
      } catch {
        clearSupabaseSessionStorage();
        if (!cancelled) setStatus("denied");
      }
    };

    void validate();
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "checking") {
    return (
      <div className="min-h-screen bg-slate-100" aria-busy="true" aria-label="Employer portal">
        <div className="h-16 border-b border-slate-200 bg-white">
          <div className="mx-auto flex h-full max-w-7xl animate-pulse items-center justify-between px-4 sm:px-6">
            <div className="h-8 w-40 rounded-lg bg-slate-200" />
            <div className="hidden items-center gap-3 sm:flex"><div className="h-7 w-20 rounded bg-slate-100" /><div className="h-7 w-24 rounded bg-slate-100" /><div className="h-9 w-9 rounded-full bg-slate-200" /></div>
          </div>
        </div>
        <div className="mx-auto max-w-7xl animate-pulse space-y-5 px-4 py-6 sm:px-6">
          <div className="h-8 w-56 rounded bg-slate-200" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-36 rounded-2xl border border-slate-200 bg-white p-4"><div className="h-full rounded-xl bg-slate-100" /></div>)}
          </div>
        </div>
      </div>
    );
  }

  if (status === "denied") {
    // Preserve the exact URL the user was trying to reach (path + filters) so
    // that after they sign in they land back on it, instead of dumping them on
    // the home page and losing their intended destination.
    const returnTo = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={buildEmployerLoginPath(returnTo)} replace />;
  }

  return <>{children}</>;
};

export default ProtectedClientRoute;

