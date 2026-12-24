export type WorkPermitDraftField = {
  section: string;
  label: string;
  target: string;
  aliases: string[];
};

/** Labels from the uploaded At The Agency Work Permit draft and their edit-form destinations. */
export const WORK_PERMIT_DRAFT_FIELDS: WorkPermitDraftField[] = [
  { section: "Application", label: "Date required FDW", target: "dateRequired", aliases: ["DATE REQUIRED FDW"] },
  { section: "Employer", label: "Employer name", target: "employer.fullName", aliases: ["EMPLOYER FM NAME"] },
  { section: "Employer", label: "Employer gender", target: "employer.gender", aliases: ["EMPLOYER FM"] },
  { section: "Employer", label: "NRIC / FIN number", target: "employer.nricFin", aliases: ["NRIC FIN NO"] },
  { section: "Employer", label: "Residential status and pass type", target: "employer.residentialStatus; employer.otherPassType", aliases: ["RESIDENTIAL STATUS", "EMPLOYMENT PASS", "PERMANENT RESIDENCE"] },
  { section: "Employer", label: "Passport number and expiry", target: "employer.passportNumber; employer.passportExpiryDate", aliases: ["PASSPORT NO EXPIRY"] },
  { section: "Employer", label: "Nationality", target: "employer.nationality", aliases: ["NATIONALITY"] },
  { section: "Employer", label: "Address", target: "employer.address", aliases: ["ADDRESS"] },
  { section: "Employer", label: "Date of birth", target: "employer.dateOfBirth", aliases: ["DATE OF BIRTH"] },
  { section: "Employer", label: "Home telephone and hand phone", target: "employer.homeTelephone; employer.mobileTelephone", aliases: ["HOME TEL", "HAND PHONE"] },
  { section: "Employer", label: "Job / company", target: "employer.occupation; employer.company", aliases: ["JOB COMPANY"] },
  { section: "Employer", label: "Email", target: "employer.email", aliases: ["EMAIL"] },
  { section: "Spouse", label: "Spouse name and gender", target: "spouse.fullName; spouse.gender", aliases: ["SPOUSE FM"] },
  { section: "Spouse", label: "Spouse residential status", target: "spouse.residentialStatus", aliases: ["RESIDENTIAL STATUS + SPOUSE FM"] },
  { section: "Spouse", label: "Spouse passport number and expiry", target: "spouse.passportNumber; spouse.passportExpiryDate", aliases: ["PASSPORT NO EXPIRY + SPOUSE FM"] },
  { section: "Spouse", label: "Spouse nationality", target: "spouse.nationality", aliases: ["NATIONALITY + SPOUSE FM"] },
  { section: "Spouse", label: "Spouse date of birth", target: "spouse.dateOfBirth", aliases: ["DATE OF BIRTH + SPOUSE FM"] },
  { section: "Spouse", label: "Spouse hand phone", target: "spouse.mobileTelephone", aliases: ["HAND PHONE + SPOUSE FM"] },
  { section: "Spouse", label: "Spouse job / company", target: "spouse.occupation; spouse.company", aliases: ["JOB COMPANY + SPOUSE FM"] },
  { section: "Income and residence", label: "Income evidence type", target: "incomeEvidence.noa; incomeEvidence.declaration; incomeEvidence.companyLetter; incomeEvidence.others", aliases: ["INCOME TAX NOA DECLARATION COMPANY LETTER OTHERS"] },
  { section: "Income and residence", label: "Monthly or combined monthly income", target: "employer.combinedMonthlyIncome", aliases: ["MONTHLY OR MONTHLY COMBINED"] },
  { section: "Income and residence", label: "Employer income and year", target: "employer.income; employer.incomeYear", aliases: ["YEAR INCOME EMPLOYER"] },
  { section: "Income and residence", label: "Spouse income and year", target: "spouse.income; spouse.incomeYear", aliases: ["YEAR INCOME SPOUSE"] },
  { section: "Income and residence", label: "Residence type", target: "employer.residenceType", aliases: ["TYPE OF RESIDENCE", "CONDO", "TERRACE", "BUNGALOW"] },
  { section: "Income and residence", label: "HDB room count", target: "employer.residenceRooms", aliases: ["NO OF ROOMS"] },
  { section: "Family members", label: "Family member name", target: "familyMembers[].fullName", aliases: ["PARTICULARS OF FAMILY MEMBERS", "NAME RELATIONSHIP"] },
  { section: "Family members", label: "Family member relationship", target: "familyMembers[].relationship", aliases: ["RELATIONSHIP"] },
  { section: "Family members", label: "Birth certificate / IC / FIN", target: "familyMembers[].bcIcFin", aliases: ["BC IC FIN"] },
  { section: "Family members", label: "Family member date of birth", target: "familyMembers[].dateOfBirth", aliases: ["DATE OF BIRTH", "PARTICULARS OF FAMILY MEMBERS"] },
  { section: "Family members", label: "Total family-member count", target: "familyMembers.length", aliases: ["TOTAL NUMBER OF FAMILY"] },
  { section: "Application type", label: "New / additional / replacement maid", target: "applicationType", aliases: ["NEW MAID", "ADDITIONAL MAID", "REPLACEMENT MAID"] },
  { section: "Application type", label: "Existing maid name, Work Permit and FIN", target: "existingMaid.name; existingMaid.workPermitNumber; existingMaid.fin", aliases: ["EXISTING MAID NAME", "WP NO", "FIN NO"] },
  { section: "Maid", label: "Transfer maid and Work Permit / FIN", target: "maid.transfer; maid.workPermitNumber; maid.fin", aliases: ["TRANSFER MAID", "WP NO", "FIN NO"] },
  { section: "Maid", label: "Overseas maid", target: "maid.overseas", aliases: ["OVERSEAS MAID"] },
  { section: "Maid", label: "Employer name and placement fee", target: "maid.previousEmployerName; maid.placementFee", aliases: ["EMPLOYER NAME", "PLACEMENT FEE"] },
  { section: "Maid", label: "Citizenship and province / state", target: "maid.citizenship; maid.provinceState", aliases: ["CITIZEN FILIPINO MYANMAR INDIAN", "PROVINCE STATES"] },
  { section: "Maid", label: "Maid name", target: "maid.fullName", aliases: ["PARTICULARS OF MAID", "NAME PP NO"] },
  { section: "Maid", label: "Passport number and expiry", target: "maid.passportNumber; maid.passportExpiryDate", aliases: ["PP NO", "EXPIRY DATE"] },
  { section: "Maid", label: "Marital status", target: "maid.maritalStatus", aliases: ["MARITAL STATUS", "MARRIED SINGLE DIVORCE SEPERATED"] },
  { section: "Maid", label: "Visit / pass status", target: "maid.visitPassStatus", aliases: ["VISIT SOCIAL WP HOLDER NIS"] },
  { section: "Maid", label: "Religion", target: "maid.religion", aliases: ["RELIGION BUDDHIST CHRISTIAN MUSLIM HINDU"] },
  { section: "Maid", label: "Date of birth", target: "maid.dateOfBirth", aliases: ["DATE OF BIRTH", "PARTICULARS OF MAID"] },
  { section: "Maid", label: "Education", target: "maid.education", aliases: ["EDUCATION PRIMARY SEC 4 COLLEGE UNIVERSITY"] },
  { section: "Maid", label: "Salary and off-days", target: "maid.salary; maid.offDayArrangement", aliases: ["SALARY OF MAID"] },
  { section: "Declaration", label: "Employer declaration name and ID", target: "declaration.employerName; declaration.employerId", aliases: ["HEREBY AUTHORIZE", "I C PP FIN"] },
  { section: "Declaration", label: "Employer signature and date", target: "declaration.signatureName; declaration.signingDate", aliases: ["SIGNATURE DATE"] },
  { section: "Declaration", label: "Agency representative and EA registration", target: "agencyRepresentativeName; agencyEaRegistrationNumber", aliases: ["EA REG NO"] },
  { section: "Additional questions", label: "Marriage registered in Singapore", target: "additionalQuestions.marriageRegisteredInSingapore", aliases: ["MARRIAGE REGISTERED IN SINGAPORE"] },
  { section: "Additional questions", label: "Child under seven not vaccinated against measles", target: "additionalQuestions.childUnderSevenNotVaccinatedForMeasles", aliases: ["CHILD BELOW 7 YEARS OLD", "NOT VACCINATED AGAINST MEASLES"] },
];

const normalizePdfText = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim().replace(/\s+/g, " ");

export const inventoryWorkPermitDraftFields = (text: string) => {
  const normalized = normalizePdfText(text);
  return WORK_PERMIT_DRAFT_FIELDS.map(({ section, label, target, aliases }) => ({
    section,
    label,
    target,
    detected: aliases.some((alias) => alias.split(" + ").every((term) => normalized.includes(normalizePdfText(term)))),
  }));
};
