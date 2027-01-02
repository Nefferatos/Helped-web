export function normalizeSectionERemarks(source: Record<string, unknown>): string | null {
  const candidates = [
    source.otherRemarks,
    source.otherRemarksE,
    source.other_remarks_e,
    source.sectionERemarks,
    source.section_e_remarks,
    source.other_remarks,
  ];
  const remarks = candidates.find((value) => typeof value === "string" && value.trim());
  return typeof remarks === "string" ? remarks.trim() : null;
}

export function mergeSectionERemarks(otherRemarks: unknown, availabilityRemark: unknown): string | null {
  const remarks = [otherRemarks, availabilityRemark]
    .map((value) => typeof value === "string" ? value.trim() : "")
    .filter(Boolean);
  if (remarks.length < 2) return remarks[0] || null;
  if (remarks[0].includes(remarks[1])) return remarks[0];
  if (remarks[1].includes(remarks[0])) return remarks[1];
  return remarks.join("\n");
}
