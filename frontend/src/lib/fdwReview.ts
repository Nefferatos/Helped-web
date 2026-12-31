import { supportingInk, tickAppearance } from "./formInk";
import data from "./fdwReviewData.json";
import { getAgencyAdminAuthHeaders } from "./agencyAdminAuth";
export const { pages, seed } = data;
export const docs: Record<number, string> = data.docs;
export type Page = (typeof pages)[number];
export type Field = { k: string; x: number; y: number; w: number; h: number; box?: boolean };
export type Values = Record<string, string | boolean>;
export const sharedKeys = Object.keys(seed).filter((key) => !key.endsWith("1"));
const labels: Record<string, string> = data.labels;
export const label = (k: string) =>
  labels[k] || k[0].toUpperCase() + k.slice(1).replace(/([a-z])([A-Z])/g, "$1 $2");
export const key = (p: Page) => p.n + "-" + p.i;
export const list = (p: Page): Field[] => (data.map as Record<string, Field[]>)[key(p)] ?? [];
// Point sizes belong to the template, never to the typed value.
const compactFields: Record<string, number> = {
  "3:agencyAddress": 6.5,
  "3:address": 8.5,
  "3:Refund amount": 7.5,
  "3:Governing terms": 9,
};
export function fieldSize(documentId: number, f: Field) {
  return compactFields[documentId + ":" + f.k] ?? Math.min(10, f.h - 1);
}
export const derived = new Set(["empLast", "wpLast", "agencyInfo"]);
export function read(values: Values, k: string) {
  if (k === "empLast") return String(values.id || values.empLast || "").slice(-4);
  if (k === "wpLast") return String(values.wp || values.wpLast || "").slice(-4);
  if (k === "agencyInfo") return [values.agency, values.licence].filter(Boolean).join(" / ");
  return values[k] ?? "";
}
export function parseDraft(text: string): Values {
  const { type, values } = JSON.parse(text);
  if (type !== "fdw-review-1" || !values || typeof values !== "object" || Array.isArray(values))
    throw Error("Choose a draft JSON file saved by the 11-form editor.");
  const types = new Map<string, string>(sharedKeys.map((k) => [k, "string"]));
  for (const f of pages.flatMap(list)) types.set(f.k, f.box ? "boolean" : "string");
  for (const [k, v] of Object.entries(values))
    if (types.get(k) !== typeof v || String(v).length > 140)
      throw Error("Invalid draft field. Choose an unmodified draft JSON file.");
  return values;
}
export async function loadPage(page: Page) {
  const res = await fetch("/api/fdw-review/" + key(page) + ".jpg", {
    headers: getAgencyAdminAuthHeaders(),
    cache: "no-store",
  });
  if (!res.ok || !res.headers.get("content-type")?.startsWith("image/jpeg"))
    throw Error("Cannot load this template. Check your agency login and try again.");
  return res.blob();
}
export function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export async function generate(
  n: number | number[],
  editable: boolean,
  values: Values,
  load: (p: Page) => Promise<Blob>,
  fitText = false,
) {
  const PDFLib = await import("pdf-lib");

  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const pdf = await PDFDocument.create(),
    font = await pdf.embedFont(StandardFonts.HelveticaBold),
    form = pdf.getForm();
  pdf.setTitle(((typeof n === "number" && docs[n]) || "Case forms") + " - unsigned review sample");
  const selected = pages.filter((q) => (Array.isArray(n) ? n.includes(q.n) : !n || q.n === n));
  const images: Blob[] = [];
  for (let start = 0; start < selected.length; start += 4)
    images.push(...(await Promise.all(selected.slice(start, start + 4).map(load))));
  for (const [index, p] of selected.entries()) {
    const pg = pdf.addPage([p.w, p.h]);
    pg.drawImage(await pdf.embedJpg(await images[index].arrayBuffer()), { x: 0, y: 0, width: p.w, height: p.h });
    // The sample scan has a preprinted amount in the WP application fee cell.
    // Do not carry that sample charge into another contract.
    if (p.n === 4 && fitText) {
      pg.drawRectangle({ x: 434.5, y: p.h - 273, width: 58, height: 7.4, color: rgb(1, 1, 1) });
    }
    for (const f of list(p)) {
      const val = read(values, f.k),
        opt = {
          x: f.x,
          y: p.h - f.y - f.h,
          width: f.w,
          height: f.h,
          borderWidth: 0,
          borderColor: undefined,
          backgroundColor: undefined,
          textColor: rgb(0, 0, 0),
        };
      if (f.box) {
        const mark = supportingInk(f);
        if (!editable && fitText) {
          if (val) pg.pushOperators(PDFLib.pushGraphicsState(), PDFLib.translate(mark.x,p.h-mark.y-mark.h), ...tickAppearance(mark).on, PDFLib.popGraphicsState());
          continue;
        }
        const b = form.createCheckBox(f.k);
        b.addToPage(pg, { ...opt, x: mark.x, y: p.h - mark.y - mark.h, width: mark.w, height: mark.h });
        if (val) b.check();
        b.updateAppearances(() => tickAppearance(mark));
      } else {
        let width;
        try {
          width = font.widthOfTextAtSize(String(val), 1);
        } catch {
          throw Error("Use Latin characters in " + label(f.k) + " for this preview.");
        }
        const usual = fieldSize(p.n, f);
        const size = fitText && width ? Math.min(usual, (f.w - 2) / width) : usual;
        if (size < Math.min(5, usual) || width * size > f.w - 1.99)
          throw Error("Please shorten " + label(f.k) + " on " + docs[p.n] + ", page " + p.i + ".");
        if (!editable && fitText) {
          if (val) pg.drawText(String(val),{font,size,x:f.x+1,y:opt.y+(f.h-size)/2+size*0.15});
          continue;
        }
        const field = form.getFieldMaybe(f.k) ? form.getTextField(f.k) : form.createTextField(f.k);
        field.addToPage(pg, { ...opt, font });
        field.setFontSize(size);
        // Shared fields may have different printed sizes on different pages.
        field.acroField
          .getWidgets()
          .at(-1)!
          .setDefaultAppearance("/" + font.name + " " + size + " Tf 0 g");
        if (val) field.setText(String(val));
        if (derived.has(f.k)) field.enableReadOnly();
      }
    }
  }
  form.updateFieldAppearances(font);
  if (!editable) form.flatten({ updateFieldAppearances: false });
  return pdf.save();
}
