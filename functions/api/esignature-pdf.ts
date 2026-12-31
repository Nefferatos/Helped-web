import { PDFDocument, PDFName, PDFDict, rgb, StandardFonts, type PDFPage } from "pdf-lib";
import type { InPersonFieldMapping } from "../../shared/in-person-esignature";

export type SignedPdfSigner = {
  role: "EMPLOYER" | "HELPER" | "AGENCY";
  name: string;
  method: "DRAWN" | "TYPED";
  typedSignature?: string;
  signatureImageBytes?: Uint8Array;
  signedAt: string;
  consentVersion: string;
  identityProvider: string;
};

export type InPersonPdfFieldValue = {
  fieldId: string;
  value?: string;
  signatureImageBytes?: Uint8Array;
};

export type RemotePdfSigner = {
  role: "EMPLOYER" | "HELPER" | "AGENCY";
  name: string;
  method: "DRAWN" | "TYPED";
  typedSignature?: string;
  signatureImageBytes?: Uint8Array;
  signedAt: string;
  consentVersion: string;
  identityProvider: string;
};

export const getPdfPageCount = async (sourceBytes: Uint8Array<ArrayBuffer>) =>
  (await PDFDocument.load(sourceBytes)).getPageCount();

export const getPdfPageRotations = async (sourceBytes: Uint8Array<ArrayBuffer>) =>
  (await PDFDocument.load(sourceBytes)).getPages().map((page) => page.getRotation().angle % 360);

/** Reject editor review exports even after renaming. Staff must still check flattened content. */
export async function inspectSigningSource(bytes: Uint8Array<ArrayBuffer>, reusable: boolean) {
  const pdf = await PDFDocument.load(bytes);
  const pages = pdf.getPages();
  let error = "";
  if (/unsigned review sample/i.test(pdf.getTitle() ?? "")) {
    error = "Review samples cannot be signed. Upload a clean original.";
  } else if (pages.some(page => page.getRotation().angle % 360 !== 0)) {
    error = "Normalize rotated pages before creating a template mapping.";
  } else if (reusable) {
    const filled = pdf.getForm().getFields().some(field => {
      const value = field.acroField.V()?.toString();
      return Boolean(value && !["/Off", "()", "<>", "[]"].includes(value));
    });
    const annotated = pages.some(page => page.node.Annots()?.asArray().some(ref => {
      const annotation = pdf.context.lookup(ref);
      return annotation instanceof PDFDict && ["/FreeText", "/Ink", "/Stamp", "/Text"].includes(
        annotation.get(PDFName.of("Subtype"))?.toString() ?? ""
      );
    }));
    if (filled || annotated) error = "Remove filled fields and annotations before registering a reusable blank PDF.";
  }
  return { pageCount: pages.length, error };
}

/** Creates one concrete contract instance from a verified approved template. */
export const createGeneratedInPersonContractPdf = async (input: {
  sourceBytes: Uint8Array<ArrayBuffer>;
  templateKey: string;
  templateVersion: number;
  contractRefCode: string;
  bindings: Partial<Record<import("../../shared/contract-bindings").Binding, string>>;
  fields: InPersonFieldMapping[];
}) => {
  const pdf = await PDFDocument.load(input.sourceBytes, { updateMetadata: false });
  if ((await getPdfPageRotations(input.sourceBytes)).some((angle) => angle !== 0)) {
    throw new Error("Rotate template pages to zero before generating a contract.");
  }
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const field of input.fields) {
    if (!field.dataBinding) continue;
    const page = pdf.getPage(field.pageIndex);
    const text = (input.bindings[field.dataBinding] ?? "").replace(/[\r\n\t]+/g, " ").trim();
    if (!text && field.required) throw Error("Complete " + field.label + " before generating.");
    if (!text) continue;
    const fontSize = Math.min(14, page.getHeight() * field.height * 0.65, (page.getWidth()*field.width-2)/font.widthOfTextAtSize(text,1));
    if(fontSize<6) throw Error("Enlarge the template box for " + field.label + ".");
    page.drawText(text, {
      x: page.getWidth() * field.x,
      y: page.getHeight() * (1 - field.y - field.height) + 2,
      size: fontSize,
      maxWidth: page.getWidth() * field.width,
      font,
      lineHeight: fontSize * 1.1,
    });
  }
  pdf.setTitle(`Employment contract ${input.contractRefCode}`);
  pdf.setSubject(`Generated from approved contract template ${input.templateKey} version ${input.templateVersion}`);
  return new Uint8Array(await pdf.save({ useObjectStreams: false }));
};

