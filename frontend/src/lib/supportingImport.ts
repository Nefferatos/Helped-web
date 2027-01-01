import { supportingInk } from "./formInk";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { derived, key, list, originalList, pages, type Values } from "./fdwReview";

export type ImportedForm = { documentId: number; values: Values; file: File };

// FreeText anchors in PDF points from the top left. Several annotations span
// multiple lines or columns. Only named fields may be imported, never artwork.
type Anchor = [number, number, ...string[]];
const anchors: Record<string, Anchor[]> = {
  "2-1": [
    [259, 416, "agencyInfo"],
    [169, 255, "employer", "id"],
    [169, 298, "phone"],
    [92, 376, "worker"],
    [323, 375, "wp"],
    [425, 376, "transaction"],
  ],
  "3-1": [
    [226, 41, "ref"],
    [218, 95, "date"],
    [373, 115, "agency"],
    [374, 131, "licence"],
    [374, 147, "agencyAddress"],
    [374, 184, "employer", "id", "address"],
    [181, 398, "work"],
    [380, 434, "Handover period"],
    [253, 577, "fee"],
    [213, 605, "Deposit"],
    [227, 634, "Balance"],
    [277, 674, "placement"],
    [453, 703, "Service portion"],
    [460, 716, "Loan portion"],
    [453, 730, "Recovery"],
  ],
  "3-2": [
    [371, 285, "Refund clause"],
    [414, 368, "Replacement count"],
    [375, 382, "Period in months"],
    [237, 431, "Minimum days"],
    [291, 577, "Request days"],
    [209, 599, "Notice period"],
  ],
  "3-3": [
    [388, 245, "Return period"],
    [424, 260, "Fee percentage"],
    [236, 271, "Refund amount"],
  ],
  "3-4": [
    [299, 12, "Refund period"],
    [298, 330, "Effective weeks"],
    [304, 610, "Penalty"],
    [131, 730, "Insurance amount"],
  ],
  "3-5": [
    [224, 425, "Governing terms"],
    [407, 747, "Notice days"],
  ],
  "4-1": [
    [224, 148, "worker"],
    [224, 179, "passport"],
    [438, 147, "date"],
    [223, 192, "salary"],
    [447, 241, "Price line 1"],
    [448, 248, "Price line 2"],
    [447, 296, "Price line 7"],
    [444, 447, "fee"],
    [439, 557, "placement"],
    [102, 724, "employer", "id"],
  ],
  "7-1": [
    [229, 57, "agency"],
    [229, 71, "licence"],
    [231, 81, "ref"],
    [225, 211, "employer", "id", "address"],
    [225, 269, "worker", "wp", "passport"],
    [309, 478, "salary"],
  ],
  "7-2": [
    [415, 82, "Airfare"],
    [122, 370, "home"],
    [322, 370, "country"],
  ],
  "7-3": [
    [117, 256, "Household 1"],
    [116, 290, "Household 4"],
  ],
  "8-1": [
    [81, 197, "agency", "licence"],
    [200, 454, "employer"],
    [201, 515, "empLast"],
  ],
  "8-3": [
    [192, 112, "worker"],
    [192, 168, "wpLast"],
  ],
  "9-1": [
    [262, 199, "worker", "wp"],
    [411, 200, "employer", "id"],
    [161, 388, "Rest days per month"],
    [328, 390, "Alternative day"],
    [259, 401, "Compensation"],
    [147, 642, "Variation date"],
  ],
  "10-1": [
    [191, 117, "worker"],
    [190, 144, "nationality"],
    [190, 171, "wp"],
    [187, 198, "employer"],
    [189, 225, "address"],
    [439, 145, "passport"],
  ],
  "10-2": [
    [105, 559, "employer", "id"],
    [107, 499, "worker", "passport"],
  ],
  "11-1": [
    [107, 193, "worker"],
    [290, 194, "wp"],
    [297, 208, "employer"],
    [132, 224, "address"],
    [128, 351, "worker"],
    [141, 366, "wp"],
    [140, 380, "date"],
  ],
  "12-1": [
    [193, 187, "ref"],
    [194, 205, "employer"],
    [150, 225, "address"],
    [151, 237, "Address line 2"],
    [183, 278, "worker"],
    [185, 299, "passport"],
    [376, 623, "id"],
    [422, 470, "Receipt 4"],
  ],
  "13-1": [
    [101, 214, "worker"],
    [289, 215, "wp"],
    [162, 227, "employer"],
    [363, 228, "address"],
    [90, 243, "address"],
    [169, 337, "Balance loan"],
    [169, 351, "Transfer fee"],
    [90, 403, "worker"],
    [130, 417, "wp"],
    [129, 431, "date"],
  ],
};

function history(lines: string[]) {
  const result: Values = {};
  ["wp", "worker", "dob", "sex", "fin", "passport", "nationality"].forEach((k, i) => {
    const value = lines[i]?.split(":")[1]?.trim();
    if (value && value.length <= 140) result[k] = value;
  });
  let row = 0;
  for (const line of lines) {
    const match = line.match(/^(.+?)\s+(\d+)\s+(\d{1,2}\/\w+\/\d{4})\s+(\d{1,2}\/\w+\/\d{4})\s+(.+)$/);
    if (!match || row >= 8) continue;
    row++;
    ["industry", "history", "start", "end", "duration"].forEach((k, i) => {
      result[k + row] = match[i + 1];
    });
  }
  return result;
}

