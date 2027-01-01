import {
  documents,
  milestones,
  receipts,
  information,
  handoverHeading,
} from "./handoverTemplate";
import type { Values } from "./fdwReview";
import { reviewEdition } from "./contractPermit";

// Native Word text for staff review only. The PDF remains the layout reference.
export async function handoverWord(values: Values) {
  const { default: Zip } = await import("jszip");
  const zip = new Zip();
  const mime =
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  zip.file(
    "[Content_Types].xml",
    xml +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/>
    <Override PartName="/word/document.xml" ContentType="${mime}.main+xml"/></Types>`,
  );
  zip.file(
    "_rels/.rels",
    xml +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
    <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
  );
  const value = (k: string) => String(values[k] || "____________");
  const para = (text: string, heading = false) => {
    const safe = text
      .replace(/\p{Cc}/gu, " ")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
    return `<w:p><w:pPr><w:spacing w:before="40" w:after="90"/>${heading ? '<w:shd w:fill="EDF7F7"/>' : ""}</w:pPr><w:r><w:rPr>${heading ? '<w:b/><w:color w:val="155862"/>' : ""}
      <w:sz w:val="${heading ? 22 : 19}"/></w:rPr><w:t xml:space="preserve">${safe}</w:t></w:r></w:p>`;
  };
  const cell = (content: string, width: number) =>
    `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/><w:vAlign w:val="top"/></w:tcPr>${content}</w:tc>`;
  const columns = (
    left: string,
    right: string,
  ) => `<w:tbl><w:tblPr><w:tblW w:w="10060" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:right w:w="150" w:type="dxa"/></w:tblCellMar></w:tblPr>
    <w:tblGrid><w:gridCol w:w="5260"/><w:gridCol w:w="4800"/></w:tblGrid><w:tr>${cell(left, 5260)}${cell(right, 4800)}</w:tr></w:tbl>`;
  const body = [
    para(
      String(values.agency || "Employment agency") +
        "     /     " +
        reviewEdition +
        " Review Edition",
      true,
    ),
    '<w:p><w:pPr><w:shd w:fill="102B42"/></w:pPr><w:r><w:rPr><w:b/><w:color w:val="FFFFFF"/><w:sz w:val="36"/></w:rPr><w:t>  Handover Form</w:t></w:r></w:p>',
    para(handoverHeading),
    columns(
      para("01    Information", true) +
        information
          .map(([label, key]) => para(label + "    " + value(key)))
          .join(""),
      para("02    Facilitation  /  Date", true) +
        milestones
          .map((text, i) => para(text + "    " + value("Milestone " + (i + 1))))
          .join(""),
    ),
    columns(
      para(
        "03    Documents required for the purpose of Application of Work Permit (Confidential)",
        true,
      ) +
        documents
          .map(
            (text, i) =>
              (i === 4 ? para("For Foreign Employer", true) : "") +
              para(
                (values["Document " + (i + 1)] ? "[X]   " : "[  ]   ") + text,
              ),
          )
          .join(""),
      para("04    Handing over of FDW and Documents to Employer", true) +
        para("Description     /     Date or signature") +
        receipts
          .map((text, i) => para(text + "     " + value("Receipt " + (i + 1))))
          .join(""),
    ),
    para("05    Confirmation", true),
    para(
      `I, ${value("employer")}, NRIC/Passport No. ${value("id")} hereby confirm that ${value("worker")} (Name of FDW), Passport No. ${value("passport")} is the FDW selected by me and I take custody and responsibility of the FDW with effect from ${value("Placement date")}.`,
    ),
    para("Signature & Name of Employer    ______________________________"),
    para("UNSIGNED   /   FOR REVIEW ONLY", true),
  ].join("");
  zip.file(
    "word/document.xml",
    xml +
      `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}
    <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="760" w:bottom="760" w:left="920" w:right="920"/></w:sectPr></w:body></w:document>`,
  );
  return zip.generateAsync({
    type: "blob",
    mimeType: mime,
    compression: "DEFLATE",
  });
}
