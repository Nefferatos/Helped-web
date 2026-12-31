import { contractAmount } from "../frontend/src/lib/contractAmounts";

export const bindingLabels = {
  EMPLOYER_NAME: "Employer name",
  EMPLOYER_ID: "Employer NRIC / FIN",
  EMPLOYER_ADDRESS: "Employer address",
  EMPLOYER_PHONE: "Employer phone",
  EMPLOYER_EMAIL: "Employer email",
  HELPER_NAME: "Worker name",
  HELPER_REFERENCE: "Worker reference",
  HELPER_DOB: "Worker birth date",
  NATIONALITY: "Nationality",
  PASSPORT: "Passport",
  FIN: "FIN",
  WORK_PERMIT: "Work permit",
  HELPER_ADDRESS: "Worker address",
  HELPER_PHONE: "Worker contact",
  CONTRACT_REFERENCE: "Contract reference",
  CASE_NUMBER: "Case number",
  CONTRACT_DATE: "Contract date",
  START_DATE: "Employment start",
  DURATION: "Contract duration",
  CONDITIONS: "Other agreed conditions",
  AGENCY_NAME: "Agency name",
  AGENCY_LICENCE: "EA licence",
  AGENCY_ADDRESS: "Agency address",
  AGENCY_PHONE: "Agency phone",
  REPRESENTATIVE: "Agency representative",
  REGISTRATION: "Personnel registration",
  SALARY: "Monthly salary",
  REST_DAYS: "Monthly rest days",
  COMPENSATION: "Rest day compensation",
  SERVICE_FEE: "Service fee",
  PLACEMENT_FEE: "Placement fee",
  DEPOSIT: "Deposit",
  BALANCE: "Balance",
  MEDICAL: "Medical fee",
  TRANSPORT: "Transport fee",
  INSURANCE: "Insurance fee",
  DOCUMENTATION: "Documentation fee",
  SIP: "SIP fee",
};
export type Binding = keyof typeof bindingLabels;
type Fields = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");
const address = (...parts: unknown[]) => parts.map(str).filter(Boolean).join(" ");
const date = (v: unknown) => str(v).replace(/^(\d{4})-(\d\d)-(\d\d)$/, "$3/$2/$1");
const id = (v: unknown) => (/\d{3}/.test(str(v).replace(/[ -]/g, "")) ? str(v) : "");
export function contractBindings(
  ref: string,
  m: Fields,
  e: Fields,
  a: Fields,
  c: Fields,
): Record<Binding, string> {
  const start = [a.dateOfEmploymentDay, a.dateOfEmploymentMonth, a.dateOfEmploymentYear].map(str);
  const legacy = str(a.dateOfEmployment);
  const iso = legacy.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const local = legacy.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (!start.some(Boolean)) {
    if (iso) start.splice(0,3,iso[3],iso[2],iso[1]);
    else if (local) start.splice(0,3,...local.slice(1));
  }
  const [day,month,year] = start.map(Number);
  const check = new Date(Date.UTC(year,month-1,day));
  const validStart = /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(start.join("/")) &&
    check.getUTCFullYear() === year && check.getUTCMonth() === month-1 && check.getUTCDate() === day;
  const fee = (key: string) => contractAmount(key, a[key]);
  return {
    EMPLOYER_NAME: str(e.name),
    EMPLOYER_ID: id(e.nric),
    EMPLOYER_ADDRESS: address(e.addressLine1, e.addressLine2, e.postalCode),
    EMPLOYER_PHONE: str(e.mobileNumber) || str(e.residentialPhone),
    EMPLOYER_EMAIL: str(e.email),
    HELPER_NAME: str(m.name),
    HELPER_REFERENCE: str(m.referenceCode),
    HELPER_DOB: date(m.dateOfBirth),
    NATIONALITY: str(m.nationality),
    PASSPORT: id(m.passportNo),
    FIN: id(m.finNo),
    WORK_PERMIT: id(m.workPermitNo),
    HELPER_ADDRESS: str(m.homeAddress),
    HELPER_PHONE: str(m.whatsappNumber) || str(m.homeCountryContact),
    CONTRACT_REFERENCE: ref,
    CASE_NUMBER: str(a.caseReferenceNumber),
    CONTRACT_DATE: date(a.contractDate),
    START_DATE: validStart ? start.join("/") : "",
    DURATION: str(m.contractDuration),
    CONDITIONS: str(m.conditions),
    AGENCY_NAME: str(c.company_name) || str(c.short_name),
    AGENCY_LICENCE: str(c.license_no),
    AGENCY_ADDRESS: address(c.address_line1, c.address_line2, c.postal_code),
    AGENCY_PHONE: str(c.contact_phone) || str(c.phone) || str(c.contact_number),
    REPRESENTATIVE: str(a.agencyWitness),
    REGISTRATION: str(a.representativeReg),
    SALARY: contractAmount("salary", m.salary),
    REST_DAYS: str(m.numberOfOffDays),
    COMPENSATION: contractAmount("compensation", m.compensationNoOffday),
    SERVICE_FEE: fee("serviceFee"),
    PLACEMENT_FEE: fee("placementFee"),
    DEPOSIT: fee("deposit"),
    BALANCE: fee("balanceFee"),
    MEDICAL: fee("medicalFee"),
    TRANSPORT: fee("transportFee"),
    INSURANCE: fee("insuranceFee"),
    DOCUMENTATION: fee("documentFee"),
    SIP: fee("sipFee"),
  };
}


