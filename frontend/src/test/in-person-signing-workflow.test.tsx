import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { InPersonSigningWorkflow } from "@/components/InPersonSigningWorkflow";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/lib/agencyAdminAuth", () => ({ getAgencyAdminAuthHeaders: () => ({}) }));
vi.mock("@/lib/employerPdf", () => ({ openEmployerDocument: vi.fn() }));

describe("InPersonSigningWorkflow", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("opens a visible dialog and only loads signing data when opened", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ templates: [], sessions: [] }) });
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

    const view = render(
      <MemoryRouter>
        <InPersonSigningWorkflow {...props} />
      </MemoryRouter>,
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    view.rerender(
      <MemoryRouter>
        <InPersonSigningWorkflow {...props} isOpen />
      </MemoryRouter>,
    );
    expect(screen.getByRole("dialog", { name: "In-person e-sign" })).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("1 selected")).toBeInTheDocument();
    expect(screen.getByText(/need an approved mapping/i)).toBeInTheDocument();
  });

  it("keeps a new PDF in the queue when another one has already started", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const docs = ["existing", "fresh"].map((id) => ({ name: id + ".pdf", url: id, category: "Contract" }));
    const templates = docs.map(({ url }) => ({
      id: url,
      source_storage_ref: url,
      required_signer_roles: ["EMPLOYER", "HELPER"],
      fields: [],
    }));
    const sessions = [
      { id: "prior", source_storage_ref: "existing", template_id: "existing", status: "IN_PROGRESS" },
    ];
    const created: string[] = [];
    vi.stubGlobal("fetch", async (_path: string, init: RequestInit) => {
      if (init.method === "POST") created.push(JSON.parse(String(init.body)).documentStorageRef);
      return {
        ok: true,
        json: async () => ({
          templates,
          sessions,
          signatures: [{ signer_role: "EMPLOYER" }],
          session: { id: "next", status: "IN_PROGRESS" },
        }),
        blob: async () => new Blob(),
      };
    });
    render(
      <MemoryRouter>
        <InPersonSigningWorkflow
          contractRefCode="TEST"
          documents={docs}
          selectedDocuments={docs}
          signerNames={{ EMPLOYER: "A", HELPER: "B", AGENCY: "C" }}
          isOpen
          onClose={vi.fn()}
          onStatusesChange={vi.fn()}
        />
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByText("Continue to signing"));
    await waitFor(() => expect(created).toEqual(["fresh"]));
    expect(await screen.findByText(/Document 1 of 2/i)).toBeInTheDocument();
  });
});
