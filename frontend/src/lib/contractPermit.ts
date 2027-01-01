import { blankWorkPermitApplication } from "../../../shared/work-permit-application";
import { contractAmount } from "./contractAmounts";
import type { WorkPermitApplication, WorkPermitPerson } from "../../../shared/work-permit-application";
import { inheritedValues } from "./workPermitCase";
import { getAgencyAdminAuthHeaders } from "./agencyAdminAuth";

export const wpCategory = "Work Permit forms";
// Review PDFs use the same category strings as the manual upload rows.
export const reviewCategories: Readonly<Record<number, string>> = {
  1: "WP draft application",
  2: "Prescribed Authorisation Form for Employment Agency (EA) for Foreign Domestic Worker",
  3: "Standard Contract Between Employer & Employment Agency",
  4: "Pricing schedule",
  6: "Employment history",
  7: "Standard Contract Between Maid and Employer",
  8: "Safety Agreement Form Between Maid and Employer",
  9: "Rest Day Agreement Form Between Maid and Employer",
  10: "Orientation checklist",
  11: "Quit warning",
  12: "Handing Taking Over Checklist",
  13: "Quit notice",
};

export function reviewFileName(id: number, title: string) {
  return "Review " + id + " - " + title.replace(/[^a-z0-9 -]/gi, "") + ".pdf";
}

