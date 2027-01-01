import { PDFDocument, StandardFonts, rgb, type Color } from "pdf-lib";
import type { Values } from "./fdwReview";
import {
  documents,
  milestones,
  receipts,
  information,
  handoverHeading,
} from "./handoverTemplate";
import { reviewEdition } from "./contractPermit";

export async function handoverPdf(values: Values) {
  const d = await PDFDocument.create(),
    p = d.addPage([595, 842]),
    form = d.getForm();
  const reg = await d.embedFont(StandardFonts.Helvetica),
    bold = await d.embedFont(StandardFonts.HelveticaBold);
  const navy = rgb(0.06, 0.17, 0.26),
    teal = rgb(0.0, 0.38, 0.36),
    pale = rgb(0.93, 0.97, 0.97),
    ice = rgb(0.95, 0.97, 0.99),
    white = rgb(1, 1, 1);
  const box = (
    x: number,
    t: number,
    width: number,
    height: number,
    color: Color,
  ) => p.drawRectangle({ x, y: 842 - t - height, width, height, color });
  const text = (
    v: string,
    x: number,
    t: number,
    size = 9,
    font = reg,
    color = navy,
  ) => p.drawText(v, { x, y: 842 - t, font, size, color, lineHeight: 12 });

  // Repeated names and passport numbers share one field and one font size.
  const widths = new Map<string, number>();
  function input(k: string, x: number, t: number, width: number) {
    const field = form.getFieldMaybe(k)
      ? form.getTextField(k)
      : form.createTextField(k);
    field.addToPage(p, {
      x,
      y: 842 - t - 17,
      width,
      height: 17,
      borderWidth: 0,
      backgroundColor: ice,
      font: bold,
      textColor: navy,
    });
    widths.set(k, Math.min(widths.get(k) ?? width, width));
  }
  function bar(x: number, y: number, w: number, title: string) {
    box(x, y, w, 22, pale);
    text(title, x + 9, y + 15, 10, bold, teal);
  }
  box(0, 0, 595, 82, navy);
  box(0, 0, 8, 82, teal);
  const agency = String(values.agency || "Employment agency").toUpperCase();
  text(
    agency,
    32,
    24,
    Math.min(9, 290 / bold.widthOfTextAtSize(agency, 1)),
    bold,
    white,
  );
  text(reviewEdition + " Review Edition", 352, 24, 9, bold, white);
  text("Handover Form", 32, 51, 23, bold, white);
  text(handoverHeading, 32, 69, 8, reg, white);
  text("12", 523, 51, 27, bold, white);
  bar(32, 98, 275, "01    Information");
  bar(322, 98, 241, "02    Facilitation");
  text("Date", 518, 113, 9, bold, teal);
  information.forEach(([label, key], i) => {
    text(label, 32, 138 + i * 22);
    input(key, 111, 126 + i * 22, 196);
  });
  milestones.forEach((v, i) => {
    text(v, 331, 138 + i * 22);
    input("Milestone " + (i + 1), 475, 126 + i * 22, 88);
  });
  bar(32, 290, 275, "03    Documents required for the purpose of");
  text("Application of Work Permit (Confidential)", 32, 328, 9, bold, teal);
  bar(322, 290, 241, "04    Handing over of FDW and");
  text("Documents to Employer", 331, 326, 9, bold, teal);
  text("DESCRIPTION", 331, 346, 8, bold, teal);
  text("DATE / SIGNATURE", 475, 346, 8, bold, teal);
  documents.forEach((v, i) => {
    const t = 346 + i * 23 + (i >= 4 ? 22 : 0) + (i === 8 ? 26 : 0);
    const key = "Document " + (i + 1);
    const check = form.createCheckBox(key);
    check.addToPage(p, {
      x: 33,
      y: 842 - t - 2,
      width: 10,
      height: 10,
      borderWidth: 0.7,
      borderColor: teal,
    });
    if (values[key] === true) check.check();
    text(v, 50, t, 9);
  });
  text("For Foreign Employer", 32, 438, 9, bold, teal);
  receipts.forEach((v, i) => {
    text(v, 331, 367 + i * 34);
    input("Receipt " + (i + 1), 475, 355 + i * 34, 88);
  });
  bar(32, 601, 531, "05    Confirmation");
  text("I,", 32, 647);
  input("employer", 43, 635, 210);
  text(", NRIC/Passport No.", 255, 647);
  input("id", 343, 635, 170);
  text("hereby", 520, 647);
  text("confirm that", 32, 672);
  input("worker", 88, 660, 169);
  text("(Name of FDW), Passport No.", 260, 672);
  input("passport", 385, 660, 178);
  text(
    "is the FDW selected by me and I take custody and responsibility of the FDW with effect from",
    32,
    697,
  );
  input("Placement date", 407, 685, 156);
  box(32, 762, 213, 0.7, navy);
  text("Signature & Name of Employer", 32, 777);
  box(32, 798, 531, 1, teal);
  text("UNSIGNED    /    FOR REVIEW ONLY", 32, 816, 8, bold, teal);
  text("01   /   01", 525, 816, 8);
  for (const [key, width] of widths) {
    const val = String(values[key] ?? "").trim();
    const field = form.getTextField(key);
    const size = Math.min(
      9,
      (width - 4) / (bold.widthOfTextAtSize(val, 1) || 1),
    );
    if (size < 5)
      throw Error("The " + key + " entry is too long for the handover form.");
    field.setFontSize(size);
    field.setText(val);
  }
  form.updateFieldAppearances(bold);
  return new Blob([new Uint8Array(await d.save())], {
    type: "application/pdf",
  });
}
