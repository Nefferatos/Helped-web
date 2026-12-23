import { describe, expect, it } from "vitest";
import { blankWorkPermitApplication, validateWorkPermitApplication, type WorkPermitApplication } from "../../../shared/work-permit-application";

const fixture = () => ({
  ...blankWorkPermitApplication(42),
  id: "fictional-wp-application",
  createdAt: "2026-12-24T00:00:00Z",
  updatedAt: "2026-12-24T00:00:00Z",
  employer: { ...blankWorkPermitApplication(42).employer, fullName: "Avery Example" },
  maid: { ...blankWorkPermitApplication(42).maid, fullName: "Rina Sample" },
}) as WorkPermitApplication;

describe("Work Permit application validation", () => {
  it("allows an incomplete draft to be saved before staff completes the particulars", () => {
    const application = blankWorkPermitApplication(42) as WorkPermitApplication;
    expect(validateWorkPermitApplication(application)).toEqual([]);
  });

  it("accepts a fictional draft while leaving unprovided questions unanswered", () => {
    const application = fixture();
    expect(validateWorkPermitApplication(application)).toEqual([]);
    expect(application.additionalQuestions.marriageRegisteredInSingapore).toBe("UNANSWERED");
    expect(application.additionalQuestions.childUnderSevenNotVaccinatedForMeasles).toBe("UNANSWERED");
  });

  it("keeps the MOM family statement separate from family member records", () => {
    const application = fixture();
    application.familyStatement = "AS PER MOM RECORD";
    expect(application.familyMembers).toEqual([]);
    expect(validateWorkPermitApplication(application)).toEqual([]);
  });

  it("rejects invalid dates and prevents submission without the declaration", () => {
    const application = fixture();
    application.maid.passportExpiryDate = "2026/12/24";
    application.status = "SUBMITTED_TO_MOM";
    expect(validateWorkPermitApplication(application)).toEqual(expect.arrayContaining([
      "Maid passport expiry must be a valid date.",
      "Confirm the employment-history declaration before marking the application submitted.",
    ]));
  });
});
