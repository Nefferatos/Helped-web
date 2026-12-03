import { describe, expect, it } from "vitest";
import { isMaidReferenceCodeConflict } from "../../../functions/api/maidErrors";

describe("maid API error classification", () => {
  it("recognizes duplicate-reference errors wrapped by the Supabase RPC client", () => {
    expect(
      isMaidReferenceCodeConflict(
        new Error("Supabase RPC failed for create_app_maid (409): REFERENCE_CODE_EXISTS"),
      ),
    ).toBe(true);
    expect(
      isMaidReferenceCodeConflict(
        new Error("Supabase maid write failed (409): helped_maids_reference_code_idx"),
      ),
    ).toBe(true);
  });

  it("does not classify unrelated database errors as duplicate references", () => {
    expect(isMaidReferenceCodeConflict(new Error("Supabase read failed (503)"))).toBe(false);
  });
});
