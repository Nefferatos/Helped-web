import type { WorkPermitApplication, WorkPermitPerson } from "../../../shared/work-permit-application";
import { inheritedValues } from "./workPermitCase";
import { getAgencyAdminAuthHeaders } from "./agencyAdminAuth";

export const wpCategory = "Work Permit forms";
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

export function contractFromPermit(data: WorkPermitApplication) {
  const fields = inheritedValues(data, "", "");
  const person = (prefix: string, p: WorkPermitPerson) => {
    const get = (suffix: string, fallback: string) =>
      String(data.fillablePdfValues?.[prefix + " " + suffix] ?? fallback);
    return {
      name: p.fullName,
      gender: p.gender,
      nric: get("ID", p.nricFin),
      nationality: get("nationality", p.nationality),
      residentialStatus: p.residentialStatus,
      occupation: get("job", p.occupation),
      company: get("company", p.company),
      ...dateParts(get("birth date", p.dateOfBirth)),
    };
  };
  return {
    maid: {
      name: fields.worker,
      workPermitNo: fields.wp,
      finNo: fields.fin,
      passportNo: fields.passport,
      salary: fields.salary,
      nationality: fields.nationality,
    },
    employer: {
      ...person("Employer", data.employer),
      addressLine1: fields.address,
      mobileNumber: fields.phone,
      email: data.fillablePdfValues?.["Employer email"] ?? data.employer.email,
      residentialPhone: data.fillablePdfValues?.["Home phone"] ?? data.employer.homeTelephone,
      typeOfResidence: data.employer.residenceType,
    },
    spouse: person("Spouse", data.spouse),
    agency: { placementFee: fields.placement },
  };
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
