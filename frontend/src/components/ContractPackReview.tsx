import { applyOverrides, type DraftPlan } from "@/lib/contractAutomation";
import { prepareContract } from "@/lib/prepareContract";
import { contractAmount } from "@/lib/contractAmounts";

import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import { downloadBlob } from "@/lib/employerPdf";
import { createPortal } from "react-dom";

import {
  documentValues,
  missingFields,
  missingPrices,
  priceLabel,
  renderContractPack,
  packFilename,
  titles,
  type ContractSource,
  type Pack,
} from "@/lib/contractPack";
import { derived, label, list, loadPage, pages } from "@/lib/fdwReview";
import { caseDocumentIds } from "@/lib/workPermitCase";

function Viewer({
  blob,
  title,
  close,
}: {
  blob: Blob;
  title: string;
  close: () => void;
}) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return createPortal(
    <div
      role="dialog"
      aria-label={title}
      aria-modal="true"
      className="fixed inset-0 z-[1100] flex flex-col bg-slate-900 p-3"
    >
      <div className="flex items-center justify-between pb-2 text-white">
        <strong>{title}</strong>
        <button
          type="button"
          className="rounded border px-4 py-2"
          onClick={close}
        >
          Close preview
        </button>
      </div>
      {url && <iframe className="w-full flex-1" src={url} title={title} />}
    </div>,
    document.body,
  );
}

export type ReviewSelection = { check: () => void };

