import type { ContractSource } from "./contractPack";
import type { Values } from "./workPermitEditablePdf";
import { contractAmount } from "./contractAmounts";

type Section = "maid" | "employer" | "agency" | "spouse";
export type ContractDelta = {
  maid: Record<string, string>;
  employer: Record<string, string>;
  agency: Record<string, string>;
  spouse: Record<string, string>;
  family: Record<number, Record<string, string>>;
  changes: string[];
  local: string[];
};
type Target = [Section, string];
const shared: Record<string, Target> = {
  worker: ["maid", "name"],
  wp: ["maid", "workPermitNo"],
  fin: ["maid", "finNo"],
  passport: ["maid", "passportNo"],
  dob: ["maid", "dateOfBirth"],
  salary: ["maid", "salary"],
  nationality: ["maid", "nationality"],
  expiry: ["maid", "passportExpiryDate"],
  "Rest days per month": ["maid", "numberOfOffDays"],
  Compensation: ["maid", "compensationNoOffday"],
  previousName: ["maid", "nameOfReplacement"],
  previousPassport: ["maid", "passportOfMaid"],
  employer: ["employer", "name"],
  id: ["employer", "nric"],
  phone: ["employer", "mobileNumber"],
  email: ["employer", "email"],
  "Employer email": ["employer", "email"],
  "Employer nationality": ["employer", "nationality"],
  personnel: ["agency", "agencyWitness"],
  reg: ["agency", "representativeReg"],
  fee: ["agency", "serviceFee"],
  placement: ["agency", "placementFee"],
  Deposit: ["agency", "deposit"],
  Balance: ["agency", "balanceFee"],
  "Price line 2": ["agency", "documentFee"],
  "Price line 3": ["agency", "medicalFee"],
  "Price line 7": ["agency", "transportFee"],
  "Price line 8": ["agency", "sipFee"],
  "Price line 9": ["agency", "insuranceFee"],
  contractDate: ["agency", "contractDate"],
  invoice: ["agency", "invoiceNumber"],
};
const wp: Record<string, Target> = {
  "Name 2": ["employer", "name"],
  "Name 3": ["spouse", "name"],
  "NRIC / FIN No 4": ["employer", "nric"],
  "Nationality 8": ["employer", "nationality"],
  "Nationality 9": ["spouse", "nationality"],
  "Email 17": ["employer", "email"],
  "Monthly / combined 19": ["employer", "monthlyCombinedIncome"],
  "Type of Residence 23": ["employer", "typeOfResidence"],
  "WP No 43": ["maid", "workPermitNo"],
  "FIN No 44": ["maid", "finNo"],
  "Placement fee 47": ["agency", "placementFee"],
  "Citizenship 48": ["maid", "nationality"],
  "Province / States 49": ["maid", "provinceState"],
  "Name 50": ["maid", "name"],
  "PP No 51": ["maid", "passportNo"],
  "Expiry Date 52": ["maid", "passportExpiryDate"],
  "Marital Status 53": ["maid", "maritalStatus"],
  "Religion 55": ["maid", "religion"],
  "Date of Birth 56": ["maid", "dateOfBirth"],
  "Education 57": ["maid", "education"],
  "Salary of Maid 58": ["maid", "salary"],
  "Maid name": ["maid", "name"],
  "Maid birth date": ["maid", "dateOfBirth"],
  "WP number": ["maid", "workPermitNo"],
  FIN: ["maid", "finNo"],
  Passport: ["maid", "passportNo"],
  Expiry: ["maid", "passportExpiryDate"],
  Salary: ["maid", "salary"],
  "Placement fee": ["agency", "placementFee"],
  "Employer name": ["employer", "name"],
  "Employer ID": ["employer", "nric"],
  "Employer email": ["employer", "email"],
  "Employer mobile": ["employer", "mobileNumber"],
  "Employer nationality": ["employer", "nationality"],
  "Home phone": ["employer", "residentialPhone"],
  "Employer job": ["employer", "occupation"],
  "Employer company": ["employer", "company"],
  "Spouse name": ["spouse", "name"],
  "Spouse ID": ["spouse", "nric"],
  "Spouse job": ["spouse", "occupation"],
  "Spouse company": ["spouse", "company"],
  "Spouse nationality": ["spouse", "nationality"],
};
function iso(value: string) {
  if (!value) return "";
  const normalized = value.replace(
    /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/,
    (_, d, m, y) => y + "-" + m.padStart(2, "0") + "-" + d.padStart(2, "0"),
  );
  const test = new Date(normalized + "T00:00:00Z");
  if (!Number.isFinite(+test) || test.toISOString().slice(0, 10) !== normalized)
    throw Error("Use a valid date in DD/MM/YYYY or YYYY-MM-DD format.");
  return normalized;
}
const str = (v: unknown) => String(v ?? "").trim();
const money = new Set([
  "salary",
  "serviceFee",
  "placementFee",
  "medicalFee",
  "documentFee",
  "transportFee",
  "insuranceFee",
  "sipFee",
  "deposit",
  "balanceFee",
  "compensationNoOffday",
]);

