import { describe, expect, it } from "vitest";
import { calculateFinanceLine, calculateFinanceTotals, deriveInvoiceStatus, formatMoney, parseMoneyToCents } from "../../../shared/agency-finance";

describe("agency finance minor-unit calculations", () => {
  it("parses dollars without floating point rounding", () => {
    expect(parseMoneyToCents("1,400.00")).toBe(140000);
    expect(parseMoneyToCents("0.05")).toBe(5);
    expect(() => parseMoneyToCents("10.999")).toThrow();
    expect(() => parseMoneyToCents("-2.00")).toThrow();
  });

  it("formats Singapore dollars with an explicit S$ symbol", () => {
    expect(formatMoney(0)).toBe("S$0.00");
    expect(formatMoney(140000)).toBe("S$1,400.00");
  });

  it("calculates discounts and basis-point tax with integer cents", () => {
    expect(calculateFinanceLine({ description: "Service", quantity: 1, unitPriceCents: 140000, discountCents: 10000, taxRateBps: 900 }).totalCents).toBe(141700);
    expect(calculateFinanceLine({ description: "Small amount", quantity: 1, unitPriceCents: 5, taxRateBps: 1000 }).taxCents).toBe(1);
  });

  it("rejects invalid quantities, discounts, and unsafe totals", () => {
    expect(() => calculateFinanceLine({ description: "", quantity: 1, unitPriceCents: 10 })).toThrow();
    expect(() => calculateFinanceLine({ description: "Service", quantity: 0, unitPriceCents: 10 })).toThrow();
    expect(() => calculateFinanceLine({ description: "Service", quantity: 1, unitPriceCents: 10, discountCents: 11 })).toThrow();
    expect(() => calculateFinanceTotals([])).toThrow();
  });

  it("calculates document totals and payment state", () => {
    const totals = calculateFinanceTotals([
      { description: "Service", quantity: 1, unitPriceCents: 140000 },
      { description: "Medical", quantity: 2, unitPriceCents: 5000 },
    ]);
    expect(totals.totalCents).toBe(150000);
    expect(deriveInvoiceStatus({ totalCents: 140000, paidCents: 50000, dueDate: "2026-12-20", today: "2026-12-23" })).toBe("PARTIALLY_PAID");
    expect(deriveInvoiceStatus({ totalCents: 140000, paidCents: 0, dueDate: "2026-12-20", today: "2026-12-23" })).toBe("OVERDUE");
    expect(deriveInvoiceStatus({ totalCents: 140000, paidCents: 140000, dueDate: "2026-12-20", today: "2026-12-23" })).toBe("PAID");
  });
});
