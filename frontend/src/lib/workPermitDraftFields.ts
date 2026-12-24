export type WorkPermitDraftField = {
  section: string;
  sourceSection: string;
  sourceLabels: string[];
  sourceColumn?: "EMPLOYER" | "SPOUSE" | "FAMILY_MEMBER" | "MAID" | "AGENCY";
  target: string;
};

/** Exact source labels, section context, and destination fields for the 2026 draft layout. */
export const WORK_PERMIT_DRAFT_FIELDS: WorkPermitDraftField[] = [
  { section: "Application", sourceSection: "APPLICATION FOR WORK PERMIT", sourceLabels: ["DATE REQUIRED FDW"], sourceColumn: "AGENCY", target: "dateRequired" },
  { section: "Employer", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["NAME"], sourceColumn: "EMPLOYER", target: "employer.fullName" },
  { section: "Employer", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["EMPLOYER (F/M)"], sourceColumn: "EMPLOYER", target: "employer.gender" },
  { section: "Employer", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["NRIC/FIN NO", "NRIC FIN NO"], sourceColumn: "EMPLOYER", target: "employer.nricFin" },
  { section: "Employer", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["RESIDENTIAL STATUS", "SINGAPOREAN", "PERMANENT RESIDENCE", "EMPLOYMENT PASS", "OTHERS"], sourceColumn: "EMPLOYER", target: "employer.residentialStatus; employer.otherPassType" },
  { section: "Employer", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["PASSPORT NO.", "EXPIRY:"], sourceColumn: "EMPLOYER", target: "employer.passportNumber; employer.passportExpiryDate" },
  { section: "Employer", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["NATIONALITY"], sourceColumn: "EMPLOYER", target: "employer.nationality" },
  { section: "Employer", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["ADDRESS:"], sourceColumn: "EMPLOYER", target: "employer.address" },
  { section: "Employer", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["DATE OF BIRTH"], sourceColumn: "EMPLOYER", target: "employer.dateOfBirth" },
  { section: "Employer", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["HOME TEL. #"], sourceColumn: "EMPLOYER", target: "employer.homeTelephone" },
  { section: "Employer", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["HAND PHONE"], sourceColumn: "EMPLOYER", target: "employer.mobileTelephone" },
  { section: "Employer", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["JOB/COMPANY"], sourceColumn: "EMPLOYER", target: "employer.occupation; employer.company" },
  { section: "Employer", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["EMAIL:"], sourceColumn: "EMPLOYER", target: "employer.email" },
  { section: "Spouse", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["NAME"], sourceColumn: "SPOUSE", target: "spouse.fullName" },
  { section: "Spouse", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["SPOUSE (F/M)"], sourceColumn: "SPOUSE", target: "spouse.gender" },
  { section: "Spouse", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["NRIC/FIN NO", "NRIC FIN NO"], sourceColumn: "SPOUSE", target: "spouse.nricFin" },
  { section: "Spouse", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["RESIDENTIAL STATUS", "SINGAPOREAN", "PERMANENT RESIDENCE", "EMPLOYMENT PASS", "OTHERS"], sourceColumn: "SPOUSE", target: "spouse.residentialStatus; spouse.otherPassType" },
  { section: "Spouse", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["PASSPORT NO.", "EXPIRY:"], sourceColumn: "SPOUSE", target: "spouse.passportNumber; spouse.passportExpiryDate" },
  { section: "Spouse", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["NATIONALITY"], sourceColumn: "SPOUSE", target: "spouse.nationality" },
  { section: "Spouse", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["DATE OF BIRTH"], sourceColumn: "SPOUSE", target: "spouse.dateOfBirth" },
  { section: "Spouse", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["HAND PHONE"], sourceColumn: "SPOUSE", target: "spouse.mobileTelephone" },
  { section: "Spouse", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["JOB/COMPANY"], sourceColumn: "SPOUSE", target: "spouse.occupation; spouse.company" },
  { section: "Income and residence", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["NOA/DECLARATION/COMPANY LETTER/OTHERS"], target: "incomeEvidence.noa; incomeEvidence.declaration; incomeEvidence.companyLetter; incomeEvidence.others" },
  { section: "Income and residence", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["MONTHLY OR MONTHLY COMBINED", "MONTHLY OR MONTHLY COMBINED:"], target: "employer.combinedMonthlyIncome" },
  { section: "Income and residence", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["YEAR/INCOME", "EMPLOYER:", "YEAR:", "SPOUSE:"], target: "employer.income; employer.incomeYear; spouse.income; spouse.incomeYear" },
  { section: "Income and residence", sourceSection: "PERSONAL PARTICULARS OF EMPLOYER", sourceLabels: ["TYPE OF RESIDENCE:", "HDB", "NO. OF ROOMS", "CONDO", "TERRACE", "BUNGALOW"], target: "employer.residenceType; employer.residenceRooms" },
  { section: "Family members", sourceSection: "PARTICULARS OF FAMILY MEMBERS", sourceLabels: ["NAME"], sourceColumn: "FAMILY_MEMBER", target: "familyMembers[].fullName" },
  { section: "Family members", sourceSection: "PARTICULARS OF FAMILY MEMBERS", sourceLabels: ["RELATIONSHIP"], sourceColumn: "FAMILY_MEMBER", target: "familyMembers[].relationship" },
  { section: "Family members", sourceSection: "PARTICULARS OF FAMILY MEMBERS", sourceLabels: ["BC/IC/FIN", "BC IC FIN"], sourceColumn: "FAMILY_MEMBER", target: "familyMembers[].bcIcFin" },
  { section: "Family members", sourceSection: "PARTICULARS OF FAMILY MEMBERS", sourceLabels: ["DATE OF BIRTH"], sourceColumn: "FAMILY_MEMBER", target: "familyMembers[].dateOfBirth" },
  { section: "Family members", sourceSection: "PARTICULARS OF FAMILY MEMBERS", sourceLabels: ["TOTAL NUMBER OF FAMILY"], target: "familyMembers.length" },
  { section: "Application type", sourceSection: "APPLICATION", sourceLabels: ["NEW MAID", "ADDITIONAL MAID", "REPLACEMENT MAID"], target: "applicationType" },
  { section: "Application type", sourceSection: "APPLICATION", sourceLabels: ["EXISTING MAID NAME", "WP NO:", "FIN NO:"], target: "existingMaid.name; existingMaid.workPermitNumber; existingMaid.fin" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["TRANSFER MAID:"], sourceColumn: "MAID", target: "maid.transfer" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["OVERSEAS MAID:"], sourceColumn: "MAID", target: "maid.overseas" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["WP NO."], sourceColumn: "MAID", target: "maid.workPermitNumber" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["FIN NO:"], sourceColumn: "MAID", target: "maid.fin" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["EMPLOYER NAME"], sourceColumn: "MAID", target: "maid.previousEmployerName" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["PLACEMENT FEE:"], sourceColumn: "MAID", target: "maid.placementFee" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["CITIZEN:", "FILIPINO", "MYANMAR", "INDIAN", "OTHERS"], sourceColumn: "MAID", target: "maid.citizenship" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["PROVINCE/STATES:"], sourceColumn: "MAID", target: "maid.provinceState" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["NAME:", "PP NO:", "EXPIRY DATE:"], sourceColumn: "MAID", target: "maid.fullName; maid.passportNumber; maid.passportExpiryDate" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["MARITAL STATUS:", "MARRIED", "SINGLE", "DIVORCE", "SEPARATED"], sourceColumn: "MAID", target: "maid.maritalStatus" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["VISIT:", "SOCIAL", "WP HOLDER", "NIS"], sourceColumn: "MAID", target: "maid.visitPassStatus" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["RELIGION:", "BUDDHIST", "CHRISTIAN", "MUSLIM", "HINDU"], sourceColumn: "MAID", target: "maid.religion" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["DATE OF BIRTH:"], sourceColumn: "MAID", target: "maid.dateOfBirth" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["EDUCATION:", "PRIMARY", "SEC 4", "COLLEGE", "UNIVERSITY"], sourceColumn: "MAID", target: "maid.education" },
  { section: "Maid", sourceSection: "PARTICULARS OF MAID", sourceLabels: ["SALARY OF MAID:"], sourceColumn: "MAID", target: "maid.salary; maid.additionalCompensation; maid.offDayArrangement" },
  { section: "Declaration", sourceSection: "HEREBY AUTHORIZE THE AGENCY", sourceLabels: ["EMPLOYER NAME", "I/C/PP/FIN"], target: "declaration.employerName; declaration.employerId" },
  { section: "Declaration", sourceSection: "SIGNATURE DATE", sourceLabels: ["SIGNATURE", "DATE"], target: "declaration.signatureName; declaration.signingDate" },
  { section: "Declaration", sourceSection: "EA REG NO", sourceLabels: ["EA REG NO"], target: "agencyRepresentativeName; agencyEaRegistrationNumber" },
  { section: "Additional questions", sourceSection: "MARRIAGE REGISTERED IN SINGAPORE", sourceLabels: ["MARRIAGE REGISTERED IN SINGAPORE", "YES/NO"], target: "additionalQuestions.marriageRegisteredInSingapore" },
  { section: "Additional questions", sourceSection: "CHILD BELOW 7 YEARS OLD", sourceLabels: ["CHILD BELOW 7 YEARS OLD", "NOT VACCINATED AGAINST MEASLES", "YES/NO"], target: "additionalQuestions.childUnderSevenNotVaccinatedForMeasles" },
];

const normalizePdfText = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim().replace(/\s+/g, " ");

export const inventoryWorkPermitDraftFields = (text: string) => {
  const normalized = normalizePdfText(text);
  return WORK_PERMIT_DRAFT_FIELDS.map(({ section, sourceSection, sourceLabels, sourceColumn, target }) => {
    const exactSection = normalizePdfText(sourceSection);
    const sectionFound = normalized.includes(exactSection);
    const labelsFound = sourceLabels.some((label) => normalized.includes(normalizePdfText(label)));
    return { section, sourceSection, sourceLabels, sourceColumn, target, detected: sectionFound && labelsFound };
  });
};