export function contractPdfChanges(
  id: number,
  source: ContractSource,
  before: Values,
  after: Values,
) {
  const result: ContractDelta = {
    maid: {},
    employer: {},
    agency: {},
    spouse: {},
    family: {},
    changes: [],
    local: [],
  };
  function set(section: Section | number, key: string, value: string) {
    const current =
      typeof section === "number"
        ? source.familyMembers[section]
        : source[section];
    const target =
      typeof section === "number"
        ? (result.family[section] ??= {})
        : result[section];
    const label =
      (typeof section === "number" ? "Family " + (section + 1) : section) +
      " • " +
      key.replace(/([A-Z])/g, " $1").toLowerCase();
    if (key in target && target[key] !== value)
      throw Error(
        "Conflicting changes for " + label + ". Check the PDF before saving.",
      );
    if (key in target || str(current?.[key]) === value) return;
    if (
      !value &&
      key === "name" &&
      (section === "employer" || section === "maid")
    )
      throw Error(
        "Change the selected person in Contract Details to remove a name.",
      );
    if (value && money.has(key)) {
      value = contractAmount(key, value);
      if (!value) throw Error("Check the amount for " + label + ".");
    }
    if (["contractDate", "dateOfBirth", "passportExpiryDate"].includes(key))
      value = iso(value);
    if (
      value &&
      ["passportNo", "workPermitNo", "finNo", "nric"].includes(key) &&
      !/[0-9]{3}/.test(value.replace(/[ -]/g, ""))
    )
      throw Error("Check the identification number for " + label + ".");
    if (value && key === "numberOfOffDays" && !/^\d+$/.test(value))
      throw Error("Enter the number of rest days as a whole number.");
    target[key] = value;
    result.changes.push(
      label +
        "   " +
        (str(current?.[key]) || "(blank)") +
        " → " +
        (value || "(clear)"),
    );
  }
  function birth(section: Section | number, value: string) {
    const [year, month, day] = iso(value).split("-");
    set(section, "dateOfBirthDay", day || "");
    set(section, "dateOfBirthMonth", month || "");
    set(section, "dateOfBirthYear", year || "");
  }
  for (const [name, initial] of before) {
    const raw = after.get(name);
    if (raw === undefined || initial === raw) continue;
    if (typeof raw !== "string" || typeof initial !== "string") {
      result.local.push(name);
      continue;
    }
    let value = raw.trim();
    if (id === 1) {
      const index = /^Family (\d+)$/.exec(name);
      if (index) {
        const pos = Number(index[1]);
        const offset = pos >= 61 ? pos - 61 + 16 : pos - 24;
        const row = Math.floor(offset / 4);
        if (
          pos >= 24 &&
          (pos <= 39 || pos >= 61) &&
          row < source.familyMembers.length
        ) {
          if (offset % 4 === 3) birth(row, value);
          else
            set(
              row,
              ["name", "relationship", "birthCertIcFin"][offset % 4],
              value,
            );
          continue;
        }
      }
      if (name === "Date of Birth 11" || name === "Employer birth date") {
        birth("employer", value);
        continue;
      }
      if (name === "Date of Birth 12" || name === "Spouse birth date") {
        birth("spouse", value);
        continue;
      }
      if (name === "Off-days / Compensation 59") {
        const parts = value.split(/\s*\/\s*/);
        if (parts.length !== 2)
          throw Error(
            "Enter rest days / compensation separately, for example 2 / 50. Otherwise edit Contract Details.",
          );
        set("maid", "numberOfOffDays", parts[0]);
        set("maid", "compensationNoOffday", parts[1]);
        continue;
      }
    }
    if (
      id === 12 &&
      ["address", "Address line 2", "Address line 3"].includes(name)
    ) {
      set(
        "employer",
        name === "address"
          ? "addressLine1"
          : name === "Address line 2"
            ? "addressLine2"
            : "postalCode",
        value,
      );
      continue;
    }
    if (
      name === "address" ||
      (id === 1 && ["Address 10", "Address"].includes(name))
    ) {
      const { addressLine2, postalCode } = source.employer;
      const suffix = [str(addressLine2), str(postalCode)]
        .filter(Boolean)
        .join(" ");
      if (suffix && value.endsWith(" " + suffix))
        value = value.slice(0, -suffix.length).trim();
      else if (suffix && value !== str(source.employer.addressLine1))
        throw Error(
          "Keep the existing unit and postal code at the end of the address, or edit the separate lines in Contract Details.",
        );
      set("employer", "addressLine1", value);
      continue;
    }
    if (name === "date" && [3, 4].includes(id)) {
      set("agency", "contractDate", value);
      continue;
    }
    const map = id === 1 ? wp : shared;
    const target = Object.hasOwn(map, name) ? map[name] : undefined;
    if (!target) {
      result.local.push(name);
      continue;
    }
    if (id === 1 && (name === "Name 2" || name === "Name 3")) {
      const gender = value.match(/\s+\/\s+(Male|Female)$/i);
      if (gender) {
        set(
          target[0],
          "gender",
          gender[1].toLowerCase() === "male" ? "Male" : "Female",
        );
        value = value.slice(0, gender.index).trim();
      }
    }
    set(target[0], target[1], value);
  }
  return result;
}
