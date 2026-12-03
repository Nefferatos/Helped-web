import { describe, expect, it } from "vitest";
import { isKnowledgeAvailableToAudience } from "../../../shared/knowledgeAudience";

describe("isKnowledgeAvailableToAudience", () => {
  it("fails closed when the document has no audience approval", () => {
    expect(isKnowledgeAvailableToAudience({}, "employer")).toBe(false);
    expect(isKnowledgeAvailableToAudience({ audiences: ["applicant"] }, "employer")).toBe(false);
  });

  it("allows only explicitly approved audiences", () => {
    const metadata = { audiences: ["employer", "applicant"] };
    expect(isKnowledgeAvailableToAudience(metadata, "employer")).toBe(true);
    expect(isKnowledgeAvailableToAudience(metadata, "applicant")).toBe(true);
  });

  it("rejects malformed metadata", () => {
    expect(isKnowledgeAvailableToAudience(null, "applicant")).toBe(false);
    expect(isKnowledgeAvailableToAudience({ audiences: "applicant" }, "applicant")).toBe(false);
  });
});