const first = (...values: unknown[]) => values.map(str).find(Boolean) ?? "";
function record(value: unknown): Fields {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Fields : {};
}

export function workerContractFields(profile: Fields) {
  const contact = record(profile.agencyContact);
  const intro = record(profile.introduction);
  const skills = record(profile.skillsPreferences);
  return {
    referenceCode: str(profile.referenceCode),
    name: first(profile.fullName, profile.name),
    dateOfBirth: str(profile.dateOfBirth),
    nationality: str(profile.nationality),
    homeAddress: str(profile.homeAddress),
    homeCountryContact: first(contact.homeCountryContactNumber, profile.homeCountryContact),
    finNo: first(contact.finNo, profile.finNo),
    workPermitNo: first(contact.workPermitNo, profile.workPermitNo),
    passportNo: first(contact.passportNo, profile.passportNo),
    email: first(contact.helperEmail, profile.email),
    // agencyContact.phone may belong to a foreign agency.
    whatsappNumber: first(profile.whatsappNumber, profile.contactNumber, profile.phone),
    salary: first(intro.expectedSalary, profile.expectedSalary, profile.salary),
    numberOfOffDays: first(skills.offDaysPerMonth, profile.numberOfOffDays),
    compensationNoOffday: first(intro.offdayCompensation, profile.compensationNoOffday),
  };
}

export const caseInputs: Partial<Record<Binding, ["maid" | "employer" | "agency", string]>> = {
  HELPER_DOB: ["maid","dateOfBirth"], NATIONALITY: ["maid","nationality"],
  FIN: ["maid","finNo"], PASSPORT: ["maid","passportNo"], WORK_PERMIT: ["maid","workPermitNo"],
  HELPER_ADDRESS: ["maid","homeAddress"], HELPER_PHONE: ["maid","homeCountryContact"],
  EMPLOYER_EMAIL: ["employer","email"], EMPLOYER_PHONE: ["employer","mobileNumber"],
  EMPLOYER_ID: ["employer","nric"], EMPLOYER_ADDRESS: ["employer","addressLine1"],
  SALARY: ["maid","salary"], REST_DAYS: ["maid","numberOfOffDays"],
  COMPENSATION: ["maid","compensationNoOffday"], DURATION: ["maid","contractDuration"],
  CONDITIONS: ["maid","conditions"], REPRESENTATIVE: ["agency","agencyWitness"],
  REGISTRATION: ["agency","representativeReg"], CONTRACT_DATE: ["agency","contractDate"],
  SERVICE_FEE: ["agency","serviceFee"], PLACEMENT_FEE: ["agency","placementFee"],
  DEPOSIT: ["agency","deposit"], BALANCE: ["agency","balanceFee"],
  MEDICAL: ["agency","medicalFee"], TRANSPORT: ["agency","transportFee"],
  INSURANCE: ["agency","insuranceFee"], DOCUMENTATION: ["agency","documentFee"], SIP: ["agency","sipFee"],
};

export function packageReview(
  templates: {template_key: string; fields: {required: boolean; dataBinding?: Binding}[]}[],
  values: Partial<Record<Binding,string>>,
) {
  const rows = new Map<Binding,{ key: Binding; value: string; documents: Set<string>; missingFor: Set<string> }>();
  for (const template of templates) for (const field of template.fields) {
    const key = field.dataBinding;
    if (!key) continue;
    const row = rows.get(key) ?? {key, value: str(values[key]), documents: new Set<string>(), missingFor: new Set<string>()};
    row.documents.add(template.template_key);
    if (!row.value && field.required) row.missingFor.add(template.template_key);
    rows.set(key, row);
  }
  return Array.from(rows.values());
}


// A profile correction does not renegotiate the terms of an existing contract.
export function refreshedWorkerFields(profile: Fields, current: Fields) {
  const fields = workerContractFields(profile);
  for (const key of ["salary","numberOfOffDays","compensationNoOffday"] as const) {
    if (str(current[key])) fields[key] = str(current[key]);
  }
  return fields;
}
