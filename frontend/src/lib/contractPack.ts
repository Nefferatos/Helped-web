import { contractBindings } from "../../../shared/contract-bindings";
import { contractAmount, moneyLabels } from "./contractAmounts";
import {
  blankWorkPermitApplication,
  type WorkPermitApplication,
} from "../../../shared/work-permit-application";
import { caseDocumentIds, monthlyAmount, inheritedValues } from "./workPermitCase";
import { docs, generate, list, pages, read, type Page, type Values } from "./fdwReview";
import { reviewDownloadName, reviewEdition } from "./contractPermit";
import { draftValueSize, makeWorkPermitPdf } from "./workPermitDraftPdf";

type Fields = Record<string, unknown>;
export type ContractSource = {
  agencyId?: number;
  documents?: { name: string; url: string; category: string }[];
  employer: Fields;
  spouse: Fields;
  maid: Fields;
  agency: Fields;
  familyMembers: Fields[];
};
export type Company = {
  company_name?: string;
  short_name?: string;
  license_no?: string;
  address_line1?: string;
  address_line2?: string;
  postal_code?: string;
};
export type Invoice = {
  invoice_number: string;
  maid_case_reference?: string;
  maid_name_snapshot?: string;
  employer_name_snapshot?: string;
  status: string;
  agency_invoice_lines?: { description: string; total_cents: number }[];
};
const str = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");
const norm = (v: unknown) => str(v).toLowerCase().replace(/\s+/g, " ");
const date = (v: unknown) => str(v).replace(/^(\d{4})-(\d\d)-(\d\d).*$/, "$3/$2/$1");
function birth(p: Fields) {
  const parts = [p.dateOfBirthDay, p.dateOfBirthMonth, p.dateOfBirthYear].map(str);
  return parts.every(Boolean) ? parts.join("/") : "";
}
const identifier = (v: unknown) => (/\d{3}/.test(str(v).replace(/[ -]/g, "")) ? str(v) : "");
const person = (p: Fields) => ({
  fullName: str(p.name),
  gender: str(p.gender),
  nricFin: identifier(p.nric),
  nationality: str(p.nationality),
  residentialStatus: str(p.residentialStatus),
  occupation: str(p.occupation),
  company: str(p.company),
  dateOfBirth: birth(p),
});
const amounts: Record<string, [string, string]> = {
  fee: ["serviceFee", "service fee"],
  placement: ["placementFee", "placement fee"],
  Deposit: ["deposit", "deposit"],
  Balance: ["balanceFee", "balance fee"],
  "Price line 2": ["documentFee", "documentation fee"],
  "Price line 3": ["medicalFee", "medical fee"],
  "Price line 7": ["transportFee", "transport fee"],
  "Price line 8": ["sipFee", "sip fee"],
  "Price line 9": ["insuranceFee", "insurance fee"],
};
export function matchInvoice(c: ContractSource, invoices: Invoice[]) {
  const ref = str(c.agency.caseReferenceNumber),
    number = str(c.agency.invoiceNumber);
  if (!ref || !norm(c.maid.name) || !norm(c.employer.name)) return;
  const found = invoices.filter(
    (i) =>
      str(i.maid_case_reference) === ref &&
      (!number || str(i.invoice_number) === number) &&
      norm(i.maid_name_snapshot) === norm(c.maid.name) &&
      norm(i.employer_name_snapshot) === norm(c.employer.name) &&
      !/void|cancel|draft/i.test(i.status),
  );
  return found.length === 1 ? found[0] : undefined;
}
export function buildContractData(
  c: ContractSource,
  company: Company,
  invoices: Invoice[] = [],
  linked?: WorkPermitApplication,
  unsignedPreview = false,
) {
  const { agency: a, employer: e, maid: m } = c;
  const bound = contractBindings("", m, e, a, company);
  const missing = [
    !str(a.caseReferenceNumber) && "Agency → Case / Agency Registration Number",
    !str(m.name) && "Maid → Full Name",
    !str(e.name) && "Employer → Full Name",
  ].filter(Boolean);
  if (missing.length && (!unsignedPreview || !str(a.caseReferenceNumber))) throw Error("Complete " + missing.join(" and ") + " to prepare the document package.");
  if (
    linked &&
    (norm(linked.maid.fullName) !== norm(m.name) || norm(linked.employer.fullName) !== norm(e.name))
  )
    throw Error("The linked WP names differ. Check the case before generating documents.");
  const data: WorkPermitApplication = linked
    ? structuredClone(linked)
    : {
        ...blankWorkPermitApplication(c.agencyId ?? 0),
        id: "",
        createdAt: "",
        updatedAt: "",
      };
  const merge = (base: Fields, patch: Fields) => {
    for (const [k, v] of Object.entries(patch)) if (str(v)) base[k] = v;
  };
  data.applicationReference = str(a.caseReferenceNumber);
  merge(data.employer, {
    ...person(e),
    address: bound.EMPLOYER_ADDRESS,
    mobileTelephone: str(e.mobileNumber),
    homeTelephone: str(e.residentialPhone),
    email: str(e.email),
    residenceType: str(e.typeOfResidence),
    combinedMonthlyIncome: monthlyAmount(e.monthlyCombinedIncome),
  });
  merge(data.spouse, person(c.spouse));
  const family = c.familyMembers
    .filter((f) => str(f.name) || str(f.birthCertIcFin))
    .map((f) => ({
      fullName: str(f.name),
      relationship: str(f.relationship),
      bcIcFin: str(f.birthCertIcFin),
      dateOfBirth: birth(f),
    }));
  if (family.length) data.familyMembers = family;
  merge(data.maid, {
    fullName: str(m.name),
    dateOfBirth: str(m.dateOfBirth),
    workPermitNumber: bound.WORK_PERMIT,
    fin: bound.FIN,
    passportNumber: bound.PASSPORT,
    passportExpiryDate: str(m.passportExpiryDate),
    citizenship: str(m.nationality).replace(/\s+maid$/i,""),
    maritalStatus: str(m.maritalStatus),
    education: str(m.education),
    religion: str(m.religion),
    provinceState: str(m.provinceState),
    salary: bound.SALARY,
    offDayArrangement: str(m.numberOfOffDays),
    additionalCompensation: bound.COMPENSATION,
  });
  if (m.wpWorkerType === "Overseas" || m.wpWorkerType === "Transfer") {
    data.maid.overseas = m.wpWorkerType === "Overseas";
    data.maid.transfer = m.wpWorkerType === "Transfer";
  }
  if (m.wpApplicationType === "New") data.applicationType = "NEW_MAID";
  if (m.wpApplicationType === "Additional") data.applicationType = "ADDITIONAL_MAID";
  if (m.wpApplicationType === "Replacement") data.applicationType = "REPLACEMENT_MAID";
  if (str(a.agencyWitness)) data.agencyRepresentativeName = str(a.agencyWitness);
  if (str(a.representativeReg)) data.agencyEaRegistrationNumber = str(a.representativeReg);
  data.declaration.employerName = data.employer.fullName;
  data.declaration.employerId = data.employer.nricFin;
  const agency = bound.AGENCY_NAME, licence = bound.AGENCY_LICENCE;
  const warnings: string[] = [];
  // A linked original is immutable. Overlay only the named text fields on the review copy.
  const pdf = data.fillablePdfValues;
  if (pdf) {
    const textFields: Record<string,string> = {
      "Employer name": bound.EMPLOYER_NAME, "Employer ID": bound.EMPLOYER_ID,
      "Employer mobile": str(e.mobileNumber), "Home phone": str(e.residentialPhone),
      "Employer email": bound.EMPLOYER_EMAIL, "Employer job": str(e.occupation),
      "Employer company": str(e.company), "Employer birth date": birth(e),
      "Employer nationality": str(e.nationality), Address: bound.EMPLOYER_ADDRESS,
      "Maid name": bound.HELPER_NAME, "Maid birth date": bound.HELPER_DOB,
      "WP number": bound.WORK_PERMIT, FIN: bound.FIN, Passport: bound.PASSPORT,
      Expiry: date(m.passportExpiryDate), Salary: bound.SALARY, "Placement fee": bound.PLACEMENT_FEE,
    };
    for (const [key,value] of Object.entries(textFields)) {
      if (!value) continue;
      if (str(pdf[key]) && norm(pdf[key]) !== norm(value)) {
        if (["Employer ID","Passport","FIN","WP number"].includes(key) &&
            norm(pdf[key]).replace(/[ -]/g,"") !== norm(value).replace(/[ -]/g,""))
          throw Error("Linked WP " + key + " differs from this case. Verify the linked application.");
        warnings.push("Using updated case value for " + key + " on the WP review copy.");
      }
      pdf[key] = value;
    }
  }
  const values: Values = {
    ...inheritedValues(data, agency, licence),
    ref: data.applicationReference,
    agencyAddress: bound.AGENCY_ADDRESS,
    "Rest days per month": bound.REST_DAYS || str(data.maid.offDayArrangement),
    Compensation: bound.COMPENSATION || monthlyAmount(data.maid.additionalCompensation),
  };
  const invoice = matchInvoice(c, invoices);
  if (!agency || !licence) warnings.push("Check the company name and EA licence in agency settings.");
  if (!invoice) warnings.push("No unique matching invoice. Verify charges against the contract.");
  for (const [key, [field, label]] of Object.entries(amounts)) {
    const lines =
      invoice?.agency_invoice_lines?.filter((l) =>
        moneyLabels[field].some((alias) => norm(alias) === norm(l.description)),
      ) ?? [];
    const cents = lines.length === 1 ? lines[0].total_cents : undefined;
    const amount =
      typeof cents === "number" && Number.isSafeInteger(cents) && cents >= 0
        ? (cents / 100).toFixed(2)
        : "";
    const direct = contractAmount(field, a[field]);
    if (
      (amount && direct && Number(direct) !== Number(amount)) ||
      lines.length > 1 ||
      (str(a[field]) && !direct)
    )
      warnings.push("Check " + label + " before use.");
    values[key] = str(a[field]) ? direct : amount || monthlyAmount(values[key]);
  }
  // An unreadable current amount is not permission to use an older wage.
  if (str(m.salary)) values.salary = bound.SALARY;
  const current: Values = {
    ref: bound.CASE_NUMBER, worker: bound.HELPER_NAME, employer: bound.EMPLOYER_NAME,
    id: bound.EMPLOYER_ID, wp: bound.WORK_PERMIT, passport: bound.PASSPORT,
    phone: str(e.mobileNumber), address: bound.EMPLOYER_ADDRESS, fin: bound.FIN,
    dob: bound.HELPER_DOB, nationality: bound.NATIONALITY, agency, licence,
    personnel: bound.REPRESENTATIVE, reg: bound.REGISTRATION, agencyAddress: bound.AGENCY_ADDRESS,
    "Rest days per month": bound.REST_DAYS, Compensation: bound.COMPENSATION,
  };
  for (const [key, value] of Object.entries(data.supportingForms?.values ?? {})) {
    const field = key === "salary" ? key : amounts[key]?.[0];
    if (!field) {
      if (str(current[key]) && norm(current[key]) !== norm(value)) {
        if (["employer","worker","id","passport","wp","fin"].includes(key))
          throw Error("Verify the linked supporting form. Its " + key + " differs from the case.");
        warnings.push("Using the current case value for " + key + ".");
      } else values[key] = value;
      continue;
    }
    const saved = contractAmount(field, value);
    if ((str(value) && !saved) || (saved && values[key] && Number(saved) !== Number(values[key])))
      warnings.push("Check saved " + moneyLabels[field][0] + " against the contract.");
    if (!str(field === "salary" ? m.salary : a[field]) && !values[key]) values[key] = saved;
    else if (!saved && values[key]) warnings.push("Check saved " + moneyLabels[field][0] + " against the contract.");
  }
  for (const k of ["worker", "employer"])
    if (norm(values[k]) !== norm(k === "worker" ? m.name : e.name))
      throw Error("A saved form belongs to a different person. Check the linked WP case.");
  data.maid.placementFee = str(values.placement);
  data.maid.salary = str(values.salary);
  if (pdf) {
    pdf["Placement fee"] = data.maid.placementFee;
    pdf.Salary = data.maid.salary;
  }
  if (!values.salary)
    warnings.push(
      str(m.salary)
        ? "Check the monthly salary. The stored value could not be read as a single monthly wage."
        : "Monthly salary is missing.",
    );
  if (!values.passport || !values.wp || !values.id)
    warnings.push(
      "Check the passport, work permit and employer ID. Missing or unrecognized values are blank.",
    );
  return {
    data,
    values,
    agency,
    licence,
    sheetInfo: {
      invoice: str(a.invoiceNumber),
      previousName: str(m.nameOfReplacement),
      previousPassport: str(m.passportOfMaid),
    },
    contractDate: date(a.contractDate),
    bindings: bound,
    overrides: {} as Record<number, Values>,
    // Keep the current contract address separate from any saved WP continuation lines.
    handoverAddress: ["addressLine1","addressLine2","postalCode"].some(key => key in e)
      ? [str(e.addressLine1), str(e.addressLine2), str(e.postalCode)] : undefined,
    handoverId: "nric" in e ? bound.EMPLOYER_ID : undefined,
    warnings,
  };
}
export function missingPrices(values: Values) {
  return Object.entries(amounts)
    .filter(([key]) => !str(values[key]))
    .map(([, v]) => v[1]);
}
export function priceLabel(key: string) {
  return amounts[key]?.[1];
}
export type Pack = ReturnType<typeof buildContractData>;
export const titles: Record<number, string> = {
  1: "WP draft application",
  ...docs,
};
export function packFilename(pack: Pack, id: number) {
  if (!pack.data.maid.fullName.trim()) return titles[id]+" - "+pack.data.applicationReference.replace(/[^a-zA-Z0-9_-]/g,"-")+".pdf";
  return reviewDownloadName(id, titles[id], pack.data.maid.fullName);
}
export function documentValues(pack: Pack, id: number) {
  const values = { ...pack.values };
  if (id === 12) {
    if (pack.handoverAddress) {
      [values.address, values["Address line 2"], values["Address line 3"]] = pack.handoverAddress;
    }
    if (pack.handoverId !== undefined) values.id = pack.handoverId;
  }
  if ([3, 4].includes(id) && values.date === undefined) values.date = pack.contractDate;
  return { ...values, ...pack.overrides[id] };
}
export function missingFields(pack: Pack, id: number) {
  const values = documentValues(pack, id);
  const keys =
    id === 1
      ? ["employer", "worker", "passport", "salary", "id", "wp", "dob"]
      : pages
          .filter((p) => p.n === id)
          .flatMap(list)
          .map((f) => f.k);
  return [...new Set(keys.filter((k) => !read(values, k)))];
}
async function reviewDraft(pack: Pack, editable: boolean) {
  const fields: import("./workPermitDraftPdf").DraftCell[] | undefined = editable ? [] : undefined;
  const draft = makeWorkPermitPdf(pack.data, { name: pack.agency, licenceNo: pack.licence }, { sample: true, fields });
  if (!fields) return draft.output("blob");
  const { PDFDocument, StandardFonts } = await import("pdf-lib");
  const pdf = await PDFDocument.load(draft.output("arraybuffer"));
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const form = pdf.getForm();
  const pt = 72 / 25.4;
  fields.forEach((cell, index) => {
    const page = pdf.getPage(cell.page - 1);
    const field = form.createTextField(cell.label.replaceAll(".", "") + " " + index);
    const width = cell.width * pt;
    const size = Math.min(draftValueSize, (width - 2) / (font.widthOfTextAtSize(cell.value || "", 1) || 1));
    if (size < 4) throw Error("Please shorten " + cell.label + " in the WP draft.");
    field.addToPage(page, { x: cell.x * pt, y: page.getHeight() - (cell.y + cell.height) * pt,
      width, height: cell.height * pt, borderWidth: 0, backgroundColor: undefined, font });
    field.setFontSize(size);
    field.setText(cell.value || "");
  });
  form.updateFieldAppearances(font);
  return new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" });
}

