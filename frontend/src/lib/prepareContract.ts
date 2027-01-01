import { getAgencyAdminAuthHeaders } from "./agencyAdminAuth";
import { buildContractData, type ContractSource } from "./contractPack";
import { applyAgreementAmounts } from "./agreementAmounts";
import { scanAgreement } from "./scanAgreement";
async function get(path: string, signal: AbortSignal) {
  const res = await fetch("/api/" + path, {
    headers: getAgencyAdminAuthHeaders(),
    cache: "no-store",
    signal,
  });
  if (!res.ok)
    throw Error(
      "Could not load " +
        path.split("/")[0] +
        ". Check your login and try again.",
    );
  return res.json();
}

export async function prepareContract(
  source: ContractSource,
  signal: AbortSignal,
  unsignedPreview = false,
) {
  const id = source.agency.wpApplicationId;
  const [company, billing, wp] = await Promise.all([
    get("company", signal),
    get("agency-finance/invoices", signal).catch(() => null),
    id
      ? get(
          "work-permit-applications/" + encodeURIComponent(String(id)),
          signal,
        )
      : null,
  ]);
  if (id && !wp?.application?.application_data)
    throw Error("Unable to verify the linked application.");
  const next = buildContractData(
    source,
    company.companyProfile ?? {},
    billing?.invoices ?? [],
    wp?.application?.application_data,
    unsignedPreview,
  );
  if (!billing)
    next.warnings.unshift(
      "Invoice lookup unavailable. Check all amounts manually.",
    );
  if (!unsignedPreview || next.data.employer.fullName) try {
    const fees = await scanAgreement(
      source.documents ?? [],
      next.data.applicationReference,
      next.data.employer.fullName,
      AbortSignal.any([signal, AbortSignal.timeout(20000)]),
    );
    if (fees) applyAgreementAmounts(next, fees);
  } catch {
    signal.throwIfAborted();
    next.warnings.push(
      "Could not verify fees from the attached service agreement. Check document 3.",
    );
  }

  return {
    pack: next,
    original: async () => {
      let original: Blob | undefined;
      if (wp?.application?.application_data?.fillablePdfValues) {
        const { loadSavedDraft, exportDraft } = await import(
          "@/lib/workPermitEditablePdf"
        );
        const draft = await loadSavedDraft(
          {
            id: wp.application.id,
            reference: wp.application.application_reference,
            values: wp.application.application_data.fillablePdfValues,
          },
          signal,
        );
        const values = new Map(draft.values);
        for (const [name, value] of Object.entries(
          next.data.fillablePdfValues ?? {},
        )) {
          if (
            typeof value === "string" &&
            draft.fields.some((f) => f.name === name && !f.box)
          )
            values.set(name, value);
        }
        original = await exportDraft(
          draft.base,
          values,
          draft.fields,
          "editable",
        );
      }

      return original;
    },
  };
}
