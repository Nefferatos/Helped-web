import {
  agencyTemplates,
  agencyPdf,
  blankBiodata,
  profilePdf,
  templateCategories,
} from "./agencyTemplates";
import { reviewCategories } from "./contractPermit";
import { sheets } from "./agencySheets";
import { prepareContract } from "./prepareContract";
import { applyOverrides, type DraftPlan } from "./contractAutomation";
import {
  packFilename,
  renderContractPack,
  type ContractSource,
} from "./contractPack";
import { loadPage } from "./fdwReview";

const names: [number, string][] = [
  [14, "Maid Biodata"],
  [18, "Official Receipt"],
  [20, "Work Permit Renewal Application Form"],
  [3, "Service Contract Between Employer And Agency Format 1"],
  [38, "Service Contract Between Employer And Agency Format 2"],
  [16, "FormA"],
  [17, "FormB"],
  [19, "Salary Form"],
  [2, "Authorisation for EA for FDW"],
  [21, "Employer Income Tax Declaration"],
  [22, "Scanwell 14M Insurance"],
  [23, "Scanwell 26M Insurance"],
  [24, "Lonpac Domestic Maid Proposal Form"],
  [25, "Liberty Insurance Form"],
  [5, "Vintage Maid Proposal Form"],
  [26, "China Taiping MaidAssure Insurance Proposal Form"],
  [27, "Liberty Maid Insurance"],
  [28, "HL Maid Protect360"],
  [29, "Bond"],
  [7, "Service Contract Between Maid And Employer"],
  [9, "Rest Day Agreement Form Between Maid and Employer"],
  [30, "Application for Interbank GIRO"],
  [31, "Consent To Transfer Domestic Worker"],
  [12, "Handling Taking Over Checklist"],
  [32, "Form12B"],
  ...[34, 35, 36, 37].map((id): [number, string] => [
    id,
    "Safety Agreement Form between Maid and Employer " +
      sheets[id].title.split(" - ")[1],
  ]),
  [33, "Existing Employer Authorisation for EA for FDW"],
  ...[1, 4, 6, 8, 10, 11, 13].map((id): [number, string] => [
    id,
    agencyTemplates[id],
  ]),
];
export const caseLibrary = names.map(([id, label]) => ({
  id,
  label,
  category: templateCategories[id] ?? reviewCategories[id],
  worksheet: !!sheets[id]?.details,
}));
export const categoryOrder = Array.from(
  new Set(caseLibrary.map((row) => row.category)),
);
export function caseRenderer(
  source: ContractSource,
  plan: DraftPlan,
  signal: AbortSignal,
) {
  let pending: ReturnType<typeof prepareContract> | undefined;
  return async (id: number) => {
    signal.throwIfAborted();
    const entry = caseLibrary.find((row) => row.id === id);
    if (!entry) throw Error("Unknown case form.");
    const suffix = String(source.agency.caseReferenceNumber || "").replace(
      /[^a-z0-9_-]/gi,
      "-",
    );
    let name = agencyTemplates[id] + " - " + suffix + ".pdf";
    let blob: Blob;
    if (id === 14)
      blob = source.maid.referenceCode
        ? await profilePdf(source)
        : await blankBiodata();
    else {
      const prepared = await (pending ??= prepareContract(
        source,
        signal,
        true,
      ));
      const pack = prepared.pack;
      if (plan.overrides[id])
        pack.overrides[id] = applyOverrides(pack, id, plan.overrides[id]);
      if (reviewCategories[id]) {
        name = packFilename(pack, id);
        const copy = (
          await renderContractPack(
            pack,
            loadPage,
            id === 1 ? await prepared.original() : undefined,
            [id],
            true,
          )
        ).get(id);
        if (!copy) throw Error("Unable to open " + entry.label);
        blob = copy;
      } else blob = await agencyPdf(id, pack);
    }
    signal.throwIfAborted();
    return { name, category: entry.category, blob };
  };
}
