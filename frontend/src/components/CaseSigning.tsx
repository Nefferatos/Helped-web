import { useCallback, useEffect, useMemo, useState } from "react";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import {
  openEmployerDocument,
  type EmployerDocumentFile as Doc,
} from "@/lib/employerPdf";
import { InPersonSigningWorkflow } from "./InPersonSigningWorkflow";
import { download } from "@/lib/fdwReview";
import type { ContractSource } from "@/lib/contractPack";
import {
  bindingLabels,
  caseInputs,
  packageReview,
  type Binding,
} from "../../../shared/contract-bindings";

import { titles } from "@/lib/contractPack";
import { reviewCategories } from "@/lib/contractPermit";
export type SigningRow = { key: string; status: string; missing: string[] };
type Master = {
  id: string;
  template_key: string;
  version: number;
  reusable?: boolean;
  fields: { dataBinding?: Binding; required: boolean }[];
  document_instances?: {
    document_storage_ref: string;
    document_name: string;
    case_sha256?: string;
  }[];
};
function latestReusable(masters: Master[]) {
  return masters.filter(
    (m, i) =>
      m.reusable &&
      masters.findIndex((t) => t.template_key === m.template_key) === i,
  );
}

type Session = {
  id: string;
  status: string;
  source_storage_ref: string;
  completed_at?: string;
  final_sha256?: string;
};
type Props = {
  source: ContractSource;
  onComplete: (key: Binding, value: string) => void;
  reference: string;
  files: Doc[];
  selected: Doc[];
  employer: string;
  worker: string;
  representative: string;
  dirty: boolean;
  onRows?: (rows: Record<number, SigningRow>) => void;
  pickedDrafts?: number[];
  resetDrafts?: () => void;
  savedToken?: string;
};
const button =
  "rounded border border-teal-700 px-3 py-2 text-sm text-teal-900 font-semibold disabled:opacity-50";
