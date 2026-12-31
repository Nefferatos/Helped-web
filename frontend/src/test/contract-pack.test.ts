import { inspectSigningSource } from "../../../functions/api/esignature-pdf";
// @vitest-environment node
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import {
  buildContractData,
  renderContractPack,
  missingPrices,
  documentValues,
} from "@/lib/contractPack";
import { pages } from "@/lib/fdwReview";
import { caseDocumentIds } from "@/lib/workPermitCase";
import { blankWorkPermitApplication } from "../../../shared/work-permit-application";

const source = {
  employer: {
    name: "Test Employer",
    nric: "ABC123455",
    addressLine1: "Example Street",
    postalCode: "123456",
  },
  maid: {
    name: "Test Worker",
    salary: "$750/-",
    passportNo: "AB123456",
    workPermitNo: "123456",
    numberOfOffDays: 4,
  },
  agency: {
    caseReferenceNumber: "DEMO",
    placementFee: "$600/-",
    contractDate: "2026-12-01",
  },
  spouse: {},
  familyMembers: [],
};
const invoice = {
  invoice_number: "INV01",
  maid_case_reference: "DEMO",
  maid_name_snapshot: "Test Worker",
  employer_name_snapshot: "Test Employer",
  status: "issued",
  agency_invoice_lines: [
    { description: "Service fee", total_cents: 54500 },
    { description: "Medical fee", total_cents: 5000 },
  ],
};
describe("contract document review", () => {
  it("uses only unique verified invoice lines and preserves explicit contract fees", () => {
    const pack = buildContractData(source, {}, [invoice]);
    expect(pack.values).toMatchObject({
      placement: "600",
      fee: "545.00",
      "Price line 3": "50.00",
      salary: "750",
    });
    expect(documentValues(pack, 4).date).toBe("01/12/2026");
    expect(documentValues(pack, 13).date).toBeUndefined();
    for (const inv of [
      [invoice, invoice],
      [{ ...invoice, status: "void" }],
      [{ ...invoice, maid_name_snapshot: "Different" }],
      [{ ...invoice, maid_case_reference: "Other" }],
    ])
      expect(buildContractData(source, {}, inv).values.fee).toBe("");
    const edited = buildContractData(
      { ...source, agency: { ...source.agency, serviceFee: "0" } },
      {},
      [invoice],
    );
    expect(edited.values.fee).toBe("0");
    expect(edited.warnings.join()).toContain("Check service fee");
  });
  it("does not invent missing fees or print imported field labels as credentials", () => {
    const pack = buildContractData(
      {
        ...source,
        maid: {
          ...source.maid,
          salary: "WP NAME:",
          passportNo: "NO:",
          workPermitNo: "(name)",
        },
        employer: { ...source.employer, nric: "ID" },
      },
      {},
    );
    expect(pack.values).toMatchObject({
      id: "",
      wp: "",
      passport: "",
      salary: "",
      placement: "600",
      fee: "",
    });
    expect(missingPrices(pack.values)).toContain("service fee");
  });
  it("normalizes stored values on demand and accepts only unambiguous invoice aliases", () => {
    const legacy = {
      ...source,
      maid: { ...source.maid, salary: "(S$) 720" },
      agency: {
        ...source.agency,
        deposit: "Paid: $0",
        serviceFee: "($) 1,250",
        medicalFee: "N/A",
        balanceFee: "$450",
      },
    };
    const pack = buildContractData(legacy, {}, [
      {
        ...invoice,
        agency_invoice_lines: [
          ...invoice.agency_invoice_lines,
          { description: "Document Fee", total_cents: 4500 },
          { description: "Insurance Fee", total_cents: 30000 },
          { description: "Insurance Premium", total_cents: 32000 },
        ],
      },
    ]);
    expect(documentValues(pack, 4)).toMatchObject({
      salary: "720",
      fee: "1250",
      Deposit: "0",
      Balance: "450",
      "Price line 2": "45.00",
      "Price line 3": "",
      "Price line 9": "",
    });
    expect(pack.data.maid.salary).toBe("720");
    expect(legacy.maid.salary).toBe("(S$) 720");
  });
  it("rejects a linked WP with different names", () => {
    expect(() =>
      buildContractData(source, {}, [], {
        ...blankWorkPermitApplication(1),
        id: "demo",
        createdAt: "",
        updatedAt: "",
      }),
    ).toThrow("names differ");
  });
  it("renders 12 separate read-only drafts from all template pages", async () => {
    const pack = buildContractData(source, {}, [invoice]);
    const result = await renderContractPack(
      pack,
      async (p) =>
        new Blob([
          new Uint8Array(
            await readFile("public/api/fdw-review/" + p.n + "-" + p.i + ".jpg"),
          ),
        ]),
    );
    expect([...result.keys()]).toEqual(caseDocumentIds);
    let count = 0;
    for (const [id, file] of result) {
      const bytes = Buffer.from(await file.arrayBuffer());
      const pdf = await PDFDocument.load(bytes);
      expect((await inspectSigningSource(new Uint8Array(bytes), true)).error).toMatch(/review samples/i);
      for (const [index, layout] of pages.filter(page => page.n === id).entries()) {
        expect(pdf.getPage(index).getSize()).toEqual({ width: layout.w, height: layout.h });
        expect(bytes.includes(await readFile("public/api/fdw-review/" + id + "-" + layout.i + ".jpg"))).toBe(true);
      }
      expect(pdf.getPageCount()).toBe(
        ({ 2: 2, 3: 6, 7: 3, 8: 4, 9: 2, 10: 2 } as Record<number, number>)[
          id
        ] ?? 1,
      );
      expect(pdf.getForm().getFields()).toHaveLength(0);
      count += pdf.getPageCount();
    }
    expect(count).toBe(25);
  }, 20000);
});
