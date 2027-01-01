// @vitest-environment node
import { it, expect } from "vitest";
import { contractPdfChanges } from "../lib/contractPdfChanges";
const source = {
  maid: { salary: "800" },
  agency: {},
  employer: { name: "Demo Employer" },
  spouse: {},
  familyMembers: [{}],
};
function edit(id: number, fields: Record<string, string | boolean>) {
  const before = new Map<string, string | boolean>(
    Object.keys(fields).map((key) => [
      key,
      typeof fields[key] === "boolean" ? false : "",
    ]),
  );
  return contractPdfChanges(
    id,
    source,
    before,
    new Map(Object.entries(fields)),
  );
}
it("maps WP details into the existing sections", () => {
  const patch = edit(1, {
    "Salary of Maid 58": "900",
    "Name 2": "Example / Female",
    "Date of Birth 11": "03/02/1990",
    "Off-days / Compensation 59": "2 / 50",
    "Family 24": "Child",
  });
  expect(patch.maid).toEqual({
    salary: "900",
    numberOfOffDays: "2",
    compensationNoOffday: "50",
  });
  expect(patch.employer).toMatchObject({
    name: "Example",
    gender: "Female",
    dateOfBirthDay: "03",
    dateOfBirthMonth: "02",
    dateOfBirthYear: "1990",
  });
  expect(patch.family[0].name).toBe("Child");
});
it("preserves newer contract data for untouched stale fields", () => {
  const before = new Map([
    ["salary", "700"],
    ["fee", "390"],
  ]);
  const patch = contractPdfChanges(
    4,
    source,
    before,
    new Map([...before, ["fee", "540"]]),
  );
  expect(patch.maid).toEqual({});
  expect(patch.agency).toEqual({ serviceFee: "540" });
});
it("keeps signing dates, case identifiers and ticks local", () => {
  const patch = edit(11, {
    date: "12/12/2027",
    caseReferenceNumber: "200",
    received: true,
  });
  expect(patch.local).toHaveLength(3);
  expect(patch.changes).toEqual([]);
});
it("rejects invalid salary and impossible dates", () => {
  expect(() => edit(4, { salary: "unknown" })).toThrow();
  expect(() => edit(1, { "Date of Birth 56": "30/02/2000" })).toThrow();
});
it("updates separate handover address components", () => {
  expect(
    edit(12, {
      address: "Example Road",
      "Address line 2": "Unit 1",
      "Address line 3": "123456",
    }).employer,
  ).toEqual({
    addressLine1: "Example Road",
    addressLine2: "Unit 1",
    postalCode: "123456",
  });
});
