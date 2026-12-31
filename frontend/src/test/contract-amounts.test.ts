import { describe, expect, it } from "vitest";
import { extractLabeledContractText } from "@/pages/PdfAutofill";
import {
  canFillAmount,
  contractAmount,
  normalizeMoneyFields,
} from "@/lib/contractAmounts";

describe("legacy contract amounts", () => {
  it("reads currency markers and labeled price lines without mixing adjacent fields", () => {
    const draft = extractLabeledContractText(
      [
        "Maid Name: Example",
        "Basic Monthly Salary (S$):",
        "750 per month",
        "Total Package Service Fee: SGD 1,200.50 | Deposit Paid: $0 | Balance Fee: $1,200.50",
        "Maid Loan: ($) 800/- Documentation Fee: $90 Medical Examination Fee: $60",
        "Transport Fee: $55 SIP: $30 Insurance Premium: $200",
      ].join("\n"),
    );
    expect(draft?.maid.salary).toBe("750");
    expect(draft?.agency).toMatchObject({
      serviceFee: "1200.50",
      deposit: "0",
      balanceFee: "1200.50",
      placementFee: "800",
      documentFee: "90",
      medicalFee: "60",
      transportFee: "55",
      sipFee: "30",
      insuranceFee: "200",
    });
  });
  it("supports contract exports and keeps the worker salary separate from household income", () => {
    const draft = extractLabeledContractText(
      "Contract Details (Ref No: A123)\nMAID DETAILS\nMaid Name Jane Salary (S$) 700\nAGENCY & FINANCIAL DETAILS\nService Fee ($) 900 Deposit Paid: $0\nEMPLOYER DETAILS\nSalary $4500",
    );
    expect(draft?.maid.salary).toBe("700");
    expect(draft?.agency).toMatchObject({ serviceFee: "900", deposit: "0" });
  });
  it("rejects unrelated and compound values", () => {
    const draft = extractLabeledContractText(
      "Maid Name: Example\nService Fee: -$550\nEmployer Details\nSalary: $5500",
    );
    expect(draft?.maid.salary).toBe("");
    expect(draft?.agency.serviceFee).toBe("");
    for (const raw of [
      "(S$) 0",
      "20",
      "700000",
      "$700 + $50",
      "7,00",
      "$700 -12/11/2026",
    ])
      expect(contractAmount("salary", raw)).toBe("");
    expect(contractAmount("deposit", "Paid: $0")).toBe("0");
    expect(contractAmount("serviceFee", "/ $0 / $0")).toBe("");
  });
  it("withholds conflicting values and keeps explicit zeros", () => {
    const draft = extractLabeledContractText(
      "Maid Name: Example\nSalary $700\nSalary $800\nDeposit: 0\nDeposit Paid: $0.00\nService Fee: $120\nTotal Package Service Fee: $320",
    );
    expect(draft?.maid.salary).toBe("");
    expect(draft?.agency.deposit).toBe("0");
    expect(draft?.agency.serviceFee).toBe("");
    expect(draft?.reviewAmounts).toEqual(
      expect.arrayContaining(["salary", "serviceFee"]),
    );
    expect(canFillAmount("salary", "WP NAME:", "700")).toBe(true);
    expect(canFillAmount("salary", "$750 + $30", "700")).toBe(false);
    expect(canFillAmount("deposit", 0, "500")).toBe(false);
  });
  it("maps nested and flat extracted fields and rejects conflicting aliases", () => {
    expect(
      normalizeMoneyFields({ basic_monthly_salary: "(S$) 750" }, "maid").salary,
    ).toBe("750");
    expect(
      normalizeMoneyFields({ deposit: 0 }, "agency", {
        service_fee: "($) 900",
        maidLoan: "1,000",
      }),
    ).toMatchObject({ deposit: "0", serviceFee: "900", placementFee: "1000" });
    expect(
      normalizeMoneyFields({ serviceFee: 700 }, "agency", {
        service_fee: "900",
      }).serviceFee,
    ).toBe("");
  });
});
