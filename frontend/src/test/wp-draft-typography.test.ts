// @vitest-environment node
import { writeFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { expect, it } from "vitest";
import { buildContractData, renderContractPack } from "@/lib/contractPack";
import { openFields } from "@/lib/contractFillable";

it("keeps the larger WP draft values bold and editable after a revision", async () => {
  const pack = buildContractData({
    agencyId: 1,
    agency: { caseReferenceNumber: "DEMO-102", agencyWitness: "Example Representative" },
    employer: { name: "Avery Example", addressLine1: "12 Example Street", addressLine2: "#04-11", postalCode: "123456", nationality: "Singaporean" },
    spouse: { name: "Morgan Example" },
    maid: { name: "Rina Sample", nationality: "Filipino", passportNo: "QA123456", salary: "720", workPermitNo: "123456789" },
    familyMembers: [{ name: "Alex Example", relationship: "Son" }],
  }, { company_name: "At The Agency", license_no: "25C3114" });
  const files = await renderContractPack(pack, async () => { throw Error("Unexpected asset"); }, undefined, [1], true);
  const file = files.get(1)!;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await PDFDocument.load(bytes);
  expect(pdf.getPageCount()).toBe(1);
  const editor = await openFields(file);
  const key = [...editor!.values].find(([, value]) => value === "Avery Example")![0];
  expect(pdf.getForm().getTextField(key).acroField.getDefaultAppearance()).toContain("Helvetica-Bold 9 Tf");
  const saved = await editor!.save(new Map([[key, "Updated Example"]]));
  expect((await openFields(saved))!.values.get(key)).toBe("Updated Example");
  if (process.env.WRITE_ESIGN_FIXTURES === "1")
    await writeFile("../output/contract-ui/review-updates/wp-large.pdf",bytes);
});
