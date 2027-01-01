// @vitest-environment node
import { expect, it, vi, afterEach } from "vitest";
import { caseLibrary, caseRenderer, categoryOrder } from "@/lib/caseLibrary";
import { buildContractData } from "@/lib/contractPack";
import { openFields } from "@/lib/contractFillable";
const blank = {
  agencyId: 1,
  agency: { caseReferenceNumber: "DRAFT-QA", contractDate: "2027-01-01" },
  maid: {},
  employer: {},
  spouse: {},
  familyMembers: [],
};
const plan = { enabled: [], force: [], overrides: {} };
afterEach(() => vi.unstubAllGlobals());
it("lists every PDF once without generating and keeps related options together", () => {
  expect(new Set(caseLibrary.map((x) => x.id)).size).toBe(37);
  expect(
    caseLibrary.filter((x) => x.category === "Insurance Form"),
  ).toHaveLength(8);
  expect(categoryOrder.slice(0, 3)).toEqual([
    "Maid Biodata Form",
    "Official Receipt",
    "Work Permit Renewal Application Form",
  ]);
  expect(caseLibrary.filter((x) => x.worksheet)).toHaveLength(19);
});
it("permits empty identities for unsigned requests only", () => {
  expect(() => buildContractData(blank, {})).toThrow();
  const p = buildContractData(blank, {}, [], undefined, true);
  expect(p.values.worker).toBe("");
  expect(p.values.employer).toBe("");
  expect(p.values.salary).toBeFalsy();
  expect(p.values.ref).toBe("DRAFT-QA");
});
it("prepares once per batch and refreshes the next copy without uploads", async () => {
  vi.stubGlobal("localStorage", { getItem: () => null });
  const api = vi.fn(async () =>
    Response.json({ companyProfile: { company_name: "QA" }, invoices: [] }),
  );
  vi.stubGlobal("fetch", api);
  const signal = new AbortController().signal;
  const render = caseRenderer(blank, plan, signal);
  const original = await openFields((await render(16)).blob);
  await render(17);
  expect(api).toHaveBeenCalledTimes(2);
  expect(original?.values.get("worker")).toBe("");
  const changed = {
    ...blank,
    agency: { ...blank.agency, serviceFee: "702" },
    maid: { name: "Demo Worker", salary: "870" },
    employer: { name: "Demo Employer" },
  };
  const updated = await openFields(
    (await caseRenderer(changed, plan, signal)(16)).blob,
  );
  expect(updated?.values.get("worker")).toBe("Demo Worker");
  expect(updated?.values.get("salary")).toBe("870");
  expect(updated?.values.get("fee")).toBe("702");
  expect(original?.values.get("worker")).toBe("");
});
it("stops discarded requests before reading private data", async () => {
  const api = vi.fn();
  vi.stubGlobal("fetch", api);
  await expect(
    caseRenderer(blank, plan, AbortSignal.abort())(16),
  ).rejects.toThrow();
  expect(api).not.toHaveBeenCalled();
});
