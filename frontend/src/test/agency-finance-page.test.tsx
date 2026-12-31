import { MemoryRouter } from "react-router-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AgencyFinancePage from "@/pages/AgencyFinancePage";

vi.mock("@/lib/agencyAdminAuth", () => ({ getAgencyAdminAuthHeaders: () => ({ Authorization: "Bearer test-token" }) }));

const reply = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { "Content-Type": "application/json" } });

describe("AgencyFinancePage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses existing placement data and submits a quotation through the authenticated API", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/placements")) return reply({ placements: [{ contractRefCode: "T-100", employerName: "Test Employer", employerEmail: "test@example.invalid", employerPhone: "+6590000000", maidName: "Test Helper", maidReferenceCode: "M-100" }], agencyProfile: { name: "Test Agency", licenseNo: "", address: "", phone: "", email: "" } });
      if (url.endsWith("/quotations") && init?.method === "POST") return reply({ quotation: { id: "q1" } }, 201);
      if (url.endsWith("/quotations")) return reply({ quotations: [] });
      if (url.endsWith("/invoices")) return reply({ invoices: [] });
      if (url.endsWith("/receipts")) return reply({ receipts: [] });
      if (url.endsWith("/fee-categories")) return reply({ categories: [] });
      return reply({ error: "Unexpected request" }, 404);
    });
    if (!AbortSignal.timeout) vi.stubGlobal("AbortSignal", { timeout: () => new AbortController().signal });
    vi.stubGlobal("fetch", fetchMock);

    window.history.replaceState({}, "", "/?tab=quotations&new=1");
    render(<MemoryRouter><AgencyFinancePage /></MemoryRouter>);
    window.history.replaceState({}, "", "/");
    await screen.findByRole("option", { name: /T-100.*Test Employer/ });
    fireEvent.change(screen.getByLabelText("Employer placement"), { target: { value: "T-100" } });
    fireEvent.change(screen.getByPlaceholderText("Line description"), { target: { value: "Agency service fee" } });
    fireEvent.change(screen.getByLabelText("Unit price (SGD)"), { target: { value: "1400.00" } });
    fireEvent.click(screen.getByRole("button", { name: "Add line" }));
    fireEvent.click(screen.getByRole("button", { name: "Create quotation" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/api/agency-finance/quotations"), expect.objectContaining({ method: "POST", headers: expect.objectContaining({ Authorization: "Bearer test-token" }) })));
    const createCall = fetchMock.mock.calls.find(([url, init]) => String(url).endsWith("/api/agency-finance/quotations") && init?.method === "POST");
    expect(JSON.parse(String(createCall?.[1]?.body))).toMatchObject({ contractRefCode: "T-100", lines: [{ description: "Agency service fee", unitPriceCents: 140000 }] });
  });
});
