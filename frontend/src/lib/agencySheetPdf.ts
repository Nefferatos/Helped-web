import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { sheets } from "./agencySheets";
import type { Pack } from "./contractPack";
import type { Values } from "./fdwReview";

export async function agencySheetPdf(id: number, pack?: Pack) {
  const sheet = sheets[id],
    doc = await PDFDocument.create(),
    form = doc.getForm();
  const font = await doc.embedFont(StandardFonts.Helvetica),
    bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.06, 0.17, 0.29),
    teal = rgb(0.02, 0.41, 0.42),
    muted = rgb(0.27, 0.36, 0.44),
    pale = rgb(0.94, 0.97, 0.98),
    white = rgb(1, 1, 1);
  const v: Values = pack
    ? {
        ...pack.values,
        agency: pack.agency,
        licence: pack.licence,
        ref: pack.bindings.CASE_NUMBER,
        worker: pack.bindings.HELPER_NAME,
        employer: pack.bindings.EMPLOYER_NAME,
        id: pack.bindings.EMPLOYER_ID,
        address: pack.bindings.EMPLOYER_ADDRESS,
        contractDate: pack.contractDate,
        expiry: pack.data.maid.passportExpiryDate,
        email: pack.bindings.EMPLOYER_EMAIL,
        ...pack.sheetInfo,
      }
    : {};
  const pages = id === 19 ? 2 : 1;
  for (let pageNo = 1; pageNo <= pages; pageNo++) {
    const page = doc.addPage([595, 842]);
    function rect(x: number, y: number, w: number, h: number, color = ink) {
      page.drawRectangle({ x, y: 842 - y - h, width: w, height: h, color });
    }
    function label(
      title: string,
      x: number,
      y: number,
      size = 9,
      color = ink,
      strong = false,
    ) {
      page.drawText(title, {
        x,
        y: 842 - y - size,
        size,
        font: strong ? bold : font,
        color,
      });
    }
    function input(key: string, x: number, y: number, w: number, h = 20) {
      const value = String(v[key] ?? "").trim();
      const f = form.getFieldMaybe(key)
        ? form.getTextField(key)
        : form.createTextField(key);
      const size = Math.min(
        10,
        (w - 7) / Math.max(1, font.widthOfTextAtSize(value, 1)),
      );
      if (size < 6)
        throw Error(
          "Please review the length of " +
            key +
            " before generating this form.",
        );
      f.addToPage(page, {
        x,
        y: 842 - y - h,
        width: w,
        height: h,
        font,
        backgroundColor: pale,
        textColor: ink,
        borderWidth: 0,
      });
      f.setFontSize(size);
      if (value) f.setText(value);
    }
    let y = 85;
    function section(title: string) {
      rect(32, y, 531, 20, teal);
      label(title, 40, y + 4, 10, white, true);
      y += 26;
    }
    function row(...items: [string, string][]) {
      const w = 539 / items.length;
      items.forEach(([key, title], i) => {
        const x = items[0][0] === "agency" ? [32, 335, 440][i] : 32 + w * i;
        const width = items[0][0] === "agency" ? [295, 97, 123][i] : w - 8;
        label(title, x, y, 8, muted, true);
        input(key, x, y + 11, width);
      });
      y += 39;
    }
    rect(0, 0, 595, 69);
    rect(0, 69, 595, 4, teal);
    label(
      sheet.details
        ? "AGENCY   /   INTERNAL WORKSHEET"
        : "AGENCY   /   REVIEW COPY",
      32,
      12,
      9,
      white,
      true,
    );
    label(sheet.title, 32, 30, 18, white, true);
    label("PAGE   " + pageNo + " / " + pages, 492, 14, 9, white);

    row(
      ["agency", "Agency"],
      ["licence", "Licence"],
      ["ref", "Case reference"],
    );
    row(
      ["employer", [31, 33].includes(id) ? "Hiring employer" : "Employer"],
      ["worker", id === 17 ? "Replacement worker" : "Worker"],
    );
    if (id === 19) {
      row(
        ["salary", "Monthly salary (SGD)"],
        ["placement", "Placement fee (SGD)"],
      );
      section("Salary and repayments   /   SGD");
      const cols = [
        "Pay period",
        "Salary due",
        "Repayment",
        "Allowance",
        "Net paid",
        "Payment date",
      ];
      cols.forEach((name, i) => label(name, 32 + i * 90, y, 9, ink, true));
      y += 16;
      for (let j = 1; j <= 12; j++) {
        const index = (pageNo - 1) * 12 + j;
        cols.forEach((name, i) =>
          input(name + " " + index, 32 + i * 90, y, 81, 24),
        );
        y += 31;
      }
      label(
        "Enter actual amounts for each period. Check partial months, deductions and payment records.",
        32,
        y + 4,
        9,
        muted,
      );
    } else if (id === 18) {
      row(["address", "Employer address"]);
      row(
        ["invoice", "Invoice reference"],
        ["Receipt number", "Receipt number"],
        ["Payment date", "Payment date"],
      );
      section("Payment breakdown   /   SGD");
      ["Description", "Charge", "Paid", "Balance"].forEach((s, i) =>
        label(s, [32, 275, 374, 473][i], y, 9, ink, true),
      );
      y += 16;
      for (const [key, title] of fees) {
        label(title, 32, y + 4, 10);
        input(key, 275, y, 90);
        input("Paid " + key, 374, y, 90);
        input("Balance " + key, 473, y, 90);
        y += 28;
      }
      row(
        ["Total charges", "Total charges"],
        ["Total paid", "Total paid"],
        ["Total balance", "Total balance"],
      );
      row(
        ["Method", "Payment method"],
        ["Transaction", "Transaction reference"],
      );
      label(
        "Check all totals against the payment record. This draft does not confirm receipt of funds.",
        32,
        y,
        9,
        teal,
        true,
      );
    } else {
      row(
        ["id", "Hiring employer ID"],
        ["phone", "Contact number"],
        ["contractDate", "Contract date"],
      );
      row(
        ["passport", "Worker passport"],
        ["nationality", "Nationality"],
        ["salary", "Monthly salary (SGD)"],
      );
      if (sheet.details) {
        row(["address", "Hiring employer address"]);
        row(
          ["dob", "Worker birth date"],
          ["fin", "FIN"],
          ["wp", "Work permit"],
          ["expiry", "Passport expiry"],
        );
        row(
          ["email", "Employer email"],
          ["personnel", "Agency representative"],
        );
        section("Preparation details");
        for (let i = 0; i < sheet.details.length; i += 2) {
          const a = sheet.details[i],
            b = sheet.details[i + 1];
          row([a, a], [b, b]);
        }
        row(["Notes", "Follow-up notes"]);
        label(
          "Complete the current original separately. This worksheet cannot be submitted or signed in its place.",
          32,
          y,
          9,
          teal,
          true,
        );
      } else {
        if (id === 17)
          row(
            ["previousName", "Worker being replaced"],
            ["previousPassport", "Previous worker passport"],
          );
        section("Service and administrative charges   /   SGD");
        for (let j = 0; j < fees.length - 1; j += 2) {
          const [a, b] = fees.slice(j, j + 2);
          row(a, b);
        }
        row(
          ["Extra service", "Other service"],
          ["Extra cost", "Other charge"],
          ["Package total", "Agreed package fee"],
        );
        row(
          ["Bond premium", "Bond premium"],
          ["Indemnity", "Indemnity"],
          ["Home service", "Home service"],
        );
        row(
          ["Counselling", "Counselling"],
          ["Entry test", "Entry test"],
          ["Safety course", "Safety course"],
        );
        if (id === 16)
          row(
            ["Period", "Replacement period"],
            ["Limit", "Replacement limit"],
            ["Cost", "Replacement charge"],
          );
        section("Payment and placement   /   SGD");
        row(
          ["Deposit", "Deposit"],
          ["Balance", "Balance"],
          ["placement", "Placement fee"],
        );
        row(
          ["Terms", "Agreed payment schedule"],
          ["Repayment", "Placement repayment terms"],
        );
        label(
          "Check fees, payment terms and any replacement conditions against the signed agreement.",
          32,
          y,
          9,
          muted,
        );
      }
    }
    const check = form.createCheckBox("Information checked " + pageNo);
    check.addToPage(page, {
      x: 32,
      y: 119,
      width: 12,
      height: 12,
      borderWidth: 1,
      borderColor: teal,
    });
    label("Information checked against source records", 51, 711, 9, ink, true);
    if (!sheet.details) {
      rect(32, 773, 240, 1, muted);
      rect(323, 773, 240, 1, muted);
      label("Employer / date", 32, 778, 8, muted);
      label(
        id === 19 ? "Worker / date" : "Agency representative / date",
        323,
        778,
        8,
        muted,
      );
    }
    rect(32, 804, 531, 1, teal);
    label(
      sheet.details
        ? "INTERNAL ONLY     /     Use the approved original for submission."
        : "DRAFT     /     For review only. Confirm figures and terms before use.",
      32,
      812,
      8,
      muted,
      true,
    );
  }
  form.updateFieldAppearances(font);
  return new Blob([new Uint8Array(await doc.save())], {
    type: "application/pdf",
  });
}
const fees: [string, string][] = [
  ["fee", "Service fee"],
  ["Price line 2", "Documentation"],
  ["Price line 3", "Medical examination"],
  ["Price line 7", "Transport"],
  ["Price line 8", "Settling-in programme"],
  ["Price line 9", "Insurance"],
  ["placement", "Placement fee"],
];
