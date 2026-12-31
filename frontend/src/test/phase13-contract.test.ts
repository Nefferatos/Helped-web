// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import worker from "../../../functions/api/[[...path]]";

const env = {
  STORAGE_BACKEND: "supabase",
  SUPABASE_URL: "https://supabase.test",
  SUPABASE_SERVICE_ROLE_KEY: "fixture",
  SUPABASE_PRIVATE_STORAGE_BUCKET: "private",
  SUPABASE_USE_NORMALIZED: "true",
  MAKE_PDF_AUTOFILL_WEBHOOK_URL: "https://make.test/hook",
  MAKE_PDF_AUTOFILL_WEBHOOK_TOKEN: "fixture-secret",
} as unknown as Parameters<typeof worker.fetch>[1];
const token = "fixture-phase13";
const createdAt = new Date().toISOString();
const admin = { id: 9, agencyId: 1, role: "admin", username: "staff", email: "staff@example.test",
  agencyName: "Test Agency", emailVerified: true, createdAt };

function services(handle: (url: URL, body: string) => Response) {
  vi.stubGlobal("fetch", async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/helped_agency_admin_sessions"))
      return Response.json([{payload: { token, admin, createdAt }}]);
    return handle(url, String(init?.body));
  });
}
function call(path: string, body?: object, authenticated = true) {
  return worker.fetch(new Request("https://helped.test/api/" + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", ...(authenticated ? { Authorization: "Bearer " + token } : {}) },
    body: body && JSON.stringify(body),
  }), env, { waitUntil: vi.fn(), passThroughOnException: vi.fn() } as unknown as Parameters<typeof worker.fetch>[2]);
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const marker = "FICTIONAL-PRIVATE-MARKER";
const payload = { messages: [{role:"user", content:marker}], makeOnly:true };

it("rejects anonymous and oversized extractions before calling Make", async () => {
  const hook = vi.fn();
  services(url => {
    if (url.host === "make.test") hook();
    return Response.json([]);
  });
  expect((await call("pdf-autofill", payload, false)).status).toBe(401);
  expect((await call("pdf-autofill", {...payload, fileDataBase64:"x".repeat(4000001)})).status).toBe(413);
  expect(hook).not.toHaveBeenCalled();
});

it("keeps provider failures private and permits a fresh extraction after timeout", async () => {
  const logs = (["log","warn","error"] as const).map(k => vi.spyOn(console,k).mockImplementation(() => {}));
  const requests: unknown[] = [];
  services((url, body) => {
    if (url.host !== "make.test") return Response.json([]);
    requests.push(JSON.parse(body));
    switch (requests.length) {
      case 1: return Response.json({error:marker}, {status:401});
      case 2: return new Response(marker);
      case 3: throw new DOMException(marker, "TimeoutError");
      default: return Response.json({content:"{}",finish_reason:"stop"});
    }
  });
  for (let i=0;i<3;i++) {
    const failure = await call("pdf-autofill",payload);
    expect(failure.status).toBe(502);
    expect(await failure.text()).not.toContain(marker);
  }
  const response = await call("pdf-autofill",payload);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(await response.json()).toMatchObject({content:"{}"});
  expect(requests[3]).toMatchObject({scenario:"pdf_autofill",authToken:"fixture-secret",userPrompt:marker});
  expect(JSON.stringify(logs.map(l => l.mock.calls))).not.toMatch(/FICTIONAL-PRIVATE-MARKER|fixture-secret/);
});

it("signs only placement objects within the requesting agency", async () => {
  const id = crypto.randomUUID();
  const route = "operations-board/placements/" + id + "/documents/" + crypto.randomUUID() + "/url";
  const signed: string[] = [];
  let ref = "";
  services((url,body) => {
    if (url.pathname.endsWith("/placements")) return Response.json([{id,agency_id:1}]);
    if (url.pathname.endsWith("/document_metadata")) return Response.json([{storage_ref:"storage://private/"+ref}]);
    if (url.pathname.includes("/object/sign/")) {
      signed.push(body);
      return Response.json({signedURL:"/fixture"});
    }
    return Response.json([]);
  });
  for (ref of ["placement-documents/agency-2/file.pdf","maid-sources/agency-1/file.pdf","placement-documents/agency-1/../file.pdf"]) {
    expect((await call(route)).status).toBe(409);
  }
  ref = "placement-documents/agency-1/file.pdf";
  const response = await call(route);
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(signed.map(s => JSON.parse(s))).toEqual([{expiresIn:900}]);
});
