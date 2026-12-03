export const isMaidReferenceCodeConflict = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /REFERENCE_CODE_EXISTS|helped_maids_reference_code_idx/i.test(message);
};
