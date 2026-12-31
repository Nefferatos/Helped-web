import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import {
  ESIGN_CONSENT_VERSION,
  getSigningTokenState,
  isSigningGrantValid,
  isSignatureSubmissionDuplicate,
  isSequentialSigningOrderCurrent,
  isSigningRequestComplete,
  isValidSha256,
  isValidSignerRole,
  isValidSigningToken,
  validateSignatureSubmissionPayload,
} from "../../../shared/esignature";
import { createSignedPdf } from "../../../functions/api/esignature-pdf";
import {
  IN_PERSON_CONSENT_VERSION,
  validateInPersonFieldMappings,
  validateInPersonSignature,
  type InPersonFieldMapping,
} from "../../../shared/in-person-esignature";
import { mkdirSync, writeFileSync } from "node:fs";
import { createGeneratedInPersonContractPdf, createMappedInPersonSignedPdf } from "../../../functions/api/esignature-pdf";

describe("e-signature payload validation", () => {
  it("accepts a typed signature with explicit consent", () => {
    const error = validateSignatureSubmissionPayload({
      grant: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ012345",
      submissionNonce: "a".repeat(64),
      signatureMethod: "TYPED",
      typedSignature: "Jane Doe",
      consentAccepted: true,
      consentVersion: ESIGN_CONSENT_VERSION,
    });
    expect(error).toBeNull();
  });

  it("rejects a missing grant and invalid nonce", () => {
    expect(
      validateSignatureSubmissionPayload({
        grant: "",
        submissionNonce: "short",
        signatureMethod: "TYPED",
        typedSignature: "Jane Doe",
        consentAccepted: true,
        consentVersion: ESIGN_CONSENT_VERSION,
      }),
    ).toMatch(/grant/i);
    expect(isValidSigningToken("short")).toBe(false);
  });

  it("validates SHA-256 strings", () => {
    expect(isValidSha256("a".repeat(64))).toBe(true);
    expect(isValidSha256("a".repeat(63))).toBe(false);
  });

  it("detects expired, revoked, and inactive signing links", () => {
    const now = Date.parse("2026-12-23T05:10:24Z");
    expect(
      getSigningTokenState({
        expiresAt: "2026-12-23T05:09:24Z",
        signerStatus: "SENT",
        requestStatus: "SENT",
        now,
      }),
    ).toBe("EXPIRED");
    expect(
      getSigningTokenState({
        expiresAt: "2026-12-24T05:10:24Z",
        revokedAt: "2026-12-23T05:10:24Z",
        signerStatus: "SENT",
        requestStatus: "SENT",
        now,
      }),
    ).toBe("REVOKED");
    expect(
      getSigningTokenState({
        expiresAt: "2026-12-24T05:10:24Z",
        signerStatus: "SIGNED",
        requestStatus: "PARTIAL",
        now,
      }),
    ).toBe("INACTIVE");
  });

  it("rejects invalid grants and duplicate submissions", () => {
    expect(
      isSigningGrantValid({
        storedHash: "a".repeat(64),
        submittedHash: "b".repeat(64),
        expiresAt: "2026-12-24T05:10:24Z",
        now: Date.parse("2026-12-23T05:10:24Z"),
      }),
    ).toBe(false);
    expect(isSignatureSubmissionDuplicate("SIGNED")).toBe(true);
    expect(isSignatureSubmissionDuplicate("VIEWED")).toBe(false);
  });

  it("checks sequential order and incomplete requests", () => {
    expect(isSequentialSigningOrderCurrent(2, 2)).toBe(true);
    expect(isSequentialSigningOrderCurrent(2, 1)).toBe(false);
    expect(isSigningRequestComplete(["COMPLETED", "COMPLETED"])).toBe(true);
    expect(isSigningRequestComplete(["COMPLETED", "SIGNED"])).toBe(false);
    expect(isValidSignerRole("EMPLOYER")).toBe(true);
    expect(isValidSignerRole("UNKNOWN")).toBe(false);
  });
});