export default function ContractPackReview({
  selectionRef,
  source,
  plan,
  updatePlan,
  focus,
  save,
  confirmFees,
}: {
  selectionRef: Ref<ReviewSelection>;
  source: ContractSource;
  plan: DraftPlan;
  updatePlan: (next: DraftPlan) => void;
  focus: number;
  save: () => void;
  confirmFees: (fees: Record<string, string>) => void;
}) {
  const selected = plan.enabled;
  const setSelected = (update: number[] | ((current: number[]) => number[])) =>
    updatePlan({
      ...plan,
      enabled: typeof update === "function" ? update(selected) : update,
    });
  const [included, setIncluded] = useState<number[]>(
    focus ? [focus] : caseDocumentIds,
  );
  const focused = useRef(false);
  const originalWp = useRef<Blob | undefined>(undefined);
  const [pack, setPack] = useState<Pack>();
  const [files, setFiles] = useState<Map<number, Blob>>();
  const [error, setError] = useState("");
  const [view, setView] = useState(0);
  const [editing, setEditing] = useState(0);
  const [changes, setChanges] = useState<Record<string, string | boolean>>({});
  const [busy, setBusy] = useState(true);
  const [renderedSource, setRenderedSource] = useState<ContractSource>();
  useImperativeHandle(selectionRef, () => ({
    check() {
      if (editing)
        throw Error("Apply or cancel your document edits before saving.");
    },
  }));
  useEffect(() => {
    setBusy(true);
    setError("");
    setFiles(undefined);
    setPack(undefined);
    setView(0);
    setEditing(0);
    setChanges({});
    const controller = new AbortController(),
      signal = controller.signal;
    async function prepare() {
      const prepared = await prepareContract(source, signal);
      const next = prepared.pack;
      for (const id of included)
        next.overrides[id] = applyOverrides(next, id, plan.overrides[id] ?? {});
      const original = included.includes(1)
        ? await prepared.original()
        : undefined;
      if (signal.aborted) return;
      const rendered = await renderContractPack(
        next,
        loadPage,
        original,
        included,
        true,
      );
      if (!signal.aborted) {
        originalWp.current = original;
        if (
          focus &&
          focus !== 1 &&
          included.includes(focus) &&
          !focused.current
        ) {
          focused.current = true;
          setEditing(focus);
        }
        setRenderedSource(source);
        setPack(next);
        setFiles(rendered);
      }
    }
    prepare()
      .catch((e) => {
        if (!signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [source, included, focus, plan.overrides]);
  async function retrieve(id: number, file: Blob, word = false) {
    if (!pack || renderedSource !== source)
      return setError("Regenerate from the current contract first.");
    try {
      setError("");
      const name = packFilename(pack, id);
      if (word) {
        const { handoverWord } = await import("@/lib/handoverWord");
        downloadBlob(
          name.replace(/\.pdf$/, ".docx"),
          await handoverWord(documentValues(pack, id)),
        );
      } else downloadBlob(name, file);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Download failed. Regenerate and retry.",
      );
    }
  }
  async function revise() {
    if (!pack) return;
    setBusy(true);
    setError("");
    try {
      const overrides = {
        ...plan.overrides,
        [editing]: { ...(plan.overrides[editing] ?? {}), ...changes },
      };
      const next = {
        ...pack,
        overrides: {
          ...pack.overrides,
          [editing]: applyOverrides(pack, editing, overrides[editing]),
        },
      };
      const rendered = await renderContractPack(
        next,
        loadPage,
        originalWp.current,
        [editing],
        true,
      );
      updatePlan({
        ...plan,
        overrides,
        enabled: selected.includes(editing) ? selected : [...selected, editing],
      });
      setFiles(new Map([...(files ?? []), ...rendered]));
      setPack(next);
      setEditing(0);
      setChanges({});
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check the entered values.");
    } finally {
      setBusy(false);
    }
  }
  const btn =
    "rounded border border-slate-300 bg-white px-3 py-1.5 font-semibold text-teal-800 disabled:opacity-50";
  return (
    <section
      className="border-t bg-white p-4 text-sm"
      aria-label="Contract PDF drafts"
    >
      {busy && <p role="status">Preparing selected PDFs…</p>}
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      {error && !files && !busy && (
        <div className="space-y-2">
          <p>
            Select documents to retry, or clear the selection to save the case
            without drafts.
          </p>
          <button
            type="button"
            className={btn}
            onClick={() => setSelected(selected.length ? [] : caseDocumentIds)}
          >
            {selected.length ? "Clear selection" : "Select all"}
          </button>
          {caseDocumentIds.map((id) => (
            <label key={id} className="block">
              <input
                type="checkbox"
                checked={selected.includes(id)}
                onChange={() =>
                  setSelected((current) =>
                    current.includes(id)
                      ? current.filter((n) => n !== id)
                      : [...current, id],
                  )
                }
              />{" "}
              {id}. {titles[id]}
            </label>
          ))}
          <button
            type="button"
            className={btn}
            disabled={!selected.length}
            onClick={() => setIncluded([...selected])}
          >
            Retry selected
          </button>
        </div>
      )}
      {pack && files && (
        <>
          <h4 className="font-bold text-slate-900">
            {files.size} review drafts for case {pack.data.applicationReference}
          </h4>
          <p className="my-2">
            Saving this contract includes {selected.length} selected review PDFs
            under their form categories. Uncheck any you do not need. Existing
            attachments stay in place. For signing, use approved templates.
            Download to edit the PDF. Changes made outside the website stay in
            that copy. Applied edits are saved only for the edited form.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={btn}
              disabled={busy || !!editing}
              onClick={() =>
                setSelected(
                  selected.length === caseDocumentIds.length
                    ? []
                    : caseDocumentIds,
                )
              }
            >
              {selected.length === caseDocumentIds.length
                ? "Clear selection"
                : "Select all"}
            </button>
            <button
              type="button"
              className={btn}
              disabled={busy || !!editing || !selected.length}
              onClick={() => {
                if (
                  window.confirm(
                    "Refresh selected previews using the current contract and applied edits?",
                  )
                )
                  setIncluded([...selected]);
              }}
            >
              Generate selected ({selected.length})
            </button>
            <button
              type="button"
              className={btn}
              disabled={busy || !!editing || !selected.length}
              onClick={save}
            >
              Save contract and sync drafts
            </button>
            <button
              type="button"
              className={btn}
              disabled={busy || !!editing}
              onClick={() => {
                const mapping = {
                  fee: "serviceFee",
                  placement: "placementFee",
                  Deposit: "deposit",
                  Balance: "balanceFee",
                  "Price line 2": "documentFee",
                  "Price line 3": "medicalFee",
                  "Price line 7": "transportFee",
                  "Price line 8": "sipFee",
                  "Price line 9": "insuranceFee",
                };
                const fees = Object.fromEntries(
                  Object.entries(mapping)
                    .filter(
                      ([k, v]) =>
                        !String(source.agency[v] ?? "").trim() &&
                        /^\d+(\.\d{1,2})?$/.test(String(pack.values[k])),
                    )
                    .map(([k, v]) => [v, String(pack.values[k])]),
                );
                if (!Object.keys(fees).length) {
                  setError(
                    "No confirmed amounts to copy into empty fee fields.",
                  );
                  return;
                }
                if (
                  window.confirm(
                    "Fill empty contract fields and refresh previews?\n" +
                      Object.entries(fees)
                        .map(([k, v]) => k + " S$" + v)
                        .join("\n"),
                  )
                )
                  confirmFees(fees);
              }}
            >
              Copy verified fees to contract
            </button>
          </div>
          <div className="mb-3 rounded border border-amber-200 bg-amber-50 p-3 text-amber-950">
            <h5 className="font-semibold">Check against saved contract</h5>
            {(
              [
                [
                  "salary",
                  "Monthly salary",
                  contractAmount("salary", source.maid.salary),
                ],
                [
                  "fee",
                  "Service fee",
                  contractAmount("serviceFee", source.agency.serviceFee),
                ],
                [
                  "placement",
                  "Placement fee",
                  contractAmount("placementFee", source.agency.placementFee),
                ],
              ] as const
            ).map(([key, title, saved]) => {
              const value = String(pack.values[key] ?? "").trim();
              const status = !value
                ? "Missing"
                : !saved
                  ? "Verify before copying"
                  : Number(saved) === Number(value)
                    ? "Matches saved amount"
                    : "Different from saved amount";
              return (
                <p key={key}>
                  {title} {value && "S$" + value} ({status})
                </p>
              );
            })}
            {missingPrices(pack.values).length > 0 && (
              <p>
                Unconfirmed pricing includes{" "}
                {missingPrices(pack.values).join(", ")}.
              </p>
            )}
            {pack.warnings.map((w) => (
              <p key={w}>{w}</p>
            ))}
            <p>
              Blank counts include optional fields and unchecked boxes. Verify
              amounts and declarations before use.
            </p>
          </div>
          {caseDocumentIds.map((id) => {
            const blank = missingFields(pack, id),
              file = files.get(id)!;
            return (
              <div key={id} className="border-t py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="checkbox"
                    aria-label={"Select " + titles[id]}
                    checked={selected.includes(id)}
                    disabled={busy || !!editing}
                    onChange={() =>
                      setSelected((current) =>
                        current.includes(id)
                          ? current.filter((n) => n !== id)
                          : [...current, id],
                      )
                    }
                  />
                  <strong className="mr-auto">
                    {id}. {titles[id]}
                  </strong>
                  {file ? (
                    <span className="text-slate-600" title={blank.join(", ")}>
                      {blank.length} blank
                    </span>
                  ) : (
                    <span>Not generated</span>
                  )}
                  {id !== 1 && (
                    <button
                      type="button"
                      disabled={!file || busy || !!editing}
                      className={btn}
                      onClick={() => setEditing(id)}
                    >
                      Edit fields
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!file || busy || !!editing}
                    className={btn}
                    onClick={() => setView(id)}
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    disabled={!file || busy || !!editing}
                    className={btn}
                    onClick={() => file && void retrieve(id, file)}
                  >
                    Download
                  </button>
                  {id === 12 && (
                    <button
                      type="button"
                      disabled={!file || busy || !!editing}
                      className={btn}
                      onClick={() => file && void retrieve(id, file, true)}
                    >
                      Download Word draft
                    </button>
                  )}
                </div>
                {editing === id && (
                  <div className="mt-3 bg-slate-50 p-3">
                    <p>
                      Changes here apply to this document only. Use{" "}
                      {"{{maid_name}}"} or {"{{monthly_salary}}"} in a text
                      field for a live value. Edit shared details on the
                      contract. The WP draft retains its source values. Contract
                      and WP records stay unchanged.
                    </p>
                    <div className="my-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {Array.from(
                        new Map(
                          pages
                            .filter((p) => p.n === id)
                            .flatMap(list)
                            .map((f) => [f.k, f]),
                        ).values(),
                      )
                        .filter(
                          (f) =>
                            !derived.has(f.k) &&
                            !["worker", "ref", "employer"].includes(f.k),
                        )
                        .map((f) => {
                          const current =
                            changes[f.k] ??
                            plan.overrides[id]?.[f.k] ??
                            documentValues(pack, id)[f.k] ??
                            "";
                          return (
                            <label key={f.k} className="flex flex-col gap-1">
                              {priceLabel(f.k) ?? label(f.k)}
                              {plan.overrides[id]?.[f.k] !== undefined
                                ? " (override)"
                                : ""}
                              {f.box ? (
                                <input
                                  type="checkbox"
                                  className="self-start"
                                  checked={!!current}
                                  disabled={busy}
                                  onChange={(e) =>
                                    setChanges({
                                      ...changes,
                                      [f.k]: e.target.checked,
                                    })
                                  }
                                />
                              ) : (
                                <input
                                  className="rounded border p-2"
                                  disabled={busy}
                                  value={String(current)}
                                  onChange={(e) =>
                                    setChanges({
                                      ...changes,
                                      [f.k]: e.target.value,
                                    })
                                  }
                                />
                              )}
                            </label>
                          );
                        })}
                    </div>
                    <button
                      type="button"
                      className={btn}
                      disabled={busy}
                      onClick={() => void revise()}
                    >
                      Update previews
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      className="ml-4"
                      onClick={() => {
                        setChanges({});
                        setEditing(0);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            );
          })}
          {view !== 0 && (
            <Viewer
              title={titles[view]}
              blob={files.get(view)!}
              close={() => setView(0)}
            />
          )}
        </>
      )}
    </section>
  );
}
