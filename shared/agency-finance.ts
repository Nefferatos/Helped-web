export type FinanceLineInput = {
  description: string;
  quantity: number;
  unitPriceCents: number;
  discountCents?: number;
  taxRateBps?: number;
};

export type FinanceLineTotal = FinanceLineInput & {
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
};

export type FinanceTotals = {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
};

const integer = (value: number, label: string, minimum = 0, maximum = Number.MAX_SAFE_INTEGER) => {
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
    throw new Error(`${label} must be a whole number from ${minimum} to ${maximum}.`);
  }
  return value;
};

export const parseMoneyToCents = (value: string): number => {
  const normalized = value.trim().replace(/[$,\s]/g, "");
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(normalized);
  if (!match) throw new Error("Enter a valid amount with up to two decimal places.");
  const cents = BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0") || "0");
  if (cents > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("Amount is too large.");
  return Number(cents);
};

export const formatMoney = (cents: number, currency = "SGD") => {
  integer(cents, "Amount");
  if (currency === "SGD") {
    const amount = new Intl.NumberFormat("en-SG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100);
    return `S$${amount}`;
  }
  return new Intl.NumberFormat("en-SG", { style: "currency", currency }).format(cents / 100);
};

const roundedPercent = (amountCents: number, rateBps: number) => {
  const numerator = BigInt(amountCents) * BigInt(rateBps);
  return Number((numerator + 5_000n) / 10_000n);
};

export const calculateFinanceLine = (line: FinanceLineInput): FinanceLineTotal => {
  if (!line.description.trim() || line.description.trim().length > 200) throw new Error("Line description is required and must be 200 characters or fewer.");
  const quantity = integer(line.quantity, "Quantity", 1, 10_000);
  const unitPriceCents = integer(line.unitPriceCents, "Unit price", 0);
  const grossCents = quantity * unitPriceCents;
  if (!Number.isSafeInteger(grossCents)) throw new Error("Line total is too large.");
  const discountCents = integer(line.discountCents ?? 0, "Discount", 0, grossCents);
  const taxRateBps = integer(line.taxRateBps ?? 0, "Tax rate", 0, 10_000);
  const subtotalCents = grossCents - discountCents;
  const taxCents = roundedPercent(subtotalCents, taxRateBps);
  const totalCents = subtotalCents + taxCents;
  if (!Number.isSafeInteger(totalCents)) throw new Error("Line total is too large.");
  return { ...line, description: line.description.trim(), quantity, unitPriceCents, discountCents, taxRateBps, subtotalCents, taxCents, totalCents };
};

export const calculateFinanceTotals = (lines: FinanceLineInput[]): FinanceTotals => {
  if (!lines.length) throw new Error("Add at least one line item.");
  const totals = lines.map(calculateFinanceLine).reduce<FinanceTotals>((sum, line) => ({
    subtotalCents: sum.subtotalCents + line.quantity * line.unitPriceCents,
    discountCents: sum.discountCents + (line.discountCents ?? 0),
    taxCents: sum.taxCents + line.taxCents,
    totalCents: sum.totalCents + line.totalCents,
  }), { subtotalCents: 0, discountCents: 0, taxCents: 0, totalCents: 0 });
  if (Object.values(totals).some((value) => !Number.isSafeInteger(value))) throw new Error("Document total is too large.");
  return totals;
};

export const deriveInvoiceStatus = (input: { totalCents: number; paidCents: number; dueDate: string | null; today?: string }): "UNPAID" | "PARTIALLY_PAID" | "PAID" | "OVERDUE" => {
  const totalCents = integer(input.totalCents, "Invoice total");
  const paidCents = integer(input.paidCents, "Paid total");
  if (paidCents > totalCents) throw new Error("Payments exceed invoice total.");
  if (paidCents === totalCents) return "PAID";
  if (paidCents > 0) return "PARTIALLY_PAID";
  const today = input.today ?? new Date().toISOString().slice(0, 10);
  return input.dueDate && input.dueDate < today ? "OVERDUE" : "UNPAID";
};
