import { describe, expect, it } from "vitest";
import { hasCompactJwtSegments } from "../../../shared/authToken";

describe("hasCompactJwtSegments", () => {
  it("accepts three non-empty JWT segments", () => {
    expect(hasCompactJwtSegments("header.payload.signature")).toBe(true);
  });

  it("rejects tokens with missing, extra, or empty segments", () => {
    expect(hasCompactJwtSegments("opaque-session-token")).toBe(false);
    expect(hasCompactJwtSegments("header.payload")).toBe(false);
    expect(hasCompactJwtSegments("header.payload.signature.extra")).toBe(false);
    expect(hasCompactJwtSegments("header..signature")).toBe(false);
  });
});
