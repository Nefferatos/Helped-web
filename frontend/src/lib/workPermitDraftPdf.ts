import { agencyMark } from "./pdfBrand";
import { jsPDF } from "jspdf";
import type { WorkPermitApplication, WorkPermitPerson } from "../../../shared/work-permit-application";

type Agency = { name?: string; licenceNo?: string; representative?: string; eaRegistration?: string };

const display = (value: unknown) => String(value ?? "").trim();
const dateDisplay = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
};

export const draftValueSize = 9;
export type DraftCell = { page: number; label: string; value: string; x: number; y: number; width: number; height: number };
export const makeWorkPermitPdf = (application: WorkPermitApplication, agency: Agency = {}, options: { sample?: boolean; fields?: DraftCell[] } = {}) => {
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  if (options.sample) pdf.setProperties({ title: "WP draft - unsigned review sample" });
  const logo = () => {
    if (application.agencyId === 1 || agency.licenceNo === "25C3114")
      pdf.addImage(agencyMark,"JPEG",14,4,32,13.2);
  };
  logo();
  const pageWidth = 210;
  const left = 14;
  const right = 196;
  const width = right - left;
  const half = width / 2;
  const agencyName = display(agency.name) || "At The Agency";

  // Fit a single line to the space available without wrapping into the next cell.
  const text = (value: string, x: number, y: number, maxWidth: number, size = draftValueSize, font = "helvetica") => {
    if (!value) return;
    pdf.setFont(font, "bold");
    pdf.setFontSize(size);
    const measured = pdf.getTextWidth(value);
    if (measured > maxWidth) pdf.setFontSize(size * maxWidth / measured);
    pdf.text(value, x, y);
  };

  const cell = (x: number, y: number, w: number, h: number, label: string, value: string, labelWidth = 25) => {
    pdf.setDrawColor(40);
    pdf.setLineWidth(0.18);
    pdf.rect(x, y, w, h);
    const baseline = y + h / 2 + 1;
    text(label, x + 1.2, baseline, labelWidth - 2, 8.8, "times");
    if (options.fields && label && !label.startsWith("Total Number")) {
      options.fields.push({page: pdf.getNumberOfPages(), label, value, x: x + labelWidth, y: y + 0.4, width: w - labelWidth - 1, height: h - 0.8});
      return;
    }
    text(value, x + labelWidth, baseline, Math.max(3, w - labelWidth - 1.5));
  };

  const section = (title: string, y: number) => {
    pdf.setFont("times", "bold");
    pdf.setFontSize(11);
    pdf.text(title.toUpperCase(), left + 2, y);
    pdf.setLineWidth(0.25);
    pdf.line(left + 2, y + 0.8, left + 2 + pdf.getTextWidth(title.toUpperCase()), y + 0.8);
  };

  const checkboxText = (checked: boolean, label: string) => `${checked ? "[X]" : "[ ]"} ${label}`;
  const pair = (y: number, h: number, leftLabel: string, leftValue: string, rightLabel: string, rightValue: string) => {
    cell(left, y, half, h, leftLabel, leftValue, leftLabel === "Home Tel / Hand Phone" ? 34 : 25);
    cell(left + half, y, half, h, rightLabel, rightValue, 25);
  };
  const full = (y: number, h: number, label: string, value: string, labelWidth = 35) => cell(left, y, width, h, label, value, labelWidth);

  pdf.setFont("times", "bold");
  pdf.setFontSize(16);
  pdf.setFontSize(Math.min(16, 16 * 106 / pdf.getTextWidth(agencyName)));
  pdf.text(agencyName, pageWidth / 2, 13, { align: "center" });
  pdf.setFontSize(9);
  pdf.text(`Lic: ${display(agency.licenceNo) || "________________"}`, right, 13, { align: "right" });
  pdf.setLineWidth(0.45);
  pdf.line(48, 15, 176, 15);
  pdf.setFontSize(16);
  pdf.text("APPLICATION FOR WORK PERMIT (DRAFT)", pageWidth / 2, 23, { align: "center" });
  pdf.setLineWidth(0.4);
  pdf.line(40, 24.5, 170, 24.5);
  if (options.sample) {
    pdf.setFontSize(8);
    pdf.text("SAMPLE - NOT FOR OFFICIAL USE", right, 28.5, { align: "right" });
  }

  section("Personal particulars of employer", 32);
  pdf.setFont("times", "bold");
  pdf.setFontSize(8.5);
  pdf.text("DATE REQUIRED FDW:", 132, 32);
  text(dateDisplay(application.dateRequired), 168, 32, 28);

  let y = 35;
  pdf.setFillColor(242, 242, 242);
  pdf.rect(left, y, width, 6, "F");
  pair(y, 6, "Employer (F/M)", "", "Spouse (F/M)", "");
  y += 6;

  const e = application.employer;
  const s = application.spouse;
  const personName = (person: WorkPermitPerson) => [display(person.fullName), display(person.gender)].filter(Boolean).join(" / ");
  const incomeEvidence = [application.incomeEvidence.noa && "NOA", application.incomeEvidence.declaration && "Declaration", application.incomeEvidence.companyLetter && "Company Letter", application.incomeEvidence.others && (display(application.incomeEvidence.otherDescription) || "Others")].filter(Boolean).join(" / ");
  pair(y, 6, "Name", personName(e), "Name", personName(s)); y += 6;
  pair(y, 7, "NRIC / FIN No", e.nricFin, "Status", [s.residentialStatus, s.otherPassType].filter(Boolean).join(" / ")); y += 7;
  pair(y, 7, "Passport No / Expiry", [e.passportNumber, dateDisplay(e.passportExpiryDate)].filter(Boolean).join(" / "), "Passport No / Expiry", [s.passportNumber, dateDisplay(s.passportExpiryDate)].filter(Boolean).join(" / ")); y += 7;
  pair(y, 6, "Nationality", e.nationality, "Nationality", s.nationality); y += 6;
  full(y, 7, "Address", e.address, 20); y += 7;
  pair(y, 6, "Date of Birth", dateDisplay(e.dateOfBirth), "Date of Birth", dateDisplay(s.dateOfBirth)); y += 6;
  pair(y, 7, "Home Tel / Hand Phone", [e.homeTelephone, e.mobileTelephone].filter(Boolean).join(" / "), "Hand Phone", s.mobileTelephone); y += 7;
  pair(y, 6, "Job / Company", [e.occupation, e.company].filter(Boolean).join(" / "), "Job / Company", [s.occupation, s.company].filter(Boolean).join(" / ")); y += 6;
  pair(y, 6, "Email", e.email, "Income evidence", incomeEvidence); y += 6;
  pair(y, 7, "Monthly / combined", e.combinedMonthlyIncome, "Spouse income", s.income); y += 7;
  pair(y, 6, "Year / Income", [e.incomeYear, e.income].filter(Boolean).join(" / "), "Year / Income", [s.incomeYear, s.income].filter(Boolean).join(" / ")); y += 6;
  full(y, 6, "Type of Residence", [e.residenceType, e.residenceRooms ? `${e.residenceRooms} rooms` : ""].filter(Boolean).join(" / "), 27); y += 6;

  section("Particulars of family members", y + 5);
  y += 7;
  const columns = [left, left + 76, left + 111, left + 145, right];
  const drawFamilyRow = (values: string[], rowY: number, h: number, bold = false) => {
    for (let i = 0; i < 4; i++) {
      pdf.setDrawColor(40); pdf.rect(columns[i], rowY, columns[i + 1] - columns[i], h);

      if (options.fields && !bold) {
        options.fields.push({page: pdf.getNumberOfPages(), label: "Family", value: values[i], x: columns[i]+1, y: rowY+0.4, width: columns[i+1]-columns[i]-2, height: h-0.8});
        continue;
      }
      text(values[i], columns[i] + 1, rowY + h / 2 + 1, columns[i + 1] - columns[i] - 2, draftValueSize, bold ? "times" : "helvetica");
    }
  };
  drawFamilyRow(["Name", "Relationship", "BC / IC / FIN", "Date of Birth"], y, 5, true); y += 5;
  const firstFamilyPage = application.familyMembers.slice(0, 4);
  for (let i = 0; i < 4; i++) {
    const member = firstFamilyPage[i];
    drawFamilyRow(member ? [member.fullName, member.relationship, member.bcIcFin, dateDisplay(member.dateOfBirth)] : ["", "", "", ""], y, 5);
    y += 5;
  }
  full(y, 5, "Total Number of Family (excludes employer and spouse)", String(application.familyMembers.length), 91); y += 8;

  full(y, 6, "Application", [checkboxText(application.applicationType === "NEW_MAID", "New Maid"), checkboxText(application.applicationType === "ADDITIONAL_MAID", "Additional Maid"), checkboxText(application.applicationType === "REPLACEMENT_MAID", "Replacement Maid")].join("   "), 24); y += 6;
  full(y, 6, "Existing Maid / WP No / FIN No", [application.existingMaid.name, application.existingMaid.workPermitNumber, application.existingMaid.fin].filter(Boolean).join(" / "), 48); y += 8;

  y += 3;
  section("Particulars of maid", y);
  const m = application.maid;
  const triple = (labels: [string, string, string], values: [string, string, string], rowY: number, h = 6) => {
    const widths = [60, 74, 48];
    let x = left;
    for (let i = 0; i < 3; i++) {
      const labelWidth = i === 0 ? 24 : labels[i] === "Off-days / Compensation" ? 32 : 23;
      cell(x, rowY, widths[i], h, labels[i], values[i], labelWidth);
      x += widths[i];
    }
  };
  y += 4;
  triple(["Transfer Maid", "WP No", "FIN No"], [checkboxText(m.transfer, ""), m.workPermitNumber, m.fin], y); y += 6;
  triple(["Overseas Maid", "Employer Name", "Placement fee"], [checkboxText(m.overseas, ""), m.previousEmployerName, m.placementFee], y); y += 6;
  triple(["Citizenship", "Province / States", ""], [m.citizenship, m.provinceState, ""], y); y += 6;
  triple(["Name", "PP No", "Expiry Date"], [m.fullName, m.passportNumber, dateDisplay(m.passportExpiryDate)], y); y += 6;
  triple(["Marital Status", "Visit", ""], [m.maritalStatus, m.visitPassStatus, ""], y); y += 6;
  triple(["Religion", "Date of Birth", ""], [m.religion, dateDisplay(m.dateOfBirth), ""], y); y += 6;
  triple(["Education", "Salary of Maid", "Off-days / Compensation"], [m.education, m.salary, [m.offDayArrangement, m.additionalCompensation].filter(Boolean).join(" / ")], y); y += 9;

  y += 3;
  section("Authorization", y);
  y += 3;
  const declaration = application.declaration.wording || "I hereby authorize the agency to do the online work permit application on my behalf. I acknowledge that I am aware of the FDW's employment history.";
  pdf.setFont("times", "bold"); pdf.setFontSize(9);
  const declarationLines = pdf.splitTextToSize(declaration, width);
  pdf.text(declarationLines.slice(0, 3), left, y + 3);
  y += Math.min(3, declarationLines.length) * 3.8 + 4;
  full(y, 6, "Employer / ID", [application.declaration.employerName, application.declaration.employerId].filter(Boolean).join(" / "), 27); y += 12;
  pdf.setDrawColor(40); pdf.line(left, y + 3, 74, y + 3); pdf.line(79, y + 3, 139, y + 3); pdf.line(144, y + 3, right, y + 3);
  pdf.setFont("times", "bold"); pdf.setFontSize(8.5);
  pdf.text("Employer signature", left, y + 6); pdf.text(`${display(agency.representative) || display(application.agencyRepresentativeName)} / EA Reg ${display(agency.eaRegistration) || display(application.agencyEaRegistrationNumber)}`, 79, y + 6, { maxWidth: 59 }); pdf.text(`Date ${dateDisplay(application.declaration.signingDate)}`, 144, y + 6, { maxWidth: 52 });
  y += 15;
  pdf.setFont("times", "bold"); pdf.setFontSize(9);
  pdf.text(`Marriage registered in Singapore with ROM / ROMM?  ${application.additionalQuestions.marriageRegisteredInSingapore}`, left, y + 2, { maxWidth: width }); y += 5;
  pdf.text(`Child below 7 years old in household not vaccinated against measles?  ${application.additionalQuestions.childUnderSevenNotVaccinatedForMeasles}`, left, y + 2, { maxWidth: width });

  pdf.setFont("times", "bolditalic"); pdf.setFontSize(7.5);
  pdf.text("Agency draft for staff review. Not submitted to MOM. Imported signatures and stamps are not reused.", left, 291);

  if (application.familyMembers.length > 4) {
    pdf.addPage("a4", "portrait");
    logo();
    pdf.setFont("times", "bold"); pdf.setFontSize(14); pdf.setFontSize(Math.min(14, 14 * 110 / pdf.getTextWidth(agencyName))); pdf.text(agencyName, pageWidth / 2, 15, { align: "center" });
    pdf.setFontSize(12); pdf.text("PARTICULARS OF FAMILY MEMBERS - CONTINUED", left, 25);
    let familyY = 32;
    drawFamilyRow(["Name", "Relationship", "BC / IC / FIN", "Date of Birth"], familyY, 7, true); familyY += 7;
    for (const member of application.familyMembers.slice(4)) {
      if (familyY > 280) { pdf.addPage("a4", "portrait"); familyY = 20; }
      drawFamilyRow([member.fullName, member.relationship, member.bcIcFin, dateDisplay(member.dateOfBirth)], familyY, 7); familyY += 7;
    }
  }
  return pdf;
};
