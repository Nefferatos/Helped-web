import { PDFDocument, rgb, StandardFonts, type PDFPage } from "pdf-lib";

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
  const font = await pdf.embedFont(StandardFonts.Helvetica);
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
        size: 18,
        font,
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
