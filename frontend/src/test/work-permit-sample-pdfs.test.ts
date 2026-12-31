import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { blankWorkPermitApplication, type WorkPermitApplication } from "../../../shared/work-permit-application";
import { makeWorkPermitPdf } from "../pages/WorkPermitApplicationsPage";

const makeFixture = (complete: boolean): WorkPermitApplication => {
  const base = blankWorkPermitApplication(90042);
  return {
    ...base,
    id: complete ? "fictional-imported-reviewed" : "fictional-blank",
    applicationReference: complete ? "SAMPLE-WP-26001" : "SAMPLE-WP-BLANK",
    dateRequired: complete ? "2027-03-15" : "",
    employer: { ...base.employer, fullName: complete ? "Avery Example" : "", nricFin: complete ? "S0000000A" : "", nationality: complete ? "Singaporean" : "", address: complete ? "100 Sample Street, Singapore 100100" : "", mobileTelephone: complete ? "+65 8000 0000" : "" },
    spouse: { ...base.spouse, fullName: complete ? "Morgan Example" : "", nationality: complete ? "Singaporean" : "" },
    familyStatement: complete ? "AS PER MOM RECORD" : "",
    maid: { ...base.maid, fullName: complete ? "Rina Sample" : "", citizenship: complete ? "Filipino" : "", passportNumber: complete ? "P0000000X" : "", dateOfBirth: complete ? "1998-04-12" : "", salary: complete ? "750" : "", placementFee: complete ? "0" : "" },
    applicationType: complete ? "NEW_MAID" : "UNANSWERED",
    declaration: { ...base.declaration, employerName: complete ? "Avery Example" : "", acknowledgedEmploymentHistory: false, signatureName: "", signingDate: "" },
    fieldsNeedingReview: complete ? ["employer.nricFin", "maid.passportNumber", "additionalQuestions"] : [],
    createdAt: "2026-12-24T00:00:00.000Z",
    updatedAt: "2026-12-24T00:00:00.000Z",
  } as WorkPermitApplication;
};

describe("fictional Work Permit PDF artifacts", () => {
  it("creates blank, completed, and imported-review sample PDFs", () => {
    const output = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../artifacts/work-permit");
    mkdirSync(output, { recursive: true });
    const blank = makeWorkPermitPdf(makeFixture(false), { name: "Fictional Sample Agency", licenceNo: "SAMPLE-LICENCE", representative: "Casey Sample", eaRegistration: "SAMPLE-EA" }, { sample: true });
    const completed = makeWorkPermitPdf(makeFixture(true), { name: "Fictional Sample Agency", licenceNo: "SAMPLE-LICENCE", representative: "Casey Sample", eaRegistration: "SAMPLE-EA" }, { sample: true });
    const reviewed = makeWorkPermitPdf({ ...makeFixture(true), applicationReference: "SAMPLE-WP-IMPORTED-REVIEWED", sourcePdfStorageRef: "sample://fictional-import.pdf" }, { name: "Fictional Sample Agency", licenceNo: "SAMPLE-LICENCE", representative: "Casey Sample", eaRegistration: "SAMPLE-EA" }, { sample: true });
    expect(completed.output()).toContain("SAMPLE");
    expect(makeWorkPermitPdf(makeFixture(true), { name: "Fictional Sample Agency" }).output()).not.toContain("NOT FOR OFFICIAL USE");
    for (const [name, pdf] of [["blank-work-permit-sample.pdf", blank], ["completed-work-permit-sample.pdf", completed], ["imported-reviewed-work-permit-sample.pdf", reviewed]] as const) {
      const bytes = Buffer.from(pdf.output("arraybuffer"));
      expect(bytes.subarray(0, 5).toString("ascii")).toBe("%PDF-");
      expect(pdf.getNumberOfPages()).toBeGreaterThanOrEqual(1);
      if (process.env.WRITE_ESIGN_FIXTURES === "1") writeFileSync(path.join(output, name), bytes);
    }
  });
});