// A document's edition is fixed when generated. Never re-label historical uploads.
export const reviewEdition = "2027";
export function reviewDownloadName(id: number, title: string, worker: string) {
  const clean = worker.replace(/[<>:"/\\|?*\p{Cc}]/gu, " ").replace(/\s+/g, " ").trim();
  if (!clean || !reviewCategories[id]) throw Error("Check the document and worker name before generating.");
  const heading = id === 12 ? "Handover from" : title.replace(/\b[a-z]/g, c => c.toUpperCase());
  const person = clean === clean.toUpperCase()
    ? clean.toLowerCase().replace(/(^|[\s'-])\p{L}/gu, c => c.toUpperCase())
    : clean;
  return heading + " " + reviewEdition + " - " + person + ".pdf";
}

export function reviewCategory(category: string, name: string) {
  if (category !== wpCategory) return category;
  const match = /^Review (\d+) - [a-z0-9 -]+\.pdf$/i.exec(name);
  return match ? reviewCategories[Number(match[1])] ?? category : category;
}

export type ContractAttachment = { name: string; url: string; category: string };
export type ContractWorkspace = {
  applicationId: string;
  worker: string;
  employer: string;
  close: () => void;
  link: (id: string, data: WorkPermitApplication, reference: string) => void;
  attach: (files: File[]) => Promise<void>;
};

function dateParts(value: string) {
  const local = value.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!local && !iso) return {};
  return {
    dateOfBirthDay: local?.[1] ?? iso![3],
    dateOfBirthMonth: local?.[2] ?? iso![2],
    dateOfBirthYear: local?.[3] ?? iso![1],
  };
}

export function confirmPermitNames(
  contract: Pick<ContractWorkspace, "worker" | "employer">,
  worker: string,
  employer: string,
) {
  const normalized = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();
  const mismatches = [
    ["Worker", contract.worker, worker],
    ["Employer", contract.employer, employer],
  ]
    .filter(([, a, b]) => a && b && normalized(a) !== normalized(b))
    .map(([role, a, b]) => role + " on contract: " + a + "\n" + role + " on WP form: " + b);
  return (
    !mismatches.length ||
    window.confirm(
      "The names differ. Check that these records belong together before continuing.\n\n" +
        mismatches.join("\n\n") +
        "\n\nContinue with this application?",
    )
  );
}

function calendarDate(value: string) {
  const {dateOfBirthDay: day,dateOfBirthMonth: month,dateOfBirthYear: year} = dateParts(value);
  if (!day || !month || !year) return "";
  const iso = [year,month.padStart(2,"0"),day.padStart(2,"0")].join("-");
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(iso) ? iso : "";
}

export function permitPay(value: string) {
  const text = value.trim().replace(/\s+/g, " ");
  const match = text.match(/^((?:S?\$\s*)?[\d,]+(?:\.\d{1,2})?)\s*(?:\+\s*(S?\$\s*[\d,]+(?:\.\d{1,2})?)\s*)?(?:and|,|\/|with)\s*(\d{1,2})\s*(?:off|rest)[ -]?days?$/i);
  const salary = contractAmount("salary", match?.[1] ?? text);
  const days = match && Number(match[3]) <= 31 ? match[3] : "";
  return {salary, days, extra:match?.[2] ?? ""};
}

export function contractFromPermit(data: WorkPermitApplication) {
  const fields = inheritedValues(data, "", "");
  const pdf = data.fillablePdfValues;
  const getText = (key: string) => typeof pdf?.[key] === "string" ? String(pdf[key]).trim() : "";
  const choice = (options: string[]) => {
    const selected = options.filter(k => pdf?.[k] === true);
    return selected.length === 1 ? selected[0] : "";
  };
  const pay = permitPay(getText("Salary") || data.maid.salary);
  const familyMembers = [1,2,3,4].flatMap(n => {
    const get = (key: string) => getText("Family " + n + " " + key);
    return get("Name") ? [{ name:get("Name"), relationship:get("Relationship"),
      birthCertIcFin:get("ID"), ...dateParts(get("Birth date")) }] : [];
  });
  const person = (prefix: string, p: WorkPermitPerson) => {
    const get = (suffix: string, fallback: string) =>
      String(data.fillablePdfValues?.[prefix + " " + suffix] ?? fallback);
    const status = choice(["Citizen","PR","Pass","Other"].map(k => prefix + " " + k));
    const nationality = get("nationality",p.nationality);
    return {
      name: get("name",p.fullName),
      gender: p.gender,
      nric: get("ID", p.nricFin),
      nationality: /^[A-Z]+$/.test(nationality) ? nationality[0] + nationality.slice(1).toLowerCase() : nationality,
      residentialStatus: status.endsWith(" PR") ? "Singapore Permanent Resident" :
        status.endsWith(" Citizen") ? "Singapore Citizen" : p.residentialStatus,
      occupation: get("job", p.occupation),
      company: get("company", p.company),
      ...dateParts(get("birth date", p.dateOfBirth)),
    };
  };
  return {
    maid: {
      name: getText("Maid name") || String(fields.worker),
      dateOfBirth: calendarDate(String(fields.dob)),
      workPermitNo: /^(?:\d{8,10}|WP\d{3,10})$/i.test(String(fields.wp).replace(/[ -]/g,"")) ? String(fields.wp) : "",
      finNo: /^[FGM]\d{7}[A-Z]$/i.test(String(fields.fin).trim()) ? String(fields.fin) : "",
      passportNo: /^[a-z0-9-]{4,20}$/i.test(String(fields.passport)) ? fields.passport : "",
      passportExpiryDate: calendarDate(getText("Expiry") || data.maid.passportExpiryDate),
      maritalStatus: choice(["Married","Single","Divorced","Separated"]) || data.maid.maritalStatus,
      education: choice(["Primary","Secondary","College"]) || data.maid.education,
      religion: choice(["Buddhist","Christian","Muslim","Hindu"]) || data.maid.religion,
      provinceState: getText("Province") || data.maid.provinceState,
      wpWorkerType: choice(["Transfer","Overseas"]),
      wpApplicationType: choice(["New","Additional","Replacement"]),
      salary: pay.salary,
      numberOfOffDays: pay.days || data.maid.offDayArrangement,
      compensationNoOffday: contractAmount("compensation",data.maid.additionalCompensation),
      nationality: fields.nationality,
    },
    employer: {
      ...person("Employer", data.employer),
      addressLine1: fields.address,
      mobileNumber: fields.phone,
      email: data.fillablePdfValues?.["Employer email"] ?? data.employer.email,
      residentialPhone: data.fillablePdfValues?.["Home phone"] ?? data.employer.homeTelephone,
      typeOfResidence: choice(["Condo","Terrace","Bungalow"]) || data.employer.residenceType,
    },
    spouse: person("Spouse", data.spouse),
    familyMembers,
    agency: { placementFee: contractAmount("placementFee", fields.placement) },
  };
}

export function mappedWpDraft(values: Record<string,string|boolean>) {
  const permit = { ...blankWorkPermitApplication(0), id:"", createdAt:"", updatedAt:"", fillablePdfValues:values };
  const parsed = contractFromPermit(permit);
  const textOnly = (row: Record<string,unknown>): Record<string,string> => Object.fromEntries(
    Object.entries(row).filter((pair): pair is [string,string] => typeof pair[1] === "string" && !!pair[1].trim()),
  );
  const maid = textOnly(parsed.maid);
  if (maid.nationality) maid.nationality += " maid";
  const notices: string[] = [];
  if (values.Passport && !maid.passportNo) notices.push("Check the passport number.");
  const pay = permitPay(String(values.Salary ?? ""));
  if (pay.extra) notices.push("Confirm the purpose of the additional " + pay.extra + ". It was not included in salary or compensation.");
  if (values.Salary && !pay.salary) notices.push("Check the monthly salary on the original draft.");
  if (values["WP number"] && !maid.workPermitNo) notices.push("The work permit number is incomplete or unrecognized.");
  if (values.FIN && !maid.finNo) notices.push("The FIN is incomplete or unrecognized.");
  if (values["Placement fee"] && !parsed.agency.placementFee) notices.push("Verify the placement fee separately from deductions.");
  return {
    wpDraft:true, notices, maid, employer:textOnly(parsed.employer), spouse:textOnly(parsed.spouse),
    agency:textOnly(parsed.agency),familyMembers:parsed.familyMembers.map(textOnly),
  };
}

export async function readAnnotatedWp(file: File) {
  const {readDraftValues} = await import("./workPermitEditablePdf");
  const values = await readDraftValues(file).catch(() => null);
  return values ? mappedWpDraft(Object.fromEntries(values)) : null;
}

export async function uploadPermitForms(files: File[], refCode: string): Promise<ContractAttachment[]> {
  const body = new FormData();
  body.set("category", wpCategory);
  body.set("refCode", refCode);
  for (const file of files) body.append("files", file);
  const res = await fetch("/api/employer-files", { method: "POST", headers: getAgencyAdminAuthHeaders(), body });
  const result = await res.json().catch(() => ({}));
  if (
    !res.ok ||
    !Array.isArray(result.files) ||
    result.files.length !== files.length ||
    result.files.some(
      (f: ContractAttachment, i: number) => !f.url || f.category !== wpCategory || f.name !== files[i].name,
    )
  )
    throw Error(result.error || "Could not attach the selected PDFs. Please retry.");
  return result.files;
}