export async function renderContractPack(
  pack: Pack,
  load: (page: Page) => Promise<Blob>,
  original?: Blob,
  selected: readonly number[] = caseDocumentIds,
  editable = false,
) {
  if (norm(pack.values.worker) !== norm(pack.data.maid.fullName) ||
      norm(pack.values.employer) !== norm(pack.data.employer.fullName) ||
      norm(pack.values.ref) !== norm(pack.data.applicationReference))
    throw Error("Update the worker, employer or reference on the contract before regenerating.");
  const result = new Map<number, Blob>();
  for (const id of caseDocumentIds.filter((id) => selected.includes(id))) {
    try {
      const blob =
        id === 1
          ? (original ?? await reviewDraft(pack, editable))
          : id === 12 && editable
            ? await (await import("./handoverPdf")).handoverPdf(documentValues(pack,id))
          : new Blob([new Uint8Array(await generate(id, editable, documentValues(pack, id), load, true))], {
              type: "application/pdf",
            });
      if (editable) {
        const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
        const pdf = await PDFDocument.load(await blob.arrayBuffer());
        if (!pdf.getForm().getFields().some(field => !field.isReadOnly()))
          throw Error("No editable fields found. Regenerate the draft.");
        pdf.setTitle(packFilename(pack,id).slice(0,-4) + " - unsigned review sample");
        const font = await pdf.embedFont(StandardFonts.HelveticaBold);
        const caption = reviewEdition + (id === 12 ? " Review Edition" : " REVIEW") + "   /   CASE " + pack.data.applicationReference;
        for (const page of pdf.getPages()) {
          const size = Math.min(7, 210 / font.widthOfTextAtSize(caption, 1));
          page.drawText(caption, {font, size, x: (page.getWidth() - font.widthOfTextAtSize(caption, size)) / 2,
            y: 6, color: rgb(.1,.25,.35)});
        }
        result.set(id, new Blob([new Uint8Array(await pdf.save({updateFieldAppearances:false}))], {type:"application/pdf"}));
      } else result.set(id, blob);
    } catch (error) {
      throw Error(titles[id] + " - " + (error instanceof Error ? error.message : "Could not generate PDF"));
    }
  }
  return result;
}
