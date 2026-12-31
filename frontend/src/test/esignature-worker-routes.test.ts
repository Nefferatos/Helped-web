import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../../../functions/api/[[...path]]";

type MockFetch = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

if (!AbortSignal.timeout) {
  Object.defineProperty(AbortSignal, "timeout", {
    configurable: true,
    value: (milliseconds: number) => {
      const controller = new AbortController();
      setTimeout(() => controller.abort(), milliseconds);
      return controller.signal;
    },
  });
}

const executionContext = {
  waitUntil: vi.fn(),
  passThroughOnException: vi.fn(),
} as unknown as Parameters<typeof worker.fetch>[2];

const authSession = {
  token: "staff-token",
  admin: {
    id: 9,
    agencyId: 1,
    role: "admin",
    username: "staff",
    email: "staff@example.com",
    agencyName: "Dummy Agency",
    emailVerified: true,
    createdAt: "2026-12-23T00:00:00Z",
  },
  createdAt: "2026-12-23T00:00:00Z",
};

const createEnv = (legalReviewApproved = false, testPhone = "") =>
  ({
    ASSETS: { fetch: vi.fn() },
    APP_DATA: {
      get: vi.fn(async (key: string) => testPhone && key === "esign-test-recipients:1" ? testPhone : JSON.stringify({ __v: 2 })),
      put: vi.fn(async () => undefined),
      delete: vi.fn(async () => undefined),
      list: vi.fn(async () => ({ keys: [], list_complete: true })),
    },
    STORAGE_BACKEND: "kv",
    SUPABASE_URL: "https://supabase.test",
    SUPABASE_SERVICE_ROLE_KEY: "dummy-service-role-key",
    SUPABASE_APP_DATA_TABLE: "app_data",
    SUPABASE_APP_DATA_ID: "default",
    SUPABASE_USE_NORMALIZED: "false",
    ESIGN_LEGAL_REVIEW_APPROVED: legalReviewApproved ? "true" : "false",
  }) as unknown as Parameters<typeof worker.fetch>[1];

