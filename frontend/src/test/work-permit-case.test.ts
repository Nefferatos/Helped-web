import { describe, expect, it } from "vitest";
import { blankWorkPermitApplication } from "../../../shared/work-permit-application";
import { caseDocumentIds, inheritedValues, monthlyAmount, savedCount, saveCaseForm } from "@/lib/workPermitCase";
import { docs } from "@/lib/fdwReview";

describe("Work Permit case documents", () => {
  const draft = {
    ...blankWorkPermitApplication(1), id: "example", createdAt: "", updatedAt: "",
    fillablePdfValues: { "Employer ID": "SAMPLE", Passport: "EXAMPLE" },
  };
  it("includes the WP and all 11 supporting templates exactly once", () => {
    expect(caseDocumentIds).toEqual([1, ...Object.keys(docs).map(Number)]);
    expect(savedCount(draft)).toBe(1);
  });
  it("never treats a salary plus allowances as one contract amount", () => {
    expect(monthlyAmount("S$1,000.50")).toBe("1000.50");
    expect(monthlyAmount("$700 + $50 and 2 days off")).toBe("");
  });
  it("preserves the WP and only saves overrides, including cleared values", () => {
    const initial = inheritedValues(draft, "Agency", "Test");
    const next = saveCaseForm(draft, 10, { ...initial, id: "", "Checklist 1": true }, initial);
    expect(next.fillablePdfValues).toEqual(draft.fillablePdfValues);
    expect(next.supportingForms.values).toEqual({ id: "", "Checklist 1": true });
    expect(savedCount(next)).toBe(2);
    expect(savedCount(saveCaseForm(next, 10, next.supportingForms.values, initial))).toBe(2);
    expect(savedCount(saveCaseForm(next, 2, next.supportingForms.values, initial))).toBe(3);
    expect(savedCount(draft)).toBe(1);
  });
});