async function request(path: string, body?: object) {
  const r = await fetch("/api/in-person-signing/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      ...getAgencyAdminAuthHeaders(),
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!r.ok)
    throw Error(
      (await r.json().catch(() => ({}))).error ||
        "Could not load signing records.",
    );
  return r;
}
export default function CaseSigning({
  reference,
  source,
  onComplete,
  files,
  selected,
  employer,
  worker,
  representative,
  dirty,
  onRows,
  pickedDrafts,
  resetDrafts,
  savedToken,
}: Props) {
  const [masters, setMasters] = useState<Master[]>([]),
    [sessions, setSessions] = useState<Session[]>([]);
  const [picked, setPicked] = useState<string[]>([]),
    [checked, setChecked] = useState<string[]>([]);
  const [active, setActive] = useState<Doc[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [review, setReview] = useState<{
    hash: string;
    values: Partial<Record<Binding, string>>;
  }>();
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision((n) => n + 1), []);
  useEffect(() => {
    if (dirty) return;
    setReview(undefined);
    setError("");
    let live = true;
    const query = "?contractRefCode=" + encodeURIComponent(reference);
    Promise.all(
      ["templates", "sessions"].map(async (key) =>
        (
          await request(key + query + (key === "templates" ? "&review=1" : ""))
        ).json(),
      ),
    )
      .then(([t, s]) => {
        if (live) {
          setReview(t.review);
          setMasters(t.templates);
          const available = latestReusable(t.templates);
          setPicked((old) =>
            old.filter((id) => available.some((m) => m.id === id)),
          );
          setSessions(s.sessions);
        }
      })
      .catch((e) => {
        if (live) setError(e.message);
      });
    return () => {
      live = false;
    };
  }, [reference, revision, dirty, savedToken]);
  useEffect(() => {
    setChecked([]);
  }, [reference, savedToken]);
  useEffect(()=>setPicked([]),[reference]);
  const library = latestReusable(masters);
  // Only exact approved template keys can bridge the review and signing lists.
  const match = (id: number) => {
    const found = library.filter((m) =>
      [titles[id], reviewCategories[id]].some(
        (t) => t?.toLowerCase() === m.template_key.trim().toLowerCase(),
      ),
    );
    return found.length === 1 ? found[0] : undefined;
  };
  useEffect(() => {
    if (!onRows) return;
    const mapped: Record<number, SigningRow> = {};
    if (!dirty && review)
      for (const id of Object.keys(titles).map(Number)) {
        const master = match(id);
        if (!master) continue;
        const missing = packageReview([master], review.values)
          .filter((row) => row.missingFor.size)
          .map((row) => bindingLabels[row.key]);
        const instance = master.document_instances?.find(
          (i) => i.case_sha256 === review.hash,
        );
        const session =
          instance &&
          sessions.find(
            (s) => s.source_storage_ref === instance.document_storage_ref,
          );
        mapped[id] = {
          key: master.id,
          missing,
          status: missing.length
            ? "Missing information"
            : session?.status === "COMPLETED"
              ? "Fully signed"
              : session
                ? "Partially signed"
                : instance
                  ? "Ready for signing"
                  : master.document_instances?.length
                    ? "Update required"
                    : "Ready for review",
        };
      }
    onRows(mapped);
  }, [masters, sessions, dirty, review, onRows]);
  const selectedMasters = [
    ...new Set([
      ...picked,
      ...(pickedDrafts ?? []).flatMap((id) => match(id)?.id ?? []),
    ]),
  ];
  const chosen = library.filter((m) => selectedMasters.includes(m.id));
  const rows = packageReview(chosen, review?.values ?? {});
  const incomplete = rows.filter((row) => row.missingFor.size);
  const generated = useMemo(
    () =>
      masters.flatMap((m) =>
        (m.document_instances ?? []).map((i) => ({
          name: i.document_name,
          url: i.document_storage_ref,
          category: m.template_key,
          current: !!review?.hash && i.case_sha256 === review.hash,
        })),
      ),
    [masters, review],
  );
  const docs = useMemo(() => [...files, ...generated], [files, generated]);
  const completed = sessions.filter((s) => s.status === "COMPLETED");
  const pending = sessions.filter((s) =>
    ["IN_PROGRESS", "AWAITING_FINALIZATION", "FINALIZING"].includes(s.status),
  );
  const targets = [
    ...selected,
    ...generated.filter((d) => d.current && checked.includes(d.url)),
  ].filter((d) => !completed.some((s) => s.source_storage_ref === d.url));
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Signing action failed.");
    } finally {
      setBusy(false);
    }
  };
  const generate = () =>
    run(async () => {
      if (
        !review?.hash ||
        dirty ||
        incomplete.length ||
        selectedMasters.length !== chosen.length
      )
        return;
      const failures: string[] = [];
      for (const id of selectedMasters) {
        const title = library.find((m) => m.id === id)?.template_key;
        try {
          const current = library
            .find((m) => m.id === id)
            ?.document_instances?.find((i) => i.case_sha256 === review.hash);
          if (
            current &&
            sessions.some(
              (s) =>
                s.source_storage_ref === current.document_storage_ref &&
                s.status !== "COMPLETED",
            )
          ) {
            throw Error("Resume the existing signature session below.");
          }
          if (
            current &&
            !sessions.some(
              (s) => s.source_storage_ref === current.document_storage_ref,
            )
          ) {
            setChecked((old) => [
              ...new Set([...old, current.document_storage_ref]),
            ]);
            setPicked((old) => old.filter((k) => k !== id));
            continue;
          }
          const { document } = await (
            await request("templates/" + id + "/generate", {
              contractRefCode: reference,
              reviewedHash: review.hash,
            })
          ).json();
          setChecked((list) => [
            ...list.filter(
              (url) =>
                !generated.some((d) => d.url === url && d.category === title),
            ),
            document.url,
          ]);
          setPicked((list) => list.filter((k) => k !== id));
        } catch (e) {
          failures.push(
            title +
              " · " +
              (e instanceof Error ? e.message : "Generation failed"),
          );
        }
      }
      if (!failures.length) resetDrafts?.();
      refresh();
      setError(failures.join(" "));
    });
  const fetchSigned = async (s: Session) =>
    (await request("sessions/" + s.id + "/download")).blob();
  const exportSigned = () =>
    run(async () => {
      const { default: Zip } = await import("jszip");
      const zip = new Zip();
      for (const item of completed)
        zip.file(item.id + ".pdf", await fetchSigned(item));
      download(
        await zip.generateAsync({ type: "blob" }),
        reference + "-signed.zip",
      );
    });
  const toggle = (list: string[], key: string) =>
    list.includes(key) ? list.filter((v) => v !== key) : [...list, key];
  const ready = targets.length && !busy && !dirty;
  const start = (list: Doc[]) => {
    setError("");
    setActive(list);
  };
  const done = completed.length,
    total = sessions.length;
  return (
    <section
      className="space-y-3 border-b bg-white p-4 text-sm"
      aria-label="In-person contracts"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-bold text-slate-900">In-person signing</h4>
        <button
          type="button"
          className={button}
          onClick={() => {
            setError("");
            refresh();
          }}
        >
          Refresh records
        </button>
      </div>
      <p>
        {done} of {total} sessions completed{" "}
        {total > 0 && "(" + Math.round((100 * done) / total) + "%)"} ·{" "}
        {pending.length} awaiting completion · {generated.length} generated PDFs
      </p>
      {dirty && (
        <p className="text-amber-800">
          Save case changes before generating or signing.
        </p>
      )}
      {error && (
        <p role="alert" className="text-red-800">
          {error}
        </p>
      )}
      <details open={library.length > 0}>
        <summary className="cursor-pointer font-semibold">
          Approved blank templates ({library.length})
        </summary>
        <p>
          {library.length
            ? "Choose the documents that apply. Saved case information is shared across your selection."
            : "No approved blank templates yet. A second staff member must verify a blank PDF and its field mappings before generation."}
        </p>
        {library.length > 1 && (
          <button
            type="button"
            className={button}
            disabled={busy}
            onClick={() => {
              resetDrafts?.();
              setPicked(
                chosen.length === library.length
                  ? []
                  : library.map((m) => m.id),
              );
            }}
          >
            {chosen.length === library.length
              ? "Clear selection"
              : "Select all approved templates"}
          </button>
        )}
        {library.map((m) => (
          <label className="block py-2" key={m.id}>
            <input
              type="checkbox"
              disabled={busy}
              checked={selectedMasters.includes(m.id)}
              onChange={() => {
                resetDrafts?.();
                setPicked(toggle(selectedMasters, m.id));
              }}
            />{" "}
            {m.template_key} v{m.version} · {m.document_instances?.length || 0}{" "}
            generated for this case
            <span className="block text-xs text-slate-600">
              {m.fields
                .filter((f) => f.required && f.dataBinding)
                .map((f) => bindingLabels[f.dataBinding!])
                .join(", ")}
            </span>
          </label>
        ))}
        {!!chosen.length && review && (
          <section
            aria-label="Shared contract information"
            className="my-3 space-y-2 rounded border bg-slate-50 p-3"
          >
            <h4 className="font-semibold">
              Review once for {chosen.length} selected documents
            </h4>
            <p>
              {incomplete.length
                ? "Complete each missing item once and save the case. Check the source profile before changing identity details."
                : "All required mapped fields are available."}
            </p>
            {rows.map(({ key, value, documents, missingFor }) => {
              const target = caseInputs[key];
              const raw = target ? source[target[0]][target[1]] : "";
              const start = [
                source.agency.dateOfEmploymentYear,
                source.agency.dateOfEmploymentMonth,
                source.agency.dateOfEmploymentDay,
              ];
              const current =
                key === "START_DATE"
                  ? start.map((v) => String(v ?? "").padStart(2, "0")).join("-")
                  : String(raw ?? "");
              return (
                <div
                  className="grid gap-1 border-t py-1 sm:grid-cols-3"
                  key={key}
                >
                  <strong>{bindingLabels[key]}</strong>
                  {missingFor.size ? (
                    target || key === "START_DATE" ? (
                      <input
                        className="min-w-0 rounded border px-2"
                        aria-label={bindingLabels[key]}
                        type={
                          [
                            "HELPER_DOB",
                            "START_DATE",
                            "CONTRACT_DATE",
                          ].includes(key)
                            ? "date"
                            : "text"
                        }
                        value={current}
                        onChange={(event) =>
                          onComplete(key, event.target.value)
                        }
                      />
                    ) : (
                      <span>
                        Update{" "}
                        {key.startsWith("AGENCY_")
                          ? "agency settings"
                          : "the case details"}
                      </span>
                    )
                  ) : (
                    <span className="break-words">{value || "Optional"}</span>
                  )}
                  <span
                    className={
                      missingFor.size ? "text-amber-900" : "text-slate-600"
                    }
                  >
                    {missingFor.size ? "Required by " : ""}
                    {[...(missingFor.size ? missingFor : documents)].join(", ")}
                  </span>
                </div>
              );
            })}
          </section>
        )}
        {!!library.length && (
          <button
            type="button"
            disabled={
              dirty ||
              busy ||
              !review?.hash ||
              !!incomplete.length ||
              !selectedMasters.length ||
              chosen.length !== selectedMasters.length
            }
            className={button}
            onClick={generate}
          >
            Generate selected ({selectedMasters.length})
          </button>
        )}
      </details>
      {generated.length > 0 && (
        <p>
          Review the saved version before signing. Generate a new version after
          changing contract terms.
        </p>
      )}
      {generated.map((d) => (
        <div
          key={d.url}
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <label>
            <input
              type="checkbox"
              disabled={
                !d.current ||
                sessions.some((s) => s.source_storage_ref === d.url)
              }
              checked={checked.includes(d.url)}
              onChange={() => setChecked(toggle(checked, d.url))}
            />{" "}
            {d.name} {!d.current && " · Update required"} ·{" "}
            {d.url.split("/").pop()?.slice(0, 8)}
          </label>
          <button
            type="button"
            className={button}
            onClick={() => run(() => openEmployerDocument(d))}
          >
            Preview PDF
          </button>
        </div>
      ))}
      <p>
        Choose generated PDFs above or select saved uploads below. Each PDF
        needs an approved signature mapping.
      </p>
      <button
        type="button"
        className={button}
        disabled={!ready}
        onClick={() => start(targets)}
      >
        Sign in person ({targets.length})
      </button>
      {sessions.map((s) => {
        const doc = docs.find((d) => d.url === s.source_storage_ref);
        return (
          <div key={s.id} className="space-y-2 border-t py-2">
            <strong>{doc?.name || "Contract PDF"}</strong> ·{" "}
            {s.status.replace(/_/g, " ")} · {s.id.slice(0, 8)}
            {s.status === "COMPLETED" ? (
              <>
                <p className="break-all text-xs">
                  {new Date(s.completed_at!).toLocaleString()} · SHA-256{" "}
                  {s.final_sha256}
                </p>
                <button
                  type="button"
                  disabled={busy}
                  className={button}
                  onClick={() =>
                    run(async () =>
                      download(
                        await fetchSigned(s),
                        reference + "-" + s.id + ".pdf",
                      ),
                    )
                  }
                >
                  Download signed PDF
                </button>
                <button
                  type="button"
                  className={button}
                  onClick={() => {
                    const tab = window.open("about:blank", "_blank");
                    if (!tab) {
                      setError("Allow the print preview window.");
                      return;
                    }
                    tab.opener = null;
                    void run(async () => {
                      try {
                        const url = URL.createObjectURL(await fetchSigned(s));
                        tab.location.replace(url);
                        setTimeout(() => URL.revokeObjectURL(url), 300000);
                      } catch (e) {
                        tab.close();
                        throw e;
                      }
                    });
                  }}
                >
                  View / print
                </button>
              </>
            ) : (
              doc &&
              pending.includes(s) && (
                <button
                  type="button"
                  disabled={dirty || busy}
                  className={button}
                  onClick={() => start([doc])}
                >
                  Resume signing
                </button>
              )
            )}
          </div>
        );
      })}
      {done > 0 && (
        <button
          type="button"
          className={button}
          disabled={busy}
          onClick={exportSigned}
        >
          Download signed PDFs as ZIP
        </button>
      )}
      {!!active.length && (
        <InPersonSigningWorkflow
          contractRefCode={reference}
          documents={docs}
          selectedDocuments={active}
          signerNames={{
            EMPLOYER: employer,
            HELPER: worker,
            AGENCY: representative,
          }}
          isOpen
          onClose={() => {
            setActive([]);
            setChecked([]);
            refresh();
          }}
          onStatusesChange={ignoreStatus}
        />
      )}
    </section>
  );
}
function ignoreStatus() {}
