export type WorkPermitApplicationStatus =
  | "DRAFT"
  | "READY_FOR_REVIEW"
  | "READY_FOR_SUBMISSION"
  | "SUBMITTED_TO_MOM";

export type WorkPermitValueSource = "EMPLOYER_PROFILE" | "MAID_PROFILE" | "EXISTING_CONTRACT" | "IMPORTED_PDF" | "MANUAL";
export type YesNoUnanswered = "YES" | "NO" | "NOT_APPLICABLE" | "UNANSWERED";

export type WorkPermitPerson = {
  gender: string;
  fullName: string;
  nricFin: string;
  residentialStatus: string;
  otherPassType: string;
  passportNumber: string;
  passportExpiryDate: string;
  nationality: string;
  address: string;
  dateOfBirth: string;
  homeTelephone: string;
  mobileTelephone: string;
  occupation: string;
  company: string;
  email: string;
};

export type WorkPermitApplication = {
  id: string;
  agencyId: number;
  applicationReference: string;
  employerReference: string;
  maidReference: string;
  placementId: string;
  status: WorkPermitApplicationStatus;
  version: number;
  dateRequired: string;
  employer: WorkPermitPerson & { income: string; incomeYear: string; combinedMonthlyIncome: string; residenceType: string; residenceRooms: string };
  spouse: WorkPermitPerson & { income: string; incomeYear: string };
  incomeEvidence: { noa: boolean; declaration: boolean; companyLetter: boolean; others: boolean; otherDescription: string; frequency: string };
  familyMembers: Array<{ fullName: string; relationship: string; bcIcFin: string; dateOfBirth: string }>;
  familyStatement: string;
  applicationType: "NEW_MAID" | "ADDITIONAL_MAID" | "REPLACEMENT_MAID" | "UNANSWERED";
  existingMaid: { name: string; workPermitNumber: string; fin: string };
  maid: {
    transfer: boolean; overseas: boolean; workPermitNumber: string; fin: string; previousEmployerName: string;
    placementFee: string; citizenship: string; provinceState: string; fullName: string; passportNumber: string;
    passportExpiryDate: string; maritalStatus: string; visitPassStatus: string; religion: string;
    dateOfBirth: string; education: string; salary: string; additionalCompensation: string; offDayArrangement: string;
  };
  declaration: { employerName: string; employerId: string; wording: string; acknowledgedEmploymentHistory: boolean; signatureName: string; signingDate: string };
  agencyRepresentativeName: string;
  agencyEaRegistrationNumber: string;
  additionalQuestions: { marriageRegisteredInSingapore: YesNoUnanswered; childUnderSevenNotVaccinatedForMeasles: YesNoUnanswered };
  sourcePdfStorageRef: string;
  generatedPdfStorageRef: string;
  sourceTemplateVersion: number;
  fillablePdfValues?: Record<string, string | boolean>;
  supportingForms?: {
    values: Record<string, string | boolean>;
    savedAt: Record<string, string>;
  };
  fieldSources: Record<string, WorkPermitValueSource>;
  fieldsNeedingReview: string[];
  createdAt: string;
  updatedAt: string;
};

export const blankWorkPermitPerson = (): WorkPermitPerson => ({
  gender: "", fullName: "", nricFin: "", residentialStatus: "", otherPassType: "", passportNumber: "",
  passportExpiryDate: "", nationality: "", address: "", dateOfBirth: "", homeTelephone: "",
  mobileTelephone: "", occupation: "", company: "", email: "",
});

export const blankWorkPermitApplication = (agencyId: number): Omit<WorkPermitApplication, "id" | "createdAt" | "updatedAt"> => ({
  agencyId, applicationReference: "", employerReference: "", maidReference: "", placementId: "", status: "DRAFT", version: 0, dateRequired: "",
  employer: { ...blankWorkPermitPerson(), income: "", incomeYear: "", combinedMonthlyIncome: "", residenceType: "", residenceRooms: "" },
  spouse: { ...blankWorkPermitPerson(), income: "", incomeYear: "" },
  incomeEvidence: { noa: false, declaration: false, companyLetter: false, others: false, otherDescription: "", frequency: "" },
  familyMembers: [], familyStatement: "", applicationType: "UNANSWERED", existingMaid: { name: "", workPermitNumber: "", fin: "" },
  maid: { transfer: false, overseas: false, workPermitNumber: "", fin: "", previousEmployerName: "", placementFee: "", citizenship: "", provinceState: "", fullName: "", passportNumber: "", passportExpiryDate: "", maritalStatus: "", visitPassStatus: "", religion: "", dateOfBirth: "", education: "", salary: "", additionalCompensation: "", offDayArrangement: "" },
  declaration: { employerName: "", employerId: "", wording: "I hereby authorize the agency to do the online work permit application on my behalf. I acknowledge that I am aware of the FDW's employment history.", acknowledgedEmploymentHistory: false, signatureName: "", signingDate: "" },
  agencyRepresentativeName: "", agencyEaRegistrationNumber: "",
  additionalQuestions: { marriageRegisteredInSingapore: "UNANSWERED", childUnderSevenNotVaccinatedForMeasles: "UNANSWERED" },
  sourcePdfStorageRef: "", generatedPdfStorageRef: "", sourceTemplateVersion: 1, fieldSources: {}, fieldsNeedingReview: [],
});

export const validateWorkPermitApplication = (application: WorkPermitApplication) => {
  const errors: string[] = [];
  if (application.status !== "DRAFT" && !application.employer.fullName.trim()) errors.push("Employer name is required.");
  if (application.status !== "DRAFT" && !application.maid.fullName.trim()) errors.push("Maid name is required.");
  if (application.familyMembers.length > 100) errors.push("A maximum of 100 family members can be included.");
  if (!Number.isSafeInteger(application.agencyId) || application.agencyId < 1) errors.push("A valid agency is required.");
  for (const [label, date] of [["Date required", application.dateRequired], ["Employer date of birth", application.employer.dateOfBirth], ["Employer passport expiry", application.employer.passportExpiryDate], ["Spouse date of birth", application.spouse.dateOfBirth], ["Spouse passport expiry", application.spouse.passportExpiryDate], ["Maid date of birth", application.maid.dateOfBirth], ["Maid passport expiry", application.maid.passportExpiryDate]] as const) {
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.push(`${label} must be a valid date.`);
  }
  if (application.status === "SUBMITTED_TO_MOM" && !application.declaration.acknowledgedEmploymentHistory) errors.push("Confirm the employment-history declaration before marking the application submitted.");
  return errors;
};
