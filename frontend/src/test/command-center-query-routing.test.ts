import { describe, expect, it } from "vitest";
import {
  COMMAND_CENTER_CAPABILITIES_REPLY,
  isCommandCenterCapabilitiesQuestion,
} from "../../../shared/commandCenterCapabilities";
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

  it("loads agency context for a named profile question without a maid keyword", () => {
    expect(requiresAgencyDataContext("Tell me about Nima Gurung")).toBe(true);
  });

  it("loads agency context for page-specific finance, permit, and calendar questions", () => {
    expect(requiresAgencyDataContext("Which invoices are overdue?")).toBe(true);
    expect(requiresAgencyDataContext("Show me agency finance")).toBe(true);
    expect(requiresAgencyDataContext("What is the status of work permit applications?")).toBe(true);
    expect(requiresAgencyDataContext("What interviews are on the calendar?")).toBe(true);
  });

  it("keeps ordinary greetings on the lightweight chat path", () => {
    expect(requiresAgencyDataContext("Hi there")).toBe(false);
    expect(requiresApprovedKnowledgeSearch("Hi there")).toBe(false);
  });

  it("answers direct capability questions with a broad, bounded feature overview", () => {
    expect(isCommandCenterCapabilitiesQuestion("what can you do?")).toBe(true);
    expect(isCommandCenterCapabilitiesQuestion("Hello, what can the AI do for me?")).toBe(true);
    expect(isCommandCenterCapabilitiesQuestion("What can you do to this maid profile?")).toBe(false);
    expect(COMMAND_CENTER_CAPABILITIES_REPLY).toContain("maid profiles");
    expect(COMMAND_CENTER_CAPABILITIES_REPLY).toContain("Supported updates");
    expect(COMMAND_CENTER_CAPABILITIES_REPLY).toContain("WhatsApp or Telegram");
    expect(COMMAND_CENTER_CAPABILITIES_REPLY).toContain("I can’t access every website feature");
  });
});
