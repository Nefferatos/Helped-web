import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { InPersonSigningWorkflow } from "@/components/InPersonSigningWorkflow";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/lib/agencyAdminAuth", () => ({ getAgencyAdminAuthHeaders: () => ({}) }));
vi.mock("@/lib/employerPdf", () => ({ openEmployerDocument: vi.fn() }));

describe("InPersonSigningWorkflow", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("opens a visible dialog and only loads signing data when opened", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ templates: [], sessions: [] }) });
    vi.stubGlobal("fetch", fetchMock);
    const onClose = vi.fn();
    const onStatusesChange = vi.fn();
    const props = {
      contractRefCode: "TEST-001",
      documents: [{ name: "Contract.pdf", url: "private/test.pdf", category: "Contract" }],
      selectedDocuments: [{ name: "Contract.pdf", url: "private/test.pdf", category: "Contract" }],
      signerNames: { EMPLOYER: "Test Employer", HELPER: "Test Helper", AGENCY: "Test Representative" },
      isOpen: false,
      onClose,
      onStatusesChange,
    };

    const view = render(<MemoryRouter><InPersonSigningWorkflow {...props} /></MemoryRouter>);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    view.rerender(<MemoryRouter><InPersonSigningWorkflow {...props} isOpen /></MemoryRouter>);
    expect(screen.getByRole("dialog", { name: "In-person e-sign" })).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(screen.getByText("1 selected")).toBeInTheDocument();
    expect(screen.getByText(/need an approved mapping/i)).toBeInTheDocument();
  });
});
