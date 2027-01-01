import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";
import { generate, key, list, originalList, pages, type Page } from "@/lib/fdwReview";
import { ink, supportingInk, tickAppearance } from "@/lib/formInk";

async function load(page: Page) {
  const bytes = await readFile("public/api/fdw-review/" + key(page) + ".jpg");
  return { arrayBuffer: async () => new Uint8Array(bytes).buffer } as Blob;
}

describe("fixed form appearances", () => {
  it.each([4,10,11])("preserves every field name and type on revised form %i", id => {
    for(const page of pages.filter(p=>p.n===id)){
      const keys=(fields:typeof list)=>fields(page).map(f=>f.k+(f.box?":box":":text")).sort();
      expect(keys(list)).toEqual(keys(originalList));
      for(const f of list(page)){
        expect(f.x).toBeGreaterThanOrEqual(0);
        expect(f.y).toBeGreaterThanOrEqual(0);
        expect(f.x+f.w).toBeLessThanOrEqual(page.w);
        expect(f.y+f.h).toBeLessThanOrEqual(page.h);
      }
    }
  });
  it("uses the WP tick at PDF scale", () => {
    const mark = supportingInk({ x: 50, y: 40, w: 36, h: 13 });
    const draft = ink({ name: "New", x: 0, y: 0 });
    // Ignore floating-point noise from the order of coordinate conversion.
    const normalized = (op: unknown) => String(op).replace(/\d+\.\d+/g, (n) => Number(n).toFixed(8));
    expect(tickAppearance(mark).on.map(normalized)).toEqual(tickAppearance(draft, 1.5).on.map(normalized));
  });

  it("retains the same type size after an edit", async () => {
    for (const worker of ["A", "Longer Example"]) {
      const doc = await PDFDocument.load(await generate(10, true, { worker, "Checklist 1": true }, load));
      expect(doc.getForm().getCheckBox("Checklist 1").isChecked()).toBe(true);
      const field = doc.getForm().getTextField("worker");
      for (const widget of field.acroField.getWidgets())
        expect(widget.getDefaultAppearance()).toContain("Helvetica-Bold 10 Tf");
    }
  });

  it("reports overflow instead of shrinking the text", async () => {
    await expect(generate(10, false, { worker: "W".repeat(90) }, load)).rejects.toThrow("shorten Worker name");
  });
});
