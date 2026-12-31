import { monthlyAmount } from "./contractAmounts";
import { list, pages } from "./fdwReview";
import type { Pack } from "./contractPack";

const feeKeys = [
  "fee",
  "Deposit",
  "Balance",
  "placement",
  "Service portion",
  "Loan portion",
  "Recovery",
];
const boxes = list(pages.find((p) => p.n === 3 && p.i === 1)!);
type Entry = { x: number; y: number; text: string };
const normalize = (value: string) =>
  value.trim().replace(/\s+/g, " ").toLowerCase();

export function readAgreementAmounts(
  entries: Entry[],
  reference: string,
  employer: string,
) {
  // Anchor on the top edge. The employer annotation spans several address lines.
  const at = (key: string) => {
    const box = boxes.find((f) => f.k === key)!;
    return entries
      .filter(
        (e) =>
          e.x >= box.x - 3 &&
          e.x <= box.x + box.w &&
          Math.abs(e.y - box.y) <= 6,
      )
      .map((e) => e.text.trim());
  };
  const refs = at("ref"),
    names = at("employer");
  if (
    !reference.trim() ||
    !employer.trim() ||
    refs.length !== 1 ||
    normalize(refs[0]) !== normalize(reference) ||
    names.length !== 1 ||
    normalize(names[0].split(/[\r\n]/)[0]) !== normalize(employer)
  )
    throw Error("Check the case number and employer on document 3.");
  const values: Record<string, string> = {};
  for (const key of feeKeys) {
    const matches = at(key);
    if (!matches.length) continue;
    const amount = monthlyAmount(matches[0]);
    if (
      !amount ||
      matches.some(
        (v) => !monthlyAmount(v) || Number(monthlyAmount(v)) !== Number(amount),
      )
    )
      throw Error("Check unclear amounts in document 3.");
    values[key] = amount;
  }
  if (!Object.keys(values).length)
    throw Error("No annotated amounts in document 3.");
  return values;
}

export function applyAgreementAmounts(
  pack: Pack,
  amounts: Record<string, string>,
) {
  const saved = pack.data.supportingForms?.values;
  for (const key of feeKeys) {
    const amount = amounts[key];
    if (!amount) continue;
    if (pack.values[key] || saved?.[key] !== undefined) {
      if (!pack.values[key] || Number(pack.values[key]) !== Number(amount))
        pack.warnings.push(
          "Document 3 differs from the existing " +
            key +
            ". Verify both before use.",
        );
      continue;
    }
    pack.values[key] = amount;
  }
  pack.data.maid.placementFee = String(pack.values.placement || "");
  if (pack.data.fillablePdfValues) pack.data.fillablePdfValues["Placement fee"] = pack.data.maid.placementFee;
}
