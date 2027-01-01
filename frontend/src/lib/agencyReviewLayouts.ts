import type { PDFPage, PDFFont, PDFImage, rgb } from "pdf-lib";
import type { Field, Page } from "./fdwReview";

export const revisedForms = [4, 10, 11];
const navy = "#102D49",
  teal = "#006D69",
  muted = "#465D71",
  line = "#BDD2DC",
  pale = "#EDF5FA",
  white = "#FFFFFF";
type Shape = { x: number; y: number; w: number; h: number; color: string };
type Text = {
  x: number;
  y: number;
  value: string;
  size: number;
  color: string;
  bold: boolean;
};
const items = [
  "Work Permit Rules & Restrictions",
  "Periodic Medical Check-up",
  "Employer Relations",
  "Insurance / Medical Coverage",
  "",
  "Need for Initiative",
  "Show Courtesy",
  "Result of Forgetfulness",
  "Use of Telephone",
  "Answering Back",
  "Honesty",
  "Indulging in Gossip",
  "Inviting Friends to Home without Permission",
  "Afternoon Naps",
  "Punctuality",
  "Respect for Elders",
  "Food & Drink",
  "Laundry and Ironing",
  "Child / Elder Care",
  "Cleaning & Hygiene",
  "Cooking & Food Hygiene",
  "Home Safety",
  "Salary Advance & Loans (Foreign Placement Fee)",
  "Sending Money Home",
  "Ask for Advice or direction when in doubt from employer / agent",
  "Provide contact number in the event of need or emergency",
  "Transfer Fee",
];
const charges = [
  "Registration / Agency Fee",
  "Documentation",
  "Medical and NIR registration $50 + $30 (for the issuance of work permit)",
  "MOM Security 5K Bond & Indemnity and Personal Accident Insurance (Comprehensive Plan)",
  "WP Online application $35 and issuance $35",
  "Philippines embassy contract and 2K bond $150 for Filipino FDWs still in the Philippines only",
  "Airport / Ferry point pick up",
  "Logistics between employer, training centre, medical centre and MOM  $150",
  "Settling in Programme  $75",
];
const extra = [
  "Premium for the Security Bond and Personal Accident Insurance (Comprehensive Plan) $300",
  "WP Online application $35 and issuance $35",
  "Settling in Programme $75",
  "Medical examination fee (for the issuance of work permit) $50",
  "Philippines embassy contract and 2K bond $150 for Filipino FDWs still in the Philippines only",
  "POEA package when Filipino FDWs are still in the Philippines $1,200",
  "Logistics between quarantine centre, MOM and medical centre before handover $150",
  "",
  "",
];

