import { describe, expect, it } from "vitest";
import { validateContractPdfSelection } from "../lib/contractPdfImport";

const pdfFiles = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    type: "application/pdf",
    name: `contract-${index + 1}.pdf`,
  }));

describe("contract PDF import", () => {
  it("allows more than 25 PDFs in one import", () => {
    expect(validateContractPdfSelection(pdfFiles(26))).toBeNull();
  });

  it("rejects non-PDF files with a user-friendly message", () => {
    expect(
      validateContractPdfSelection(
        [{ type: "image/png", name: "contract.png" }],
      ),
    ).toBe("Please choose PDF files only. Other file types aren't supported.");
  });
});