export async function readSupporting(file: File): Promise<ImportedForm | null> {
  if (!file.size || file.size > 25 * 1024 * 1024) throw Error("Choose a PDF up to 25 MB.");
  GlobalWorkerOptions.workerSrc = worker;
  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
    verbosity: 0,
  });
  try {
    const pdf = await task.promise;
    let candidates = pages.filter((p) => p.i === 1 && pages.filter((q) => q.n === p.n).length === pdf.numPages);
    if (!candidates.length) return null;
    const values: Values = {};
    let documentId = 0;
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i),
        view = page.getViewport({ scale: 1 });
      const marks = (await page.getAnnotations())
        .filter((a) => ["Widget", "FreeText", "Ink"].includes(a.subtype))
        .map((a) => {
          const [x, b, r, y] = view.convertToViewportRectangle(a.rect);
          return { x, y, r, b, a };
        });
      const near = (x: number, y: number) =>
        marks.find((m) => m.a.subtype === "FreeText" && Math.abs(m.x - x) < 4 && Math.abs(m.y - y) < 3.5);
      const widget = (name: string, x: number, y: number) =>
        marks.find(
          (m) =>
            m.a.subtype === "Widget" && m.a.fieldName === name && Math.abs(m.x - x) < 2 && Math.abs(m.y - y) < 2,
        )?.a;
      const fieldWidget = (f: ReturnType<typeof list>[number]) => {
        const current = widget(f.k, f.x, f.y);
        if (current || !f.box) return current;
        const mark = supportingInk(f);
        return widget(f.k, mark.x, mark.y);
      };
      if (i === 1) {
        const lines = (await page.getTextContent()).items.flatMap((t) =>
          "str" in t && t.str.trim() ? [t.str.trim()] : [],
        );
        if (
          pdf.numPages === 1 &&
          /^WP No\./i.test(lines[0]) &&
          /^Name of Worker/i.test(lines[1]) &&
          lines.some((t) => /employment history/i.test(t))
        )
          return { file, documentId: 6, values: history(lines) };
        candidates = candidates.filter((p) => {
          const points = anchors[key(p)] || [];
          return (
            (points.length >= 2 &&
              points.filter(([x, y]) => near(x, y)).length >= Math.max(2, Math.ceil(points.length / 2))) ||
            list(p).every(fieldWidget) || originalList(p).every(fieldWidget)
          );
        });
        if (candidates.length !== 1) return null;
        documentId = candidates[0].n;
      }
      const p = pages.find((p) => p.n === documentId && p.i === i)!;
      if (Math.abs(view.width - p.w) > 3 || Math.abs(view.height - p.h) > 3) return null;
      for (const [x, y, ...names] of anchors[key(p)] || []) {
        const raw = near(x, y)?.a.contentsObj?.str?.trim();
        if (!raw) continue;
        const parts = names.length === 1 ? [raw] : raw.split(/[\r\n]+/);
        names.forEach((k, index) => {
          let value = parts[index]?.trim().replace(/\s+/g, " ");
          if (!value || value.length > 140) return;
          if (k === "agencyInfo") {
            const parts = value.split(/\s+(?:licen[cs]e\s+no\.?\s*:|\/)\s*/i);
            if (parts.length === 2) [values.agency, values.licence] = parts;
            return;
          }
          if (k === "licence") value = value.split(":").pop()!.trim();
          if (k === "address" && documentId === 13 && values.address) value = values.address + " " + value;
          if (k === "empLast" || k === "wpLast") value = value.slice(-4);
          if (values[k] && values[k] !== value && ["worker", "wp"].includes(k))
            throw Error("Repeated worker details disagree. Check the original PDF.");
          values[k] = value;
        });
      }
      const layout=list(p);
      // Archived AcroForms and annotated scans use their original page coordinates.
      for (const f of layout.every(fieldWidget)?layout:originalList(p)) {
        const w = fieldWidget(f);
        if (w) {
          if (f.box) values[f.k] = !!w.fieldValue && w.fieldValue !== "Off";
          else if (typeof w.fieldValue === "string" && w.fieldValue.length <= 140) {
            if (!derived.has(f.k)) values[f.k] = w.fieldValue;
            else if (f.k === "wpLast" || f.k === "empLast") values[f.k] = w.fieldValue.slice(-4);
            else if (f.k === "agencyInfo" && w.fieldValue.includes(" / "))
              [values.agency, values.licence] = w.fieldValue.split(" / ");
          }
        } else if (
          f.box &&
          marks.some(
            (m) =>
              m.a.subtype === "Ink" &&
              m.x <= f.x + f.w &&
              m.r >= f.x &&
              m.y <= f.y + f.h / 2 &&
              m.b >= f.y + f.h / 2,
          )
        )
          values[f.k] = true;
      }
    }
    return { file, documentId, values };
  } finally {
    await task.destroy();
  }
}
