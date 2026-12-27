import {
  PDFDocument,
  StandardFonts,
  rgb,
  PDFName,
  PDFRef,
  moveTo,
  lineTo,
  stroke,
  setLineWidth,
  setStrokingColor,
  setLineCap,
  LineCapStyle,
} from "pdf-lib";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";

// Coordinates on the 2026 WP form at 1.5 PDF.js scale. Render at double resolution for printing.
type Field = { name: string; x: number; y: number; w: number; h: number; box?: boolean };
const legacyFields: Field[] = [
  { name: "Employer name", x: 163, y: 210, w: 324, h: 18 },
  { name: "Employer ID", x: 163, y: 231, w: 324, h: 18 },
  { name: "Employer Citizen", x: 172, y: 254, w: 12, h: 12, box: true },
  { name: "Employer PR", x: 316, y: 254, w: 12, h: 12, box: true },
  { name: "Employer Pass", x: 172, y: 279, w: 12, h: 12, box: true },
  { name: "Employer Other", x: 316, y: 279, w: 12, h: 12, box: true },
  { name: "Employer status details", x: 385, y: 275, w: 81, h: 15 },
  { name: "Employer passport", x: 148, y: 305, w: 127, h: 18 },
  { name: "Employer expiry", x: 341, y: 305, w: 146, h: 18 },
  { name: "Employer nationality", x: 163, y: 326, w: 324, h: 18 },
  { name: "Employer birth date", x: 163, y: 369, w: 324, h: 18 },
  { name: "Employer mobile", x: 379, y: 391, w: 108, h: 18 },
  { name: "Employer job", x: 163, y: 413, w: 180, h: 18 },
  { name: "Employer company", x: 348, y: 413, w: 139, h: 18 },
  { name: "Employer email", x: 163, y: 434, w: 324, h: 18 },
  { name: "Employer income", x: 240, y: 477, w: 103, h: 18 },
  { name: "Employer tax year", x: 400, y: 477, w: 87, h: 18 },
  { name: "Spouse name", x: 492, y: 210, w: 352, h: 18 },
  { name: "Spouse ID", x: 492, y: 231, w: 352, h: 18 },
  { name: "Spouse Citizen", x: 501, y: 254, w: 12, h: 12, box: true },
  { name: "Spouse PR", x: 645, y: 254, w: 12, h: 12, box: true },
  { name: "Spouse Pass", x: 501, y: 279, w: 12, h: 12, box: true },
  { name: "Spouse Other", x: 645, y: 279, w: 12, h: 12, box: true },
  { name: "Spouse status details", x: 711, y: 275, w: 80, h: 15 },
  { name: "Spouse passport", x: 592, y: 305, w: 106, h: 18 },
  { name: "Spouse expiry", x: 761, y: 305, w: 83, h: 18 },
  { name: "Spouse nationality", x: 492, y: 326, w: 352, h: 18 },
  { name: "Spouse birth date", x: 492, y: 369, w: 352, h: 18 },
  { name: "Spouse mobile", x: 590, y: 391, w: 253, h: 18 },
  { name: "Spouse job", x: 492, y: 413, w: 180, h: 18 },
  { name: "Spouse company", x: 677, y: 413, w: 167, h: 18 },
  { name: "Spouse email", x: 492, y: 434, w: 352, h: 18 },
  { name: "Spouse income", x: 556, y: 477, w: 117, h: 18 },
  { name: "Spouse tax year", x: 736, y: 477, w: 108, h: 18 },
  { name: "Address", x: 163, y: 348, w: 681, h: 18 },
  { name: "Home phone", x: 163, y: 391, w: 112, h: 18 },
  { name: "Income details", x: 723, y: 456, w: 121, h: 18 },
  { name: "Rooms", x: 289, y: 498, w: 37, h: 16 },
  { name: "HDB", x: 232, y: 500, w: 12, h: 12, box: true },
  { name: "Condo", x: 427, y: 500, w: 12, h: 12, box: true },
  { name: "Terrace", x: 535, y: 500, w: 12, h: 12, box: true },
  { name: "Bungalow", x: 652, y: 500, w: 12, h: 12, box: true },
  { name: "Family 1 Name", x: 48, y: 605, w: 354, h: 18 },
  { name: "Family 1 Relationship", x: 407, y: 605, w: 144, h: 18 },
  { name: "Family 1 ID", x: 556, y: 605, w: 144, h: 18 },
  { name: "Family 1 Birth date", x: 705, y: 605, w: 139, h: 18 },
  { name: "Family 2 Name", x: 48, y: 626.4, w: 354, h: 18 },
  { name: "Family 2 Relationship", x: 407, y: 626.4, w: 144, h: 18 },
  { name: "Family 2 ID", x: 556, y: 626.4, w: 144, h: 18 },
  { name: "Family 2 Birth date", x: 705, y: 626.4, w: 139, h: 18 },
  { name: "Family 3 Name", x: 48, y: 647.8, w: 354, h: 18 },
  { name: "Family 3 Relationship", x: 407, y: 647.8, w: 144, h: 18 },
  { name: "Family 3 ID", x: 556, y: 647.8, w: 144, h: 18 },
  { name: "Family 3 Birth date", x: 705, y: 647.8, w: 139, h: 18 },
  { name: "Family 4 Name", x: 48, y: 669.2, w: 354, h: 18 },
  { name: "Family 4 Relationship", x: 407, y: 669.2, w: 144, h: 18 },
  { name: "Family 4 ID", x: 556, y: 669.2, w: 144, h: 18 },
  { name: "Family 4 Birth date", x: 705, y: 669.2, w: 139, h: 18 },
  { name: "Family count", x: 470, y: 691, w: 374, h: 18 },
  { name: "New", x: 48, y: 735, w: 12, h: 12, box: true },
  { name: "Additional", x: 235, y: 738, w: 12, h: 12, box: true },
  { name: "Replacement", x: 460, y: 738, w: 12, h: 12, box: true },
  { name: "Application remarks", x: 731, y: 735, w: 113, h: 18 },
  { name: "Existing maid name", x: 197, y: 764, w: 294, h: 18 },
  { name: "Existing WP", x: 551, y: 764, w: 105, h: 18 },
  { name: "Existing FIN", x: 718, y: 764, w: 126, h: 18 },
  { name: "Transfer", x: 172, y: 838, w: 12, h: 12, box: true },
  { name: "Overseas", x: 172, y: 859, w: 12, h: 12, box: true },
  { name: "WP number", x: 294, y: 835, w: 215, h: 18 },
  { name: "FIN", x: 577, y: 835, w: 267, h: 18 },
  { name: "Employer of maid", x: 354, y: 857, w: 155, h: 18 },
  { name: "Placement fee", x: 640, y: 857, w: 204, h: 18 },
  { name: "Filipino", x: 119, y: 881, w: 12, h: 12, box: true },
  { name: "Myanmar", x: 219, y: 881, w: 12, h: 12, box: true },
  { name: "Indian", x: 339, y: 881, w: 12, h: 12, box: true },
  { name: "Other nationality", x: 425, y: 881, w: 12, h: 12, box: true },
  { name: "Province", x: 640, y: 879, w: 204, h: 18 },
  { name: "Maid name", x: 104, y: 900, w: 405, h: 18 },
  { name: "Passport", x: 575, y: 900, w: 96, h: 18 },
  { name: "Expiry", x: 767, y: 900, w: 77, h: 18 },
  { name: "Married", x: 172, y: 923, w: 12, h: 12, box: true },
  { name: "Single", x: 260, y: 923, w: 12, h: 12, box: true },
  { name: "Divorced", x: 337, y: 923, w: 12, h: 12, box: true },
  { name: "Separated", x: 427, y: 923, w: 12, h: 12, box: true },
  { name: "Social", x: 570, y: 923, w: 12, h: 12, box: true },
  { name: "WP holder", x: 645, y: 923, w: 12, h: 12, box: true },
  { name: "NIS", x: 760, y: 923, w: 12, h: 12, box: true },
  { name: "Other visit", x: 823, y: 923, w: 12, h: 12, box: true },
  { name: "Buddhist", x: 131, y: 944, w: 12, h: 12, box: true },
  { name: "Christian", x: 232, y: 944, w: 12, h: 12, box: true },
  { name: "Muslim", x: 327, y: 944, w: 12, h: 12, box: true },
  { name: "Hindu", x: 409, y: 944, w: 12, h: 12, box: true },
  { name: "Maid birth date", x: 623, y: 943, w: 221, h: 18 },
  { name: "Primary", x: 144, y: 966, w: 12, h: 12, box: true },
  { name: "Secondary", x: 232, y: 966, w: 12, h: 12, box: true },
  { name: "College", x: 327, y: 966, w: 12, h: 12, box: true },
  { name: "University", x: 415, y: 966, w: 12, h: 12, box: true },
  { name: "Salary", x: 635, y: 964, w: 209, h: 18 },
  { name: "Authorisation name", x: 77, y: 987, w: 241, h: 17 },
  { name: "Authorisation ID", x: 445, y: 987, w: 89, h: 17 },
  { name: "Marriage answer", x: 752, y: 1180, w: 93, h: 18 },
  { name: "Measles answer", x: 752, y: 1208, w: 93, h: 18 },
  { name: "Income evidence", x: 163, y: 456, w: 324, h: 18 },
  { name: "Income frequency", x: 492, y: 456, w: 226, h: 18 },
];
// The annotated template prints these choices on the page. Older exports
// replaced them with text fields, so keep those documents editable as well.
function mark(name: string, x: number, y: number): Field {
  return { name, x, y, w: 12, h: 12, box: true };
}
const printedFields = [
  ...legacyFields.filter((f) => !["Income evidence", "Income frequency", "Measles answer"].includes(f.name)),
  mark("NOA", 182, 458),
  mark("Declaration", 252, 458),
  mark("Company letter", 350, 458),
  mark("Other evidence", 440, 458),
  mark("Strike monthly", 514, 458),
  mark("Marriage yes", 692, 1181),
  mark("Marriage no", 729, 1181),
  mark("Measles yes", 810, 1207),
  mark("Measles no", 844, 1195),
];

