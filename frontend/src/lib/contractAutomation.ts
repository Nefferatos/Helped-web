import {
  documentValues,
  renderContractPack,
  titles,
  type ContractSource,
  type Pack,
} from "./contractPack";
import { loadPage, pages, list, read, label, type Values } from "./fdwReview";
import { caseDocumentIds } from "./workPermitCase";
import {
  reviewCategories,
  reviewEdition,
  uploadPermitForms,
  type ContractAttachment,
} from "./contractPermit";
import { prepareContract } from "./prepareContract";

export const edition = reviewEdition + ".1";
const templateEdition = (id:number) => id === 1 ? reviewEdition + ".3" : [4,10,11].includes(id) ? reviewEdition + ".2" : edition;
export type DraftEntry = {
  version: number;
  template: string;
  digest: string;
  file?: ContractAttachment;
  generated?: string;
  missing: string[];
  total: number;
  error?: string;
  conflicts: string[];
  overrides: Values;
  baseline: Record<string, string>;
  history?: string[];
};
export type Automation = {
  token: string;
  previous: string;
  enabled: number[];
  entries: Record<number, DraftEntry>;
};
export type DraftPlan = {
  enabled: number[];
  overrides: Record<number, Values>;
  force: number[];
};
export const emptyAutomation = (): Automation => ({
  token: "",
  previous: "",
  enabled: [...caseDocumentIds],
  entries: {},
});
export const initialPlan = (state: Automation): DraftPlan => ({
  enabled: [...state.enabled],
  overrides: Object.fromEntries(
    Object.entries(state.entries).map(([id, r]) => [id, r.overrides]),
  ),
  force: [],
});

// Review completeness checks only. Authoritative signing requirements live on approved masters.
const core: Record<number, string[]> = {
  1: ["worker", "employer", "id", "dob", "passport", "salary"],
  2: ["employer", "id", "phone", "worker", "agencyInfo"],
  3: [
    "ref",
    "employer",
    "id",
    "address",
    "agency",
    "licence",
    "date",
    "fee",
    "placement",
  ],
  4: [
    "employer",
    "worker",
    "passport",
    "nationality",
    "salary",
    "date",
    "fee",
    "placement",
  ],
  6: ["worker", "dob", "nationality", "passport"],
  7: [
    "worker",
    "passport",
    "employer",
    "id",
    "salary",
    "agency",
    "licence",
    "address",
  ],
  8: ["worker", "employer", "empLast", "agency", "personnel", "reg"],
  9: ["worker", "employer", "id", "Rest days per month"],
  10: ["worker", "employer", "passport", "address", "nationality"],
  11: ["worker", "employer", "address", "date"],
  12: [
    "worker",
    "employer",
    "ref",
    "id",
    "address",
    "passport",
    "Placement date",
  ],
  13: ["worker", "employer", "address", "date"],
};
const names: Record<string, string> = {
  id: "Employer ID",
  ref: "Case reference",
  empLast: "Employer ID",
  agencyInfo: "Agency details",
  fee: "Service fee",
  placement: "Placement fee",
};
export const requiredLabel = (key: string) => names[key] ?? label(key);
const tokens = {
  maid_name: "HELPER_NAME",
  maid_nationality: "NATIONALITY",
  passport_number: "PASSPORT",
  employer_name: "EMPLOYER_NAME",
  employer_address: "EMPLOYER_ADDRESS",
  monthly_salary: "SALARY",
  rest_days: "REST_DAYS",
  agency_name: "AGENCY_NAME",
  agency_license: "AGENCY_LICENCE",
  contract_date: "CONTRACT_DATE",
  commencement_date: "START_DATE",
} as const;
export function substitute(text: string, pack: Pack) {
  return text.replace(/\{\{(\w+)\}\}/g, (whole, key: string) =>
    Object.hasOwn(tokens, key)
      ? pack.bindings[tokens[key as keyof typeof tokens]]
      : whole,
  );
}
export function applyOverrides(pack: Pack, id: number, values: Values) {
  const fields = new Set(
    pages
      .filter((p) => p.n === id)
      .flatMap(list)
      .map((f) => f.k),
  );
  return Object.fromEntries(
    Object.entries(values)
      .filter(
        ([k]) =>
          fields.has(k) &&
          ![
            "worker",
            "employer",
            "ref",
            "agencyInfo",
            "wpLast",
            "empLast",
          ].includes(k),
      )
      .map(([k, v]) => [k, typeof v === "string" ? substitute(v, pack) : v]),
  );
}
async function digest(value: unknown) {
  const input = JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((key) => [key, v[key]]),
        )
      : v,
  );
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input)),
    ),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
}
export function draftName(id: number, reference: string, version: number) {
  const clean = reference.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 72);
  const title = titles[id].replace(/\b[a-z]/g, (c) => c.toUpperCase());
  return title + " - " + (clean || "Case") + " - v" + version + ".pdf";
}
export const failure = (
  id: number,
  prior: DraftEntry | undefined,
  overrides: Values,
  message: string,
): DraftEntry => ({
  version: 0,
  template: templateEdition(id),
  digest: "",
  missing: [],
  total: core[id].length,
  conflicts: [],
  baseline: {},
  ...prior,
  overrides,
  error: message,
});

