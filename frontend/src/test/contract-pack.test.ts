import {openFields,fillableId,revisionName} from "@/lib/contractFillable";
import { handoverReturnPath } from "@/lib/routes";
import { reviewDownloadName } from "@/lib/contractPermit";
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
  it("only resumes an internal handover page after sign-in", () => {
    const path = "/agencyadmin/employment-contracts/CASE1/handover-2027";
    expect(handoverReturnPath(path)).toBe(path);
    for (const invalid of [undefined, "//example.org" + path, path + "?redirect=x", path.replace("CASE1","..")])
      expect(handoverReturnPath(invalid)).toBeUndefined();
  });

  it("uses the requested edition, title and saved worker for downloads", () => {
    expect(reviewDownloadName(12, "Handover form", "MIRA / EXAMPLE"))
      .toBe("Handover from 2027 - Mira Example.pdf");
  });

  it("blocks a different worker in a saved package", async () => {
    const pack = buildContractData(source, {}, [invoice]);
    pack.values.worker = "Unrelated Worker";
    await expect(renderContractPack(pack, async () => new Blob(), undefined, [12], true)).rejects.toThrow(/worker/);
  });

  it("refreshes handover fields from the current employer without reusing an old address", async () => {
    const employer = {...source.employer, name:"Updated Employer", addressLine1:"22 New Street", addressLine2:"#03-01", postalCode:"654321", nric:"T1234567A"};
    const pack = buildContractData({...source,employer}, {});
    pack.values["Address line 2"] = "Stale WP unit";
    pack.values["Document 1"] = true;
    const files = await renderContractPack(pack,async () => {throw Error("should not use a scan");},undefined,[12],true);
    const pdf = await PDFDocument.load(await files.get(12)!.arrayBuffer());
    const form = pdf.getForm();
    expect(form.getTextField("employer").getText()).toBe(employer.name);
    expect(form.getTextField("employer").acroField.getWidgets()).toHaveLength(2);
    expect(form.getTextField("address").getText()).toBe(employer.addressLine1);
    expect(form.getTextField("Address line 2").getText()).toBe(employer.addressLine2);
    expect(form.getTextField("Address line 3").getText()).toBe(employer.postalCode);
    expect(form.getTextField("id").getText()).toBe(employer.nric);
    expect(form.getCheckBox("Document 1").isChecked()).toBe(true);
    const cleared = buildContractData({...source,employer:{...employer,addressLine2:"",nric:""}},{});
    cleared.values.id="OLD123";
    expect(documentValues(cleared,12).id).toBe("");
    expect(documentValues(cleared,12)["Address line 2"]).toBe("");
  });

  it("keeps the 12 staff drafts editable, unsigned and blocked from signing", async () => {
    const pack = buildContractData(source, {}, [invoice]);
    const files = await renderContractPack(pack, async p =>
      new Blob([new Uint8Array(await readFile("public/api/fdw-review/" + p.n + "-" + p.i + ".jpg"))]),
      undefined, caseDocumentIds, true);
    expect(files.size).toBe(12);
    for (const [id, file] of files) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const pdf = await PDFDocument.load(bytes);
      expect(pdf.getForm().getFields().some(field => !field.isReadOnly()), "form " + id).toBe(true);
      const editor=await openFields(file);
      expect(editor, "editor for "+id).toBeTruthy();
      const fields=editor!.layouts.flat();
      const text=fields.find(f=>!f.box)!;
      const box=fields.find(f=>f.box);
      const changed=new Map(editor!.values);
      changed.set(text.name,"QA");
      if(box)changed.set(box.name,!changed.get(box.name));
      const copy=await editor!.save(changed);
      const reopened=await openFields(copy);
      expect(reopened!.values).toEqual(changed);
      expect(reopened!.layouts.map(page=>page.length)).toEqual(editor!.layouts.map(page=>page.length));
      expect((await inspectSigningSource(new Uint8Array(await copy.arrayBuffer()),true)).error).toMatch(/review samples/i);
      expect((await inspectSigningSource(bytes, true)).error).toMatch(/review samples/i);
      if (id === 12) {
        const worker = pdf.getForm().getTextField("worker");
        expect(worker.getText()).toBe(pack.values.worker);
        expect(worker.acroField.getWidgets()).toHaveLength(2);
        worker.setText("Updated Example");
        const reopened = await PDFDocument.load(await pdf.save());
        expect(reopened.getForm().getTextField("worker").getText()).toBe("Updated Example");
      }
    }
  }, 30000);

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
        expect(bytes.includes(await readFile("public/api/fdw-review/" + id + "-" + layout.i + ".jpg"))).toBe(![4,10,11].includes(id));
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

it("leaves signature and read-only fields untouched and excludes signed copies",async()=>{
  const pdf=await PDFDocument.create();
  const page=pdf.addPage();
  for(const name of ["signature","locked","editable"]){
    const field=pdf.getForm().createTextField(name);
    field.addToPage(page);
    field.setText("original");
    if(name==="locked")field.enableReadOnly();
  }
  const file=new Blob([new Uint8Array(await pdf.save())]);
  const editor=await openFields(file);
  expect([...editor!.values.keys()]).toEqual(["editable"]);
  const out=await editor!.save(new Map([["signature","replaced"],["locked","edited"],["editable","new"]]));
  const final=(await PDFDocument.load(await out.arrayBuffer())).getForm();
  expect(final.getTextField("signature").getText()).toBe("original");
  expect(final.getTextField("locked").getText()).toBe("original");
  const attachment={category:"Handing Taking Over Checklist",url:"storage://demo/file",name:"Review 12 - Handover form.pdf"};
  expect(fillableId(attachment)).toBe(12);
  expect(fillableId({...attachment,name:"Handover-signed.pdf"})).toBe(0);
  expect(revisionName(12,"Handover","CASE/2",[{...attachment,name:"Handover - CASE-2 - Fillable revision 1.pdf"}])).toBe("Handover - CASE-2 - Fillable revision 2.pdf");
});
