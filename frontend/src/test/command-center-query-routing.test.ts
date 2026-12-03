import { describe, expect, it } from "vitest";
import {
  requiresAgencyDataContext,
  requiresAutomationDiagnostics,
  requiresApprovedKnowledgeSearch,
} from "../../../shared/commandCenterQueryRouting";

describe("Command Center query routing", () => {
  it("uses agency context and approved knowledge for RAG questions", () => {
    const question = "Do you have the RAG?";
    expect(requiresAgencyDataContext(question)).toBe(true);
    expect(requiresApprovedKnowledgeSearch(question)).toBe(true);
  });

  it("loads agency context for website automation diagnostics", () => {
    const question = "What website automation is connected, and did anything fail?";
    expect(requiresAgencyDataContext(question)).toBe(true);
    expect(requiresAutomationDiagnostics(question)).toBe(true);
  });

  it("keeps ordinary greetings on the lightweight chat path", () => {
    expect(requiresAgencyDataContext("Hi there")).toBe(false);
    expect(requiresApprovedKnowledgeSearch("Hi there")).toBe(false);
  });
});
