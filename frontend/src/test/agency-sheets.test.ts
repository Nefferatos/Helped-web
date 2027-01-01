// @vitest-environment node
import { expect, it } from "vitest";
import {
  agencyPdf,
  agencyTemplates,
  templateCategories,
} from "@/lib/agencyTemplates";
import { buildContractData } from "@/lib/contractPack";
import { fillableId, openFields, revisionName } from "@/lib/contractFillable";
import { sheets } from "@/lib/agencySheets";

const pack = buildContractData(
  {
    agencyId: 1,
    agency: {
      caseReferenceNumber: "FICT01",
      serviceFee: "500",
      invoiceNumber: "INV1",
    },
    maid: {
      name: "Test Worker",
      nameOfReplacement: "Former Helper",
      passportOfMaid: "DEMO987",
      salary: "700",
    },
    employer: { name: "Test Employer" },
    familyMembers: [],
    spouse: {},
  },
  {},
  [],
);
for (const key of Object.keys(sheets)) {
  const id = Number(key);
  it("creates, edits and reopens " + agencyTemplates[id], async () => {
    const category = templateCategories[id],
      title = agencyTemplates[id];
    const file = {
      name: title + " - Template - FICT01 - Test Worker.pdf",
      category,
      url: "storage://fixture",
    };
    expect(fillableId(file)).toBe(id);
    expect(fillableId({ ...file, url: "storage://signed/fixture" })).toBe(0);
    const revision = {
      ...file,
      name: revisionName(id, title, "FICT01", [file]),
    };
    expect(fillableId(revision)).toBe(id);
    expect(revisionName(id, title, "FICT01", [revision])).toContain(
      "revision 2.pdf",
    );
    const blank = await openFields(await agencyPdf(id));
    expect(blank?.values.size).toBeGreaterThan(5);
    expect([...blank!.values.values()].every((v) => !v)).toBe(true);
    const editor = await openFields(await agencyPdf(id, pack));
    const values = new Map(editor!.values);
    expect(values.get("worker")).toBe("Test Worker");
    expect(values.get("employer")).toBe("Test Employer");
    expect(values.get("ref")).toBe("FICT01");
    if (id <= 18) expect(values.get("fee")).toBe("500");
    if (id === 18) expect(values.get("invoice")).toBe("INV1");
    if (id === 17) expect(values.get("previousName")).toBe("Former Helper");
    else expect(values.has("previousName")).toBe(false);
    if (id === 19) expect(editor!.layouts).toHaveLength(2);
    for (const page of editor!.layouts)
      for (const f of page) {
        expect(f.y + f.h).toBeLessThan(842 * 1.5);
        expect(f.x + f.w).toBeLessThan(595 * 1.5);
      }
    values.set("worker", "Corrected Worker");
    values.set("Information checked 1", true);
    const reopened = await openFields(await editor!.save(values));
    expect(reopened?.values.get("worker")).toBe("Corrected Worker");
    expect(reopened?.values.get("Information checked 1")).toBe(true);
  });
}
