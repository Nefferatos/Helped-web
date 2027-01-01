import { sheets, sheetTitle } from "./agencySheets";
import { monthlyAmount } from "./contractAmounts";
import {
  generate,
  loadPage,
  type Field,
  type Page,
  type Values,
} from "./fdwReview";
import { documentValues, titles, type Pack } from "./contractPack";
import { getAgencyAdminAuthHeaders } from "./agencyAdminAuth";
import type { MaidProfile } from "./maids";

export const agencyTemplates: Record<number, string> = {
  ...titles,
  ...Object.fromEntries(Object.keys(sheets).map(id=>[id,sheetTitle(+id)])),
  5: "Vintage Maid insurance proposal",
  14: "Maid biodata",
  15: "Salary schedule",
};
export const templateCategories: Record<number, string> = {
  ...Object.fromEntries(Object.entries(sheets).map(([id,s])=>[id,s.category])),
  5: "Insurance Form",
  14: "Maid Biodata Form",
  15: "Salary Schedule Form",
};
const text = (k: string, x: number, y: number, w: number, h = 12): Field => ({
  k,
  x,
  y,
  w,
  h,
});
const box = (k: string, x: number, y: number): Field => ({
  ...text(k, x, y, 11, 11),
  box: true,
});
const insurance = [
  box("Mr", 138, 92),
  box("Ms", 170, 92),
  text("Policy number", 440, 88, 122),
  text("employer", 61, 114, 341),
  text("id", 455, 114, 107),
  text("address", 70, 136, 493),
  text("SB transmission number", 111, 158, 132),
  text("Employer email", 305, 158, 257),
  text("Employer birth date", 63, 181, 89),
  box("Singaporean", 199, 183),
  box("Other employer nationality", 262, 183),
  text("Employer nationality", 305, 181, 91),
  text("phone", 432, 181, 130),
  text("worker", 61, 225, 341),
  text("passport", 455, 225, 107),
  text("dob", 63, 247, 89),
  text("fin", 183, 247, 89),
  box("Filipino", 316, 250),
  box("Indonesian", 358, 250),
  box("Myanmar", 414, 250),
  box("Other nationality", 463, 250),
  text("Other citizenship", 504, 248, 59),
  text("Insurance start", 155, 269, 158),
  box("26 months", 318, 270),
  box("14 months", 378, 270),
  ...[110, 163, 216, 268, 321].map((x, i) => box("Plan " + (i + 1), x, 291)),
  box("Bond protector yes", 250, 311),
  box("Bond protector no", 291, 311),
];
export function mappedValues(id: number, pack: Pack): Values {
  const v = documentValues(pack, id);
  if (id !== 1 && id !== 5) return v;
  const {
    employer: e,
    spouse: s,
    maid: m,
    familyMembers,
    applicationType,
  } = pack.data;
  const fields: Values = {
    ...v,
    "Employer name": e.fullName,
    "Employer ID": e.nricFin,
    "Employer email": e.email,
    "Employer nationality": e.nationality,
    "Employer birth date": e.dateOfBirth,
    "Employer mobile": e.mobileTelephone,
    "Home phone": e.homeTelephone,
    "Employer job": e.occupation,
    "Employer income": e.income,
    "Employer tax year": e.incomeYear,
    "Spouse income": s.income,
    "Spouse tax year": s.incomeYear,
    "Existing maid name": pack.data.existingMaid.name,
    "Existing WP": pack.data.existingMaid.workPermitNumber,
    "Existing FIN": pack.data.existingMaid.fin,
    "Employer of maid": m.previousEmployerName,
    Rooms: e.residenceRooms,
    NOA: pack.data.incomeEvidence.noa,
    Declaration: pack.data.incomeEvidence.declaration,
    "Company letter": pack.data.incomeEvidence.companyLetter,
    "Other evidence": pack.data.incomeEvidence.others,
    "Employer company": e.company,
    "Employer passport": e.passportNumber,
    "Employer expiry": e.passportExpiryDate,
    Address: e.address,
    "Spouse name": s.fullName,
    "Spouse ID": s.nricFin,
    "Spouse birth date": s.dateOfBirth,
    "Spouse nationality": s.nationality,
    "Spouse passport": s.passportNumber,
    "Spouse expiry": s.passportExpiryDate,
    "Spouse mobile": s.mobileTelephone,
    "Spouse job": s.occupation,
    "Spouse company": s.company,
    "Maid name": m.fullName,
    "Maid birth date": m.dateOfBirth,
    "WP number": m.workPermitNumber,
    FIN: m.fin,
    Passport: m.passportNumber,
    Expiry: m.passportExpiryDate,
    Salary: m.salary,
    "Placement fee": m.placementFee,
    Province: m.provinceState,
    "Authorisation name": e.fullName,
    "Authorisation ID": e.nricFin,
    Transfer: m.transfer,
    Overseas: m.overseas,
    New: applicationType === "NEW_MAID",
    Additional: applicationType === "ADDITIONAL_MAID",
    Replacement: applicationType === "REPLACEMENT_MAID",
  };
  for (const [i, person] of familyMembers.slice(0, 4).entries()) {
    const prefix = "Family " + (i + 1) + " ";
    fields[prefix + "Name"] = person.fullName;
    fields[prefix + "ID"] = person.bcIcFin;
    fields[prefix + "Relationship"] = person.relationship;
    fields[prefix + "Birth date"] = person.dateOfBirth;
  }
  if (familyMembers.length)
    fields["Family count"] = String(familyMembers.length);
  const citizenship = m.citizenship.trim().toLowerCase();
  const options =
    id === 5
      ? ["Filipino", "Indonesian", "Myanmar"]
      : ["Filipino", "Myanmar", "Indian"];
  const match = options.find((n) => n.toLowerCase() === citizenship);
  if (citizenship) {
    fields[match ?? "Other nationality"] = true;
    if (!match) fields["Other citizenship"] = m.citizenship;
  }
  if (id === 5 && e.nationality) {
    if (/^singapore(an)?$/i.test(e.nationality)) {
      fields.Singaporean = true;
      fields["Employer nationality"] = "";
    } else fields["Other employer nationality"] = true;
  }
  if (id === 1) {
    for (const [role, person] of [
      ["Employer", e],
      ["Spouse", s],
    ] as const) {
      const status = person.residentialStatus?.trim().toLowerCase();
      if (["citizen", "singapore citizen", "singaporean"].includes(status))
        fields[role + " Citizen"] = true;
      if (["pr", "permanent resident", "singapore pr"].includes(status))
        fields[role + " PR"] = true;
      if (status === "employment pass") fields[role + " Pass"] = true;
    }
    for (const option of [
      "Married",
      "Single",
      "Divorced",
      "Separated",
      "Buddhist",
      "Christian",
      "Muslim",
      "Hindu",
      "Primary",
      "Secondary",
      "College",
      "University",
    ]) {
      if (
        [m.maritalStatus, m.religion, m.education].some(
          (value) => value?.toLowerCase() === option.toLowerCase(),
        )
      )
        fields[option] = true;
    }
    for (const option of ["HDB", "Condo", "Terrace", "Bungalow"])
      if (e.residenceType?.toLowerCase().startsWith(option.toLowerCase()))
        fields[option] = true;
  }
  return fields;
}

