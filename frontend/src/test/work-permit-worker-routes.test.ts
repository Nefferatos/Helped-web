import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../../../functions/api/[[...path]]";

afterEach(() => vi.unstubAllGlobals());

const adminSession = {
  id: 9, agencyId: 42, role: "admin", username: "fictional-staff", email: "staff@example.test",
  agencyName: "Fictional Sample Agency", emailVerified: true,
  createdAt: "2026-12-24T00:00:00.000Z",
};
const env = {
  SUPABASE_URL: "https://supabase.test", SUPABASE_SERVICE_ROLE_KEY: "test-only-placeholder",
  SUPABASE_APP_DATA_TABLE: "app_data", SUPABASE_APP_DATA_ID: "default",
  APP_DATA: { get: vi.fn(async () => null), put: vi.fn(async () => undefined) },
} as never;
const ctx = { waitUntil: vi.fn(), passThroughOnException: vi.fn() } as never;

describe("Work Permit Worker access", () => {
  it.each([[null,401],[42,404],[1,200]])("checks access to review pages for agency %s", async (agencyId,status) => {
    const admin = { ...adminSession, agencyId };
    const session = { token: "review-test-" + agencyId, admin, createdAt: new Date().toISOString() };
    vi.stubGlobal("fetch",vi.fn(async () => Response.json([{data:{agencyAdminSession:session}}])));
    const assets = { fetch: vi.fn(async () => new Response("fixture",{headers:{"content-type":"image/jpeg"}})) };
    const request = new Request("https://helped.test/api/fdw-review/2-1.jpg", {
      headers: agencyId ? { Authorization: "Bearer " + session.token } : {},
    });
    const response = await worker.fetch(request, Object.assign({},env,{ASSETS:assets}) as never, ctx);
    expect(response.status).toBe(status);
    expect(assets.fetch).toHaveBeenCalledTimes(status === 200 ? 1 : 0);
  });
  it("requires agency admin authentication", async () => {
    const response = await worker.fetch(new Request("https://helped.test/api/work-permit-applications"), env, ctx);
    expect(response.status).toBe(401);
  });

  it("scopes an application lookup to the authenticated agency", async () => {
    const requestedUrls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async input => {
      const url = String(input); requestedUrls.push(url);
      if (url.includes("/rest/v1/app_data")) return new Response(JSON.stringify([{ data: { agencyAdminSession: { token: "staff-token", admin: adminSession, createdAt: "2026-12-24T00:00:00.000Z" } } }]), { status: 200, headers: { "content-type": "application/json" } });
      if (url.includes("/rest/v1/work_permit_applications")) return new Response("[]", { status: 200, headers: { "content-type": "application/json" } });
      throw new Error(`Unexpected test request: ${url}`);
    }));
    const response = await worker.fetch(new Request("https://helped.test/api/work-permit-applications/00000000-0000-0000-0000-000000000001", { headers: { Authorization: "Bearer staff-token" } }), env, ctx);
    expect(response.status).toBe(404);
    expect(requestedUrls.some(url => url.includes("agency_id=eq.42"))).toBe(true);
  });
});
