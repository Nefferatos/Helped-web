// Stable IDs are shared by the library, category list and revision editor.
type Sheet = { title: string; category: string; details?: string[] };
const insurance = (title: string): Sheet => ({
  title,
  category: "Insurance Form",
  details: [
    "Policy start",
    "Policy end",
    "Plan",
    "Bond option",
    "Premium (SGD)",
    "Reference",
    "Additional cover",
    "Insurer instructions",
  ],
});
const safety = (language: string): Sheet => ({
  title: "Window safety - " + language,
  category: "Safety Agreement Form Between Maid and Employer",
  details: [
    "Home type",
    "Storey",
    "Exterior cleaning required?",
    "Window location",
    "Grilles installed?",
    "Supervising adult",
    "Briefing date",
    "Interpreter",
  ],
});
export const sheets: Record<number, Sheet> = {
  16: { title: "Form A - Services and fees", category: "Form A" },
  17: { title: "Form B - Replacement services and fees", category: "Form B" },
  18: { title: "Receipt draft", category: "Official Receipt" },
  19: {
    title: "Salary and placement repayment",
    category: "Salary Schedule Form",
  },
  20: {
    title: "Work permit renewal",
    category: "Work Permit Renewal Application Form",
    details: [
      "Permit expiry",
      "Renewal period",
      "Renewal start",
      "Current occupation",
      "Medical review date",
      "Insurance expiry",
    ],
  },
  21: {
    title: "Employer income declaration",
    category: "Employer Income Tax Declaration",
    details: [
      "Assessment year",
      "Employer annual income",
      "Spouse annual income",
      "Evidence provided",
      "Employment status",
      "Income period",
    ],
  },
  22: insurance("Scanwell 14M"),
  23: insurance("Scanwell 26M"),
  24: insurance("Lonpac"),
  25: insurance("Liberty insurance form"),
  26: insurance("China Taiping MaidAssure"),
  27: insurance("Liberty maid insurance"),
  28: insurance("HL Maid Protect360"),
  29: {
    title: "Government bond",
    category: "Government Bond Form",
    details: [
      "Bond reference",
      "Guarantor",
      "Effective date",
      "Expiry date",
      "Bond amount (SGD)",
      "Security bond transmission",
    ],
  },
  30: {
    title: "Interbank GIRO",
    category: "Application for Interbank GIRO",
    details: [
      "Billing organisation",
      "Billing reference",
      "Bank",
      "Branch",
      "Account holder",
      "Bank form status",
    ],
  },
  31: {
    title: "Transfer consent",
    category: "Consent to Transfer Domestic Worker",
    details: [
      "Current employer",
      "Current employer ID",
      "Proposed transfer date",
      "Release date",
      "Current employer contact",
      "Consent status",
    ],
  },
  32: {
    title: "Form 12B - Visit pass",
    category: "Form 12B",
    details: [
      "Surname",
      "Alias",
      "Chinese name",
      "Intended stay",
      "Entry date",
      "Applicant review status",
    ],
  },
  33: {
    title: "Existing employer authorisation",
    category: "Existing Employer's Authorisation Form",
    details: [
      "Current employer",
      "Current employer ID",
      "Current employer contact",
      "Authorised transaction",
      "Effective date",
      "Authorisation status",
    ],
  },
  34: safety("Tagalog"),
  35: safety("Indonesian"),
  36: safety("Burmese"),
  37: safety("Tamil"),
  38: {
    title: "Agency agreement - Format 2",
    category: "Standard Contract Between Employer & Employment Agency",
    details: [
      "Service period",
      "Replacement period",
      "Replacement limit",
      "Refund terms reference",
      "Service scope",
      "Payment schedule",
    ],
  },
};
export const sheetTitle = (id: number) =>
  sheets[id].title + (sheets[id].details ? " - Worksheet" : "");
export function sheetId(category: string, name: string) {
  return (
    Number(
      Object.keys(sheets).find(
        (k) =>
          sheets[+k].category === category &&
          name.startsWith(sheetTitle(+k) + " - "),
      ),
    ) || 0
  );
}