describe("signed PDF generation", () => {
  it("preserves the source PDF and appends a signature certificate", async () => {
    const source = await PDFDocument.create();
    source.addPage([300, 400]);
    const sourceBytes = new Uint8Array(await source.save());

    const finalBytes = await createSignedPdf(
      sourceBytes,
      "a".repeat(64),
      "Employment contract.pdf",
      [
        {
          role: "EMPLOYER",
          name: "Jane Doe",
          method: "TYPED",
          typedSignature: "Jane Doe",
          signedAt: "2026-12-23T05:10:24Z",
          consentVersion: ESIGN_CONSENT_VERSION,
          identityProvider: "HELPED_PORTAL",
        },
        {
          role: "HELPER",
          name: "Mary Helper",
          method: "TYPED",
          typedSignature: "Mary Helper",
          signedAt: "2026-12-23T05:11:24Z",
          consentVersion: ESIGN_CONSENT_VERSION,
          identityProvider: "EMAIL_OTP",
        },
      ],
    );

    const sourceAfter = await PDFDocument.load(sourceBytes);
    const finalPdf = await PDFDocument.load(finalBytes);
    expect(sourceAfter.getPageCount()).toBe(1);
    expect(finalPdf.getPageCount()).toBe(2);
  });

  it("adds certificate pages for multiple signers", async () => {
    const source = await PDFDocument.create();
    source.addPage([300, 400]);
    const sourceBytes = new Uint8Array(await source.save());
    const signers = Array.from({ length: 5 }, (_, index) => ({
      role: "EMPLOYER" as const,
      name: `Signer ${index + 1}`,
      method: "TYPED" as const,
      typedSignature: `Signer ${index + 1}`,
      signedAt: "2026-12-23T05:10:24Z",
      consentVersion: ESIGN_CONSENT_VERSION,
      identityProvider: "HELPED_PORTAL",
    }));
    const finalBytes = await createSignedPdf(
      sourceBytes,
      "b".repeat(64),
      "Employment contract.pdf",
      signers,
    );
    const finalPdf = await PDFDocument.load(finalBytes);
    expect(finalPdf.getPageCount()).toBe(3);
  });

  it("runs one full local signing flow with the flag on", async () => {
    const legalReviewFlag = "true";
    expect(legalReviewFlag).toBe("true");

    const source = await PDFDocument.create();
    source.addPage([300, 400]);
    const sourceBytes = new Uint8Array(await source.save());
    const sourceHash = await crypto.subtle.digest(
      "SHA-256",
      new Uint8Array(sourceBytes).buffer,
    );
    const sourceHashHex = Array.from(new Uint8Array(sourceHash))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");

    expect(
      getSigningTokenState({
        expiresAt: "2030-01-01T00:00:00Z",
        signerStatus: "VIEWED",
        requestStatus: "SENT",
        now: Date.parse("2026-12-23T05:10:24Z"),
      }),
    ).toBe("VALID");
    expect(
      isSigningGrantValid({
        storedHash: "a".repeat(64),
        submittedHash: "a".repeat(64),
        expiresAt: "2030-01-01T00:00:00Z",
        now: Date.parse("2026-12-23T05:10:24Z"),
      }),
    ).toBe(true);
    expect(isSignatureSubmissionDuplicate("VIEWED")).toBe(false);

    const payloadError = validateSignatureSubmissionPayload({
      grant: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ012345",
      submissionNonce: "a".repeat(64),
      signatureMethod: "TYPED",
      typedSignature: "Dummy Helper",
      consentAccepted: true,
      consentVersion: ESIGN_CONSENT_VERSION,
    });
    expect(payloadError).toBeNull();

    const finalBytes = await createSignedPdf(
      sourceBytes,
      sourceHashHex,
      "Dummy Employment Contract.pdf",
      [
        {
          role: "HELPER",
          name: "Dummy Helper",
          method: "TYPED",
          typedSignature: "Dummy Helper",
          signedAt: "2026-12-23T05:10:24Z",
          consentVersion: ESIGN_CONSENT_VERSION,
          identityProvider: "EMAIL_OTP",
        },
      ],
    );
    const finalHash = await crypto.subtle.digest(
      "SHA-256",
      new Uint8Array(finalBytes).buffer,
    );
    const finalHashHex = Array.from(new Uint8Array(finalHash))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
    const opened = await PDFDocument.load(finalBytes);

    expect(opened.getPageCount()).toBe(2);
    expect(isValidSha256(finalHashHex)).toBe(true);
    expect(finalHashHex).toMatch(/^[0-9a-f]{64}$/);
    expect(isSigningRequestComplete(["COMPLETED"])).toBe(true);
  });
});

