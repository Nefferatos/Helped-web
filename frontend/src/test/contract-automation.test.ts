// @vitest-environment node
import { it, expect, vi } from "vitest";
import {
  emptyAutomation,
  initialPlan,
  synchronizeDrafts,
  substitute,
  type Automation,
} from "../lib/contractAutomation";
import {
  buildContractData,
  documentValues,
  type ContractSource,
  type Pack,
} from "../lib/contractPack";
import { caseDocumentIds } from "../lib/workPermitCase";

function fixture() {
  const source: ContractSource = {
    agencyId: 1,
    maid: {
      name: "Mira Example",
      salary: "550",
      passportNo: "TEST123",
      numberOfOffDays: "2",
    },
    agency: { caseReferenceNumber: "A/1" },
    employer: { name: "Alex Demo" },
    spouse: {},
    familyMembers: [],
    documents: [
      {
        name: "original.pdf",
        category: "Manual",
        url: "storage://test/original",
      },
    ],
  };
  const cache = new Map();
  const upload = vi.fn(async (files: File[]) =>
    files.map((f) => ({
      name: f.name,
      category: "Work Permit forms",
      url: "storage://test/" + crypto.randomUUID(),
    })),
  );
  const render = vi.fn(
    async (
      pack: Pack,
      _load: unknown,
      _original?: Blob,
      ids: readonly number[] = [],
    ) =>
      new Map(
        ids.map((id) => [
          id,
          new Blob([JSON.stringify(documentValues(pack, id))]),
        ]),
      ),
  );
  const run = async (
    previous: Automation = emptyAutomation(),
    plan = initialPlan(previous),
  ) => {
    const res = await synchronizeDrafts({
      previous,
      source,
      plan,
      upload,
      render,
      cache,
      signal: new AbortController().signal,
      progress: () => {},
      prepare: async () => ({
        pack: buildContractData(source, {}),
        original: async () => undefined,
      }),
    });
    source.documents!.push(...res.added);
    return res;
  };
  return { source, run, upload, render };
}
it("generates once, reuses saved versions and only revises salary consumers", async () => {
  const { source, run, upload } = fixture();
  const first = await run();
  expect(first.added).toHaveLength(12);
  expect(first.state.entries[7].missing).toContain("id");
  expect(first.state.entries[7].file?.name).not.toContain("/");
  const same = await run(first.state);
  expect(same.added).toHaveLength(0);
  source.maid.salary = "650";
  const updated = await run(same.state);
  expect(updated.added.length).toBeGreaterThan(0);
  expect(updated.added.length).toBeLessThan(12);
  for (const id of [1, 4, 7]) expect(updated.state.entries[id].version).toBe(2);
  expect(updated.state.entries[12].version).toBe(1);
  expect(source.documents![0].name).toBe("original.pdf");
  expect(upload).toHaveBeenCalledTimes(12 + updated.added.length);
});
it("preserves a local override, reports a conflict and supports resetting it", async () => {
  const { run, source, render } = fixture();
  const state = emptyAutomation(),
    plan = initialPlan(state);
  plan.overrides[7] = { salary: "580" };
  const first = await run(state, plan);
  const value = (id: number) =>
    JSON.parse(
      String(
        render.mock.calls.find((c) => c[3]?.[0] === id)?.[0].overrides[id]
          ?.salary ?? 0,
      ),
    );
  expect(value(7)).toBe(580);
  expect(value(4)).toBe(0);
  source.maid.salary = "700";
  const changed = await run(first.state);
  expect(changed.state.entries[7].conflicts).toEqual(["salary"]);
  expect(changed.state.entries[7].overrides.salary).toBe("580");
  expect(changed.state.entries[7].version).toBe(1);
  const clear = initialPlan(changed.state);
  clear.overrides[7] = {};
  const reset = await run(changed.state, clear);
  expect(reset.state.entries[7].conflicts).toEqual([]);
  expect(reset.state.entries[7].version).toBe(2);
});
it("isolates a failed upload, retries only the failure and honors disabled forms", async () => {
  const { run, upload } = fixture();
  const state = emptyAutomation();
  state.enabled = [7, 12];
  upload.mockRejectedValueOnce(Error("interrupted"));
  const first = await run(state);
  expect(first.state.entries[7].error).toBe("interrupted");
  expect(first.added).toHaveLength(1);
  const next = await run(first.state);
  expect(next.added).toHaveLength(1);
  expect(next.state.entries[7].error).toBeUndefined();
  expect(next.state.entries[4]).toBeUndefined();
});
it("uses staged uploads after a failed case save and reads placeholders from the bindings", async () => {
  const { run, source, upload } = fixture();
  const pending = await run();
  const retry = await run();
  expect(retry.added).toEqual(pending.added);
  expect(upload).toHaveBeenCalledTimes(caseDocumentIds.length);
  expect(
    substitute(
      "{{maid_name}} / {{monthly_salary}} / {{employer_name}}",
      buildContractData(source, {}),
    ),
  ).toBe("Mira Example / 550 / Alex Demo");
});