// Use the original page's lettering, rules and square outlines. Render only
// fixed annotations so replacing a value cannot leave its old appearance behind.
const fixedLabels = [
  [498, 305],
  [704, 305],
  [492, 455],
  [161, 476],
  [43, 766],
  [495, 767],
  [661, 766],
  [643, 738],
  [55, 856],
  [492, 475],
  [355, 475],
  [689, 476],
  [521, 876],
  [55, 1184],
  [56, 1204],
  [519, 859],
];
async function renderTemplate(bytes: ArrayBuffer, keep: Set<string>) {
  const pdf = await PDFDocument.load(bytes);
  const page = pdf.getPage(0);
  const refs =
    page.node
      .Annots()
      ?.asArray()
      .filter((ref) => ref instanceof PDFRef && keep.has(ref.objectNumber + "R" + (ref.generationNumber || ""))) ??
    [];
  page.node.set(PDFName.of("Annots"), pdf.context.obj(refs));
  const task = getDocument({ data: await pdf.save(), isEvalSupported: false, verbosity: 0 });
  try {
    const pg = await (await task.promise).getPage(1);
    const viewport = pg.getViewport({ scale: 3 });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await pg.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    return canvas;
  } finally {
    await task.destroy();
  }
}

// Text origins and ink strokes use the same coordinates on screen and in PDF appearances.
const inset: Record<string, number> = {
  "Employer name": 5,
  "Employer ID": 5,
  "Employer email": 7,
  "Employer birth date": 9,
  "Spouse status details": 12,
  Address: 4,
  "Income details": 6,
  Rooms: 12,
  "Family 1 Name": 6,
  "WP number": 5,
  FIN: 6,
  "Placement fee": 8,
  Province: 5,
  "Maid name": 13,
  "Maid birth date": 7,
  Salary: 6,
};
export function textLayout(f: Field) {
  const left = inset[f.name] ?? 0;
  return { x: f.x + left, y: f.y, w: f.w - left, h: f.h, size: f.name === "Employer email" ? 13.5 : 15 };
}
const strokes: Record<string, number[]> = {
  "Employer Citizen": [-8, 7, -3, 12, 18, -9],
  Additional: [0, 8, 4, 14, 23, -3],
  HDB: [-4, 8, 1, 12, 17, -2],
  Overseas: [-7, 13, -2, 17, 11, 1],
  Indian: [-1, 7, 4, 15, 17, -7],
  "Other visit": [0, 15, 6, 22, 19, -2],
  Married: [-1, 10, 4, 16, 15, -3],
  Buddhist: [-5, 11, 0, 14, 16, -6],
  Secondary: [-1, 6, 5, 12, 16, -8],
  Declaration: [-5, 11, 0, 16, 21, -5],
  "Strike monthly": [-26, 7, 0, 7, 37, 7],
  "Measles no": [0, 7, 4, 14, 16, -7],
};
export function ink(f: Field) {
  const [a, b, c, d, e, g] = strokes[f.name] ?? [-2, 8, 3, 14, 18, -5];
  const x = Math.min(a, c, e) - 2,
    y = Math.min(b, d, g) - 2;
  return {
    x: f.x + x,
    y: f.y + y,
    w: Math.max(a, c, e) - x + 2,
    h: Math.max(b, d, g) - y + 2,
    points: [
      [a - x, b - y],
      [c - x, d - y],
      [e - x, g - y],
    ],
  };
}
export type Values = Map<string, string | boolean>;
export async function readDraft(file: File) {
  GlobalWorkerOptions.workerSrc = worker;
  if (file.size > 10 * 1024 * 1024) throw Error("Choose a PDF under 10 MB.");
  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
    verbosity: 0,
  });
  try {
    const doc = await task.promise;
    const unsupported =
      "Choose the matching single-page annotated WP draft or a PDF saved by this editor. Scanned or flattened copies are unsupported.";
    if (doc.numPages !== 1) throw Error(unsupported);
    const page = await doc.getPage(1),
      v = page.getViewport({ scale: 1.5 });
    const ann = await page.getAnnotations(),
      widgets = new Map(ann.filter((a) => a.subtype === "Widget").map((a) => [a.fieldName, a.fieldValue]));
    const fields = widgets.has("Income evidence") ? legacyFields : printedFields;
    const saved = fields.every((f) => widgets.has(f.name));
    const content = (await page.getTextContent()).items
      .map((i) => ("str" in i ? i.str : ""))
      .join("")
      .replace(/[^a-z]/gi, "")
      .toUpperCase();
    if (
      Math.abs(v.width - 893) > 2 ||
      Math.abs(v.height - 1263) > 2 ||
      (!saved &&
        (!content.includes("WORKPERMITDRAFT") ||
          !content.includes("PARTICULARSOFMAID") ||
          !ann.some((a) => a.subtype === "FreeText")))
    )
      throw Error(unsupported);
    async function render(mode) {
      const c = document.createElement("canvas"),
        viewport = page.getViewport({ scale: 3 });
      c.width = Math.ceil(viewport.width);
      c.height = Math.ceil(viewport.height);
      await page.render({ canvasContext: c.getContext("2d"), viewport, annotationMode: mode }).promise;
      return c;
    }
    const fixed = new Set<string>();
    for (const a of ann) {
      const [x, , , y] = v.convertToViewportRectangle(a.rect);
      if (
        a.subtype === "Square" ||
        (a.subtype === "Line" && Math.abs(y - 456) > 4) ||
        (a.subtype === "FreeText" &&
          fixedLabels.some(([left, top]) => Math.abs(x - left) < 3 && Math.abs(y - top) < 3))
      )
        fixed.add(a.id);
    }
    const base = saved ? await render(0) : await renderTemplate(await file.arrayBuffer(), fixed);
    const source = await render(1);
    const ctx = base.getContext("2d");
    ctx.scale(2, 2);
    // The date-required heading is printed on the template, separate from its field.
    ctx.fillStyle = "white";
    ctx.fillRect(480, 136, 372, 41);
    // Flatten the signing row from the rendered original, including legacy date
    // widgets. Stop above the editable marriage ticks on the right.
    ctx.drawImage(source, 80, 2076, 1612, 256, 40, 1038, 806, 128);
    ctx.drawImage(source, 680, 2332, 476, 28, 340, 1166, 238, 14);
    const values = new Map<string, string | boolean>();
    if (saved) {
      for (const f of fields) {
        const val = widgets.get(f.name);
        values.set(f.name, f.box ? !!val && val !== "Off" : val);
      }
    } else {
      for (const a of ann) {
        if (fixed.has(a.id)) continue;
        if (a.subtype === "Line" && Math.abs(v.convertToViewportRectangle(a.rect)[3] - 456) < 4)
          values.set("Strike monthly", true);
        const [x, b, r, y] = v.convertToViewportRectangle(a.rect);
        if (a.subtype === "Ink") {
          const cx = (x + r) / 2,
            cy = (b + y) / 2;
          const hit = fields.find((f) => f.box && Math.abs(cx - f.x - 6) < 12 && Math.abs(cy - f.y - 6) < 10);
          if (hit) values.set(hit.name, true);
          continue;
        }
        if (a.subtype !== "FreeText") continue;
        const lines = (a.contentsObj?.str || "")
          .split(/[\r\n]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (!lines.length) continue;
        if (y > 1182 && x < 80) continue;
        lines.forEach((s, j) => {
          const top = y + j * 18;
          const hit = fields
            .filter((f) => !f.box && x >= f.x - 3 && x < f.x + f.w && Math.abs(f.y - top) < 9)
            .sort((a, b) => Math.abs(a.y - top) - Math.abs(b.y - top))[0];
          if (hit) values.set(hit.name, s);
        });
      }
    }

    return { base, source, values, fields };
  } finally {
    await task.destroy();
  }
}