export async function agencyPdf(id: number, pack?: Pack, load = loadPage) {
  if(sheets[id])return (await import("./agencySheetPdf")).agencySheetPdf(id,pack);
  if (!agencyTemplates[id] || id > 13) throw Error("Choose a contract PDF.");
  const values = pack ? mappedValues(id, pack) : {};
  const page = (i: number): Page => ({ n: id, i, w: 595, h: 842 });
  let template: Parameters<typeof generate>[5];
  if (id === 1) {
    const { printedFields, textLayout } = await import(
      "./workPermitEditablePdf"
    );
    const fields = printedFields
      .filter((f) => f.name !== "Marriage answer")
      .map((f) => {
        const r = f.box ? f : textLayout(f);
        return {
          ...text(f.name, r.x / 1.5, r.y / 1.5, r.w / 1.5, r.h / 1.5),
          box: f.box,
        };
      });
    template = {
      title: agencyTemplates[id],
      pages: [page(1)],
      fields: () => fields,
    };
  }
  if (id === 5)
    template = {
      title: agencyTemplates[id],
      pages: [page(1), page(2)],
      fields: (p) => (p.i === 1 ? insurance : []),
    };
  const data = await generate(id, true, values, load, true, template);
  return new Blob([new Uint8Array(data)], { type: "application/pdf" });
}