/**
 * Applies approved normalized template coordinates to the original PDF and
 * appends an in-person audit page. Coordinates use the visible page bounds;
 * rotated pages are rejected so an administrator must normalize the source PDF
 * before approving a mapping instead of accepting a guessed placement.
 */
export const createMappedInPersonSignedPdf = async (input: {
  sourceBytes: Uint8Array<ArrayBuffer>;
  sourceSha256: string;
  documentName: string;
  contractRefCode: string;
  agencyName: string;
  templateVersion: string;
  sessionId: string;
  fields: InPersonFieldMapping[];
  values: InPersonPdfFieldValue[];
  signers: Array<{
    role: "EMPLOYER" | "HELPER" | "AGENCY";
    name: string;
    method: "DRAWN" | "TYPED";
    signedAt: string;
    identityMethod: string;
    verifyingStaffName: string;
    identityCheckedAt: string;
  }>;
}) => {
  const pdf = await PDFDocument.load(input.sourceBytes);
  pdf.getForm().flatten();
  const pages = pdf.getPages();
  const valueById = new Map(input.values.map((entry) => [entry.fieldId, entry]));
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const signatureFont = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  for (const field of input.fields) {
    const page = pages[field.pageIndex];
    if (!page) throw new Error("APPROVED_FIELD_PAGE_NOT_FOUND");
    if (page.getRotation().angle % 360 !== 0) throw new Error("ROTATED_TEMPLATE_PAGE_NOT_SUPPORTED");
    // Contract data was printed into this generated document before signing.
    if (field.dataBinding) continue;
    const value = valueById.get(field.id);
    if (field.required && !value) throw new Error(`REQUIRED_FIELD_EMPTY:${field.id}`);
    if (!value) continue;
    const size = page.getSize();
    const x = field.x * size.width;
    const width = field.width * size.width;
    const height = field.height * size.height;
    const y = size.height - (field.y + field.height) * size.height;
    if (field.type === "SIGNATURE") {
      if (value.signatureImageBytes) {
        const image = await pdf.embedPng(value.signatureImageBytes);
        const scale = Math.min(width / image.width, height / image.height);
        const drawWidth = image.width * scale;
        const drawHeight = image.height * scale;
        page.drawImage(image, { x: x + (width - drawWidth) / 2, y: y + (height - drawHeight) / 2, width: drawWidth, height: drawHeight });
      } else {
        const text = ascii(value.value?.trim() ?? "");
        if (!text) throw new Error(`REQUIRED_SIGNATURE_EMPTY:${field.id}`);
        page.drawText(text, { x: x + 2, y: y + Math.max(2, height * 0.2), size: Math.min(22, height * 0.68), font: signatureFont, color: rgb(0.03, 0.1, 0.25), maxWidth: width - 4 });
      }
    } else if (field.type === "CHECKBOX") {
      if (value.value === "true") {
        page.drawLine({ start: { x: x + width * 0.15, y: y + height * 0.5 }, end: { x: x + width * 0.4, y: y + height * 0.2 }, thickness: 1.6, color: rgb(0.02, 0.12, 0.08) });
        page.drawLine({ start: { x: x + width * 0.4, y: y + height * 0.2 }, end: { x: x + width * 0.88, y: y + height * 0.84 }, thickness: 1.6, color: rgb(0.02, 0.12, 0.08) });
      }
    } else {
      page.drawText(ascii(value.value?.trim() ?? ""), { x: x + 2, y: y + Math.max(2, height * 0.2), size: Math.max(6, Math.min(12, height * 0.58)), font, color: rgb(0.02, 0.08, 0.12), maxWidth: width - 4 });
    }
  }

  const audit = pdf.addPage();
  const { width, height } = audit.getSize();
  const margin = 42;
  let y = height - 55;
  const line = (text: string, size = 9, isBold = false) => {
    audit.drawText(ascii(text), { x: margin, y, size, font: isBold ? bold : font, color: rgb(0.1, 0.12, 0.12), maxWidth: width - margin * 2 });
    y -= size + 12;
  };
  line("In-Person Electronic Signing Record", 18, true);
  line(`Signing session: ${input.sessionId}`, 8);
  line(`Contract reference: ${input.contractRefCode}`);
  line(`Agency: ${input.agencyName}`);
  line(`Document: ${input.documentName}`);
  line(`Template version: ${input.templateVersion}`);
  line(`Original PDF SHA-256: ${input.sourceSha256}`, 8);
  line(`Completed at: ${new Date().toISOString()}`);
  line("Signing method: Supervised in-person electronic signing");
  y -= 8;
  for (const signer of input.signers) {
    line(`${signer.role}: ${signer.name}`, 11, true);
    line(`Signed at ${signer.signedAt}; method ${signer.method}`);
    line(`Identity checked in person using ${signer.identityMethod} by ${signer.verifyingStaffName} at ${signer.identityCheckedAt}`);
    y -= 4;
  }
  line("Consent wording version: in-person-esign-consent-v1");
  line("Identity check records that agency staff checked identification in person. It is not an independent government identity verification.", 8);
  return new Uint8Array(await pdf.save({ useObjectStreams: true }));
};