const request = (
  path: string,
  init: RequestInit = {},
) =>
  new Request(`https://helped.test${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

const fetchWorker = (
  path: string,
  init: RequestInit = {},
  env = createEnv(),
) => worker.fetch(request(path, init), env, executionContext);

const authHeaders = {
  Authorization: "Bearer staff-token",
};

const jsonResponse = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const authMockFetch: MockFetch = async (input) => {
  const url = String(input);
  if (url.includes("/rest/v1/app_data")) {
    return jsonResponse([{ data: { agencyAdminSession: authSession } }]);
  }
  throw new Error(`Unexpected auth fetch: ${url}`);
};

const clientAppDataResponse = () =>
  jsonResponse([
    {
      data: {
        clients: [
          {
            id: 3,
            name: "Dummy Employer",
            email: "employer@example.com",
            password: "",
            createdAt: "2026-12-23T00:00:00Z",
          },
        ],
        clientSessions: [
          {
            token: "client-token",
            clientId: 3,
            createdAt: "2026-12-23T00:00:00Z",
            expiresAt: "2030-01-01T00:00:00Z",
          },
        ],
      },
      updated_at: "2026-12-23T00:00:00Z",
    },
  ]);

const signerRow = (overrides: Record<string, unknown> = {}) => ({
  id: "00000000-0000-0000-0000-000000000003",
  agency_id: 1,
  request_id: "00000000-0000-0000-0000-000000000001",
  document_id: "00000000-0000-0000-0000-000000000002",
  signer_role: "HELPER",
  signer_name: "Dummy Helper",
  signer_email: "helper@example.com",
  auth_method: "EMAIL_OTP",
  identity_provider: "EMAIL_OTP",
  portal_identity_subject: null,
  signing_order: 1,
  required: true,
  status: "SENT",
  token_hash: "a".repeat(64),
  token_expires_at: "2030-01-01T00:00:00Z",
  token_revoked_at: null,
  otp_hash: null,
  otp_expires_at: null,
  otp_attempts: 0,
  code_sent_at: null,
  grant_hash: null,
  grant_expires_at: null,
  viewed_at: null,
  signed_at: null,
  revoked_at: null,
  ...overrides,
});

const requestRow = (overrides: Record<string, unknown> = {}) => ({
  id: "00000000-0000-0000-0000-000000000001",
  agency_id: 1,
  employer_ref_code: "00001",
  contract_ref_code: "00001",
  signing_mode: "PARALLEL",
  status: "SENT",
  legal_review_status: "APPROVED",
  expires_at: "2030-01-01T00:00:00Z",
  created_by: "staff",
  revoked_by: null,
  revoked_at: null,
  completed_at: null,
  created_at: "2026-12-23T00:00:00Z",
  updated_at: "2026-12-23T00:00:00Z",
  ...overrides,
});

const documentRow = (overrides: Record<string, unknown> = {}) => ({
  id: "00000000-0000-0000-0000-000000000002",
  agency_id: 1,
  request_id: "00000000-0000-0000-0000-000000000001",
  source_storage_ref:
    "storage://helped-employer-contracts/contracts/agency-1/dummy.pdf",
  source_name: "dummy.pdf",
  source_mime_type: "application/pdf",
  source_size_bytes: 100,
  source_sha256: "a".repeat(64),
  source_version: 1,
  signing_mode: "PARALLEL",
  status: "PENDING",
  final_storage_ref: null,
  final_sha256: null,
  final_size_bytes: null,
  signed_at: null,
  completed_at: null,
  ...overrides,
});

const signingStateFetch = (
  signerOverrides: Record<string, unknown> = {},
  requestOverrides: Record<string, unknown> = {},
  documentOverrides: Record<string, unknown> = {},
): MockFetch =>
  async (input) => {
    const url = String(input);
    if (url.includes("/rest/v1/signing_request_signers")) {
      return jsonResponse([signerRow(signerOverrides)]);
    }
    if (url.includes("/rest/v1/signing_requests")) {
      return jsonResponse([requestRow(requestOverrides)]);
    }
    if (url.includes("/rest/v1/signing_request_documents")) {
      return jsonResponse([documentRow(documentOverrides)]);
    }
    throw new Error(`Unexpected signing fetch: ${url}`);
  };

const sha256Hex = async (value: string) => {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Worker e-signature routes", () => {
  it("returns 503 when legal review flag is off", async () => {
    vi.stubGlobal("fetch", authMockFetch);
    const response = await fetchWorker(
      "/api/employer-signing-requests",
      {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({}),
      },
      createEnv(false),
    );
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: "E-signature legal review is pending.",
    });
  });

  it("blocks existing public remote signing links while legal review is off", async () => {
    const blocked = [
      ["/api/public/signing/test-token/status", "GET"],
      ["/api/public/signing/test-token/send-code", "POST"],
      ["/api/public/signing/test-token/verify", "POST"],
      ["/api/public/signing/test-token/pdf?grant=test", "GET"],
      ["/api/public/signing/test-token/submit", "POST"],
    ] as const;
    for (const [path, method] of blocked) {
      const response = await fetchWorker(path, { method, body: method === "POST" ? JSON.stringify({}) : undefined }, createEnv(false));
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ error: "E-signature legal review is pending." });
    }
  });

  it("keeps every in-person signing transition server-gated when legal review is off", async () => {
    vi.stubGlobal("fetch", authMockFetch);
    const blocked = [
      ["/api/in-person-signing/sessions", "POST"],
      ["/api/in-person-signing/sessions/test-session/signatures", "POST"],
      ["/api/in-person-signing/sessions/test-session/finalize", "POST"],
    ] as const;
    for (const [path, method] of blocked) {
      const response = await fetchWorker(path, { method, headers: authHeaders, body: JSON.stringify({}) }, createEnv(false));
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ error: "In-person e-signing is unavailable while legal review is pending." });
    }
  });

  it("sends a staff-only WhatsApp test without a signer, private fields or signing token", async () => {
    const phone = "+639000000000";
    const env = createEnv(true, phone);
    env.STORAGE_BACKEND = "supabase";
    env.WASENDER_API_KEY = "test-only";
    const sends: {to:string;text:string}[] = [];
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input).includes("/rest/v1/app_data")) return jsonResponse([{ updated_at:new Date().toISOString(), data: {
        agencyAdminSession: authSession, employers: [{ agencyId:1,refCode:"03149",employer:{name:"Private name"} }]
      } }]);
      if (String(input)==="https://www.wasenderapi.com/api/send-message") {
        sends.push(JSON.parse(String(init?.body)));
        return jsonResponse({success:true,data:{msgId:123}});
      }
      throw Error("Unexpected call");
    });
    const send = (to:string) => fetchWorker("/api/employer-signing-requests/test-whatsapp", {
      method:"POST",headers:authHeaders,body:JSON.stringify({contractRefCode:"03149",phone:to})
    },env);
    expect((await send("+639111111111")).status).toBe(403);
    expect(sends).toHaveLength(0);
    const response=await send(phone);
    expect(response.status).toBe(200);
    expect(sends).toHaveLength(1);
    expect(sends[0].to).toBe(phone);
    expect(sends[0].text).toContain("/agencyadmin/employment-contracts/03149/esign");
    expect(sends[0].text).not.toContain("/esign/");
    expect(sends[0].text).not.toContain("Private name");
  });

  it("blocks remote delivery without configured WhatsApp transport", async () => {
      vi.stubGlobal("fetch", authMockFetch);
      const response = await fetchWorker(
        "/api/employer-signing-requests",
        {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify({
            contractRefCode: "00001",
            signingMode: "PARALLEL",
            documents: [
              {
                fileUrl:
                  "storage://helped-employer-contracts/contracts/agency-1/dummy.pdf",
                signingMode: "PARALLEL",
                signers: [
                  {
                    role: "HELPER",
                    name: "Dummy Helper",
                    email: "helper@example.com",
                    required: true,
                    signingOrder: 1,
                  },
                ],
              },
            ],
          }),
        },
        createEnv(true),
      );
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({
        error:
          "WhatsApp signing delivery is not configured. Set the WASENDER_API_KEY Worker secret before creating a request.",
      });
  });

  it("returns only the mapped helper fields on a helper link",async()=>{
    const state=signingStateFetch();
    vi.stubGlobal("fetch",async(input:RequestInfo|URL)=>String(input).includes("in_person_signing_templates")
      ?jsonResponse([{version:1,fields:[{type:"SIGNATURE",signerRole:"HELPER"},{type:"SIGNATURE",signerRole:"EMPLOYER"}]}]):state(input));
    const response=await fetchWorker("/api/public/signing/abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123/status",{},createEnv(true));
    expect(response.status).toBe(200);
    expect((await response.json() as {mappedFields:unknown[]}).mappedFields).toEqual([{type:"SIGNATURE",signerRole:"HELPER"}]);
  });
  it.each(["send-code","submit"])("rejects helper link access to employer %s",async(action)=>{
    vi.stubGlobal("fetch",signingStateFetch());
    const response=await fetchWorker("/api/public/signing/abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123/employer/"+action,{method:"POST"},createEnv(true));
    expect(response.status).toBe(403);
  });
  it.each([
    ["expired", { token_expires_at: "2020-01-01T00:00:00Z" }],
    ["revoked", { token_revoked_at: "2026-12-23T00:00:00Z" }],
  ])("rejects an %s signing link", async (_label, overrides) => {
    vi.stubGlobal("fetch", signingStateFetch(overrides));
    const response = await fetchWorker(
      "/api/public/signing/abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123/status",
      {},
      createEnv(true),
    );
    expect(response.status).toBe(404);
  });

  it("rejects a wrong OTP", async () => {
    const mockFetch: MockFetch = async (input, init) => {
      const url = String(input);
      if (url.includes("/rest/v1/app_data")) {
        return clientAppDataResponse();
      }
      if (url.includes("/rest/v1/signing_request_signers")) {
        return jsonResponse([
          signerRow({
            signer_role: "EMPLOYER",
            signer_email: "employer@example.com",
            auth_method: "EMAIL_OTP",
          }),
        ]);
      }
      if (url.includes("/rest/v1/signing_requests")) {
        return jsonResponse([requestRow()]);
      }
      if (url.includes("/rest/v1/signing_request_documents")) {
        return jsonResponse([documentRow()]);
      }
      if (url.includes("/rest/v1/rpc/verify_employer_signing_otp")) {
        expect(init?.method).toBe("POST");
        return jsonResponse("invalid");
      }
      throw new Error(`Unexpected OTP fetch: ${url}`);
    };
    vi.stubGlobal("fetch", mockFetch);
    const response = await fetchWorker(
      "/api/public/signing/abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123/employer/verify",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer client-token",
        },
        body: JSON.stringify({ code: "123456" }),
      },
      {
        ...createEnv(true),
        STORAGE_BACKEND: "supabase",
      } as unknown as Parameters<typeof worker.fetch>[1],
    );
    expect(response.status).toBe(400);
  });

  it("rejects reused OTP verification", async () => {
    let verifyCalls = 0;
    const mockFetch: MockFetch = async (input) => {
      const url = String(input);
      if (url.includes("/rest/v1/app_data")) {
        return clientAppDataResponse();
      }
      if (url.includes("/rest/v1/signing_request_signers")) {
        return jsonResponse([
          signerRow({
            signer_role: "EMPLOYER",
            signer_email: "employer@example.com",
            auth_method: "EMAIL_OTP",
          }),
        ]);
      }
      if (url.includes("/rest/v1/signing_requests")) {
        return jsonResponse([requestRow()]);
      }
      if (url.includes("/rest/v1/signing_request_documents")) {
        return jsonResponse([documentRow()]);
      }
      if (url.includes("/rest/v1/rpc/verify_employer_signing_otp")) {
        verifyCalls += 1;
        return jsonResponse(verifyCalls === 1 ? "verified" : "expired");
      }
      throw new Error(`Unexpected OTP fetch: ${url}`);
    };
    vi.stubGlobal("fetch", mockFetch);
    const first = await fetchWorker(
      "/api/public/signing/abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123/employer/verify",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer client-token",
        },
        body: JSON.stringify({ code: "123456" }),
      },
      {
        ...createEnv(true),
        STORAGE_BACKEND: "supabase",
      } as unknown as Parameters<typeof worker.fetch>[1],
    );
    expect(first.status).toBe(200);
    const reused = await fetchWorker(
      "/api/public/signing/abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123/employer/verify",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer client-token",
        },
        body: JSON.stringify({ code: "123456" }),
      },
      {
        ...createEnv(true),
        STORAGE_BACKEND: "supabase",
      } as unknown as Parameters<typeof worker.fetch>[1],
    );
    expect(reused.status).toBe(410);
  });

  it("fails closed for cross-agency request access", async () => {
    const mockFetch: MockFetch = async (input) => {
      const url = String(input);
      if (url.includes("/rest/v1/app_data")) {
        return jsonResponse([{ data: { agencyAdminSession: authSession } }]);
      }
      if (url.includes("/rest/v1/signing_requests")) {
        expect(url).toContain("agency_id=eq.1");
        return jsonResponse([]);
      }
      throw new Error(`Unexpected cross-agency fetch: ${url}`);
    };
    vi.stubGlobal("fetch", mockFetch);
    const response = await fetchWorker(
      "/api/employer-signing-requests/00000000-0000-0000-0000-000000000001",
      { headers: authHeaders },
    );
    expect(response.status).toBe(404);
  });

  it.each([
    ["duplicate", "SIGNATURE_ALREADY_SUBMITTED"],
    ["out-of-order", "SIGNING_ORDER_NOT_CURRENT"],
  ])("rejects %s signature submission", async (_label, rpcError) => {
    const token = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123";
    const tokenHash = await sha256Hex(token);
    const grant = token;
    const grantHash = await sha256Hex(`${tokenHash}:${grant}`);
    const mockFetch: MockFetch = async (input) => {
      const url = String(input);
      if (url.includes("/rest/v1/app_data")) {
        return clientAppDataResponse();
      }
      if (url.includes("/rest/v1/signing_request_signers")) {
        return jsonResponse([
          signerRow({
            signer_role: "EMPLOYER",
            signer_email: "employer@example.com",
            auth_method: "EMAIL_OTP",
            token_hash: tokenHash,
            grant_hash: grantHash,
            grant_expires_at: "2030-01-01T00:00:00Z",
            status: "VIEWED",
          }),
        ]);
      }
      if (url.includes("/rest/v1/signing_requests")) {
        return jsonResponse([requestRow()]);
      }
      if (url.includes("/rest/v1/signing_request_documents")) {
        return jsonResponse([documentRow()]);
      }
      if (url.includes("/rest/v1/rpc/grant_employer_signing_link_access")) return jsonResponse("granted");
      if (url.includes("/rest/v1/rpc/submit_employer_signature")) {
        return jsonResponse({ message: rpcError }, 400);
      }
      throw new Error(`Unexpected submit fetch: ${url}`);
    };
    vi.stubGlobal("fetch", mockFetch);
    const response = await fetchWorker(
      `/api/public/signing/${token}/employer/submit`,
      {
        method: "POST",
        headers: {
          Authorization: "Bearer client-token",
        },
        body: JSON.stringify({
          grant,
          submissionNonce: "a".repeat(64),
          signatureMethod: "TYPED",
          typedSignature: "Dummy Helper",
          consentAccepted: true,
          consentVersion: "esign-consent-v1",
        }),
      },
      {
        ...createEnv(true),
        STORAGE_BACKEND: "supabase",
      } as unknown as Parameters<typeof worker.fetch>[1],
    );
    expect(response.status).toBe(409);
  });

  it("does not finalize when a required helper signature is still missing", async () => {
    const token = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123";
    const tokenHash = await sha256Hex(token);
    const grant = token;
    const grantHash = await sha256Hex(`${tokenHash}:${grant}`);
    let finalizeClaimed = false;
    const mockFetch: MockFetch = async (input) => {
      const url = String(input);
      if (url.includes("/rest/v1/app_data")) {
        return jsonResponse([
          {
            data: {
              clients: [
                {
                  id: 3,
                  name: "Dummy Employer",
                  email: "employer@example.com",
                  password: "",
                  createdAt: "2026-12-23T00:00:00Z",
                },
              ],
              clientSessions: [
                {
                  token: "client-token",
                  clientId: 3,
                  createdAt: "2026-12-23T00:00:00Z",
                  expiresAt: "2030-01-01T00:00:00Z",
                },
              ],
            },
            updated_at: "2026-12-23T00:00:00Z",
          },
        ]);
      }
      if (url.includes("/rest/v1/signing_request_signers")) {
        return jsonResponse([
          signerRow({
            signer_role: "EMPLOYER",
            signer_email: "employer@example.com",
            auth_method: "EMAIL_OTP",
            token_hash: tokenHash,
            grant_hash: grantHash,
            grant_expires_at: "2030-01-01T00:00:00Z",
            status: "VIEWED",
          }),
        ]);
      }
      if (url.includes("/rest/v1/signing_requests")) {
        return jsonResponse([requestRow()]);
      }
      if (url.includes("/rest/v1/signing_request_documents")) {
        return jsonResponse([documentRow()]);
      }
      if (url.includes("/rest/v1/rpc/grant_employer_signing_link_access")) return jsonResponse("granted");
      if (url.includes("/rest/v1/rpc/submit_employer_signature")) {
        return jsonResponse({
          requestId: "00000000-0000-0000-0000-000000000001",
          documentId: "00000000-0000-0000-0000-000000000002",
          requestStatus: "PARTIAL",
          documentStatus: "PENDING",
        });
      }
      if (url.includes("/rest/v1/rpc/claim_employer_signing_request_finalization")) {
        finalizeClaimed = true;
        return jsonResponse({ requestId: "x", status: "FINALIZING" });
      }
      throw new Error(`Unexpected partial-signing fetch: ${url}`);
    };
    vi.stubGlobal("fetch", mockFetch);
    const response = await fetchWorker(
      `/api/public/signing/${token}/employer/submit`,
      {
        method: "POST",
        headers: {
          Authorization: "Bearer client-token",
        },
        body: JSON.stringify({
          grant,
          submissionNonce: "a".repeat(64),
          signatureMethod: "TYPED",
          typedSignature: "Dummy Employer",
          consentAccepted: true,
          consentVersion: "esign-consent-v1",
        }),
      },
      {
        ...createEnv(true),
        STORAGE_BACKEND: "supabase",
      } as unknown as Parameters<typeof worker.fetch>[1],
    );
    expect(response.status).toBe(200);
    expect(finalizeClaimed).toBe(false);
  });

  it("rejects an incomplete signing request form", async () => {
    vi.stubGlobal("fetch", authMockFetch);
    const response = await fetchWorker(
      "/api/employer-signing-requests",
      {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          contractRefCode: "00001",
          signingMode: "PARALLEL",
          documents: [],
        }),
      },
      createEnv(true),
    );
    expect(response.status).toBe(400);
  });

  it("rejects a changed source PDF during finalization", async () => {
    const mockFetch: MockFetch = async (input) => {
      const url = String(input);
      if (url.includes("/rest/v1/app_data")) {
        return jsonResponse([{ data: { agencyAdminSession: authSession } }]);
      }
      if (url.includes("/rest/v1/signing_requests")) {
        return jsonResponse([
          requestRow({
            status: "FINALIZING",
            legal_review_status: "APPROVED",
          }),
        ]);
      }
      if (url.includes("/rest/v1/signing_request_documents")) {
        return jsonResponse([documentRow()]);
      }
      if (url.includes("/rest/v1/signing_request_signers")) {
        return jsonResponse([
          signerRow({
            status: "SIGNED",
            signed_at: "2026-12-23T01:00:00Z",
          }),
        ]);
      }
      if (url.includes("/rest/v1/signing_audit_events")) {
        return jsonResponse([]);
      }
      if (url.includes("/storage/v1/object/helped-employer-contracts")) {
        return new Response(Uint8Array.from([1, 2, 3, 4]), { status: 200 });
      }
      throw new Error(`Unexpected finalization fetch: ${url}`);
    };
    vi.stubGlobal("fetch", mockFetch);
    const response = await fetchWorker(
      "/api/employer-signing-requests/00000000-0000-0000-0000-000000000001/finalize",
      {
        method: "POST",
        headers: authHeaders,
      },
    );
    expect(response.status).toBe(409);
  });
});