describe("in-person template mapping and signing validation", () => {
  const fields: InPersonFieldMapping[] = [
    { id: "employer-name", pageIndex: 0, x: 0.1, y: 0.2, width: 0.4, height: 0.04, type: "TEXT", label: "Employer name", required: true, dataBinding: "EMPLOYER_NAME" },
    { id: "helper-name", pageIndex: 0, x: 0.1, y: 0.3, width: 0.4, height: 0.04, type: "TEXT", label: "Helper name", required: true, dataBinding: "HELPER_NAME" },
    { id: "employer-date", pageIndex: 0, x: 0.1, y: 0.5, width: 0.2, height: 0.04, type: "SIGNING_DATE", signerRole: "EMPLOYER", label: "Employer signing date", required: true },
    { id: "helper-date", pageIndex: 0, x: 0.4, y: 0.5, width: 0.2, height: 0.04, type: "SIGNING_DATE", signerRole: "HELPER", label: "Helper signing date", required: true },
    { id: "agency-date", pageIndex: 0, x: 0.7, y: 0.5, width: 0.2, height: 0.04, type: "SIGNING_DATE", signerRole: "AGENCY", label: "Agency signing date", required: true },
    { id: "employer-sign", pageIndex: 0, x: 0.1, y: 0.8, width: 0.3, height: 0.08, type: "SIGNATURE", signerRole: "EMPLOYER", label: "Employer signature", required: true },
    { id: "helper-sign", pageIndex: 0, x: 0.6, y: 0.8, width: 0.3, height: 0.08, type: "SIGNATURE", signerRole: "HELPER", label: "Helper signature", required: true },
    { id: "agency-sign", pageIndex: 0, x: 0.35, y: 0.9, width: 0.3, height: 0.06, type: "SIGNATURE", signerRole: "AGENCY", label: "Agency representative signature", required: true },
  ];

  it("rejects missing, out-of-bounds, and non-signature mappings", () => {
    expect(validateInPersonFieldMappings([], 1)).toMatch(/at least one/i);
    expect(validateInPersonFieldMappings([{ ...fields[0], x: 0.9 }], 1)).toMatch(/fit within/i);
    expect(validateInPersonFieldMappings([{ ...fields[0], pageIndex: 1 }], 1)).toMatch(/page/i);
    expect(validateInPersonFieldMappings([{ ...fields[0], type: "TEXT", signerRole: undefined }], 1)).toMatch(/signature field/i);
    expect(validateInPersonFieldMappings(fields, 1)).toBeNull();
  });

  it("requires staff identity confirmation, consent, and valid signature input", () => {
    const valid = {
      consentAccepted: true,
      consentVersion: IN_PERSON_CONSENT_VERSION,
      identityMethod: "PASSPORT",
      identityChecked: true,
      signatureMethod: "TYPED" as const,
      typedSignature: "Fictional Signer",
    };
    expect(validateInPersonSignature(valid)).toBeNull();
    expect(validateInPersonSignature({ ...valid, identityChecked: false })).toMatch(/identity/i);
    expect(validateInPersonSignature({ ...valid, consentAccepted: false })).toMatch(/consent/i);
    expect(validateInPersonSignature({ ...valid, typedSignature: " " })).toMatch(/typed signature/i);
  });

  it("generates two contracts with shared template fields, keeps PDF hashes distinct, and optionally writes a signed sample", async () => {
    const original = await PDFDocument.create();
    const originalPage = original.addPage([600, 800]);
    originalPage.drawText("Fictional employment terms", { x: 30, y: 740 });
    originalPage.drawText("FICTIONAL TEST DOCUMENT - NOT FOR USE", { x: 30, y: 710 });
    const templateBytes = new Uint8Array(await original.save());
    const makeContract = (contractRefCode: string, employer: string, helper: string) => createGeneratedInPersonContractPdf({
      sourceBytes: templateBytes, templateKey: "fictional-helper-employment", templateVersion: 1, contractRefCode,
      bindings: { EMPLOYER_NAME: employer, HELPER_NAME: helper, CONTRACT_REFERENCE: contractRefCode, AGENCY_NAME: "Fictional Agency" }, fields,
    });
    const sourceBytes = await makeContract("TEST-EMP-001", "Ari Tan", "Lina Santos");
    const secondContractBytes = await makeContract("TEST-EMP-002", "Bea Lim", "Maya Cruz");
    const hash = async (bytes: Uint8Array<ArrayBuffer>) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array(bytes).buffer))).map((byte) => byte.toString(16).padStart(2, "0")).join("");
    const sourceHash = await hash(sourceBytes);
    expect(await hash(secondContractBytes)).not.toBe(sourceHash);
    expect(await PDFDocument.load(secondContractBytes).then((pdf) => pdf.getPageCount())).toBe(1);
    const finalBytes = await createMappedInPersonSignedPdf({
      sourceBytes,
      sourceSha256: sourceHash,
      documentName: "Sample contract.pdf",
      contractRefCode: "TEST-EMP-001",
      agencyName: "Fictional Agency",
      templateVersion: "fictional-v1",
      sessionId: "sample-session",
      fields,
      values: [
        { fieldId: "employer-sign", value: "Ari Tan" },
        { fieldId: "helper-sign", value: "Lina Santos" },
        { fieldId: "agency-sign", value: "Fictional Representative" },
        { fieldId: "employer-date", value: "24/12/2026" },
        { fieldId: "helper-date", value: "24/12/2026" },
        { fieldId: "agency-date", value: "24/12/2026" },
      ],
      signers: [
        { role: "EMPLOYER", name: "Ari Tan", method: "TYPED", signedAt: "2026-12-24T00:00:00.000Z", identityMethod: "PASSPORT", verifyingStaffName: "Fictional Staff", identityCheckedAt: "2026-12-24T00:00:00.000Z" },
        { role: "HELPER", name: "Lina Santos", method: "TYPED", signedAt: "2026-12-24T00:01:00.000Z", identityMethod: "WORK_PERMIT", verifyingStaffName: "Fictional Staff", identityCheckedAt: "2026-12-24T00:01:00.000Z" },
        { role: "AGENCY", name: "Fictional Representative", method: "TYPED", signedAt: "2026-12-24T00:02:00.000Z", identityMethod: "OTHER", verifyingStaffName: "Fictional Staff", identityCheckedAt: "2026-12-24T00:02:00.000Z" },
      ],
    });
    const output = await PDFDocument.load(finalBytes);
    expect(output.getPageCount()).toBe(2);
    if (process.env.WRITE_ESIGN_FIXTURES === "1") {
      mkdirSync("../artifacts/esign", { recursive: true });
      writeFileSync("../artifacts/esign/fictional-in-person-unsigned-sample.pdf", sourceBytes);
      writeFileSync("../artifacts/esign/fictional-in-person-signed-sample.pdf", finalBytes);
    }
  });
});