/** Applies an approved template's saved field coordinates to a remotely signed PDF. */
export const createMappedRemoteSignedPdf = async (input: {
  sourceBytes: Uint8Array<ArrayBuffer>;
  sourceSha256: string;
  documentName: string;
  contractRefCode: string;
  templateKey: string;
  templateVersion: number;
  requestId: string;
  fields: InPersonFieldMapping[];
  values: InPersonPdfFieldValue[];
  signers: RemotePdfSigner[];
}) => {
  const pdf = await PDFDocument.load(input.sourceBytes);
  pdf.getForm().flatten();
  const pages = pdf.getPages();
  const valueById = new Map(input.values.map((entry) => [entry.fieldId, entry]));
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const signatureFont = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  for (const field of input.fields) {
    const page = pages[field.pageIndex];
    if (!page) throw new Error("APPROVED_FIELD_PAGE_NOT_FOUND");
    if (page.getRotation().angle % 360 !== 0) throw new Error("ROTATED_TEMPLATE_PAGE_NOT_SUPPORTED");
    if (field.dataBinding) continue;
    const value = valueById.get(field.id);
    if (field.required && !value) throw new Error(`REQUIRED_FIELD_EMPTY:${field.id}`);
    if (!value) continue;
    const size = page.getSize();
    const x = field.x * size.width;
    const width = field.width * size.width;
    const height = field.height * size.height;
    const y = size.height - (field.y + field.height) * size.height;
    if (field.type === "SIGNATURE") {
      if (value.signatureImageBytes) {
        const image = await pdf.embedPng(value.signatureImageBytes);
        const scale = Math.min(width / image.width, height / image.height);
        const drawWidth = image.width * scale;
        const drawHeight = image.height * scale;
        page.drawImage(image, { x: x + (width - drawWidth) / 2, y: y + (height - drawHeight) / 2, width: drawWidth, height: drawHeight });
      } else {
        const text = ascii(value.value?.trim() ?? "");
        if (!text) throw new Error(`REQUIRED_SIGNATURE_EMPTY:${field.id}`);
        page.drawText(text, { x: x + 2, y: y + Math.max(2, height * 0.2), size: Math.min(22, height * 0.68), font: signatureFont, color: rgb(0.03, 0.1, 0.25), maxWidth: width - 4 });
      }
    } else if (field.type === "CHECKBOX") {
      if (value.value === "true") {
        page.drawLine({ start: { x: x + width * 0.15, y: y + height * 0.5 }, end: { x: x + width * 0.4, y: y + height * 0.2 }, thickness: 1.6, color: rgb(0.02, 0.12, 0.08) });
        page.drawLine({ start: { x: x + width * 0.4, y: y + height * 0.2 }, end: { x: x + width * 0.88, y: y + height * 0.84 }, thickness: 1.6, color: rgb(0.02, 0.12, 0.08) });
      }
    } else {
      page.drawText(ascii(value.value?.trim() ?? ""), { x: x + 2, y: y + Math.max(2, height * 0.2), size: Math.max(6, Math.min(12, height * 0.58)), font, color: rgb(0.02, 0.08, 0.12), maxWidth: width - 4 });
    }
  }

  const audit = pdf.addPage();
  const { width, height } = audit.getSize();
  const margin = 42;
  let y = height - 55;
  const line = (text: string, size = 9, isBold = false) => {
    audit.drawText(ascii(text), { x: margin, y, size, font: isBold ? bold : font, color: rgb(0.1, 0.12, 0.12), maxWidth: width - margin * 2 });
    y -= size + 12;
  };
  line("Remote Electronic Signature Record", 18, true);
  line(`Signing request: ${input.requestId}`, 8);
  line(`Contract reference: ${input.contractRefCode}`);
  line(`Document: ${input.documentName}`);
  line(`Template: ${input.templateKey} version ${input.templateVersion}`);
  line(`Original PDF SHA-256: ${input.sourceSha256}`, 8);
  line(`Completed at: ${new Date().toISOString()}`);
  line("Signing method: Remote electronic signing with email one-time password");
  y -= 8;
  for (const signer of input.signers) {
    line(`${signer.role}: ${signer.name}`, 11, true);
    line(`Signed at ${signer.signedAt}; method ${signer.method}`);
    line(`Authentication: ${signer.identityProvider}; consent version: ${signer.consentVersion}`, 8);
    y -= 4;
  }
  line("This certificate records the electronic signature event and original document hash. Legal effect depends on applicable law and the agency's review.", 8);
  return new Uint8Array(await pdf.save({ useObjectStreams: true }));
};

