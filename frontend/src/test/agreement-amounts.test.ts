import { describe, expect, it } from "vitest";
import {
  applyAgreementAmounts,
  readAgreementAmounts,
} from "@/lib/agreementAmounts";
import { buildContractData, documentValues } from "@/lib/contractPack";

const entries = [
  { x: 225, y: 41, text: "TEST" },
  { x: 374, y: 183.5, text: "Test Employer\rAddress" },
  { x: 253, y: 577, text: "1,250.40" },
  { x: 213, y: 605, text: "1,250.40" },
  { x: 227, y: 634, text: "0" },
  { x: 277, y: 674, text: "750/-" },
  { x: 453, y: 703, text: "750/-" },
  { x: 460, y: 716, text: "0" },
  { x: 453, y: 730, text: "750/-" },
];
const source = {
  employer: { name: "Test Employer" },
  maid: { name: "Example" },
  agency: { caseReferenceNumber: "TEST" },
  spouse: {},
  familyMembers: [],
};
describe("attached service agreement", () => {
  it("maps the seven fee boxes, including zeros, into review drafts only", () => {
    const pack = buildContractData(source, {});
    applyAgreementAmounts(
      pack,
      readAgreementAmounts(entries, "TEST", "Test Employer"),
    );
    expect(documentValues(pack, 3)).toMatchObject({
      fee: "1250.40",
      Deposit: "1250.40",
      Balance: "0",
      placement: "750",
      "Service portion": "750",
      "Loan portion": "0",
      Recovery: "750",
    });
    expect(documentValues(pack, 4)).toMatchObject({
      fee: "1250.40",
      placement: "750",
    });
    expect(source.agency).toEqual({ caseReferenceNumber: "TEST" });
  });
  it("rejects a wrong case, different employer and conflicting annotations", () => {
    expect(() =>
      readAgreementAmounts(entries, "OTHER", "Test Employer"),
    ).toThrow();
    expect(() => readAgreementAmounts(entries, "TEST", "Other")).toThrow();
    expect(() =>
      readAgreementAmounts(
        [...entries, { x: 253, y: 577, text: "1" }],
        "TEST",
        "Test Employer",
      ),
    ).toThrow();
  });
  it("retains explicit values even when the uploaded agreement differs", () => {
    const pack = buildContractData(
      { ...source, agency: { ...source.agency, serviceFee: "0" } },
      {},
    );
    applyAgreementAmounts(
      pack,
      readAgreementAmounts(entries, "TEST", "Test Employer"),
    );
    expect(pack.values.fee).toBe("0");
    expect(pack.warnings.join()).toContain("Document 3 differs");
  });
});
