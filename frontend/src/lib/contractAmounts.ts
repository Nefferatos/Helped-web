export const moneyLabels: Record<string, string[]> = {
  salary: [
    "Salary",
    "Monthly Salary",
    "Basic Monthly Salary",
    "Basic Salary",
    "Salary of Maid",
    "Maid Salary",
    "FDW Salary",
    "Monthly Wage",
    "Wage",
  ],
  serviceFee: [
    "Service Fee",
    "Agency Service Fee",
    "Package Service Fee",
    "Total Package Service Fee",
    "Total Service Fee",
  ],
  placementFee: [
    "Placement Fee",
    "Placement Fee (Loan)",
    "Placement Fee (Maid Loan)",
    "Maid Loan",
  ],
  deposit: ["Deposit", "Deposit Paid"],
  balanceFee: ["Balance Fee", "Balance Payable"],
  documentFee: ["Documentation Fee", "Document Fee"],
  medicalFee: ["Medical Fee", "Medical Examination Fee"],
  transportFee: ["Transport Fee", "Transportation Fee"],
  sipFee: [
    "SIP Fee",
    "SIP",
    "Settling-in Programme Fee",
    "Settling In Program (SIP) Fee",
  ],
  insuranceFee: ["Insurance Fee", "Insurance Premium"],
};

export function amountReviewMessage(keys: string[]) {
  return "Check unclear PDF amounts for " + keys.map(key => moneyLabels[key][0].toLowerCase()).join(", ") + ".";
}

const text = (value: unknown) =>
  typeof value === "string" || typeof value === "number"
    ? String(value).trim().replace(/\s+/g, " ")
    : "";

// Accept only a complete SGD amount. Never take the first number from a list or sum.
export function monthlyAmount(value: unknown) {
  const match = text(value).match(
    /^(?:(?:\(\s*(?:SGD|S? *\$)\s*\)|SGD|S? *\$) *:? *)?(\d{1,3}(?:,\d{3})+|\d+)(\.\d{1,2})?(?: *\/-)?$/i,
  );
  return match ? match[1].replace(/,/g, "") + (match[2] ?? "") : "";
}

export function contractAmount(key: string, value: unknown) {
  let raw = text(value);
  if (key === "deposit") raw = raw.replace(/^paid *: */i, "");
  if (key !== "salary") return monthlyAmount(raw);
  const amount = monthlyAmount(raw.replace(/ *(?:\/ *month|per month)$/i, ""));
  // Review outliers and OCR fragments instead of printing them as monthly wages.
  return Number(amount) >= 100 && Number(amount) < 10000 ? amount : "";
}

export function canFillAmount(
  key: string,
  existing: unknown,
  incoming: unknown,
) {
  if (!contractAmount(key, incoming)) return false;
  const current = text(existing);
  if (!current || /^(?:-+|\(S?\$\)|S?\$|SGD)$/i.test(current)) return true;
  return (
    key === "salary" &&
    /^(?:\.?\s*(?:wp name|salary|passport|wp no)\s*:?)$/i.test(current)
  );
}

export function normalizeMoneyFields(
  fields: Record<string, unknown>,
  group: "maid" | "agency",
  flat: Record<string, unknown> = {},
) {
  const result = { ...fields };
  for (const [key, labels] of Object.entries(moneyLabels)) {
    if ((key === "salary") !== (group === "maid")) continue;
    const aliases = new Set([key, ...labels].map(normalizeLabel));
    const candidates = [fields, flat].flatMap((source) =>
      Object.entries(source)
        .filter(
          ([name, value]) => aliases.has(normalizeLabel(name)) && text(value),
        )
        .map(([, value]) => contractAmount(key, value)),
    );
    if (!candidates.length) continue;
    const [first] = candidates;
    result[key] =
      first && candidates.every((v) => v && Number(v) === Number(first))
        ? first
        : "";
  }
  return result;
}

function normalizeLabel(label: string) {
  return label.toLowerCase().replace(/[\s_()-]/g, "");
}