const ascii = (value: string) =>
  value.replace(/[^\x20-\x7E]/g, "?").replace(/\s+/g, " ").trim();

const wrapText = (value: string, maxCharacters: number) => {
  const words = ascii(value).split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maxCharacters) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
};

export const createSignedPdf = async (
  sourceBytes: Uint8Array<ArrayBuffer>,
  sourceSha256: string,
  documentName: string,
  signers: SignedPdfSigner[],
) => {
  const pdf = await PDFDocument.load(sourceBytes);
  pdf.getForm().flatten();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const signatureFont = await pdf.embedFont(StandardFonts.TimesRomanItalic);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 48;
  let page: PDFPage = pdf.addPage([pageWidth, pageHeight]);

  const drawHeader = (target: PDFPage) => {
    target.drawText("Electronic Signature Certificate", {
      x: margin,
      y: pageHeight - 70,
      size: 20,
      font: bold,
      color: rgb(0.05, 0.18, 0.14),
    });
    target.drawText(ascii(documentName), {
      x: margin,
      y: pageHeight - 105,
      size: 11,
      font,
      color: rgb(0.25, 0.25, 0.25),
    });
    target.drawText(`Original document SHA-256: ${sourceSha256}`, {
      x: margin,
      y: pageHeight - 128,
      size: 8,
      font,
      color: rgb(0.35, 0.35, 0.35),
    });
  };

  drawHeader(page);

  let y = pageHeight - 170;
  for (const signer of signers) {
    if (y < 180) {
      page = pdf.addPage([pageWidth, pageHeight]);
      drawHeader(page);
      y = pageHeight - 170;
    }
    page.drawText(`${ascii(signer.role)} - ${ascii(signer.name)}`, {
      x: margin,
      y,
      size: 12,
      font: bold,
      color: rgb(0.05, 0.05, 0.05),
    });
    y -= 22;

    page.drawText(`Signed: ${ascii(signer.signedAt)}`, {
      x: margin,
      y,
      size: 9,
      font,
      color: rgb(0.25, 0.25, 0.25),
    });
    y -= 16;
    page.drawText(`Consent: ${ascii(signer.consentVersion)} | Identity: ${ascii(signer.identityProvider)}`, {
      x: margin,
      y,
      size: 9,
      font,
      color: rgb(0.25, 0.25, 0.25),
    });
    y -= 25;

    if (signer.method === "DRAWN" && signer.signatureImageBytes) {
      const image = await pdf.embedPng(signer.signatureImageBytes);
      page.drawImage(image, {
        x: margin,
        y: y - 52,
        width: 190,
        height: 58,
      });
      y -= 82;
    } else {
      const typed = ascii(signer.typedSignature ?? "");
      page.drawText(typed || "[Typed signature]", {
        x: margin,
        y,
        size: 22,
        font: signatureFont,
        color: rgb(0.05, 0.05, 0.05),
      });
      y -= 45;
    }

    page.drawLine({
      start: { x: margin, y: y - 8 },
      end: { x: pageWidth - margin, y: y - 8 },
      thickness: 0.5,
      color: rgb(0.72, 0.72, 0.72),
    });
    y -= 22;
  }

  const disclaimer = wrapText(
    "This certificate records the electronic signature event and the original document hash. Legal enforceability remains subject to applicable law and legal review.",
    92,
  );
  let disclaimerY = 70;
  for (const line of disclaimer) {
    page.drawText(line, {
      x: margin,
      y: disclaimerY,
      size: 8,
      font,
      color: rgb(0.35, 0.35, 0.35),
    });
    disclaimerY -= 11;
  }

  return new Uint8Array(
    await pdf.save({ useObjectStreams: true }),
  );
};
