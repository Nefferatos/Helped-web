import { useState } from "react";
import { toast } from "@/components/ui/sonner";
import {
  edition,
  requiredLabel,
  type DraftPlan,
  type Automation,
} from "@/lib/contractAutomation";
import { titles } from "@/lib/contractPack";
import { caseDocumentIds } from "@/lib/workPermitCase";
import {
  openEmployerDocument,
  printEmployerDocument,
  printMergedEmployerPdf,
  downloadEmployerDocuments,
  type EmployerDocumentFile,
} from "@/lib/employerPdf";
import { label } from "@/lib/fdwReview";
import { adminPath } from "@/lib/routes";
import type { SigningRow } from "./CaseSigning";

const action =
  "rounded-md border bg-white px-2 py-1.5 text-xs font-semibold text-teal-900 disabled:opacity-40";
export default function ContractDraftManager({
  state,
  plan,
  change,
  progress,
  busy,
  dirty,
  edit,
  save,
  files,
  reference,
  signing,
  pick,
  chosen,
  reviewSigning,
}: {
  state: Automation;
  plan: DraftPlan;
  change: (next: DraftPlan) => void;
  progress: Record<number, string>;
  busy: boolean;
  dirty: boolean;
  edit: (id: number) => void;
  save: (force: number[]) => void;
  files: EmployerDocumentFile[];
  reference?: string;
  signing: Record<number, SigningRow>;
  pick: (list: number[]) => void;
  chosen: number[];
  reviewSigning: () => void;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const selectedFiles = selected.flatMap((id) =>
    files.filter((f) => state.entries[id]?.file?.url === f.url),
  );
  const run = (fn: () => Promise<unknown>) =>
    void fn().catch((e) =>
      toast.error(
        e instanceof Error ? e.message : "Unable to retrieve documents.",
      ),
    );
  const toggle = (ids: number[], id: number) =>
    ids.includes(id) ? ids.filter((n) => n !== id) : [...ids, id];
  return (
    <section
      aria-label="Automatic contract documents"
      className="space-y-3 border-b bg-slate-50 p-4 text-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900">Automatic drafts</h3>
          <p>
            Save the contract to sync {plan.enabled.length} enabled forms.
            Earlier copies remain in the file list.
          </p>
        </div>
        <span className="rounded-full bg-teal-100 px-3 py-1 font-semibold text-teal-900">
          {Object.values(state.entries).filter((d) => d.file).length} of 12
          generated
        </span>
      </div>
      <p className="text-xs text-slate-600">
        Completion counts mapped review fields. Signing uses separately approved
        templates and their required fields. A review draft cannot be signed
        directly.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          className={action}
          type="button"
          onClick={() => setSelected(selected.length ? [] : [...plan.enabled])}
        >
          {selected.length ? "Clear rows" : "Select enabled"}
        </button>
        <button
          className={action}
          type="button"
          disabled={busy || !selected.length}
          onClick={() => save(selected)}
        >
          Regenerate selected
        </button>
        <button
          className={action}
          type="button"
          disabled={!selectedFiles.length}
          onClick={() =>
            run(() =>
              downloadEmployerDocuments(selectedFiles, "contract-drafts.zip"),
            )
          }
        >
          Download selected ({selectedFiles.length})
        </button>
        <button
          className={action}
          type="button"
          disabled={!selectedFiles.length}
          onClick={() => run(() => printMergedEmployerPdf(selectedFiles))}
        >
          Print selected
        </button>
        {chosen.length > 0 && (
          <button
            className={action}
            type="button"
            onClick={reviewSigning}
          >
            Review signing selection ({chosen.length})
          </button>
        )}
      </div>
      {busy && (
        <p role="status">
          {Object.values(progress).filter((v) => v !== "Generating").length}{" "}
          forms processed. Saving contract…
        </p>
      )}
      <div className="overflow-auto rounded-xl border bg-white">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-100">
            <tr>
              {[
                "Form",
                "On save",
                "Coverage",
                "Draft status",
                "Signing",
                "Actions",
              ].map((s) => (
                <th key={s} className="px-3 py-2">
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {caseDocumentIds.map((id) => {
              const entry = state.entries[id],
                enabled = plan.enabled.includes(id);
              const file = files.find((f) => f.url === entry?.file?.url);
              const status =
                (busy && progress[id]) ||
                (entry?.error
                  ? "Generation failed"
                  : !file
                    ? "Not generated"
                    : dirty || entry.conflicts.length
                      ? "Update required"
                      : !enabled
                        ? "Draft"
                        : entry.missing.length
                          ? "Missing information"
                          : "Ready for review");
              const sign = signing[id];
              const overrides = Object.keys(plan.overrides[id] ?? {});
              return (
                <tr key={id} className="border-t align-top">
                  <td className="min-w-44 p-3">
                    <label className="font-semibold">
                      <input
                        type="checkbox"
                        checked={selected.includes(id)}
                        onChange={() => setSelected(toggle(selected, id))}
                      />{" "}
                      {id}. {titles[id]}
                    </label>
                    <div className="mt-1 text-slate-500">
                      PDF {id === 12 ? " / Word" : ""} · Template{" "}
                      {entry?.template ?? edition}
                      {file ? " · v" + entry.version : ""}
                    </div>
                    {entry?.generated && (
                      <time>{new Date(entry.generated).toLocaleString()}</time>
                    )}
                  </td>
                  <td className="p-3">
                    <input
                      aria-label={"Enable " + titles[id]}
                      type="checkbox"
                      disabled={busy}
                      checked={enabled}
                      onChange={() =>
                        change({ ...plan, enabled: toggle(plan.enabled, id) })
                      }
                    />
                  </td>
                  <td className="min-w-32 p-3">
                    {entry && file ? (
                      <>
                        <strong>
                          {Math.round(
                            ((entry.total - entry.missing.length) * 100) /
                              entry.total,
                          )}
                          %
                        </strong>
                        {entry.missing.length > 0 && (
                          <div>
                            {entry.missing.map(requiredLabel).join(", ")}
                          </div>
                        )}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="min-w-36 p-3">
                    <strong
                      className={
                        entry?.error ? "text-red-700" : "text-teal-900"
                      }
                    >
                      {status}
                    </strong>
                    {entry?.error && (
                      <p className="text-red-700">{entry.error}</p>
                    )}
                    {!!entry?.conflicts.length && (
                      <p className="text-amber-800">
                        Review conflicting edits to{" "}
                        {entry.conflicts.map(label).join(", ")}
                      </p>
                    )}
                    {overrides.map((k) => (
                      <button
                        key={k}
                        type="button"
                        className="block underline"
                        disabled={busy}
                        onClick={() => {
                          const values = { ...plan.overrides[id] };
                          delete values[k];
                          change({
                            ...plan,
                            overrides: { ...plan.overrides, [id]: values },
                          });
                        }}
                      >
                        Reset {label(k)} to shared value
                      </button>
                    ))}
                  </td>
                  <td className="min-w-32 p-3">
                    <label>
                      <input
                        type="checkbox"
                        aria-label={"Sign " + titles[id]}
                        disabled={
                          !sign ||
                          dirty ||
                          busy ||
                          !!entry?.error ||
                          !!overrides.length ||
                          !file ||
                          !enabled
                        }
                        checked={chosen.includes(id)}
                        onChange={() => pick(toggle(chosen, id))}
                      />{" "}
                      {sign?.status ?? "No approved mapping"}
                    </label>
                    {sign?.missing?.length ? (
                      <p>{sign.missing.join(", ")}</p>
                    ) : null}
                    {overrides.length > 0 && (
                      <p>Resolve overrides before signing.</p>
                    )}
                  </td>
                  <td className="min-w-56 p-3">
                    <div className="flex flex-wrap gap-1">
                      {file && (
                        <>
                          <button
                            type="button"
                            className={action}
                            onClick={() =>
                              run(() => openEmployerDocument(file))
                            }
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            className={action}
                            onClick={() =>
                              run(() => openEmployerDocument(file, true))
                            }
                          >
                            Download
                          </button>
                          <button
                            type="button"
                            className={action}
                            onClick={() =>
                              run(() => printEmployerDocument(file))
                            }
                          >
                            Print
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className={action}
                        disabled={busy}
                        onClick={() => edit(id)}
                      >
                        {id === 1 ? "Review WP" : "Edit"}
                      </button>
                      <button
                        type="button"
                        className={action}
                        disabled={busy}
                        onClick={() => save([id])}
                      >
                        Regenerate
                      </button>
                      {id === 12 && reference && (
                        <a
                          className={action}
                          href={adminPath(
                            "/employment-contracts/" +
                              encodeURIComponent(reference) +
                              "/handover-2027",
                          )}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Saved case PDF / Word
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
