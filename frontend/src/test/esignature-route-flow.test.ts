import { mkdirSync, writeFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { afterEach, describe, expect, it, vi } from "vitest";

type MockFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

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

const jsonResponse = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const sha256Hex = async (value: string) => {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

const sha256Bytes = async (bytes: Uint8Array<ArrayBuffer>) => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new Uint8Array(bytes).buffer,
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

const executionContext = {
  waitUntil: vi.fn(),
  passThroughOnException: vi.fn(),
} as unknown as {
  waitUntil: (promise: Promise<unknown>) => void;
  passThroughOnException: () => void;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("e-signature route flow", () => {
  it("creates a request, signs, finalizes, and downloads the signed PDF", async () => {
    vi.resetModules();
    const { default: worker } = await import(
      "../../../functions/api/[[...path]]"
    );

    const sourcePdf = await PDFDocument.create();
    sourcePdf.addPage([300, 400]);
    const sourceBytes = new Uint8Array(await sourcePdf.save());
    const sourceHash = await sha256Bytes(sourceBytes);

    const requestId = "00000000-0000-0000-0000-000000000001";
    const documentId = "00000000-0000-0000-0000-000000000002";
    const signerId = "00000000-0000-0000-0000-000000000003";
    let rawToken = "";
    let tokenHash = "";
    let signerState: Record<string, unknown> = {
      id: signerId,
      agency_id: 1,
      request_id: requestId,
      document_id: documentId,
      signer_role: "EMPLOYER",
      signer_name: "Dummy Employer",
      signer_email: "employer@example.com",
      auth_method: "EMAIL_OTP",
      identity_provider: "HELPED_PORTAL",
      portal_identity_subject: null,
      signing_order: 1,
      required: true,
      status: "SENT",
      token_hash: "",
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
    };
    let requestState: Record<string, unknown> = {
      id: requestId,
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
    };
    let documentState: Record<string, unknown> = {
      id: documentId,
      agency_id: 1,
      request_id: requestId,
      source_storage_ref:
        "storage://helped-employer-contracts/contracts/agency-1/dummy.pdf",
      source_name: "dummy.pdf",
      source_mime_type: "application/pdf",
      source_size_bytes: sourceBytes.byteLength,
      source_sha256: sourceHash,
      source_version: 1,
      signing_mode: "PARALLEL",
      status: "PENDING",
      final_storage_ref: null,
      final_sha256: null,
      final_size_bytes: null,
      signed_at: null,
      completed_at: null,
    };
    let signedPdfBytes: Uint8Array<ArrayBuffer> | null = null;
    let grant = "";
    let otpCode = "";

    const appData = {
      companyProfile: {
        id: 1,
        company_name: "Dummy Agency",
        short_name: "Dummy",
        contact_person: "Dummy Owner",
        contact_phone: "",
        contact_email: "owner@example.com",
        social_whatsapp_number: "",
        address: "",
        license_no: "",
        website: "",
        facebook: "",
        instagram: "",
        tiktok: "",
        description: "",
        services: [],
        testimonials: [],
      },
      employers: [
        {
          id: 1,
          agencyId: 1,
          refCode: "00001",
          maid: {
            id: 1,
            referenceCode: "MAID-001",
            name: "Dummy Helper",
          },
          agency: {
            name: "Dummy Agency",
          },
          employer: {
            mobileNumber: "+6580000000",
            name: "Dummy Employer",
            email: "employer@example.com",
          },
          spouse: {},
          familyMembers: [],
          documents: [
            {
              category: "Standard Contract",
              fileUrl:
                "storage://helped-employer-contracts/contracts/agency-1/dummy.pdf",
              fileName: "dummy.pdf",
            },
          ],
          createdAt: "2026-12-23T00:00:00Z",
          updatedAt: "2026-12-23T00:00:00Z",
        },
      ],
      agencyAdmins: [
        {
          id: 9,
          agencyId: 1,
          role: "admin",
          username: "staff",
          email: "staff@example.com",
          password: "",
          agencyName: "Dummy Agency",
          emailVerified: true,
          createdAt: "2026-12-23T00:00:00Z",
        },
      ],
      agencyAdminSessions: [
        {
          token: "staff-token",
          adminId: 9,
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
        },
      ],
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
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60_000).toISOString(),
        },
      ],
    };

    const mockFetch: MockFetch = async (input, init) => {
      const url = String(input);
      if (url.includes("/rest/v1/app_data")) {
        if (url.includes("id=eq.default")) {
          return jsonResponse([
            {
              data: appData,
              updated_at: "2026-12-23T00:00:00Z",
            },
          ]);
        }
        return jsonResponse([
          {
            data: {
              agencyAdminSession: appData.agencyAdminSessions[0],
            },
          },
        ]);
      }

      if (url.includes("/storage/v1/object/helped-employer-contracts")) {
        if (init?.method === "POST") {
          signedPdfBytes = new Uint8Array(init.body as ArrayBuffer);
          return jsonResponse({}, 200);
        }
        if (signedPdfBytes && url.includes("/signed-")) {
          return new Response(signedPdfBytes, { status: 200 });
        }
        return new Response(sourceBytes, { status: 200 });
      }
      if (url.includes("/storage/v1/bucket/helped-employer-contracts")) {
        if (init?.method === "PUT") {
          return jsonResponse({}, 200);
        }
        return jsonResponse({ public: false }, 200);
      }

      if (url.includes("/rest/v1/in_person_signing_templates")) return jsonResponse([{
        id: "fictional", version: 1, source_sha256: sourceHash, required_signer_roles: ["EMPLOYER"],
        fields: [{id:"employer", label:"Signature", type:"SIGNATURE", signerRole:"EMPLOYER", required:true, pageIndex:0, x:0.15,y:0.6,width:0.3,height:0.08}],
      }]);
      if (url.includes("/rpc/grant_employer_signing_link_access")) {
        const payload = JSON.parse(String(init?.body));
        expect(payload.p_token_hash).toBe(tokenHash);
        expect(payload.p_grant_hash).toBe(await sha256Hex(tokenHash + ":" + rawToken));
        signerState = { ...signerState, grant_hash: payload.p_grant_hash, grant_expires_at: new Date(Date.now()+600000).toISOString() };
        return jsonResponse("granted");
      }
      if (url.includes("www.wasenderapi.com/api/send-message")) {
        const body = JSON.parse(String(init?.body ?? "{}")) as {
          text?: string;
        };
        const tokenMatch = body.text?.match(/\/esign\/([A-Za-z0-9_-]{43,60})/);
        if (tokenMatch) {
          rawToken = tokenMatch[1];
          tokenHash = await sha256Hex(rawToken);
          signerState = {
            ...signerState,
            token_hash: tokenHash,
          };
        }
        const otpMatch = body.text?.match(/one-time password is (\d{6})/);
        if (otpMatch) otpCode = otpMatch[1];
        return jsonResponse({ id: "email-id" }, 200);
      }

      if (url.includes("/rest/v1/rpc/create_employer_signing_request")) {
        return jsonResponse({
          requestId,
          status: "SENT",
          documents: [
            {
              id: documentId,
              sourceName: "dummy.pdf",
              signers: [
                {
                  id: signerId,
                  role: "EMPLOYER",
                  signingOrder: 1,
                },
              ],
            },
          ],
        });
      }
      if (url.includes("/rest/v1/rpc/set_employer_signing_otp")) {
        signerState = {
          ...signerState,
          status: "SENT",
          code_sent_at: "2026-12-23T00:00:00Z",
        };
        return jsonResponse("sent");
      }
      if (url.includes("/rest/v1/rpc/verify_employer_signing_otp")) {
        grant = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz012345";
        signerState = {
          ...signerState,
          status: "VIEWED",
          grant_hash: await sha256Hex(`${tokenHash}:${grant}`),
          grant_expires_at: "2030-01-01T00:00:00Z",
          viewed_at: "2026-12-23T00:00:00Z",
        };
        return jsonResponse("verified");
      }
      if (url.includes("/rest/v1/rpc/submit_employer_signature")) {
        signerState = {
          ...signerState,
          status: "SIGNED",
          signed_at: "2026-12-23T00:00:00Z",
        };
        requestState = {
          ...requestState,
          status: "AWAITING_FINALIZATION",
        };
        documentState = {
          ...documentState,
          status: "SIGNED",
          signed_at: "2026-12-23T00:00:00Z",
        };
        return jsonResponse({
          requestId,
          documentId,
          requestStatus: "AWAITING_FINALIZATION",
          documentStatus: "SIGNED",
        });
      }
      if (
        url.includes(
          "/rest/v1/rpc/claim_employer_signing_request_finalization",
        )
      ) {
        requestState = {
          ...requestState,
          status: "FINALIZING",
        };
        return jsonResponse({ requestId, status: "FINALIZING" });
      }
      if (url.includes("/rest/v1/rpc/complete_employer_signing_request")) {
        requestState = {
          ...requestState,
          status: "COMPLETED",
          completed_at: "2026-12-23T00:00:00Z",
        };
        documentState = {
          ...documentState,
          status: "COMPLETED",
          final_storage_ref:
            "storage://helped-employer-contracts/signing/agency-1/requests/00000000-0000-0000-0000-000000000001/documents/00000000-0000-0000-0000-000000000002/signed-test.pdf",
          final_sha256: signedPdfBytes
            ? await sha256Bytes(signedPdfBytes)
            : null,
          final_size_bytes: signedPdfBytes?.byteLength ?? null,
          completed_at: "2026-12-23T00:00:00Z",
        };
        return jsonResponse("COMPLETED");
      }

      if (url.includes("/rest/v1/signing_request_signers")) {
        return jsonResponse([signerState]);
      }
      if (url.includes("/rest/v1/signing_requests")) {
        return jsonResponse([requestState]);
      }
      if (url.includes("/rest/v1/signing_request_documents")) {
        return jsonResponse([documentState]);
      }
      if (url.includes("/rest/v1/signing_audit_events")) {
        return jsonResponse([]);
      }
      if (url.includes("/rest/v1/signature_submissions")) {
        return jsonResponse([
          {
            id: "00000000-0000-0000-0000-000000000004",
            agency_id: 1,
            request_id: requestId,
            document_id: documentId,
            signer_id: signerId,
            signature_method: "TYPED",
            typed_signature: "Dummy Employer",
            signature_image_storage_ref: null,
            signature_image_sha256: null,
            consent_version: "esign-consent-v1",
            consent_text_hash: "a".repeat(64),
            consented_at: "2026-12-23T00:00:00Z",
            document_sha256: sourceHash,
            identity_provider: "HELPED_PORTAL",
            identity_subject: "3",
            identity_email_hash: "a".repeat(64),
            auth_method: "EMAIL_OTP",
            auth_verified_at: "2026-12-23T00:00:00Z",
            user_agent_hash: null,
            submitted_ip_hash: null,
            submission_nonce: "a".repeat(64),
            submitted_at: "2026-12-23T00:00:00Z",
          },
        ]);
      }

      throw new Error(`Unexpected route-flow fetch: ${url}`);
    };

    vi.stubGlobal("fetch", mockFetch);

    const env = {
      ASSETS: { fetch: vi.fn() },
      STORAGE_BACKEND: "supabase",
      SUPABASE_URL: "https://supabase.test",
      SUPABASE_SERVICE_ROLE_KEY: "dummy-service-role-key",
      SUPABASE_APP_DATA_TABLE: "app_data",
      SUPABASE_APP_DATA_ID: "default",
      SUPABASE_USE_NORMALIZED: "false",
      ESIGN_LEGAL_REVIEW_APPROVED: "true",
      WASENDER_API_KEY: "fictional",
      RESEND_API_KEY: "dummy-resend-key",
      RESEND_FROM: "sender@example.com",
      APP_PUBLIC_URL: "https://helped.test",
    } as unknown as Parameters<typeof worker.fetch>[1];

    const fetchWorker = (
      path: string,
      init: RequestInit = {},
    ) =>
      worker.fetch(
        new Request(`https://helped.test${path}`, {
          ...init,
          headers: {
            "Content-Type": "application/json",
            ...(init.headers ?? {}),
          },
        }),
        env,
        executionContext as unknown as Parameters<typeof worker.fetch>[2],
      );

    const createResponse = await fetchWorker(
      "/api/employer-signing-requests",
      {
        method: "POST",
        headers: {
          Authorization: "Bearer staff-token",
        },
        body: JSON.stringify({
          contractRefCode: "00001",
          signingMode: "PARALLEL",
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60_000).toISOString(),
          documents: [
            {
              fileUrl:
                "storage://helped-employer-contracts/contracts/agency-1/dummy.pdf",
              signingMode: "PARALLEL",
              signers: [
                {
                  role: "EMPLOYER",
                  name: "Dummy Employer",
                  email: "employer@example.com",
                  required: true,
                  signingOrder: 1,
                },
              ],
            },
          ],
        }),
      },
    );
    expect(createResponse.status, await createResponse.clone().text()).toBe(201);
    expect(rawToken).toMatch(/^[A-Za-z0-9_-]{43,60}$/);

    const statusResponse = await fetchWorker(
      `/api/public/signing/${rawToken}/status`,
    );
    expect(statusResponse.status).toBe(200);

    grant = rawToken;
    expect(grant).toBeTruthy();

    const pdfResponse = await fetchWorker(
      `/api/public/signing/${rawToken}/employer/pdf?grant=${encodeURIComponent(grant)}`,
      {
        headers: {
          Authorization: "Bearer client-token",
        },
      },
    );
    expect(pdfResponse.status).toBe(200);

    const submitResponse = await fetchWorker(
      `/api/public/signing/${rawToken}/employer/submit`,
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
    );
    expect(submitResponse.status).toBe(200);
    expect(signedPdfBytes).not.toBeNull();

    const downloadResponse = await fetchWorker(
      `/api/employer-signing-requests/${requestId}/download/${documentId}`,
      {
        headers: {
          Authorization: "Bearer staff-token",
        },
      },
    );
    expect(downloadResponse.status).toBe(200);
    const finalPdfBytes = new Uint8Array(await downloadResponse.arrayBuffer());
    const finalPdf = await PDFDocument.load(finalPdfBytes);
    const finalHash = await sha256Bytes(finalPdfBytes);
    if (process.env.WRITE_ESIGN_FIXTURES === "1") {
      mkdirSync("../artifacts/esign", { recursive: true });
      writeFileSync("../artifacts/esign/fictional-route-flow.pdf", finalPdfBytes);
    }
    expect(finalPdf.getPageCount()).toBe(2);
    expect(finalHash).toMatch(/^[0-9a-f]{64}$/);
    console.log("route-flow final PDF", {
      pages: finalPdf.getPageCount(),
      sha256: finalHash,
    });
  }, 30_000);
});
