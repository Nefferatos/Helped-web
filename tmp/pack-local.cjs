var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key2 of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key2) && key2 !== except)
        __defProp(to, key2, { get: () => from[key2], enumerable: !(desc = __getOwnPropDesc(from, key2)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// frontend/src/lib/contractPack.ts
var contractPack_exports = {};
__export(contractPack_exports, {
  buildContractData: () => buildContractData,
  documentValues: () => documentValues,
  matchInvoice: () => matchInvoice,
  missingFields: () => missingFields,
  missingPrices: () => missingPrices,
  priceLabel: () => priceLabel,
  renderContractPack: () => renderContractPack,
  titles: () => titles
});
module.exports = __toCommonJS(contractPack_exports);

// frontend/src/lib/contractAmounts.ts
var moneyLabels = {
  salary: [
    "Salary",
    "Monthly Salary",
    "Basic Monthly Salary",
    "Basic Salary",
    "Salary of Maid",
    "Maid Salary",
    "FDW Salary",
    "Monthly Wage",
    "Wage"
  ],
  serviceFee: [
    "Service Fee",
    "Agency Service Fee",
    "Package Service Fee",
    "Total Package Service Fee",
    "Total Service Fee"
  ],
  placementFee: [
    "Placement Fee",
    "Placement Fee (Loan)",
    "Placement Fee (Maid Loan)",
    "Maid Loan"
  ],
  deposit: ["Deposit", "Deposit Paid"],
  balanceFee: ["Balance Fee", "Balance Payable"],
  documentFee: ["Documentation Fee", "Document Fee"],
  medicalFee: ["Medical Fee", "Medical Examination Fee"],
  transportFee: ["Transport Fee", "Transportation Fee"],
  sipFee: [
    "SIP Fee",
    "SIP",
    "Settling-in Programme Fee",
    "Settling In Program (SIP) Fee"
  ],
  insuranceFee: ["Insurance Fee", "Insurance Premium"]
};
var text = (value) => typeof value === "string" || typeof value === "number" ? String(value).trim().replace(/\s+/g, " ") : "";
function monthlyAmount(value) {
  const match = text(value).match(
    /^(?:(?:\(\s*(?:SGD|S? *\$)\s*\)|SGD|S? *\$) *:? *)?(\d{1,3}(?:,\d{3})+|\d+)(\.\d{1,2})?(?: *\/-)?$/i
  );
  return match ? match[1].replace(/,/g, "") + (match[2] ?? "") : "";
}
function contractAmount(key2, value) {
  let raw = text(value);
  if (key2 === "deposit") raw = raw.replace(/^paid *: */i, "");
  if (key2 !== "salary") return monthlyAmount(raw);
  const amount = monthlyAmount(raw.replace(/ *(?:\/ *month|per month)$/i, ""));
  return Number(amount) >= 100 && Number(amount) < 1e4 ? amount : "";
}

// shared/work-permit-application.ts
var blankWorkPermitPerson = () => ({
  gender: "",
  fullName: "",
  nricFin: "",
  residentialStatus: "",
  otherPassType: "",
  passportNumber: "",
  passportExpiryDate: "",
  nationality: "",
  address: "",
  dateOfBirth: "",
  homeTelephone: "",
  mobileTelephone: "",
  occupation: "",
  company: "",
  email: ""
});
var blankWorkPermitApplication = (agencyId) => ({
  agencyId,
  applicationReference: "",
  employerReference: "",
  maidReference: "",
  placementId: "",
  status: "DRAFT",
  version: 0,
  dateRequired: "",
  employer: { ...blankWorkPermitPerson(), income: "", incomeYear: "", combinedMonthlyIncome: "", residenceType: "", residenceRooms: "" },
  spouse: { ...blankWorkPermitPerson(), income: "", incomeYear: "" },
  incomeEvidence: { noa: false, declaration: false, companyLetter: false, others: false, otherDescription: "", frequency: "" },
  familyMembers: [],
  familyStatement: "",
  applicationType: "UNANSWERED",
  existingMaid: { name: "", workPermitNumber: "", fin: "" },
  maid: { transfer: false, overseas: false, workPermitNumber: "", fin: "", previousEmployerName: "", placementFee: "", citizenship: "", provinceState: "", fullName: "", passportNumber: "", passportExpiryDate: "", maritalStatus: "", visitPassStatus: "", religion: "", dateOfBirth: "", education: "", salary: "", additionalCompensation: "", offDayArrangement: "" },
  declaration: { employerName: "", employerId: "", wording: "I hereby authorize the agency to do the online work permit application on my behalf. I acknowledge that I am aware of the FDW's employment history.", acknowledgedEmploymentHistory: false, signatureName: "", signingDate: "" },
  agencyRepresentativeName: "",
  agencyEaRegistrationNumber: "",
  additionalQuestions: { marriageRegisteredInSingapore: "UNANSWERED", childUnderSevenNotVaccinatedForMeasles: "UNANSWERED" },
  sourcePdfStorageRef: "",
  generatedPdfStorageRef: "",
  sourceTemplateVersion: 1,
  fieldSources: {},
  fieldsNeedingReview: []
});

// frontend/src/lib/workPermitCase.ts
var caseGroups = [
  { title: "Application and contracts", ids: [1, 2, 3, 4, 6, 7] },
  { title: "Safety and agreements", ids: [8, 9, 10] },
  { title: "Handover and notices", ids: [11, 12, 13] }
];
var caseDocumentIds = caseGroups.flatMap((g) => g.ids);
function inheritedValues(data, agency, licence) {
  const pdf = data.fillablePdfValues;
  const { maid, employer } = data;
  const nationalities = ["Filipino", "Myanmar", "Indian", "Other nationality"].filter((k) => pdf?.[k] === true);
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
    nationality: maid.citizenship || (nationalities.length === 1 && nationalities[0] !== "Other nationality" ? nationalities[0] : ""),
    salary: contractAmount("salary", pdf?.Salary ?? maid.salary),
    placement: pdf?.["Placement fee"] ?? maid.placementFee,
    agency,
    licence,
    personnel: data.agencyRepresentativeName,
    reg: data.agencyEaRegistrationNumber
  };
}

// frontend/src/lib/formInk.ts
var import_pdf_lib = require("pdf-lib");
var strokes = {
  "Employer Citizen": [-8, 7, -3, 12, 18, -9],
  Additional: [0, 8, 4, 14, 23, -3],
  HDB: [-4, 8, 1, 12, 17, -2],
  Overseas: [-7, 13, -2, 17, 11, 1],
  Indian: [-1, 7, 4, 15, 17, -7],
  "Other visit": [0, 15, 6, 22, 19, -2],
  Married: [-1, 10, 4, 16, 15, -3],
  Buddhist: [-5, 11, 0, 14, 16, -6],
  Secondary: [-1, 6, 5, 12, 16, -8],
  Declaration: [-5, 11, 0, 16, 21, -5],
  "Strike monthly": [-26, 7, 0, 7, 37, 7],
  "Measles no": [0, 7, 4, 14, 16, -7]
};
function ink(f) {
  const [a, b, c, d, e, g] = strokes[f.name] ?? [-2, 8, 3, 14, 18, -5];
  const x = Math.min(a, c, e) - 2, y = Math.min(b, d, g) - 2;
  return {
    x: f.x + x,
    y: f.y + y,
    w: Math.max(a, c, e) - x + 2,
    h: Math.max(b, d, g) - y + 2,
    points: [
      [a - x, b - y],
      [c - x, d - y],
      [e - x, g - y]
    ]
  };
}
function supportingInk(f) {
  const mark = ink({ name: "", x: (f.x + f.w / 2) * 1.5 - 6, y: (f.y + f.h / 2) * 1.5 - 6 });
  return {
    x: mark.x / 1.5,
    y: mark.y / 1.5,
    w: mark.w / 1.5,
    h: mark.h / 1.5,
    points: mark.points.map(([x, y]) => [x / 1.5, y / 1.5])
  };
}
var strokeWidth = 1.85;
function tickAppearance(mark, scale = 1) {
  const [[a, b], [c, d], [e, f]] = mark.points;
  return {
    off: [],
    on: [
      (0, import_pdf_lib.setStrokingColor)((0, import_pdf_lib.rgb)(0.15, 0.18, 0.38)),
      (0, import_pdf_lib.setLineWidth)(strokeWidth),
      (0, import_pdf_lib.setLineCap)(import_pdf_lib.LineCapStyle.Round),
      (0, import_pdf_lib.moveTo)(a / scale, (mark.h - b) / scale),
      (0, import_pdf_lib.lineTo)(c / scale, (mark.h - d) / scale),
      (0, import_pdf_lib.lineTo)(e / scale, (mark.h - f) / scale),
      (0, import_pdf_lib.stroke)()
    ]
  };
}

// frontend/src/lib/fdwReviewData.json
var fdwReviewData_default = {
  docs: {
    "2": "FDW authorisation",
    "3": "Service agreement",
    "4": "Pricing schedule",
    "6": "Employment history",
    "7": "Standard employment contract",
    "8": "Window cleaning safety",
    "9": "Rest day agreement",
    "10": "Orientation checklist",
    "11": "Quit warning",
    "12": "Handover form",
    "13": "Quit notice"
  },
  seed: {
    worker: "Maya Example",
    employer: "Alex Sample",
    id: "DEMO-E001",
    wp: "WP-TEST-001",
    passport: "DEMO-P001",
    phone: "0000 0000",
    address: "12 Example Street, Sample City",
    agency: "Sample Agency",
    licence: "DEMO-EA",
    ref: "CASE-001",
    date: "01/01/2027",
    salary: "700",
    nationality: "Example",
    dob: "15/04/1995",
    fin: "DEMO-F001",
    offDay: "Sunday",
    personnel: "Case Officer",
    reg: "DEMO-R01",
    agencyAddress: "34 Sample Road",
    fee: "500",
    placement: "300",
    home: "Sample City",
    country: "Example",
    sex: "Female",
    transaction: "Application",
    work: "2 years",
    history1: "Sample family",
    industry1: "Household",
    start1: "01/2024",
    end1: "12/2025",
    duration1: "24 months"
  },
  labels: {
    wp: "Work permit number",
    id: "Employer ID",
    worker: "Worker name",
    employer: "Employer name",
    ref: "Case reference",
    date: "Document date",
    dob: "Date of birth",
    fin: "Worker FIN",
    agencyAddress: "Agency address",
    empLast: "Employer ID \xB7 last four",
    wpLast: "WP \xB7 last four",
    reg: "Registration no.",
    fee: "Package fee",
    placement: "Placement fee",
    workerId: "Worker ID",
    offDay: "Rest day",
    agencyInfo: "Agency & licence"
  },
  map: {
    "2-1": [
      { k: "employer", x: 168, y: 254, w: 364, h: 15 },
      { k: "id", x: 168, y: 275, w: 364, h: 15 },
      { k: "phone", x: 168, y: 296, w: 364, h: 15 },
      { k: "worker", x: 90, y: 373, w: 196, h: 15 },
      { k: "wp", x: 294, y: 373, w: 120, h: 15 },
      { k: "transaction", x: 423, y: 373, w: 111, h: 15 },
      { k: "Second worker", x: 90, y: 394, w: 196, h: 15 },
      { k: "Second worker ID", x: 294, y: 394, w: 120, h: 15 },
      { k: "Second transaction", x: 423, y: 394, w: 111, h: 15 },
      { k: "agencyInfo", x: 259, y: 413, w: 208, h: 12 },
      { k: "Representative", x: 172, y: 477, w: 176, h: 12 },
      { k: "Representative ID", x: 87, y: 498, w: 118, h: 12 },
      { k: "personnel", x: 182, y: 712, w: 352, h: 17 },
      { k: "reg", x: 182, y: 736, w: 352, h: 17 },
      { k: "Authorisation 1", x: 64, y: 416, w: 11, h: 11, box: true },
      { k: "Authorisation 2", x: 64, y: 480, w: 11, h: 11, box: true },
      { k: "Authorisation 3", x: 64, y: 588, w: 11, h: 11, box: true },
      { k: "Authorisation 4", x: 64, y: 614, w: 11, h: 11, box: true },
      { k: "Authorisation 5", x: 64, y: 654, w: 11, h: 11, box: true },
      { k: "Authorisation 6", x: 64, y: 687, w: 11, h: 11, box: true }
    ],
    "2-2": [
      { k: "date", x: 45, y: 171, w: 121, h: 15 },
      { k: "wp", x: 171, y: 171, w: 93, h: 15 },
      { k: "worker", x: 322, y: 173, w: 221, h: 14 },
      { k: "employer", x: 45, y: 685, w: 245, h: 16 },
      { k: "id", x: 305, y: 685, w: 236, h: 16 }
    ],
    "3-1": [
      { k: "ref", x: 220, y: 40, w: 90, h: 12 },
      { k: "date", x: 215, y: 93, w: 64, h: 12 },
      { k: "agency", x: 370, y: 112, w: 164, h: 14 },
      { k: "licence", x: 370, y: 129, w: 164, h: 14 },
      { k: "agencyAddress", x: 370, y: 146, w: 164, h: 15 },
      { k: "employer", x: 370, y: 178, w: 164, h: 15 },
      { k: "id", x: 370, y: 196, w: 164, h: 13 },
      { k: "address", x: 370, y: 212, w: 164, h: 15 },
      { k: "work", x: 174, y: 398, w: 65, h: 12 },
      { k: "Handover period", x: 376, y: 432, w: 58, h: 12 },
      { k: "fee", x: 251, y: 574, w: 51, h: 12 },
      { k: "Deposit", x: 210, y: 603, w: 58, h: 12 },
      { k: "Balance", x: 225, y: 633, w: 53, h: 12 },
      { k: "placement", x: 274, y: 673, w: 33, h: 12 },
      { k: "Service portion", x: 442, y: 701, w: 43, h: 12 },
      { k: "Loan portion", x: 442, y: 714, w: 43, h: 12 },
      { k: "Recovery", x: 450, y: 726, w: 53, h: 12 }
    ],
    "3-2": [
      { k: "Replacement exclusions", x: 101, y: 171, w: 418, h: 23 },
      { k: "Refund clause", x: 368, y: 285, w: 39, h: 12 },
      { k: "Replacement count", x: 410, y: 367, w: 71, h: 12 },
      { k: "Period in months", x: 374, y: 379, w: 73, h: 12 },
      { k: "Minimum days", x: 236, y: 430, w: 73, h: 12 },
      { k: "Request days", x: 291, y: 575, w: 20, h: 12 },
      { k: "Notice period", x: 204, y: 598, w: 35, h: 12 }
    ],
    "3-3": [
      { k: "Return period", x: 388, y: 242, w: 23, h: 12 },
      { k: "Fee percentage", x: 426, y: 255, w: 22, h: 12 },
      { k: "Refund amount", x: 235, y: 269, w: 35, h: 12 }
    ],
    "3-4": [
      { k: "Refund period", x: 299, y: 7, w: 34, h: 12 },
      { k: "Effective weeks", x: 297, y: 327, w: 32, h: 12 },
      { k: "Penalty", x: 303, y: 607, w: 29, h: 12 },
      { k: "Insurance amount", x: 126, y: 727, w: 35, h: 12 }
    ],
    "3-5": [
      { k: "Governing terms", x: 223, y: 421, w: 96, h: 12 },
      { k: "Notice days", x: 406, y: 745, w: 33, h: 12 }
    ],
    "3-6": [
      { k: "employer", x: 68, y: 423, w: 132, h: 11 },
      { k: "id", x: 169, y: 435, w: 58, h: 10 },
      { k: "date", x: 95, y: 447, w: 134, h: 11 }
    ],
    "4-1": [
      { k: "worker", x: 220, y: 147, w: 186, h: 11 },
      { k: "nationality", x: 220, y: 163, w: 186, h: 10 },
      { k: "passport", x: 220, y: 178, w: 186, h: 10 },
      { k: "salary", x: 220, y: 193, w: 186, h: 11 },
      { k: "date", x: 435, y: 148, w: 57, h: 10 },
      { k: "fee", x: 436, y: 448, w: 55, h: 8 },
      { k: "Renewal 1", x: 436, y: 481, w: 55, h: 8 },
      { k: "Renewal 2", x: 436, y: 491, w: 55, h: 7 },
      { k: "Renewal total", x: 436, y: 505, w: 55, h: 8 },
      { k: "placement", x: 436, y: 557, w: 55, h: 8 },
      { k: "employer", x: 102, y: 724, w: 168, h: 12 },
      { k: "Price line 1", x: 436, y: 241, w: 55, h: 7 },
      { k: "Price line 2", x: 436, y: 250, w: 55, h: 7 },
      { k: "Price line 3", x: 436, y: 258, w: 55, h: 7 },
      { k: "Price line 4", x: 436, y: 274, w: 55, h: 7 },
      { k: "Price line 5", x: 436, y: 282, w: 55, h: 7 },
      { k: "Price line 6", x: 436, y: 290, w: 55, h: 7 },
      { k: "Price line 7", x: 436, y: 297, w: 55, h: 7 },
      { k: "Price line 8", x: 436, y: 306, w: 55, h: 7 },
      { k: "Price line 9", x: 436, y: 359, w: 55, h: 7 },
      { k: "Price line 10", x: 436, y: 369, w: 55, h: 7 },
      { k: "Price line 11", x: 436, y: 378, w: 55, h: 7 },
      { k: "Price line 12", x: 436, y: 387, w: 55, h: 7 },
      { k: "Price line 13", x: 436, y: 396, w: 55, h: 7 },
      { k: "Price line 14", x: 436, y: 405, w: 55, h: 7 },
      { k: "Price line 15", x: 436, y: 414, w: 55, h: 7 },
      { k: "Price line 16", x: 436, y: 423, w: 55, h: 7 },
      { k: "Price line 17", x: 436, y: 432, w: 55, h: 7 },
      { k: "Payment 1", x: 104, y: 584, w: 10, h: 8, box: true },
      { k: "Payment 2", x: 104, y: 596, w: 10, h: 8, box: true },
      { k: "Payment 3", x: 104, y: 605, w: 10, h: 8, box: true },
      { k: "Payment 4", x: 104, y: 616, w: 10, h: 8, box: true },
      { k: "Payment 5", x: 104, y: 629, w: 10, h: 8, box: true }
    ],
    "6-1": [
      { k: "wp", x: 190, y: 96, w: 319, h: 16 },
      { k: "worker", x: 190, y: 123, w: 319, h: 16 },
      { k: "dob", x: 190, y: 150, w: 319, h: 16 },
      { k: "sex", x: 190, y: 177, w: 319, h: 16 },
      { k: "fin", x: 190, y: 204, w: 319, h: 16 },
      { k: "passport", x: 190, y: 231, w: 319, h: 16 },
      { k: "nationality", x: 190, y: 258, w: 319, h: 16 },
      { k: "history1", x: 70, y: 397, w: 115, h: 16 },
      { k: "industry1", x: 189, y: 397, w: 117, h: 16 },
      { k: "start1", x: 310, y: 397, w: 77, h: 16 },
      { k: "end1", x: 390, y: 397, w: 74, h: 16 },
      { k: "duration1", x: 468, y: 397, w: 62, h: 16 },
      { k: "history2", x: 70, y: 431, w: 115, h: 16 },
      { k: "industry2", x: 189, y: 431, w: 117, h: 16 },
      { k: "start2", x: 310, y: 431, w: 77, h: 16 },
      { k: "end2", x: 390, y: 431, w: 74, h: 16 },
      { k: "duration2", x: 468, y: 431, w: 62, h: 16 },
      { k: "history3", x: 70, y: 465, w: 115, h: 16 },
      { k: "industry3", x: 189, y: 465, w: 117, h: 16 },
      { k: "start3", x: 310, y: 465, w: 77, h: 16 },
      { k: "end3", x: 390, y: 465, w: 74, h: 16 },
      { k: "duration3", x: 468, y: 465, w: 62, h: 16 },
      { k: "history4", x: 70, y: 499, w: 115, h: 16 },
      { k: "industry4", x: 189, y: 499, w: 117, h: 16 },
      { k: "start4", x: 310, y: 499, w: 77, h: 16 },
      { k: "end4", x: 390, y: 499, w: 74, h: 16 },
      { k: "duration4", x: 468, y: 499, w: 62, h: 16 },
      { k: "history5", x: 70, y: 533, w: 115, h: 16 },
      { k: "industry5", x: 189, y: 533, w: 117, h: 16 },
      { k: "start5", x: 310, y: 533, w: 77, h: 16 },
      { k: "end5", x: 390, y: 533, w: 74, h: 16 },
      { k: "duration5", x: 468, y: 533, w: 62, h: 16 },
      { k: "history6", x: 70, y: 567, w: 115, h: 16 },
      { k: "industry6", x: 189, y: 567, w: 117, h: 16 },
      { k: "start6", x: 310, y: 567, w: 77, h: 16 },
      { k: "end6", x: 390, y: 567, w: 74, h: 16 },
      { k: "duration6", x: 468, y: 567, w: 62, h: 16 },
      { k: "history7", x: 70, y: 601, w: 115, h: 16 },
      { k: "industry7", x: 189, y: 601, w: 117, h: 16 },
      { k: "start7", x: 310, y: 601, w: 77, h: 16 },
      { k: "end7", x: 390, y: 601, w: 74, h: 16 },
      { k: "duration7", x: 468, y: 601, w: 62, h: 16 },
      { k: "history8", x: 70, y: 635, w: 115, h: 16 },
      { k: "industry8", x: 189, y: 635, w: 117, h: 16 },
      { k: "start8", x: 310, y: 635, w: 77, h: 16 },
      { k: "end8", x: 390, y: 635, w: 74, h: 16 },
      { k: "duration8", x: 468, y: 635, w: 62, h: 16 }
    ],
    "7-1": [
      { k: "agency", x: 223, y: 57, w: 196, h: 12 },
      { k: "licence", x: 223, y: 69, w: 196, h: 12 },
      { k: "ref", x: 223, y: 81, w: 196, h: 12 },
      { k: "employer", x: 222, y: 209, w: 206, h: 12 },
      { k: "id", x: 222, y: 221, w: 206, h: 12 },
      { k: "address", x: 185, y: 233, w: 244, h: 12 },
      { k: "worker", x: 223, y: 267, w: 122, h: 12 },
      { k: "wp", x: 223, y: 279, w: 122, h: 12 },
      { k: "passport", x: 223, y: 291, w: 122, h: 12 },
      { k: "salary", x: 303, y: 478, w: 27, h: 10 },
      { k: "Room share count", x: 219, y: 633, w: 25, h: 10 },
      { k: "Other accommodation", x: 242, y: 669, w: 254, h: 12 },
      { k: "Accommodation 1", x: 127, y: 635, w: 10, h: 10, box: true },
      { k: "Accommodation 2", x: 127, y: 654, w: 10, h: 10, box: true },
      { k: "Accommodation 3", x: 127, y: 673, w: 10, h: 10, box: true }
    ],
    "7-2": [
      { k: "Airfare", x: 412, y: 80, w: 56, h: 12 },
      { k: "home", x: 121, y: 366, w: 76, h: 12 },
      { k: "country", x: 312, y: 366, w: 101, h: 12 },
      { k: "Witness 1", x: 221, y: 646, w: 130, h: 11 },
      { k: "Witness 2", x: 254, y: 717, w: 128, h: 11 }
    ],
    "7-3": [
      { k: "agency", x: 223, y: 67, w: 154, h: 12 },
      { k: "licence", x: 184, y: 81, w: 195, h: 11 },
      { k: "ref", x: 182, y: 92, w: 195, h: 11 },
      { k: "employer", x: 150, y: 174, w: 98, h: 12 },
      { k: "id", x: 365, y: 174, w: 69, h: 12 },
      { k: "worker", x: 150, y: 208, w: 98, h: 12 },
      { k: "passport", x: 365, y: 208, w: 69, h: 12 },
      { k: "Other duties", x: 147, y: 430, w: 282, h: 12 },
      { k: "Rooms", x: 207, y: 527, w: 23, h: 12 },
      { k: "Bedrooms", x: 289, y: 555, w: 33, h: 12 },
      { k: "Household 1", x: 109, y: 256, w: 22, h: 10 },
      { k: "Household 2", x: 109, y: 267.5, w: 22, h: 10 },
      { k: "Household 3", x: 109, y: 279, w: 22, h: 10 },
      { k: "Household 4", x: 109, y: 290.5, w: 22, h: 10 },
      { k: "Household 5", x: 109, y: 302, w: 22, h: 10 },
      { k: "Household 6", x: 109, y: 313.5, w: 22, h: 10 },
      { k: "Duty 1", x: 126, y: 352, w: 9, h: 9, box: true },
      { k: "Duty 2", x: 126, y: 366, w: 9, h: 9, box: true },
      { k: "Duty 3", x: 126, y: 380, w: 9, h: 9, box: true },
      { k: "Duty 4", x: 126, y: 394, w: 9, h: 9, box: true },
      { k: "Duty 5", x: 126, y: 407, w: 9, h: 9, box: true },
      { k: "Duty 6", x: 126, y: 421, w: 9, h: 9, box: true },
      { k: "House type 1", x: 144, y: 493, w: 9, h: 9, box: true },
      { k: "House type 2", x: 144, y: 508, w: 9, h: 9, box: true },
      { k: "House type 3", x: 144, y: 521, w: 9, h: 9, box: true },
      { k: "House type 4", x: 144, y: 535, w: 9, h: 9, box: true },
      { k: "House type 5", x: 144, y: 548, w: 9, h: 9, box: true }
    ],
    "8-1": [
      { k: "agency", x: 76, y: 193, w: 190, h: 18 },
      { k: "employer", x: 194, y: 450, w: 323, h: 17 },
      { k: "empLast", x: 194, y: 512, w: 323, h: 17 },
      { k: "Safety 1", x: 195, y: 560, w: 9, h: 9, box: true },
      { k: "Safety 2", x: 271, y: 560, w: 9, h: 9, box: true },
      { k: "Safety 3", x: 413, y: 560, w: 9, h: 9, box: true },
      { k: "Safety 4", x: 205, y: 604, w: 9, h: 9, box: true },
      { k: "Safety 5", x: 432, y: 604, w: 9, h: 9, box: true },
      { k: "Safety 6", x: 202, y: 626, w: 9, h: 9, box: true },
      { k: "Safety 7", x: 202, y: 649, w: 9, h: 9, box: true },
      { k: "Safety 8", x: 202, y: 671, w: 9, h: 9, box: true },
      { k: "Safety 9", x: 202, y: 703, w: 9, h: 9, box: true },
      { k: "Safety 10", x: 283, y: 703, w: 9, h: 9, box: true },
      { k: "Safety 11", x: 202, y: 739, w: 9, h: 9, box: true },
      { k: "Safety 12", x: 284, y: 739, w: 9, h: 9, box: true }
    ],
    "8-2": [
      { k: "personnel", x: 186, y: 388, w: 330, h: 17 },
      { k: "reg", x: 186, y: 455, w: 330, h: 17 },
      { k: "Safety choice 1", x: 78, y: 110, w: 9, h: 9, box: true },
      { k: "Safety choice 2", x: 78, y: 175, w: 9, h: 9, box: true },
      { k: "Safety choice 3", x: 78, y: 194, w: 9, h: 9, box: true },
      { k: "Safety choice 4", x: 78, y: 214, w: 9, h: 9, box: true },
      { k: "Safety choice 5", x: 78, y: 246, w: 9, h: 9, box: true }
    ],
    "8-3": [
      { k: "worker", x: 185, y: 110, w: 330, h: 16 },
      { k: "wpLast", x: 185, y: 166, w: 330, h: 16 },
      { k: "Worker choice 1", x: 79, y: 207, w: 9, h: 9, box: true },
      { k: "Worker choice 2", x: 79, y: 286, w: 9, h: 9, box: true },
      { k: "Worker choice 3", x: 79, y: 326, w: 9, h: 9, box: true },
      { k: "Worker choice 4", x: 79, y: 378, w: 9, h: 9, box: true },
      { k: "Worker choice 5", x: 79, y: 430, w: 9, h: 9, box: true }
    ],
    "9-1": [
      { k: "worker", x: 258, y: 198, w: 147, h: 11 },
      { k: "employer", x: 409, y: 198, w: 146, h: 11 },
      { k: "wp", x: 258, y: 211, w: 147, h: 11 },
      { k: "id", x: 409, y: 211, w: 146, h: 11 },
      { k: "offDay", x: 400, y: 329, w: 81, h: 12 },
      { k: "Rest days per month", x: 145, y: 389, w: 64, h: 12 },
      { k: "Alternative day", x: 316, y: 389, w: 98, h: 12 },
      { k: "Compensation", x: 250, y: 399, w: 93, h: 12 },
      { k: "New rest day", x: 197, y: 580, w: 83, h: 12 },
      { k: "Original rest day", x: 433, y: 580, w: 84, h: 12 },
      { k: "Alternative pay", x: 253, y: 628, w: 57, h: 12 },
      { k: "Variation date", x: 145, y: 641, w: 65, h: 12 },
      { k: "Rest option 1", x: 112, y: 333, w: 9, h: 9, box: true },
      { k: "Rest option 2", x: 112, y: 392, w: 9, h: 9, box: true },
      { k: "Rest option 3", x: 112, y: 583, w: 9, h: 9, box: true },
      { k: "Rest option 4", x: 112, y: 631, w: 9, h: 9, box: true }
    ],
    "10-1": [
      { k: "worker", x: 187, y: 114, w: 342, h: 18 },
      { k: "nationality", x: 187, y: 140, w: 142, h: 18 },
      { k: "wp", x: 187, y: 167, w: 142, h: 18 },
      { k: "employer", x: 187, y: 193, w: 142, h: 18 },
      { k: "address", x: 187, y: 221, w: 342, h: 18 },
      { k: "passport", x: 428, y: 140, w: 101, h: 18 },
      { k: "Arrival date", x: 428, y: 166, w: 101, h: 18 },
      { k: "Handover date", x: 428, y: 193, w: 101, h: 18 },
      { k: "Orientation date", x: 187, y: 246, w: 142, h: 18 },
      { k: "personnel", x: 428, y: 246, w: 101, h: 18 },
      { k: "Checklist 1", x: 464, y: 312, w: 36, h: 13, box: true },
      { k: "Checklist 2", x: 464, y: 334, w: 36, h: 13, box: true },
      { k: "Checklist 3", x: 464, y: 356, w: 36, h: 13, box: true },
      { k: "Checklist 4", x: 464, y: 378, w: 36, h: 13, box: true },
      { k: "Checklist 5", x: 464, y: 400, w: 36, h: 13, box: true },
      { k: "Checklist 6", x: 464, y: 453, w: 36, h: 13, box: true },
      { k: "Checklist 7", x: 464, y: 475, w: 36, h: 13, box: true },
      { k: "Checklist 8", x: 464, y: 497, w: 36, h: 13, box: true },
      { k: "Checklist 9", x: 464, y: 519, w: 36, h: 13, box: true },
      { k: "Checklist 10", x: 464, y: 541, w: 36, h: 13, box: true },
      { k: "Checklist 11", x: 464, y: 563, w: 36, h: 13, box: true },
      { k: "Checklist 12", x: 464, y: 585, w: 36, h: 13, box: true },
      { k: "Checklist 13", x: 464, y: 607, w: 36, h: 13, box: true },
      { k: "Checklist 14", x: 464, y: 629, w: 36, h: 13, box: true },
      { k: "Checklist 15", x: 464, y: 651, w: 36, h: 13, box: true },
      { k: "Checklist 16", x: 464, y: 673, w: 36, h: 13, box: true },
      { k: "Checklist 17", x: 464, y: 695, w: 36, h: 13, box: true }
    ],
    "10-2": [
      { k: "worker", x: 102, y: 497, w: 153, h: 12 },
      { k: "passport", x: 102, y: 510, w: 153, h: 12 },
      { k: "employer", x: 102, y: 557, w: 153, h: 12 },
      { k: "id", x: 102, y: 570, w: 153, h: 12 },
      { k: "personnel", x: 102, y: 618, w: 153, h: 12 },
      { k: "Designation", x: 102, y: 631, w: 153, h: 12 },
      { k: "Checklist 18", x: 481, y: 182, w: 33, h: 12, box: true },
      { k: "Checklist 19", x: 481, y: 202.2, w: 33, h: 12, box: true },
      { k: "Checklist 20", x: 481, y: 222.4, w: 33, h: 12, box: true },
      { k: "Checklist 21", x: 481, y: 242.6, w: 33, h: 12, box: true },
      { k: "Checklist 22", x: 481, y: 262.8, w: 33, h: 12, box: true },
      { k: "Checklist 23", x: 481, y: 314, w: 33, h: 12, box: true },
      { k: "Checklist 24", x: 481, y: 334, w: 33, h: 12, box: true },
      { k: "Checklist 25", x: 481, y: 354, w: 33, h: 12, box: true },
      { k: "Checklist 26", x: 481, y: 374, w: 33, h: 12, box: true },
      { k: "Checklist 27", x: 481, y: 394, w: 33, h: 12, box: true }
    ],
    "11-1": [
      { k: "worker", x: 106, y: 193, w: 134, h: 12 },
      { k: "wp", x: 291, y: 193, w: 57, h: 12 },
      { k: "employer", x: 287, y: 207, w: 210, h: 12 },
      { k: "address", x: 129, y: 222, w: 350, h: 12 },
      { k: "worker", x: 127, y: 350, w: 237, h: 12 },
      { k: "wp", x: 139, y: 364, w: 221, h: 12 },
      { k: "date", x: 139, y: 378, w: 221, h: 12 },
      { k: "personnel", x: 134, y: 552, w: 225, h: 12 }
    ],
    "12-1": [
      { k: "ref", x: 178, y: 186, w: 126, h: 12 },
      { k: "employer", x: 193, y: 205, w: 110, h: 12 },
      { k: "address", x: 151, y: 224, w: 153, h: 12 },
      { k: "Address line 2", x: 109, y: 242, w: 195, h: 12 },
      { k: "Address line 3", x: 109, y: 261, w: 195, h: 12 },
      { k: "worker", x: 175, y: 279, w: 129, h: 12 },
      { k: "passport", x: 168, y: 297, w: 136, h: 12 },
      { k: "employer", x: 121, y: 619, w: 139, h: 12 },
      { k: "id", x: 354, y: 619, w: 106, h: 12 },
      { k: "worker", x: 163, y: 633, w: 128, h: 12 },
      { k: "passport", x: 428, y: 633, w: 64, h: 12 },
      { k: "Placement date", x: 106, y: 657, w: 101, h: 12 },
      { k: "Milestone 1", x: 449, y: 186, w: 42, h: 11 },
      { k: "Milestone 2", x: 449, y: 206, w: 42, h: 11 },
      { k: "Milestone 3", x: 449, y: 224, w: 42, h: 11 },
      { k: "Milestone 4", x: 449, y: 243, w: 42, h: 11 },
      { k: "Milestone 5", x: 449, y: 262, w: 42, h: 11 },
      { k: "Milestone 6", x: 449, y: 281, w: 42, h: 11 },
      { k: "Milestone 7", x: 449, y: 300, w: 42, h: 11 },
      { k: "Document 1", x: 104, y: 367, w: 8, h: 8, box: true },
      { k: "Document 2", x: 104, y: 382, w: 8, h: 8, box: true },
      { k: "Document 3", x: 104, y: 398, w: 8, h: 8, box: true },
      { k: "Document 4", x: 104, y: 426, w: 8, h: 8, box: true },
      { k: "Document 5", x: 104, y: 458, w: 8, h: 8, box: true },
      { k: "Document 6", x: 104, y: 487, w: 8, h: 8, box: true },
      { k: "Document 7", x: 104, y: 520, w: 8, h: 8, box: true },
      { k: "Document 8", x: 104, y: 535, w: 8, h: 8, box: true },
      { k: "Document 9", x: 104, y: 596, w: 8, h: 8, box: true },
      { k: "Receipt 1", x: 417, y: 401, w: 73, h: 10 },
      { k: "Receipt 2", x: 417, y: 420, w: 73, h: 10 },
      { k: "Receipt 3", x: 417, y: 451, w: 73, h: 10 },
      { k: "Receipt 4", x: 417, y: 471, w: 73, h: 10 },
      { k: "Receipt 5", x: 417, y: 491, w: 73, h: 10 },
      { k: "Receipt 6", x: 417, y: 509, w: 73, h: 10 },
      { k: "Receipt 7", x: 417, y: 528, w: 73, h: 10 }
    ],
    "13-1": [
      { k: "worker", x: 103, y: 210, w: 142, h: 16 },
      { k: "wp", x: 291, y: 211, w: 58, h: 12 },
      { k: "employer", x: 134, y: 226, w: 167, h: 12 },
      { k: "address", x: 91, y: 240, w: 420, h: 12 },
      { k: "Balance loan", x: 168, y: 337, w: 180, h: 12 },
      { k: "Transfer fee", x: 159, y: 352, w: 190, h: 12 },
      { k: "worker", x: 91, y: 402, w: 174, h: 12 },
      { k: "wp", x: 134, y: 416, w: 170, h: 12 },
      { k: "date", x: 134, y: 430, w: 170, h: 12 },
      { k: "Notice witness", x: 130, y: 527, w: 182, h: 12 },
      { k: "personnel", x: 182, y: 614, w: 165, h: 12 },
      { k: "reg", x: 154, y: 626, w: 167, h: 12 }
    ]
  },
  pages: [
    { n: 2, i: 1, w: 595, h: 842 },
    { n: 2, i: 2, w: 595, h: 842 },
    { n: 3, i: 1, w: 595, h: 842 },
    { n: 3, i: 2, w: 595, h: 842 },
    { n: 3, i: 3, w: 595, h: 842 },
    { n: 3, i: 4, w: 595, h: 842 },
    { n: 3, i: 5, w: 595, h: 842 },
    { n: 3, i: 6, w: 595, h: 842 },
    { n: 4, i: 1, w: 595, h: 842 },
    { n: 6, i: 1, w: 595, h: 842 },
    { n: 7, i: 1, w: 595, h: 842 },
    { n: 7, i: 2, w: 595, h: 842 },
    { n: 7, i: 3, w: 595, h: 842 },
    { n: 8, i: 1, w: 595, h: 842 },
    { n: 8, i: 2, w: 595, h: 842 },
    { n: 8, i: 3, w: 595, h: 842 },
    { n: 8, i: 4, w: 595, h: 842 },
    { n: 9, i: 1, w: 595, h: 842 },
    { n: 9, i: 2, w: 595, h: 842 },
    { n: 10, i: 1, w: 612, h: 792 },
    { n: 10, i: 2, w: 612, h: 792 },
    { n: 11, i: 1, w: 595, h: 842 },
    { n: 12, i: 1, w: 595, h: 842 },
    { n: 13, i: 1, w: 595, h: 842 }
  ]
};

// frontend/src/lib/fdwReview.ts
var { pages, seed } = fdwReviewData_default;
var docs = fdwReviewData_default.docs;
var sharedKeys = Object.keys(seed).filter((key2) => !key2.endsWith("1"));
var labels = fdwReviewData_default.labels;
var label = (k) => labels[k] || k[0].toUpperCase() + k.slice(1).replace(/([a-z])([A-Z])/g, "$1 $2");
var key = (p) => p.n + "-" + p.i;
var list = (p) => fdwReviewData_default.map[key(p)] ?? [];
var compactFields = {
  "3:agencyAddress": 6.5,
  "3:address": 8.5,
  "3:Refund amount": 7.5,
  "3:Governing terms": 9
};
function fieldSize(documentId, f) {
  return compactFields[documentId + ":" + f.k] ?? Math.min(10, f.h - 1);
}
var derived = /* @__PURE__ */ new Set(["empLast", "wpLast", "agencyInfo"]);
function read(values, k) {
  if (k === "empLast") return String(values.id || values.empLast || "").slice(-4);
  if (k === "wpLast") return String(values.wp || values.wpLast || "").slice(-4);
  if (k === "agencyInfo") return [values.agency, values.licence].filter(Boolean).join(" / ");
  return values[k] ?? "";
}
async function generate(n, editable, values, load, fitText = false) {
  const PDFLib = await import("pdf-lib");
  const { PDFDocument, StandardFonts, rgb: rgb2 } = PDFLib;
  const pdf = await PDFDocument.create(), font = await pdf.embedFont(StandardFonts.HelveticaBold), form = pdf.getForm();
  pdf.setTitle((typeof n === "number" && docs[n] || "Case forms") + " - unsigned review sample");
  const selected = pages.filter((q) => Array.isArray(n) ? n.includes(q.n) : !n || q.n === n);
  const images = [];
  for (let start = 0; start < selected.length; start += 4)
    images.push(...await Promise.all(selected.slice(start, start + 4).map(load)));
  for (const [index, p] of selected.entries()) {
    const pg = pdf.addPage([p.w, p.h]);
    pg.drawImage(await pdf.embedJpg(await images[index].arrayBuffer()), { x: 0, y: 0, width: p.w, height: p.h });
    if (p.n === 4 && fitText) {
      pg.drawRectangle({ x: 434.5, y: p.h - 273, width: 58, height: 7.4, color: rgb2(1, 1, 1) });
    }
    for (const f of list(p)) {
      const val = read(values, f.k), opt = {
        x: f.x,
        y: p.h - f.y - f.h,
        width: f.w,
        height: f.h,
        borderWidth: 0,
        borderColor: void 0,
        backgroundColor: void 0,
        textColor: rgb2(0, 0, 0)
      };
      if (f.box) {
        const mark = supportingInk(f);
        if (!editable && fitText) {
          if (val) pg.pushOperators(PDFLib.pushGraphicsState(), PDFLib.translate(mark.x, p.h - mark.y - mark.h), ...tickAppearance(mark).on, PDFLib.popGraphicsState());
          continue;
        }
        const b = form.createCheckBox(f.k);
        b.addToPage(pg, { ...opt, x: mark.x, y: p.h - mark.y - mark.h, width: mark.w, height: mark.h });
        if (val) b.check();
        b.updateAppearances(() => tickAppearance(mark));
      } else {
        let width;
        try {
          width = font.widthOfTextAtSize(String(val), 1);
        } catch {
          throw Error("Use Latin characters in " + label(f.k) + " for this preview.");
        }
        const usual = fieldSize(p.n, f);
        const size = fitText && width ? Math.min(usual, (f.w - 2) / width) : usual;
        if (size < Math.min(5, usual) || width * size > f.w - 1.99)
          throw Error("Please shorten " + label(f.k) + " on " + docs[p.n] + ", page " + p.i + ".");
        if (!editable && fitText) {
          if (val) pg.drawText(String(val), { font, size, x: f.x + 1, y: opt.y + (f.h - size) / 2 + size * 0.15 });
          continue;
        }
        const field = form.getFieldMaybe(f.k) ? form.getTextField(f.k) : form.createTextField(f.k);
        field.addToPage(pg, { ...opt, font });
        field.setFontSize(size);
        field.acroField.getWidgets().at(-1).setDefaultAppearance("/" + font.name + " " + size + " Tf 0 g");
        if (val) field.setText(String(val));
        if (derived.has(f.k)) field.enableReadOnly();
      }
    }
  }
  form.updateFieldAppearances(font);
  if (!editable) form.flatten({ updateFieldAppearances: false });
  return pdf.save();
}

// frontend/src/lib/workPermitDraftPdf.ts
var import_jspdf = require("jspdf");
var display = (value) => String(value ?? "").trim();
var dateDisplay = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
};
var makeWorkPermitPdf = (application, agency = {}, options = {}) => {
  const pdf = new import_jspdf.jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = 210;
  const left = 14;
  const right = 196;
  const width = right - left;
  const half = width / 2;
  const agencyName = display(agency.name) || "At The Agency";
  const text2 = (value, x, y2, maxWidth, size = 6) => {
    const safeValue = value || "";
    pdf.setFont("times", "normal");
    pdf.setFontSize(size);
    let fitSize = size;
    while (fitSize > 4.5 && pdf.getTextWidth(safeValue) > maxWidth) {
      fitSize -= 0.25;
      pdf.setFontSize(fitSize);
    }
    pdf.text(safeValue, x, y2, { maxWidth });
  };
  const cell = (x, y2, w, h, label2, value, labelWidth = 25) => {
    pdf.setDrawColor(40);
    pdf.setLineWidth(0.18);
    pdf.rect(x, y2, w, h);
    pdf.setFont("times", "normal");
    pdf.setFontSize(5.8);
    pdf.text(label2, x + 1.2, y2 + Math.min(3.7, h - 1.1), { maxWidth: labelWidth - 2 });
    text2(value, x + labelWidth, y2 + Math.min(3.7, h - 1.1), Math.max(3, w - labelWidth - 1.5), 5.8);
  };
  const section = (title, y2) => {
    pdf.setFont("times", "bold");
    pdf.setFontSize(8);
    pdf.text(title.toUpperCase(), left + 2, y2);
    pdf.setLineWidth(0.25);
    pdf.line(left + 2, y2 + 0.8, left + 2 + pdf.getTextWidth(title.toUpperCase()), y2 + 0.8);
  };
  const checkboxText = (checked, label2) => `${checked ? "[X]" : "[ ]"} ${label2}`;
  const pair = (y2, h, leftLabel, leftValue, rightLabel, rightValue) => {
    cell(left, y2, half, h, leftLabel, leftValue, 25);
    cell(left + half, y2, half, h, rightLabel, rightValue, 25);
  };
  const full = (y2, h, label2, value, labelWidth = 35) => cell(left, y2, width, h, label2, value, labelWidth);
  pdf.setFont("times", "bold");
  pdf.setFontSize(13);
  pdf.text(agencyName, pageWidth / 2, 13, { align: "center" });
  pdf.setFontSize(8);
  pdf.text(`Lic: ${display(agency.licenceNo) || "________________"}`, right, 13, { align: "right" });
  pdf.setLineWidth(0.45);
  pdf.line(48, 15, 176, 15);
  pdf.setFontSize(13);
  pdf.text("APPLICATION FOR WORK PERMIT (DRAFT)", pageWidth / 2, 23, { align: "center" });
  pdf.setLineWidth(0.4);
  pdf.line(48, 24.5, 162, 24.5);
  if (options.sample) {
    pdf.setFontSize(7);
    pdf.text("SAMPLE - NOT FOR OFFICIAL USE", right, 29, { align: "right" });
  }
  section("Personal particulars of employer", 32);
  pdf.setFont("times", "bold");
  pdf.setFontSize(7);
  pdf.text("DATE REQUIRED FDW:", 132, 32);
  text2(dateDisplay(application.dateRequired), 163, 32, 32, 6.2);
  let y = 35;
  pdf.setFillColor(242, 242, 242);
  pdf.rect(left, y, width, 6, "F");
  pair(y, 6, "Employer (F/M)", "", "Spouse (F/M)", "");
  pdf.setFont("times", "bold");
  pdf.setFontSize(6.5);
  pdf.text("EMPLOYER (F/M)", left + 26, y + 3.8);
  pdf.text("SPOUSE (F/M)", left + half + 26, y + 3.8);
  y += 6;
  const e = application.employer;
  const s = application.spouse;
  const personName = (person2) => [display(person2.fullName), display(person2.gender)].filter(Boolean).join(" / ");
  const incomeEvidence = [application.incomeEvidence.noa && "NOA", application.incomeEvidence.declaration && "Declaration", application.incomeEvidence.companyLetter && "Company Letter", application.incomeEvidence.others && (display(application.incomeEvidence.otherDescription) || "Others")].filter(Boolean).join(" / ");
  pair(y, 6, "Name", personName(e), "Name", personName(s));
  y += 6;
  pair(y, 7, "NRIC / FIN No", e.nricFin, "Status", [s.residentialStatus, s.otherPassType].filter(Boolean).join(" / "));
  y += 7;
  pair(y, 7, "Passport No / Expiry", [e.passportNumber, dateDisplay(e.passportExpiryDate)].filter(Boolean).join(" / "), "Passport No / Expiry", [s.passportNumber, dateDisplay(s.passportExpiryDate)].filter(Boolean).join(" / "));
  y += 7;
  pair(y, 6, "Nationality", e.nationality, "Nationality", s.nationality);
  y += 6;
  full(y, 7, "Address", e.address, 20);
  y += 7;
  pair(y, 6, "Date of Birth", dateDisplay(e.dateOfBirth), "Date of Birth", dateDisplay(s.dateOfBirth));
  y += 6;
  pair(y, 7, "Home Tel / Hand Phone", [e.homeTelephone, e.mobileTelephone].filter(Boolean).join(" / "), "Hand Phone", s.mobileTelephone);
  y += 7;
  pair(y, 6, "Job / Company", [e.occupation, e.company].filter(Boolean).join(" / "), "Job / Company", [s.occupation, s.company].filter(Boolean).join(" / "));
  y += 6;
  pair(y, 6, "Email", e.email, "Income evidence", incomeEvidence);
  y += 6;
  pair(y, 7, "Monthly / combined", e.combinedMonthlyIncome, "Spouse income", s.income);
  y += 7;
  pair(y, 6, "Year / Income", [e.incomeYear, e.income].filter(Boolean).join(" / "), "Year / Income", [s.incomeYear, s.income].filter(Boolean).join(" / "));
  y += 6;
  full(y, 6, "Type of Residence", [e.residenceType, e.residenceRooms ? `${e.residenceRooms} rooms` : ""].filter(Boolean).join(" / "), 27);
  y += 6;
  section("Particulars of family members", y + 5);
  y += 7;
  const columns = [left, left + 76, left + 111, left + 145, right];
  const drawFamilyRow = (values, rowY, h, bold = false) => {
    for (let i = 0; i < 4; i++) {
      pdf.setDrawColor(40);
      pdf.rect(columns[i], rowY, columns[i + 1] - columns[i], h);
      pdf.setFont("times", bold ? "bold" : "normal");
      pdf.setFontSize(bold ? 6 : 5.7);
      pdf.text(values[i], columns[i] + 1, rowY + h / 2 + 1.8, { maxWidth: columns[i + 1] - columns[i] - 2 });
    }
  };
  drawFamilyRow(["Name", "Relationship", "BC / IC / FIN", "Date of Birth"], y, 5, true);
  y += 5;
  const firstFamilyPage = application.familyMembers.slice(0, 4);
  for (let i = 0; i < 4; i++) {
    const member = firstFamilyPage[i];
    drawFamilyRow(member ? [member.fullName, member.relationship, member.bcIcFin, dateDisplay(member.dateOfBirth)] : ["", "", "", ""], y, 5);
    y += 5;
  }
  full(y, 5, "Total Number of Family (excludes employer and spouse)", String(application.familyMembers.length), 91);
  y += 8;
  full(y, 6, "Application", [checkboxText(application.applicationType === "NEW_MAID", "New Maid"), checkboxText(application.applicationType === "ADDITIONAL_MAID", "Additional Maid"), checkboxText(application.applicationType === "REPLACEMENT_MAID", "Replacement Maid")].join("   "), 24);
  y += 6;
  full(y, 6, "Existing Maid / WP No / FIN No", [application.existingMaid.name, application.existingMaid.workPermitNumber, application.existingMaid.fin].filter(Boolean).join(" / "), 48);
  y += 8;
  section("Particulars of maid", y);
  y += 2;
  const m = application.maid;
  const triple = (labels2, values, rowY, h = 6) => {
    const widths = [60, 74, 48];
    let x = left;
    for (let i = 0; i < 3; i++) {
      cell(x, rowY, widths[i], h, labels2[i], values[i], i === 0 ? 24 : 23);
      x += widths[i];
    }
  };
  y += 4;
  triple(["Transfer Maid", "WP No", "FIN No"], [checkboxText(m.transfer, ""), m.workPermitNumber, m.fin], y);
  y += 6;
  triple(["Overseas Maid", "Employer Name", "Placement fee"], [checkboxText(m.overseas, ""), m.previousEmployerName, m.placementFee], y);
  y += 6;
  triple(["Citizenship", "Province / States", ""], [m.citizenship, m.provinceState, ""], y);
  y += 6;
  triple(["Name", "PP No", "Expiry Date"], [m.fullName, m.passportNumber, dateDisplay(m.passportExpiryDate)], y);
  y += 6;
  triple(["Marital Status", "Visit", ""], [m.maritalStatus, m.visitPassStatus, ""], y);
  y += 6;
  triple(["Religion", "Date of Birth", ""], [m.religion, dateDisplay(m.dateOfBirth), ""], y);
  y += 6;
  triple(["Education", "Salary of Maid", "Off-days / Compensation"], [m.education, m.salary, [m.offDayArrangement, m.additionalCompensation].filter(Boolean).join(" / ")], y);
  y += 9;
  section("Authorization", y);
  y += 3;
  const declaration = application.declaration.wording || "I hereby authorize the agency to do the online work permit application on my behalf. I acknowledge that I am aware of the FDW's employment history.";
  pdf.setFont("times", "normal");
  pdf.setFontSize(6.4);
  const declarationLines = pdf.splitTextToSize(declaration, width);
  pdf.text(declarationLines.slice(0, 3), left, y + 3);
  y += Math.min(11, declarationLines.slice(0, 3).length * 3.2 + 3);
  full(y, 6, "Employer / ID", [application.declaration.employerName, application.declaration.employerId].filter(Boolean).join(" / "), 27);
  y += 8;
  pdf.setDrawColor(40);
  pdf.line(left, y + 3, 74, y + 3);
  pdf.line(79, y + 3, 139, y + 3);
  pdf.line(144, y + 3, right, y + 3);
  pdf.setFont("times", "normal");
  pdf.setFontSize(5.7);
  pdf.text("Employer signature", left, y + 6);
  pdf.text(`${display(agency.representative) || display(application.agencyRepresentativeName)} / EA Reg ${display(agency.eaRegistration) || display(application.agencyEaRegistrationNumber)}`, 79, y + 6, { maxWidth: 59 });
  pdf.text(`Date ${dateDisplay(application.declaration.signingDate)}`, 144, y + 6, { maxWidth: 52 });
  y += 11;
  pdf.setFont("times", "normal");
  pdf.setFontSize(5.9);
  pdf.text(`Marriage registered in Singapore with ROM / ROMM?  ${application.additionalQuestions.marriageRegisteredInSingapore}`, left, y + 2, { maxWidth: width });
  y += 5;
  pdf.text(`Child below 7 years old in household not vaccinated against measles?  ${application.additionalQuestions.childUnderSevenNotVaccinatedForMeasles}`, left, y + 2, { maxWidth: width });
  pdf.setFont("times", "italic");
  pdf.setFontSize(5);
  pdf.text("Agency draft for staff review. Not submitted to MOM. Imported signatures and stamps are not reused.", left, 291);
  if (application.familyMembers.length > 4) {
    pdf.addPage("a4", "portrait");
    pdf.setFont("times", "bold");
    pdf.setFontSize(11);
    pdf.text(agencyName, pageWidth / 2, 15, { align: "center" });
    pdf.setFontSize(10);
    pdf.text("PARTICULARS OF FAMILY MEMBERS - CONTINUED", left, 25);
    let familyY = 32;
    drawFamilyRow(["Name", "Relationship", "BC / IC / FIN", "Date of Birth"], familyY, 7, true);
    familyY += 7;
    for (const member of application.familyMembers.slice(4)) {
      if (familyY > 280) {
        pdf.addPage("a4", "portrait");
        familyY = 20;
      }
      drawFamilyRow([member.fullName, member.relationship, member.bcIcFin, dateDisplay(member.dateOfBirth)], familyY, 7);
      familyY += 7;
    }
  }
  return pdf;
};

// frontend/src/lib/contractPack.ts
var str = (v) => typeof v === "string" || typeof v === "number" ? String(v).trim() : "";
var norm = (v) => str(v).toLowerCase().replace(/\s+/g, " ");
var date = (v) => str(v).replace(/^(\d{4})-(\d\d)-(\d\d).*$/, "$3/$2/$1");
function birth(p) {
  const parts = [p.dateOfBirthDay, p.dateOfBirthMonth, p.dateOfBirthYear].map(
    str
  );
  return parts.every(Boolean) ? parts.join("/") : "";
}
var identifier = (v) => /\d{3}/.test(str(v).replace(/[ -]/g, "")) ? str(v) : "";
var person = (p) => ({
  fullName: str(p.name),
  gender: str(p.gender),
  nricFin: identifier(p.nric),
  nationality: str(p.nationality),
  residentialStatus: str(p.residentialStatus),
  occupation: str(p.occupation),
  company: str(p.company),
  dateOfBirth: birth(p)
});
var amounts = {
  fee: ["serviceFee", "service fee"],
  placement: ["placementFee", "placement fee"],
  Deposit: ["deposit", "deposit"],
  Balance: ["balanceFee", "balance fee"],
  "Price line 2": ["documentFee", "documentation fee"],
  "Price line 3": ["medicalFee", "medical fee"],
  "Price line 7": ["transportFee", "transport fee"],
  "Price line 8": ["sipFee", "sip fee"],
  "Price line 9": ["insuranceFee", "insurance fee"]
};
function matchInvoice(c, invoices) {
  const ref = str(c.agency.caseReferenceNumber), number = str(c.agency.invoiceNumber);
  if (!ref || !norm(c.maid.name) || !norm(c.employer.name)) return;
  const found = invoices.filter(
    (i) => str(i.maid_case_reference) === ref && (!number || str(i.invoice_number) === number) && norm(i.maid_name_snapshot) === norm(c.maid.name) && norm(i.employer_name_snapshot) === norm(c.employer.name) && !/void|cancel|draft/i.test(i.status)
  );
  return found.length === 1 ? found[0] : void 0;
}
function buildContractData(c, company, invoices = [], linked) {
  const { agency: a, employer: e, maid: m } = c;
  if (!str(m.name) || !str(e.name) || !str(a.caseReferenceNumber))
    throw Error(
      "Enter a case reference, worker and employer before generating documents."
    );
  if (linked && (norm(linked.maid.fullName) !== norm(m.name) || norm(linked.employer.fullName) !== norm(e.name)))
    throw Error(
      "The linked WP names differ. Check the case before generating documents."
    );
  const data = linked ? structuredClone(linked) : {
    ...blankWorkPermitApplication(1),
    id: "",
    createdAt: "",
    updatedAt: ""
  };
  const merge = (base, patch) => {
    for (const [k, v] of Object.entries(patch)) if (str(v)) base[k] = v;
  };
  data.applicationReference = str(a.caseReferenceNumber);
  merge(data.employer, {
    ...person(e),
    address: [e.addressLine1, e.addressLine2, e.postalCode].map(str).filter(Boolean).join(" "),
    mobileTelephone: str(e.mobileNumber),
    homeTelephone: str(e.residentialPhone),
    email: str(e.email),
    residenceType: str(e.typeOfResidence),
    combinedMonthlyIncome: monthlyAmount(e.monthlyCombinedIncome)
  });
  merge(data.spouse, person(c.spouse));
  const family = c.familyMembers.filter((f) => str(f.name) || str(f.birthCertIcFin)).map((f) => ({
    fullName: str(f.name),
    relationship: str(f.relationship),
    bcIcFin: str(f.birthCertIcFin),
    dateOfBirth: birth(f)
  }));
  if (family.length) data.familyMembers = family;
  merge(data.maid, {
    fullName: str(m.name),
    workPermitNumber: identifier(m.workPermitNo),
    fin: identifier(m.finNo),
    passportNumber: identifier(m.passportNo),
    citizenship: str(m.nationality),
    salary: contractAmount("salary", m.salary),
    offDayArrangement: str(m.numberOfOffDays),
    additionalCompensation: monthlyAmount(m.compensationNoOffday)
  });
  data.declaration.employerName = data.employer.fullName;
  data.declaration.employerId = data.employer.nricFin;
  const agency = company.short_name || company.company_name || "At The Agency", licence = company.license_no || "";
  const values = {
    ...inheritedValues(data, agency, licence),
    ref: data.applicationReference,
    agencyAddress: [
      company.address_line1,
      company.address_line2,
      company.postal_code
    ].map(str).filter(Boolean).join(" "),
    "Rest days per month": str(m.numberOfOffDays),
    Compensation: monthlyAmount(m.compensationNoOffday)
  };
  const invoice = matchInvoice(c, invoices);
  const warnings = [];
  if (!invoice)
    warnings.push(
      "No unique matching invoice. Verify charges against the contract."
    );
  for (const [key2, [field, label2]] of Object.entries(amounts)) {
    const lines = invoice?.agency_invoice_lines?.filter(
      (l) => moneyLabels[field].some((alias) => norm(alias) === norm(l.description))
    ) ?? [];
    const cents = lines.length === 1 ? lines[0].total_cents : void 0;
    const amount = typeof cents === "number" && Number.isSafeInteger(cents) && cents >= 0 ? (cents / 100).toFixed(2) : "";
    const direct = contractAmount(field, a[field]);
    if (amount && direct && Number(direct) !== Number(amount) || lines.length > 1 || str(a[field]) && !direct)
      warnings.push("Check " + label2 + " before use.");
    values[key2] = str(a[field]) ? direct : amount || monthlyAmount(values[key2]);
  }
  for (const [key2, value] of Object.entries(
    data.supportingForms?.values ?? {}
  )) {
    const field = key2 === "salary" ? key2 : amounts[key2]?.[0];
    if (!field) {
      values[key2] = value;
      continue;
    }
    const saved = contractAmount(field, value);
    if (str(value) && !saved || saved && values[key2] && Number(saved) !== Number(values[key2]))
      warnings.push(
        "Check saved " + moneyLabels[field][0] + " against the contract."
      );
    values[key2] = saved;
  }
  for (const k of ["worker", "employer"])
    if (norm(values[k]) !== norm(k === "worker" ? m.name : e.name))
      throw Error(
        "A saved form belongs to a different person. Check the linked WP case."
      );
  data.maid.placementFee = str(values.placement);
  if (!values.salary)
    warnings.push(str(m.salary) ? "Check the monthly salary. The stored value could not be read as a single monthly wage." : "Monthly salary is missing.");
  if (!values.passport || !values.wp || !values.id)
    warnings.push("Check the passport, work permit and employer ID. Missing or unrecognized values are blank.");
  return {
    data,
    values,
    agency,
    licence,
    contractDate: date(a.contractDate),
    warnings
  };
}
function missingPrices(values) {
  return Object.entries(amounts).filter(([key2]) => !str(values[key2])).map(([, v]) => v[1]);
}
function priceLabel(key2) {
  return amounts[key2]?.[1];
}
var titles = {
  1: "WP draft application",
  ...docs
};
function documentValues(pack, id) {
  const values = { ...pack.values };
  if ([3, 4].includes(id) && values.date === void 0)
    values.date = pack.contractDate;
  return values;
}
function missingFields(pack, id) {
  const values = documentValues(pack, id);
  const keys = id === 1 ? ["employer", "worker", "passport", "salary", "id", "wp", "dob"] : pages.filter((p) => p.n === id).flatMap(list).map((f) => f.k);
  return [...new Set(keys.filter((k) => !read(values, k)))];
}
async function renderContractPack(pack, load, original) {
  const result = /* @__PURE__ */ new Map();
  for (const id of caseDocumentIds) {
    try {
      const blob = id === 1 ? original ?? makeWorkPermitPdf(
        pack.data,
        { name: pack.agency, licenceNo: pack.licence },
        { sample: true }
      ).output("blob") : new Blob(
        [
          new Uint8Array(
            await generate(
              id,
              false,
              documentValues(pack, id),
              load,
              true
            )
          )
        ],
        {
          type: "application/pdf"
        }
      );
      result.set(id, blob);
    } catch (error) {
      throw Error(
        titles[id] + " - " + (error instanceof Error ? error.message : "Could not generate PDF")
      );
    }
  }
  return result;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  buildContractData,
  documentValues,
  matchInvoice,
  missingFields,
  missingPrices,
  priceLabel,
  renderContractPack,
  titles
});
