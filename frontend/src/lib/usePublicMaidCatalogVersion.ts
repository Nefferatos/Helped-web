import { useEffect, useState } from "react";

type VersionResponse = { version?: string | null };

/**
 * Detects public catalog changes without reloading the page. The version API
 * reads only app_data.updated_at, so polling stays much lighter than fetching
 * the maid catalog repeatedly.
 */
export function usePublicMaidCatalogVersion() {
  const [ready, setReady] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    let version: string | null = null;
    let checking = false;

    const checkVersion = async () => {
      if (!active || checking || document.visibilityState === "hidden") return;
      checking = true;
      try {
        const response = await fetch("/api/maids/public-version", {
          cache: "no-store",
          signal: AbortSignal.timeout(8_000),
        });
        if (!response.ok) return;
        const payload = (await response.json()) as VersionResponse;
        const nextVersion = payload.version ?? null;
        if (!nextVersion) return;
        if (version && version !== nextVersion) setRevision((current) => current + 1);
        version = nextVersion;
      } catch {
        // Catalog rendering still works when version checks are unavailable.
      } finally {
        checking = false;
        if (active) setReady(true);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void checkVersion();
    };
    // This endpoint is only a freshness hint; checking every few seconds adds
    // avoidable database traffic during periods of Supabase latency.
    const timer = window.setInterval(() => void checkVersion(), 30_000);
    document.addEventListener("visibilitychange", onVisibilityChange);
    void checkVersion();

    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return { ready, revision };
}