export async function blankBiodata() {
  const { jsPDF } = await import("jspdf");
  const { styleContractBiodata, labelContractBiodata } = await import("./contractBiodata");
  const doc = new jsPDF({ format: "a4", unit: "mm" });
  doc.setProperties({ title: "Maid biodata - unsigned review sample" });
  for (let n = 1; n <= 4; n++) {
    const image = new Image();
    image.src = "/maid-biodata-reference/page-" + n + ".png";
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Cannot render the biodata template.");
    ctx.drawImage(image, 0, 0);
    styleContractBiodata(ctx, n, 4);
    if (n > 1) doc.addPage();
    doc.addImage(canvas.toDataURL("image/jpeg", 0.94), "JPEG", 0, 0, 210, 297);
    labelContractBiodata(doc, n);
  }
  return doc.output("blob");
}
export async function profilePdf(source: {
  maid: Record<string, unknown>;
  agency: Record<string, unknown>;
  agencyId?: number;
}) {
  const ref = String(source.maid.referenceCode || "").trim();
  if (!ref) throw Error("Select a saved worker profile for biodata.");
  const response = await fetch("/api/maids/" + encodeURIComponent(ref), {
    headers: getAgencyAdminAuthHeaders(),
    cache: "no-store",
  });
  if (!response.ok)
    throw Error("Unable to retrieve the linked worker profile.");
  const { maid } = (await response.json()) as { maid?: MaidProfile };
  if (
    !maid ||
    maid.referenceCode !== ref ||
    (maid.agencyId ?? 1) !== Number(source.agencyId) ||
    (source.agency.maidId &&
      String(maid.id) !== String(source.agency.maidId)) ||
    maid.fullName.trim().toUpperCase() !==
      String(source.maid.name).trim().toUpperCase()
  )
    throw Error(
      "Verify the selected worker and agency before exporting biodata.",
    );
  return (await import("./maidExport")).createMaidProfilePdf(maid, true);
}

export async function salarySchedule(pack?: Pack) {
  const X = await import("xlsx");
  const data = pack?.data;
  const salary = monthlyAmount(data?.maid.salary);
  const sheet = X.utils.aoa_to_sheet([
    ["Schedule of salary payments and loan repayments"],
    [pack?.agency ?? ""],
    ["Case reference", null, null, data?.applicationReference ?? ""],
    ["Name of employer", null, null, data?.employer.fullName ?? ""],
    ["Name of FDW", null, null, data?.maid.fullName ?? ""],
    [
      "Monthly salary of FDW",
      null,
      null,
      "SGD",
      null,
      null,
      null,
      null,
      null,
      null,
      salary ? Number(salary) : null,
    ],
    ["Total loan (if applicable)"],
    [],
    [
      "S/No",
      "Schedule of salary payment",
      null,
      null,
      null,
      null,
      "Schedule of loan repayments",
    ],
    [
      null,
      "Month / year",
      "Date of salary payment",
      "Monthly salary",
      "FDW acknowledgement (signature)",
      null,
      "Monthly loan repayment",
      "Off-day allowance",
      "Amount payable to FDW",
      "Amount including allowance",
      "Employer acknowledgement (signature)",
      "FDW acknowledgement (signature)",
    ],
    ...Array.from({ length: 24 }, (_, i) => [i + 1]),
    ["Total"],
    [],
    [
      "Review each pay period. Enter actual agreed dates, loan repayments and allowances. Use 0 when none apply.",
    ],
    [],
    [],
    [],
    [],
    [],
    [
      data?.maid.fullName ?? "",
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      data?.employer.fullName ?? "",
    ],
    [
      "Name / signature of FDW",
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      "Name / signature of employer",
    ],
    [],
    [],
    ["Name / signature of agency representative"],
  ]);
  sheet["!cols"] = [7, 15, 23, 17, 21, 5, 24, 20, 23, 26, 32, 32].map(
    (wch) => ({ wch }),
  );
  sheet["!merges"] = [
    "A1:L1",
    "A2:L2",
    "A3:C3",
    "A4:C4",
    "A5:C5",
    "D4:L4",
    "D5:L5",
    "A6:C6",
    "A7:J7",
    "B9:F9",
    "G9:L9",
    "A37:L37",
    "A42:H42",
    "I42:L42",
  ].map(X.utils.decode_range);
  const formula = (key: string, f: string) => {
    sheet[key] = { t: "n", f, z: "#0.00" };
  };
  for (let i = 11; i <= 34; i++) {
    formula("D" + i, 'IF(ISNUMBER($K$6),$K$6,"")');
    formula(
      "I" + i,
      "IF(COUNT(D" + i + ",G" + i + ")=2,D" + i + "-G" + i + ',"")',
    );
    formula(
      "J" + i,
      "IF(COUNT(I" + i + ",H" + i + ")=2,I" + i + "+H" + i + ',"")',
    );
  }
  for (const col of ["G", "H", "I", "J"])
    formula(
      col + "35",
      "IF(COUNT(" +
        col +
        "11:" +
        col +
        "34),SUM(" +
        col +
        "11:" +
        col +
        '34),"")',
    );
  const book = X.utils.book_new();
  X.utils.book_append_sheet(book, sheet, "Salary schedule");
  return new Blob([X.write(book, { type: "array", bookType: "xlsx" })], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}
