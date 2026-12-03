const allowedMakeHosts = new Set([
  "eu1.make.com",
  "eu2.make.com",
  "us1.make.com",
  "us2.make.com",
  "eu1.make.celonis.com",
  "us1.make.celonis.com",
]);

type MakeApiConfig = {
  apiBaseUrl?: string;
  teamId?: string;
  token?: string;
};

type MakeScenarioRecord = {
  id: number;
  name: string;
  isActive: boolean;
  isPaused: boolean;
  isInvalid: boolean;
  unresolvedIncompleteExecutions: number;
  reportedExecutions: number | null;
  reportedErrors: number | null;
  lastEditedAt: string | null;
};

const numericValue = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === "object" && !Array.isArray(value));

const checkedAt = () => new Date().toISOString();

export const getMakeAutomationDiagnostics = async (
  config: MakeApiConfig,
  scenarioIds: number[],
  fetcher: typeof fetch = fetch,
) => {
  if (!config.apiBaseUrl?.trim() || !config.teamId?.trim() || !config.token?.trim()) {
    return {
      state: "not_configured" as const,
      checkedAt: checkedAt(),
      reason: "Configure the read-only Make API base URL, team ID, and token to check live scenario health.",
      scenarios: [] as MakeScenarioRecord[],
      recentFailedRuns: [] as Array<Record<string, unknown>>,
    };
  }

  const teamId = Number(config.teamId.trim());
  if (!Number.isSafeInteger(teamId) || teamId <= 0) {
    return {
      state: "unavailable" as const,
      checkedAt: checkedAt(),
      reason: "The Make API team ID is invalid.",
      scenarios: [] as MakeScenarioRecord[],
      recentFailedRuns: [] as Array<Record<string, unknown>>,
    };
  }

  let baseUrl: URL;
  try {
    baseUrl = new URL(config.apiBaseUrl.trim());
  } catch {
    return {
      state: "unavailable" as const,
      checkedAt: checkedAt(),
      reason: "The Make API base URL is invalid.",
      scenarios: [] as MakeScenarioRecord[],
      recentFailedRuns: [] as Array<Record<string, unknown>>,
    };
  }

  if (
    baseUrl.protocol !== "https:"
    || !allowedMakeHosts.has(baseUrl.hostname)
    || baseUrl.port
    || baseUrl.pathname.replace(/\/+$/, "") !== "/api/v2"
    || baseUrl.username
    || baseUrl.password
    || baseUrl.search
    || baseUrl.hash
  ) {
    return {
      state: "unavailable" as const,
      checkedAt: checkedAt(),
      reason: "The Make API base URL must use an approved Make region host and the /api/v2 path.",
      scenarios: [] as MakeScenarioRecord[],
      recentFailedRuns: [] as Array<Record<string, unknown>>,
    };
  }

  const trackedScenarioIds = [...new Set(scenarioIds.filter((id) => Number.isSafeInteger(id) && id > 0))].slice(0, 30);
  if (trackedScenarioIds.length === 0) {
    return {
      state: "available" as const,
      checkedAt: checkedAt(),
      reason: "No tracked Make scenario IDs are registered for live health checks.",
      scenarios: [] as MakeScenarioRecord[],
      recentFailedRuns: [] as Array<Record<string, unknown>>,
    };
  }

  const headers = {
    Authorization: `Token ${config.token.trim()}`,
    Accept: "application/json",
  };
  const scenariosUrl = new URL(`${baseUrl.origin}${baseUrl.pathname.replace(/\/+$/, "")}/scenarios`);
  scenariosUrl.searchParams.set("teamId", String(teamId));
  scenariosUrl.searchParams.set("pg[limit]", "100");
  for (const id of trackedScenarioIds) scenariosUrl.searchParams.append("id[]", String(id));
  for (const column of ["id", "name", "isActive", "isPaused", "isinvalid", "dlqCount", "executions", "errors", "lastEdit"]) {
    scenariosUrl.searchParams.append("cols[]", column);
  }

  let scenarioRows: Array<Record<string, unknown>>;
  try {
    const response = await fetcher(scenariosUrl, {
      headers,
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) {
      return {
        state: "unavailable" as const,
        checkedAt: checkedAt(),
        reason: `The Make API returned HTTP ${response.status}. Check the read-only token permissions, region, and team ID.`,
        scenarios: [] as MakeScenarioRecord[],
        recentFailedRuns: [] as Array<Record<string, unknown>>,
      };
    }
    const body: unknown = await response.json();
    const rows = isRecord(body) && Array.isArray(body.scenarios) ? body.scenarios : null;
    if (!rows) throw new Error("Make API returned an invalid scenario list");
    scenarioRows = rows.filter(isRecord);
  } catch (error) {
    console.warn("Command Center Make scenario health check failed", error instanceof Error ? error.name : "unknown error");
    return {
      state: "unavailable" as const,
      checkedAt: checkedAt(),
      reason: "The Make API health check failed or timed out.",
      scenarios: [] as MakeScenarioRecord[],
      recentFailedRuns: [] as Array<Record<string, unknown>>,
    };
  }

  const scenarios = scenarioRows.flatMap((row): MakeScenarioRecord[] => {
    const id = numericValue(row.id);
    if (!id || !trackedScenarioIds.includes(id)) return [];
    return [{
      id,
      name: typeof row.name === "string" ? row.name.slice(0, 120) : `Scenario ${id}`,
      isActive: row.isActive === true,
      isPaused: row.isPaused === true,
      isInvalid: row.isinvalid === true,
      unresolvedIncompleteExecutions: numericValue(row.dlqCount) ?? 0,
      reportedExecutions: numericValue(row.executions),
      reportedErrors: numericValue(row.errors),
      lastEditedAt: typeof row.lastEdit === "string" ? row.lastEdit.slice(0, 80) : null,
    }];
  });

  const scenariosWithReportedErrors = scenarios
    .filter((scenario) => (scenario.reportedErrors ?? 0) > 0 || scenario.unresolvedIncompleteExecutions > 0)
    .slice(0, 8);
  const from = String(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const logResults = await Promise.allSettled(scenariosWithReportedErrors.map(async (scenario) => {
    const url = new URL(`${baseUrl.origin}${baseUrl.pathname.replace(/\/+$/, "")}/scenarios/${scenario.id}/logs`);
    url.searchParams.set("from", from);
    url.searchParams.set("status", "3");
    url.searchParams.set("pg[limit]", "3");
    const response = await fetcher(url, { headers, signal: AbortSignal.timeout(8_000) });
    if (!response.ok) throw new Error(`Scenario log request returned HTTP ${response.status}`);
    const body: unknown = await response.json();
    const rows = isRecord(body) && Array.isArray(body.scenarioLogs) ? body.scenarioLogs : [];
    return rows.filter(isRecord).flatMap((row) => {
      const occurredAt = typeof row.timestamp === "string" ? row.timestamp.slice(0, 80) : "";
      if (!occurredAt || row.status !== 3) return [];
      return [{
        scenarioId: scenario.id,
        scenarioName: scenario.name,
        status: "error",
        occurredAt,
        durationMs: numericValue(row.duration),
        operations: numericValue(row.operations),
      }];
    });
  }));
  const recentFailedRuns = logResults.flatMap((result) =>
    result.status === "fulfilled" ? result.value : [],
  ).slice(0, 24);
  const failedScenarioLogQueries = logResults.filter((result) => result.status === "rejected").length;

  return {
    state: "available" as const,
    checkedAt: checkedAt(),
    scope: "Read-only health metadata for the website's registered scenario IDs in the configured Make team. No webhook payloads, connections, credentials, or execution data bundles are read.",
    reportedMetricsNote: "Make's executions/errors totals are returned as reported by Make and are not assumed to be a seven-day count. recentFailedRuns are filtered to the last seven days.",
    summary: {
      tracked: trackedScenarioIds.length,
      returned: scenarios.length,
      active: scenarios.filter((scenario) => scenario.isActive && !scenario.isPaused && !scenario.isInvalid).length,
      paused: scenarios.filter((scenario) => scenario.isPaused).length,
      invalid: scenarios.filter((scenario) => scenario.isInvalid).length,
      unresolvedIncompleteExecutions: scenarios.reduce((total, scenario) => total + scenario.unresolvedIncompleteExecutions, 0),
      recentFailedRuns: recentFailedRuns.length,
    },
    scenarios,
    recentFailedRuns,
    failedScenarioLogQueries,
  };
};
