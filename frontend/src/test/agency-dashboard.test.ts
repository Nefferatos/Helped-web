import { describe, expect, it } from "vitest";
import {
  AGENCY_DASHBOARD_PAGES,
  buildAgencyDashboardGuide,
  getAgencyDashboardPage,
  resolveAgencyDashboardNavigationRequest,
  resolveAgencyDashboardPath,
} from "../../../shared/agencyDashboard";

describe("agency dashboard catalog", () => {
  it("covers the authenticated agency route pages", () => {
    const catalogPaths = new Set(AGENCY_DASHBOARD_PAGES.map((page) => page.path));
    for (const path of [
      "/dashboard",
      "/agency-profile",
      "/agency-profile/edit",
      "/settings",
      "/add-maid",
      "/edit-maids",
      "/maid/:referenceCode",
      "/maid/:referenceCode/full",
      "/maid/:referenceCode/edit",
      "/maid/:referenceCode/edit-popup",
      "/change-password",
      "/enquiry",
      "/requests",
      "/requests/:recordId",
      "/telegram-broadcast",
      "/whatsapp-broadcast",
      "/referral-leads",
      "/referral-chats",
      "/ai-agents",
      "/ai-command-center",
      "/ai-marketing",
      "/a1",
      "/recruitment",
      "/recruitment/applicant/:recordId",
      "/operations",
      "/maid-interviews",
      "/calendar",
      "/operations/placements/:recordId",
      "/operations-center",
      "/contractor-tasks",
      "/reports",
      "/chat-support",
      "/employment-contracts",
      "/price-plans",
      "/work-permit-applications",
      "/finance",
      "/finance/settings",
      "/employment-contracts/new",
      "/employment-contracts/:referenceCode/esign",
      "/employment-contracts/:referenceCode",
      "/employment-contracts/:referenceCode/edit",
      "/employment-contracts/:referenceCode/handover-2027",
      "/tiktok",
    ]) {
      expect(catalogPaths.has(path), `Missing page guide for ${path}`).toBe(true);
    }
  });

  it("documents the agency portal routes that were missing from the AI guide", () => {
    const destinations = new Set(AGENCY_DASHBOARD_PAGES.map((page) => page.destination));
    for (const destination of [
      "calendar",
      "referral_chats",
      "a1_referral_agent",
      "price_plans",
      "work_permits",
      "finance",
      "invoice_settings",
      "contract_esign",
      "contract_handover",
    ]) {
      expect(destinations.has(destination)).toBe(true);
    }

    expect(getAgencyDashboardPage("ai_hr_interviewer")).toBeUndefined();
    expect(buildAgencyDashboardGuide()).toContain("Work permit applications");
    expect(buildAgencyDashboardGuide()).toContain("Finance and invoices");
  });

  it.each([
    ["Open the calendar", "calendar"],
    ["Open referral chats", "referral_chats"],
    ["Open A1 referral agent", "a1_referral_agent"],
    ["Open price plans", "price_plans"],
    ["Open work permit applications", "work_permits"],
    ["Open invoice settings", "invoice_settings"],
    ["Open finance settings", "invoice_settings"],
  ])("navigates to %s", (message, destination) => {
    expect(resolveAgencyDashboardNavigationRequest(message)?.destination).toBe(destination);
  });

  it("requires a real contract reference for protected handover navigation", () => {
    expect(resolveAgencyDashboardPath("contract_handover")).toBeNull();
    expect(resolveAgencyDashboardPath("contract_handover", { referenceCode: "EMP-123" }))
      .toBe("/employment-contracts/EMP-123/handover-2027");
  });
});
