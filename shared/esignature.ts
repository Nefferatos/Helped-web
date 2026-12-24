import type { InPersonFieldMapping } from "./in-person-esignature";

export type SigningRole = "EMPLOYER" | "HELPER" | "AGENCY";
export type SigningMode = "PARALLEL" | "SEQUENTIAL";
export type SignatureMethod = "DRAWN" | "TYPED";
export type SignerAuthMethod =
  | "EMAIL_OTP"
  | "PORTAL_PLUS_EMAIL_OTP"
  | "AGENCY_AUTH_PLUS_EMAIL_OTP";

export type SigningRequestStatus =
  | "DRAFT"
  | "SENT"
  | "PARTIAL"
  | "AWAITING_FINALIZATION"
  | "FINALIZING"
  | "COMPLETED"
  | "REVOKED"
  | "EXPIRED";

export type SigningSignerStatus =
  | "PENDING"
  | "SENT"
  | "VIEWED"
  | "SIGNED"
  | "REVOKED"
  | "EXPIRED";

export type SigningRequestDocumentStatus =
  | "PENDING"
  | "SIGNED"
  | "FINALIZING"
  | "COMPLETED"
  | "REVOKED";

export type SigningSignerRequirement = {
  role: SigningRole;
  name: string;
  email: string;
  required: boolean;
  signingOrder: number;
};

export type SigningDocumentRequirement = {
  fileUrl: string;
  name: string;
  category: string;
  signingMode: SigningMode;
  signers: SigningSignerRequirement[];
};

export type SignatureSubmissionPayload = {
  grant: string;
  submissionNonce: string;
  signatureMethod: SignatureMethod;
  typedSignature?: string;
  signatureImageDataUrl?: string;
  consentAccepted: true;
  consentVersion: string;
};

export type SigningLinkStatus = {
  requestId: string;
  documentId: string;
  signerId: string;
  signerRole: SigningRole;
  signerName: string;
  emailHint: string;
  documentName: string;
  signingMode: SigningMode;
  signingOrder: number;
  requestStatus: SigningRequestStatus;
  signerStatus: SigningSignerStatus;
  legalReviewStatus: "PENDING" | "APPROVED";
  expiresAt: string;
  /** Approved PDF positions assigned to this signer for the exact document version. */
  mappedFields?: InPersonFieldMapping[];
  mappingVersion?: number;
};

export const ESIGN_CONSENT_VERSION = "esign-consent-v1";
export const ESIGN_CONSENT_TEXT =
  "I have reviewed the document, intend to sign it electronically, and consent to the use of my electronic signature and the electronic records associated with this signing request.";

export const isValidSha256 = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{64}$/i.test(value);

export const isValidSigningToken = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{43,60}$/.test(value);

export const isValidSignerRole = (value: unknown): value is SigningRole =>
  value === "EMPLOYER" || value === "HELPER" || value === "AGENCY";

export const isValidSigningMode = (value: unknown): value is SigningMode =>
  value === "PARALLEL" || value === "SEQUENTIAL";

export const isValidSignatureMethod = (value: unknown): value is SignatureMethod =>
  value === "DRAWN" || value === "TYPED";

export const getSigningTokenState = (input: {
  expiresAt: string;
  revokedAt?: string | null;
  signerStatus: SigningSignerStatus;
  requestStatus: SigningRequestStatus;
  now?: number;
}) => {
  const now = input.now ?? Date.now();
  if (input.revokedAt) return "REVOKED";
  if (Date.parse(input.expiresAt) <= now) return "EXPIRED";
  if (
    input.signerStatus === "SIGNED" ||
    input.signerStatus === "REVOKED" ||
    input.signerStatus === "EXPIRED"
  ) {
    return "INACTIVE";
  }
  if (
    input.requestStatus !== "SENT" &&
    input.requestStatus !== "PARTIAL"
  ) {
    return "INACTIVE";
  }
  return "VALID";
};

export const isSigningGrantValid = (input: {
  storedHash?: string | null;
  submittedHash: string;
  expiresAt?: string | null;
  now?: number;
}) =>
  Boolean(
    input.storedHash &&
      input.storedHash === input.submittedHash &&
      input.expiresAt &&
      Date.parse(input.expiresAt) > (input.now ?? Date.now()),
  );

export const isSignatureSubmissionDuplicate = (
  signerStatus: SigningSignerStatus,
) => signerStatus === "SIGNED";

export const isSequentialSigningOrderCurrent = (
  signerOrder: number,
  nextRequiredOrder: number,
) => signerOrder === nextRequiredOrder;

export const isSigningRequestComplete = (
  documentStatuses: SigningRequestDocumentStatus[],
) =>
  documentStatuses.length > 0 &&
  documentStatuses.every((status) => status === "COMPLETED");

export const validateSignatureSubmissionPayload = (
  payload: SignatureSubmissionPayload,
) => {
  if (!isValidSigningToken(payload.grant)) {
    return "A valid signing grant is required.";
  }
  if (!isValidSha256(payload.submissionNonce)) {
    return "A valid submission nonce is required.";
  }
  if (!isValidSignatureMethod(payload.signatureMethod)) {
    return "Choose a supported signature method.";
  }
  if (payload.consentAccepted !== true || payload.consentVersion !== ESIGN_CONSENT_VERSION) {
    return "Explicit electronic-signature consent is required.";
  }
  if (payload.signatureMethod === "DRAWN") {
    if (
      typeof payload.signatureImageDataUrl !== "string" ||
      !/^data:image\/png;base64,[A-Za-z0-9+/=\s]+$/.test(payload.signatureImageDataUrl)
    ) {
      return "A drawn PNG signature is required.";
    }
    if (payload.signatureImageDataUrl.length > 280_000) {
      return "The drawn signature is too large.";
    }
  } else if (
    typeof payload.typedSignature !== "string" ||
    payload.typedSignature.trim().length < 1 ||
    payload.typedSignature.trim().length > 120
  ) {
    return "Enter a typed signature of 120 characters or fewer.";
  }
  return null;
};
