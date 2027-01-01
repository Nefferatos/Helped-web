import { sheets, sheetId } from "./agencySheets";
import { reviewCategories, type ContractAttachment } from "./contractPermit";
import type { Values } from "./workPermitEditablePdf";

export function fillableId(file: ContractAttachment) {
  if (
    !/\.pdf$/i.test(file.name) ||
    /(?:^|[ /_-])(?:signed|finalized|completed|in-person-generated)(?:[ /_.-]|$)/i.test(
      file.url + " " + file.name,
    )
  )
    return 0;
  const sheet=sheetId(file.category,file.name);
  if(sheet)return sheet;
  if(file.category==="Insurance Form" && /^Vintage Maid insurance proposal - /i.test(file.name))return 5;
  return (
    Number(
      Object.keys(reviewCategories).find(
        (k) => reviewCategories[Number(k)] === file.category,
      ),
    ) || 0
  );
}
export const isManualRevision = (name: string) =>
  / - fillable revision \d+\.pdf$/i.test(name);
export function revisionName(
  id: number,
  title: string,
  ref: string,
  files: ContractAttachment[],
) {
  const prefix =
    title +
    " - " +
    ref.replace(/[^a-z0-9_-]+/gi, "-").slice(0, 72) +
    " - Fillable revision ";
  const last = files
    .filter(
      (f) => f.category === (id === 5 ? "Insurance Form" : sheets[id]?.category ?? reviewCategories[id]) && isManualRevision(f.name),
    )
    .reduce(
      (n, f) => Math.max(n, Number(f.name.match(/(\d+)\.pdf$/i)?.[1]) || 0),
      0,
    );
  return prefix + (last + 1) + ".pdf";
}

const protectedName =
  /signature|signed by|sign here|witness sign|stamp|initials|signing date/i;
export type LayoutField = {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  box: boolean;
  size: number;
};
export async function openFields(blob: Blob) {
  const {
    PDFDocument,
    PDFTextField,
    PDFCheckBox,
    PDFSignature,
    PDFName,
    StandardFonts,
  } = await import("pdf-lib");
  const bytes = await blob.arrayBuffer();
  const pdf = await PDFDocument.load(bytes);
  if (pdf.catalog.getAcroForm()?.dict.has(PDFName.of("XFA")))
    throw Error(
      "Dynamic XFA files are unsupported. Use the unsigned template.",
    );
  const form = pdf.getForm();
  if (
    pdf.catalog.has(PDFName.of("Perms")) ||
    form
      .getFields()
      .some(
        (f) =>
          f instanceof PDFSignature && f.acroField.dict.has(PDFName.of("V")),
      ) ||
    /\/ByteRange\s*\[/.test(new TextDecoder("latin1").decode(bytes))
  ) {
    throw Error(
      "This protected PDF cannot be revised. Use the unsigned original.",
    );
  }
  const values: Values = new Map();
  const pages = pdf.getPages();
  const layouts: LayoutField[][] = pages.map(() => []);
  const widgets = new Map(
    pages.flatMap(
      (p, i) =>
        p.node
          .Annots()
          ?.asArray()
          .map((ref) => [pdf.context.lookup(ref), i] as const) ?? [],
    ),
  );
  for (const field of form.getFields()) {
    const name = field.getName();
    if (
      field.isReadOnly() ||
      protectedName.test(name) ||
      !(field instanceof PDFTextField || field instanceof PDFCheckBox)
    )
      continue;
    for (const widget of field.acroField.getWidgets()) {
      const index = widgets.get(widget.dict);
      if (index === undefined || widget.getFlags() & 35) continue;
      const page = pages[index],
        crop = page.getCropBox(),
        r = widget.getRectangle();
      if (page.getRotation().angle || r.width <= 0 || r.height <= 0)
        throw Error(
          "Unsupported PDF field layout. Choose the original upright template.",
        );
      const da =
        widget.getDefaultAppearance() ||
        field.acroField.getDefaultAppearance() ||
        "";
      const font = Number(da.match(/([\d.]+)\s+Tf/)?.[1]);
      layouts[index].push({
        name,
        box: field instanceof PDFCheckBox,
        x: (r.x - crop.x) * 1.5,
        y: (crop.y + crop.height - r.y - r.height) * 1.5,
        w: r.width * 1.5,
        h: r.height * 1.5,
        size: (font || Math.min(10, r.height * 0.8)) * 1.5,
      });
      values.set(
        name,
        field instanceof PDFCheckBox
          ? field.isChecked()
          : (field.getText() ?? ""),
      );
      // Hide only editable widgets in the preview. Signatures, stamps and locked fields stay visible.
      widget.setFlags(widget.getFlags() | 2);
    }
  }
  if (!values.size) return null;
  const preview = await pdf.save({ updateFieldAppearances: false });
  return {
    layouts,
    values,
    preview,
    async save(next: Values) {
      // Always start with the original, never the preview with hidden widgets.
      const output = await PDFDocument.load(bytes);
      const target = output.getForm();
      const bold = await output.embedFont(StandardFonts.HelveticaBold);
      for (const [key, before] of values) {
        const value = next.get(key);
        if (value === before || value === undefined) continue;
        const field = target.getField(key);
        if (field instanceof PDFCheckBox) {
          if (value) field.check();
          else field.uncheck();
          if (field.needsAppearancesUpdate()) field.defaultUpdateAppearances();
        } else if (field instanceof PDFTextField) {
          const text = String(value);
          field.setText(text);
          field.updateAppearances(bold);
        }
      }
      return new Blob(
        [new Uint8Array(await output.save({ updateFieldAppearances: false }))],
        { type: "application/pdf" },
      );
    },
  };
}
