// @vitest-environment node
import { readFile } from "node:fs/promises";
import { PDFDocument, PDFTextField, PDFCheckBox, PDFSignature } from "pdf-lib";
import { it, expect } from "vitest";
import { read } from "xlsx";
import {
  agencyPdf,
  agencyTemplates,
  salarySchedule,
} from "@/lib/agencyTemplates";
import { buildContractData } from "@/lib/contractPack";
import type { Page } from "@/lib/fdwReview";
const pack = buildContractData(
  {
    agencyId: 1,
    agency: { caseReferenceNumber: "DEMO" },
    employer: { name: "Test Employer", nationality: "Singaporean" },
    maid: { name: "Test Worker", nationality: "Indian maid", salary: "755" },
    familyMembers: [],
    spouse: {},
  },
  {},
  [],
);
const load = async (p: Page) =>
  new Blob([
    new Uint8Array(
      await readFile("public/api/fdw-review/" + p.n + "-" + p.i + ".jpg"),
    ),
  ]);
it("keeps the blank original layouts empty and populates fields from the active case", async () => {
  expect(Object.keys(agencyTemplates)).toHaveLength(38);
  for (let id = 1; id <= 13; id++) {
    const blank = await PDFDocument.load(
      await (await agencyPdf(id, undefined, load)).arrayBuffer(),
    );
    const fields = blank.getForm().getFields();
    expect(fields.length).toBeGreaterThan(0);
    for (const field of fields) {
      expect(field).not.toBeInstanceOf(PDFSignature);
      if (field instanceof PDFTextField) expect(field.getText() || "").toBe("");
      if (field instanceof PDFCheckBox) expect(field.isChecked()).toBe(false);
    }
    const filled = await PDFDocument.load(
      await (await agencyPdf(id, pack, load)).arrayBuffer(),
    );
    const form = filled.getForm();
    expect(filled.getPageCount()).toBe(blank.getPageCount());
    if (id === 1)
      expect(form.getTextField("Maid name").getText()).toBe("Test Worker");
    if (id === 5) {
      expect(form.getTextField("worker").getText()).toBe("Test Worker");
      expect(form.getCheckBox("Singaporean").isChecked()).toBe(true);
      expect(form.getCheckBox("Plan 1").isChecked()).toBe(false);
    }
    if (id === 12)
      expect(form.getTextField("worker").getText()).toBe("Test Worker");
  }
}, 60000);
it("keeps schedule inputs and dates blank until supplied", async () => {
  const sheet = async (p?: typeof pack) =>
    read(await (await salarySchedule(p)).arrayBuffer(), {
      type: "array",
      sheetStubs: true,
    }).Sheets["Salary schedule"];
  const empty = await sheet();
  expect(empty.K6?.v).toBeUndefined();
  const filled = await sheet(pack);
  expect(filled.D5.v).toBe("Test Worker");
  expect(filled.K6.v).toBe(755);
  expect(filled.G11?.v).toBeUndefined();
  expect(filled.C11?.v).toBeUndefined();
  expect(filled.J11.f).toContain("I11+H11");
});