export function reviewLayout(p: Page) {
  const shapes: Shape[] = [],
    texts: Text[] = [],
    fields: Field[] = [];
  const left = 30,
    right = p.w - 30,
    width = right - left;
  const rect = (x: number, y: number, w: number, h: number, color: string) =>
    shapes.push({ x, y, w, h, color });
  const rule = (y: number, x = left, w = width) => rect(x, y, w, 0.6, line);
  const text = (
    value: string,
    x: number,
    y: number,
    size = 10,
    color = navy,
    bold = false,
  ) => texts.push({ value, x, y, size, color, bold });
  const input = (k: string, x: number, y: number, w: number, h = 17) => {
    fields.push({ k, x, y, w, h });
    rect(x, y, w, h, pale);
    rule(y + h, x, w);
  };
  const cell = (k: string, label: string, x: number, y: number, w: number) => {
    text(label, x, y, 8, muted, true);
    input(k, x, y + 10, w);
  };
  const box = (k: string, x: number, y: number) => {
    fields.push({ k, x, y, w: 14, h: 14, box: true });
    rect(x, y, 14, 14, teal);
    rect(x + 1, y + 1, 12, 12, white);
  };
  const bar = (label: string, y: number, note = "") => {
    rect(left, y, width, 19, navy);
    text(label, left + 8, y + 4, 10, white, true);
    if (note) text(note, right - 76, y + 5, 8, white, true);
  };
  const sign = (label: string, x: number, y: number, w: number) => {
    rect(x, y, w, 0.8, muted);
    text(label, x, y + 4, 8, muted, true);
  };
  const pricing = p.n === 4,
    orientation = p.n === 10;
  text(
    pricing
      ? "FORM A    /    NEW FDW"
      : orientation
        ? "FDW ORIENTATION    /    " + p.i + " OF 2"
        : "TRANSFER FEE    /    NOTICE",
    left,
    20,
    9,
    teal,
    true,
  );
  text(
    pricing
      ? "Pricing schedule"
      : orientation
        ? "FDW orientation checklist"
        : "Quit warning",
    left,
    32,
    21,
    navy,
    true,
  );
  rect(left, 68, width, 2, teal);
  rule(p.h - 29);
  text("UNSIGNED   /   FOR REVIEW", left, p.h - 23, 7.5, muted, true);
  text(
    p.i + " / " + (orientation ? 2 : 1),
    right - 19,
    p.h - 23,
    8,
    teal,
    true,
  );
  if (pricing) {
    cell("worker", "A    /    Name of FDW selected", 30, 78, 230);
    cell("nationality", "Nationality", 270, 78, 124);
    cell("date", "Date", 404, 78, 161);
    cell("passport", "Passport no.", 30, 111, 165);
    cell("salary", "Monthly salary (S$)", 205, 111, 130);
    cell("employer", "Employer", 345, 111, 220);
    bar("B    /    Service fee", 146, "AMOUNT  S$");
    const price = (k: string, label: string, desc: string, y: number) => {
      text(label, 35, y + 2, 8.5, teal, true);
      text(desc, 55, y + 2, 9.25);
      rule(y + 13, 30, 449);
      if (k) input(k, 485, y, 80, 13);
    };
    text(
      "The service fee shall include the following",
      35,
      168,
      8.5,
      muted,
      true,
    );
    // The original security bond line is printed only, with no amount widget.
    charges.forEach((desc, i) =>
      price(
        i === 3 ? "" : "Price line " + (i < 3 ? i + 1 : i),
        String(i + 1),
        desc,
        181 + i * 15,
      ),
    );
    text("10", 35, 318, 9, teal, true);
    text(
      "Cost for replacement within the maximum replacement period of 6 months",
      55,
      318,
      9,
      navy,
      true,
    );
    text(
      "Replacements, period and additional charges (see 11 a - i if applicable)",
      55,
      330,
      8.5,
      muted,
    );
    text(
      "____ replacement within 6 months   $________          ____ replacement within ____ months   $________",
      55,
      342,
      8.5,
    );
    bar(
      "11    /    Other services provided (where applicable)",
      357,
      "AMOUNT  S$",
    );
    extra.forEach((desc, i) =>
      price(
        "Price line " + (9 + i),
        String.fromCharCode(97 + i),
        desc,
        379 + i * 15,
      ),
    );
    rect(30, 516, width, 22, teal);
    text(
      "Total package service fee payable upon confirmation",
      38,
      521,
      10,
      white,
      true,
    );
    input("fee", 485, 518, 78, 17);
    text("Renewal of work permit", 30, 548, 9, navy, true);
    ["Renewal 1", "Renewal 2", "Renewal total"].forEach((k, i) => {
      const x = [159, 279, 399][i];
      text(["1", "2", "Package fee"][i], x, 548, 9, navy, true);
      input(k, x + (i === 2 ? 74 : 13), 544, 92);
    });
    text(
      "Payment of service fee as agreed in this schedule shall be made as follows",
      30,
      566,
      9,
      navy,
      true,
    );
    text(
      "1    Deposit on confirmation of FDW through bio data / others (please specify) ____________________",
      30,
      579,
      9,
    );
    text(
      "2    Final payment when the FDW reports for work / others (please specify) ______________________",
      30,
      592,
      9,
    );
    bar(
      "C    /    Placement fee  -  will recover from the FDW salary deduction",
      608,
    );
    text("Approx. S$", 406, 613, 8, white, true);
    input("placement", 485, 610, 78, 15);
    text(
      "Payment of placement fee as agreed in this schedule shall be made as follows (tick where applicable)",
      30,
      631,
      9,
      navy,
      true,
    );
    for (let i = 0; i < 5; i++) {
      const y = 646 + i * 17;
      box("Payment " + (i + 1), 31, y);
      text(
        i < 3
          ? "______  post-dated cheques of S$ __________ each"
          : i === 3
            ? "Full sum payable upon handover"
            : "Others (please specify)     50% deposit and balance 50% upon handing over of FDW",
        55,
        y + 1,
        9,
      );
    }
    text(
      "I confirm that the Foreign Domestic Worker named in Part A of this Schedule is selected by me and I agree to pay the",
      30,
      736,
      9,
    );
    text(
      "various fees and schedule of payment stated in Parts B and C.",
      30,
      748,
      9,
    );
    sign("Signature by employer", 30, 792, 242);
    sign("Signed for and on behalf of", 310, 792, 255);
  } else if (orientation) {
    const group = (
      label: string,
      y: number,
      first: number,
      last: number,
      step: number,
    ) => {
      bar(label, y, "COMPLETED?");
      for (let n = first; n <= last; n++) {
        const top = y + 20 + (n - first) * step;
        if (n % 2 === 0) rect(left, top, width, step, "#F4F8FA");
        text(
          String(n).padStart(2, "0"),
          40,
          top + (step - 10) / 2,
          9,
          teal,
          true,
        );
        text(items[n - 1], 70, top + (step - 11) / 2, 10.5);
        if (!items[n - 1]) rule(top + step - 6, 70, 385);
        box("Checklist " + n, 508, top + (step - 14) / 2);
        text("Yes", 530, top + (step - 10) / 2, 9, muted);
      }
    };
    if (p.i === 1) {
      cell("worker", "FDW name", 30, 82, 300);
      cell("nationality", "Nationality", 342, 82, 240);
      cell("passport", "Passport no.", 30, 117, 161);
      cell("wp", "Work permit no.", 201, 117, 144);
      cell("Arrival date", "Arrival in Singapore", 355, 117, 106);
      cell("Handover date", "Expected handover", 471, 117, 111);
      cell("employer", "Employer's name", 30, 152, 230);
      cell("address", "Employer's address", 270, 152, 312);
      cell("Orientation date", "Date of orientation", 30, 187, 162);
      cell("personnel", "Conducted by", 202, 187, 380);
      group("A    /    General areas", 228, 1, 5, 27);
      group("B    /    Personal conduct (dos and don'ts)", 395, 6, 17, 28);
    } else {
      group("C    /    Housekeeping tasks", 85, 18, 22, 26);
      group("D    /    Miscellaneous items", 246, 23, 27, 26);
      text(
        "Preferably, the orientation of FDW is to be conducted in the presence of the employer and one of his/her",
        30,
        410,
        10,
      );
      text(
        "adult family members. If the employer is present, then the checklist should be used together with the",
        30,
        424,
        10,
      );
      text(
        "Ministry of Manpower's FDW Orientation Checklist for Employer.",
        30,
        438,
        10,
        navy,
        true,
      );
      bar("Acknowledgements", 464);
      [
        ["worker", "passport", "FDW", "Passport no."],
        ["employer", "id", "Employer", "NRIC / PP no."],
        ["personnel", "Designation", "EA staff", "Designation"],
      ].forEach(([name, id, role, label], i) => {
        const y = 496 + i * 86;
        cell(name, role + " name", 30, y, 225);
        cell(id, label, 30, y + 32, 225);
        sign("Signature of " + role, 277, y + 42, 178);
        sign("Date", 475, y + 42, 107);
      });
    }
  } else {
    text("118 ALJUNIED AVE 2 #03-104 SINGAPORE 380118", 30, 80, 9, muted);
    text("Phone  +65-8073 0757     Office  6990 4625", 364, 80, 9, muted);
    bar("TRANSFER FEE when QUIT within 6 months from joining date", 111);
    text("01", 30, 162, 14, teal, true);
    text("I,", 68, 163, 11.5);
    input("worker", 82, 160, 253, 20);
    text("WP NO.", 345, 163, 11.5);
    input("wp", 397, 160, 168, 20);
    text(
      "fully understand that when I quit my job within 6 months from joining of",
      68,
      200,
      11.5,
    );
    input("employer", 68, 228, 344, 20);
    text("'s house at", 419, 231, 11.5);
    input("address", 68, 260, 497, 20);
    const paragraph = (n: string, y: number, lines: string[]) => {
      text(n, 30, y, 14, teal, true);
      lines.forEach((s, i) => text(s, 68, y + i * 17, 11.5));
    };
    paragraph("02", 310, [
      "Agency can charge you another 2 months extra for a new employer for a new 2 years",
      "contract on top of your balance loan for a new two year work permit contract.",
    ]);
    paragraph("03", 369, [
      "No refund of placement if I quit my job. And any outstanding loan must settle if",
      "you want to go home.",
    ]);
    bar("Signatures", 442);
    cell("worker", "FDW name", 30, 478, 245);
    cell("wp", "Work permit no.", 30, 516, 149);
    cell("date", "Date", 189, 516, 86);
    sign("FDW signature", 310, 526, 255);
    rule(567);
    sign("Witness name", 30, 630, 160);
    sign("Witness signature", 211, 630, 230);
    sign("Date", 460, 630, 105);
    rule(672);
    cell("personnel", "EA personnel name", 30, 716, 199);
    sign("EA personnel signature", 249, 743, 192);
    sign("Date", 460, 743, 105);
  }
  return { shapes, texts, fields, logoX: right - 112 };
}

export function drawReview(
  page: PDFPage,
  layout: ReturnType<typeof reviewLayout>,
  font: PDFFont,
  bold: PDFFont,
  mark: PDFImage,
  color: typeof rgb,
) {
  const h = page.getHeight();
  const ink = (s: string) =>
    color(
      parseInt(s.slice(1, 3), 16) / 255,
      parseInt(s.slice(3, 5), 16) / 255,
      parseInt(s.slice(5), 16) / 255,
    );
  for (const r of layout.shapes)
    page.drawRectangle({
      x: r.x,
      y: h - r.y - r.h,
      width: r.w,
      height: r.h,
      color: ink(r.color),
    });
  for (const t of layout.texts)
    page.drawText(t.value, {
      x: t.x,
      y: h - t.y - t.size,
      font: t.bold ? bold : font,
      size: t.size,
      color: ink(t.color),
    });
  page.drawImage(mark, { x: layout.logoX, y: h - 60, width: 112, height: 46 });
}
