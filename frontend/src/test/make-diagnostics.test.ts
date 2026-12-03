import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getMakeAutomationDiagnostics } from "../../../functions/api/services/ai/makeDiagnostics";

beforeEach(() => {
  vi.stubGlobal("AbortSignal", { timeout: () => undefined });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getMakeAutomationDiagnostics", () => {
  it("rejects unapproved API hosts without making a request", async () => {
    const fetcher = vi.fn();
    const result = await getMakeAutomationDiagnostics({
      apiBaseUrl: "https://example.com/api/v2",
      teamId: "123",
      token: "secret-marker",
    }, [123], fetcher);

    expect(result.state).toBe("unavailable");
    expect(fetcher).not.toHaveBeenCalled();
    expect(JSON.stringify(result)).not.toContain("secret-marker");
  });

  it("returns only tracked scenario and failed-run metadata", async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/scenarios")) {
        return new Response(JSON.stringify({
          scenarios: [
            { id: 123, name: "Tracked scenario", isActive: true, isPaused: false, isinvalid: false, dlqCount: 0, executions: 30, errors: 1 },
            { id: 456, name: "Second scenario", isActive: false, isPaused: true, isinvalid: false, dlqCount: 0, executions: 5, errors: 0 },
            { id: 999, name: "Untracked scenario", isActive: true, isPaused: false, isinvalid: false, dlqCount: 0, executions: 1, errors: 0 },
          ],
        }), { status: 200 });
      }

      return new Response(JSON.stringify({
        scenarioLogs: [
          { timestamp: "2026-02-01T10:00:00Z", status: 3, duration: 1200, operations: 2, payload: "private-payload-marker", error: "private-error-marker" },
          { timestamp: "2026-02-01T11:00:00Z", status: 1, duration: 100, operations: 1 },
          { status: 3, payload: "invalid-row-marker" },
        ],
      }), { status: 200 });
    });

    const result = await getMakeAutomationDiagnostics({
      apiBaseUrl: "https://eu1.make.com/api/v2",
      teamId: "123",
      token: "private-token-marker",
    }, [123, 123, 456, 0], fetcher);
    const serialized = JSON.stringify(result);

    expect(result.state).toBe("available");
    expect(result.summary).toMatchObject({ tracked: 2, returned: 2, active: 1, paused: 1, recentFailedRuns: 1 });
    expect(result.scenarios.map((scenario) => scenario.id)).toEqual([123, 456]);
    expect(result.recentFailedRuns).toEqual([{
      scenarioId: 123,
      scenarioName: "Tracked scenario",
      status: "error",
      occurredAt: "2026-02-01T10:00:00Z",
      durationMs: 1200,
      operations: 2,
    }]);
    expect(serialized).not.toContain("private-token-marker");
    expect(serialized).not.toContain("private-payload-marker");
    expect(serialized).not.toContain("private-error-marker");
    expect(serialized).not.toContain("invalid-row-marker");
    expect(serialized).not.toContain("Untracked scenario");
  });
});
