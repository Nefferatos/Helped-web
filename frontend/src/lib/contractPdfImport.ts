export const validateContractPdfSelection = (
  files: ReadonlyArray<Pick<File, "type" | "name">>,
): string | null => {
  if (files.length === 0) return "Choose at least one contract PDF to continue.";
  if (files.some((file) => file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf"))) {
    return "Please choose PDF files only. Other file types aren't supported.";
  }
  return null;
};
