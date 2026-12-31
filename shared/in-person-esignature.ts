import { bindingLabels, type Binding } from "./contract-bindings";
export type InPersonSignerRole = "EMPLOYER" | "HELPER" | "AGENCY";
export type InPersonFieldType = "SIGNATURE" | "PRINTED_NAME" | "SIGNING_DATE" | "TEXT" | "CHECKBOX";

export type InPersonFieldMapping = {
  id: string;
  pageIndex: number;
  /** PDF points measured from top-left, expressed as a fraction of the unrotated page. */
  x: number;
  y: number;
  width: number;
  height: number;
  type: InPersonFieldType;
  signerRole?: InPersonSignerRole;
  label: string;
  required: boolean;
  /** Trusted data key populated only when generating a document from this approved template. */
  dataBinding?: Binding;
};

export const IN_PERSON_CONSENT_VERSION = "in-person-esign-consent-v1";
export const IN_PERSON_CONSENT_TEXT =
  "I confirm that I have had the opportunity to read and review this document. I agree to its contents and consent to signing this document electronically. I confirm that the signature I provide is my own.";

export const validateInPersonFieldMappings = (
  fields: InPersonFieldMapping[],
  pageCount: number,
) => {
  if (!Array.isArray(fields) || fields.length === 0) return "Add at least one field to the template.";
  if (fields.length > 200) return "A template can contain at most 200 fields.";
  const ids = new Set<string>();
  const signatureRoles = new Set<InPersonSignerRole>();
  for (const field of fields) {
    if (!field || typeof field !== "object") return "Every field must be a valid field mapping.";
    if (typeof field.id !== "string" || !field.id || field.id.length > 80 || ids.has(field.id)) return "Every field needs a unique ID of 80 characters or fewer.";
    ids.add(field.id);
    if (typeof field.label !== "string" || !field.label.trim() || field.label.length > 120) return "Every field needs a label of 120 characters or fewer.";
    if (typeof field.required !== "boolean") return `Set whether ${field.label} is required.`;
    if (!Number.isInteger(field.pageIndex) || field.pageIndex < 0 || field.pageIndex >= pageCount) {
      return `Field ${field.label || field.id} refers to a page that does not exist.`;
    }
    if (![field.x, field.y, field.width, field.height].every(Number.isFinite) ||
      field.x < 0 || field.y < 0 || field.width <= 0 || field.height <= 0 ||
      field.x + field.width > 1 || field.y + field.height > 1) {
      return `Field ${field.label || field.id} must fit within its page.`;
    }
    if (field.dataBinding && (field.type !== "TEXT" || !Object.prototype.hasOwnProperty.call(bindingLabels, field.dataBinding))) {
      return `Field ${field.label || field.id} has an unsupported contract data binding.`;
    }
    if (!["SIGNATURE", "PRINTED_NAME", "SIGNING_DATE", "TEXT", "CHECKBOX"].includes(field.type)) {
      return `Field ${field.label || field.id} has an unsupported type.`;
    }
    if (["SIGNATURE", "PRINTED_NAME", "SIGNING_DATE"].includes(field.type)) {
      if (!field.signerRole || !["EMPLOYER", "HELPER", "AGENCY"].includes(field.signerRole)) return `Assign ${field.label || field.type} to a supported signer role.`;
      if (field.type === "SIGNATURE" && field.required) signatureRoles.add(field.signerRole);
    } else if (field.signerRole && !["EMPLOYER", "HELPER", "AGENCY"].includes(field.signerRole)) {
      return `Assign ${field.label} to a supported signer role.`;
    }
  }
  if (fields.some(f=>f.required && !f.dataBinding && (!f.signerRole || !signatureRoles.has(f.signerRole)))) return "Every required input needs a role with a required signature.";
  if (signatureRoles.size === 0) return "An approved template needs at least one required signature field.";
  return null;
};

export const validateInPersonSignature = (input: {
  consentAccepted: boolean;
  consentVersion: string;
  identityMethod: string;
  identityChecked: boolean;
  signatureMethod: "DRAWN" | "TYPED";
  typedSignature?: string;
  signatureImageDataUrl?: string;
}) => {
  if (input.signatureMethod !== "DRAWN" && input.signatureMethod !== "TYPED") return "Choose a supported signature method.";
  if (!input.identityChecked) return "Staff must confirm the signer’s identity was checked in person.";
  if (!/^(NRIC|PASSPORT|WORK_PERMIT|OTHER)$/.test(input.identityMethod)) return "Choose an identity check method.";
  if (!input.consentAccepted || input.consentVersion !== IN_PERSON_CONSENT_VERSION) return "The signer must accept the electronic-signature consent.";
  if (input.signatureMethod === "TYPED") {
    if (!input.typedSignature?.trim() || input.typedSignature.trim().length > 120) return "Enter a typed signature of 120 characters or fewer.";
  } else if (!input.signatureImageDataUrl || !/^data:image\/png;base64,[A-Za-z0-9+/=\s]+$/.test(input.signatureImageDataUrl) || input.signatureImageDataUrl.length > 280_000) {
    return "A valid drawn PNG signature is required.";
  }
  return null;
};