export type SavedPdfDraft = { id: string; reference: string; values: Record<string, string | boolean> };

export async function loadSavedDraft(saved: SavedPdfDraft, signal?: AbortSignal) {
  const response = await fetch(`/api/work-permit-applications/${encodeURIComponent(saved.id)}/documents/source`, {
    headers: getAgencyAdminAuthHeaders(), signal,
  });
  if (!response.ok) throw Error("Could not retrieve the saved source PDF. Please try again.");
  const draft = await readDraft(new File([await response.blob()], "source.pdf", { type: "application/pdf" }));
  // Replace the whole map so cleared text and unticked boxes stay cleared.
  draft.values = new Map(Object.entries(saved.values));
  return draft;
}

type DraftFormat = "filled" | "editable";

export async function downloadSavedDraft(
  saved: SavedPdfDraft,
  loaded?: Awaited<ReturnType<typeof readDraft>>,
  format: DraftFormat = "filled",
) {
  const draft = loaded ?? await loadSavedDraft(saved);
  const blob = await exportDraft(draft.base, new Map(Object.entries(saved.values)), draft.fields, format);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  const reference = saved.reference.trim().replace(/[^a-zA-Z0-9_-]+/g, "-") || "work-permit";
  link.download = `${reference}-draft-${format}.pdf`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

export async function exportDraft(
  background: HTMLCanvasElement,
  values: Values,
  fields: Field[],
  format: DraftFormat = "filled",
) {
  const doc = await PDFDocument.create(),
    page = doc.addPage([595.32, 841.92]),
    form = doc.getForm(),
    font = await doc.embedFont(StandardFonts.HelveticaBold);
  page.drawImage(await doc.embedPng(background.toDataURL()), { x: 0, y: 0, width: 595.32, height: 841.92 });
  for (const f of fields) {
    const value = values.get(f.name),
      text = String(value ?? ""),
      rect = f.box ? ink(f) : textLayout(f),
      o = {
        x: rect.x / 1.5,
        y: 841.92 - (rect.y + rect.h) / 1.5,
        width: rect.w / 1.5,
        height: rect.h / 1.5,
        textColor: rgb(0, 0, 0),
        backgroundColor: undefined,
        borderColor: undefined,
        borderWidth: 0,
      };
    if (f.box) {
      const b = form.createCheckBox(f.name);
      b.addToPage(page, o);
      if (value) b.check();
      const [[x1, y1], [x2, y2], [x3, y3]] = ink(f).points;
      b.updateAppearances(() => ({
        off: [],
        on: [
          setStrokingColor(rgb(0.15, 0.18, 0.38)),
          setLineWidth(1.85),
          setLineCap(LineCapStyle.Round),
          moveTo(x1 / 1.5, o.height - y1 / 1.5),
          lineTo(x2 / 1.5, o.height - y2 / 1.5),
          lineTo(x3 / 1.5, o.height - y3 / 1.5),
          stroke(),
        ],
      }));
    } else {
      const t = form.createTextField(f.name);
      t.addToPage(page, { ...o, font });
      let width;
      try {
        width = font.widthOfTextAtSize(text, 1);
      } catch {
        throw Error("Unsupported characters in " + f.name + ". Use Latin text for PDF export.");
      }
      const size = Math.min(textLayout(f).size / 1.5, (o.width - 0.5) / Math.max(1, width));
      if (size < 4) throw Error("Shorten " + f.name + " to fit the printed field.");
      t.setFontSize(size);
      t.setText(text);
    }
  }
  form.updateFieldAppearances(font);
  // Some viewers and print paths skip widgets. Paint their existing appearances
  // into the page, preserving our custom ticks and the selected checkbox states.
  if (format === "filled") form.flatten({ updateFieldAppearances: false });
  return new Blob([new Uint8Array(await doc.save())], { type: "application/pdf" });
}
