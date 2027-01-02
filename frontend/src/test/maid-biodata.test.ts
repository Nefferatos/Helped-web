import { describe, expect, it } from "vitest";
import { mergeSectionERemarks, normalizeSectionERemarks } from "@/lib/maidBiodata";

describe("Section E biodata remarks", () => {
  it("accepts common extraction keys and preserves the full remarks text", () => {
    const remarks = "First paragraph.\n\nSecond paragraph.";

    expect(normalizeSectionERemarks({ sectionERemarks: remarks })).toBe(remarks);
    expect(normalizeSectionERemarks({ other_remarks_e: remarks })).toBe(remarks);
    expect(normalizeSectionERemarks({ otherRemarks: remarks })).toBe(remarks);
  });

  it("combines interview notes without duplicating text already in Section E remarks", () => {
    const fullRemarks = "First paragraph.\n\nAvailable for interview by video call.";

    expect(mergeSectionERemarks(fullRemarks, "Available for interview by video call.")).toBe(fullRemarks);
    expect(mergeSectionERemarks("First paragraph.", "Second paragraph.")).toBe("First paragraph.\nSecond paragraph.");
  });
});
