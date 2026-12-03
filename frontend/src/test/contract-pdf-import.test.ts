import { describe, expect, it } from "vitest";
import {
  MAX_CONTRACT_PDF_IMPORTS,
  validateContractPdfSelection,
} from "../lib/contractPdfImport";
import { getUserFacingError } from "../lib/userFacingErrors";

const pdfFiles = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    type: "application/pdf",
    name: `contract-${index + 1}.pdf`,
  }));

describe("contract PDF import limit", () => {
  it("allows exactly 10 PDFs in one import", () => {
    expect(MAX_CONTRACT_PDF_IMPORTS).toBe(10);
    expect(
      validateContractPdfSelection(pdfFiles(10), MAX_CONTRACT_PDF_IMPORTS),
    ).toBeNull();
  });

  it("rejects an 11-PDF selection", () => {
    const message = validateContractPdfSelection(
      pdfFiles(11),
      MAX_CONTRACT_PDF_IMPORTS,
    );

    expect(
      message,
    ).toBe("This import allows up to 10 PDFs. You can add 10 more PDFs; choose 10 or fewer.");
    expect(getUserFacingError(message).title).toBe("10-PDF import limit");
    expect(getUserFacingError(message).description).toBe(message);
  });

  it("shows clear guidance when a selection exceeds the remaining limit", () => {
    expect(
      validateContractPdfSelection(pdfFiles(2), 1),
    ).toBe("This import allows up to 10 PDFs. You can add 1 more PDF; choose 1 or fewer.");
  });

  it("rejects non-PDF files with a user-friendly message", () => {
    expect(
      validateContractPdfSelection(
        [{ type: "image/png", name: "contract.png" }],
        MAX_CONTRACT_PDF_IMPORTS,
      ),
    ).toBe("Please choose PDF files only. Other file types aren't supported.");
  });
});