type Inputs = {
  source: ContractSource;
  previous: Automation;
  plan: DraftPlan;
  progress: (id: number, status: string) => void;
  signal: AbortSignal;
  cache: Map<string, ContractAttachment>;
  prepare?: typeof prepareContract;
  upload?: typeof uploadPermitForms;
  render?: typeof renderContractPack;
};
export async function synchronizeDrafts({
  source,
  previous,
  plan,
  progress,
  signal,
  cache,
  prepare = prepareContract,
  upload = uploadPermitForms,
  render = renderContractPack,
}: Inputs) {
  const enabled = caseDocumentIds.filter((id) => plan.enabled.includes(id));
  const entries = { ...previous.entries };
  const state: Automation = {
    token: crypto.randomUUID(),
    previous: previous.token,
    enabled,
    entries,
  };
  const added: ContractAttachment[] = [];
  for (const [key, entry] of Object.entries(entries)) {
    const id = Number(key);
    if (!enabled.includes(id))
      entries[id] = { ...entry, overrides: plan.overrides[id] ?? {} };
  }
  if (!enabled.length) return { state, added };
  let prepared: Awaited<ReturnType<typeof prepareContract>>;
  try {
    prepared = await prepare(source, signal);
  } catch (error) {
    signal.throwIfAborted();
    for (const id of enabled) {
      entries[id] = failure(
        id,
        entries[id],
        plan.overrides[id] ?? {},
        error instanceof Error
          ? error.message
          : "Could not load contract details.",
      );
      progress(id, "Generation failed");
    }
    return { state, added };
  }
  const { pack } = prepared;
  for (const id of enabled) {
    signal.throwIfAborted();
    const prior = previous.entries[id],
      overrides = plan.overrides[id] ?? {};
    progress(id, "Generating");
    try {
      const base = documentValues(pack, id);
      const baseline: Record<string, string> = {},
        conflicts: string[] = [];
      for (const [key, value] of Object.entries(overrides)) {
        const fingerprint = await digest([key, read(base, key)]);
        const unchanged =
          prior?.overrides[key] === value && prior.baseline[key];
        baseline[key] = unchanged || fingerprint;
        if (unchanged && unchanged !== fingerprint && value !== read(base, key))
          conflicts.push(key);
      }
      const current = {
        ...pack,
        overrides: { [id]: applyOverrides(pack, id, overrides) },
      };
      const values = documentValues(current, id);
      const keys = core[id];
      const missing = keys.filter(
        (key) => !String(read(values, key) ?? "").trim(),
      );
      const inputs =
        id === 1
          ? [
              { ...pack.data, supportingForms: undefined },
              pack.agency,
              pack.licence,
              source.agency.wpApplicationId,
            ]
          : pages
              .filter((p) => p.n === id)
              .flatMap(list)
              .map((f) => [f.k, read(values, f.k)]);
      const terms = [3, 7].includes(id)
        ? [
            pack.bindings.START_DATE,
            pack.bindings.DURATION,
            pack.bindings.CONDITIONS,
          ]
        : [];
      const hash = await digest([
        templateEdition(id),
        id,
        pack.data.applicationReference,
        inputs,
        id === 12 ? pack.agency : "",
        terms,
      ]);
      const info = {
        overrides,
        baseline,
        conflicts,
        missing,
        total: keys.length,
      };
      if (
        prior?.file &&
        prior.digest === hash &&
        !plan.force.includes(id) &&
        source.documents?.some((f) => f.url === prior.file?.url)
      ) {
        entries[id] = { ...prior, ...info, error: undefined };
        progress(id, "Unchanged");
        continue;
      }
      const version = (prior?.version ?? 0) + 1;
      const cacheKey = [previous.token, id, version, hash].join(":");
      let file = cache.get(cacheKey);
      if (!file) {
        const blob = (
          await render(
            current,
            loadPage,
            id === 1 ? await prepared.original() : undefined,
            [id],
            true,
          )
        ).get(id);
        if (!blob?.size) throw Error("No PDF generated.");
        signal.throwIfAborted();
        const name = draftName(id, pack.data.applicationReference, version);
        const [stored] = await upload(
          [new File([blob], name, { type: "application/pdf" })],
          pack.data.applicationReference,
        );
        if (!stored?.url || stored.name !== name)
          throw Error("Upload not confirmed.");
        file = { ...stored, category: reviewCategories[id] };
        cache.set(cacheKey, file);
      }
      added.push(file);
      const history = prior?.file
        ? [...(prior.history ?? []), prior.file.url]
        : prior?.history;
      entries[id] = {
        ...info,
        history,
        template: templateEdition(id),
        digest: hash,
        version,
        file,
        generated: new Date().toISOString(),
      };
      progress(id, "Draft");
    } catch (error) {
      signal.throwIfAborted();
      entries[id] = failure(
        id,
        prior,
        overrides,
        error instanceof Error ? error.message : "Unable to generate draft.",
      );
      progress(id, "Generation failed");
    }
  }
  return { state, added };
}
