import { contractAmount } from "./contractAmounts";
export { monthlyAmount } from "./contractAmounts";
import type { WorkPermitApplication } from "../../../shared/work-permit-application";
import type { Values } from "./fdwReview";

export const caseGroups = [
  { title: "Application and contracts", ids: [1, 2, 3, 4, 6, 7] },
  { title: "Safety and agreements", ids: [8, 9, 10] },
  { title: "Handover and notices", ids: [11, 12, 13] },
];
export const caseDocumentIds = caseGroups.flatMap((g) => g.ids);
export function savedCount(data: WorkPermitApplication) {
  return caseDocumentIds.filter((id) => id === 1 || data.supportingForms?.savedAt?.[id]).length;
}

// Inherit WP details until a user edits that value on a supporting form.
// Keep explicit overrides (including empty strings) separate from the signed WP.
export function inheritedValues(data: WorkPermitApplication, agency: string, licence: string): Values {
  const pdf = data.fillablePdfValues;
  const { maid, employer } = data;
  const nationalities = ["Filipino","Myanmar","Indian","Other nationality"].filter(k=>pdf?.[k]===true);
  return {
    ref: data.applicationReference || "",
    worker: maid.fullName,
    employer: employer.fullName,
    id: pdf?.["Employer ID"] ?? employer.nricFin,
    wp: pdf?.["WP number"] ?? maid.workPermitNumber,
    passport: pdf?.Passport ?? maid.passportNumber,
    phone: pdf?.["Employer mobile"] ?? employer.mobileTelephone,
    address: pdf?.Address ?? employer.address,
    fin: pdf?.FIN ?? maid.fin,
    dob: pdf?.["Maid birth date"] ?? maid.dateOfBirth,
    nationality: maid.citizenship || (nationalities.length===1 && nationalities[0]!=="Other nationality" ? nationalities[0] : ""),
    salary: contractAmount("salary", pdf?.Salary ?? maid.salary),
    placement: pdf?.["Placement fee"] ?? maid.placementFee,
    agency,
    licence,
    personnel: data.agencyRepresentativeName,
    reg: data.agencyEaRegistrationNumber,
  };
}

export function saveCaseForm(data: WorkPermitApplication, documentId: number, values: Values, defaults: Values) {
  const overrides = Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== defaults[key]));
  return {
    ...data,
    supportingForms: {
      values: overrides,
      savedAt: { ...data.supportingForms?.savedAt, [documentId]: new Date().toISOString() },
    },
  };
}
