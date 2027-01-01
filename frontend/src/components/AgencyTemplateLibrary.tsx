import { sheets } from "@/lib/agencySheets";
import { useEffect, useRef, useState } from "react";
import {
  blankBiodata,
  agencyTemplates,
  agencyPdf,
  profilePdf,
  salarySchedule,
  templateCategories,
} from "@/lib/agencyTemplates";
import { applyOverrides, type DraftPlan } from "@/lib/contractAutomation";
import {
  reviewCategories,
  uploadPermitForms,
  type ContractAttachment,
} from "@/lib/contractPermit";
import { prepareContract } from "@/lib/prepareContract";
import type { ContractSource } from "@/lib/contractPack";
import { downloadBlob } from "@/lib/employerPdf";

export default function AgencyTemplateLibrary({
  source,
  plan,
  attach,
  disabled,
}: {
  source: ContractSource;
  plan: DraftPlan;
  attach: (file: ContractAttachment) => void;
  disabled: boolean;
}) {
  const [id, setId] = useState(1),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const current = useRef<ContractSource | undefined>(source);
  useEffect(() => {
    current.current = source;
    return () => {
      current.current = undefined;
    };
  }, [source]);
  async function make(action: "blank" | "filled" | "attach") {
    setBusy(true);
    setMessage("");
    try {
      const blank = action === "blank";
      const pack =
        blank || id === 14
          ? undefined
          : (await prepareContract(source, AbortSignal.timeout(45000))).pack;
      if (pack && plan.overrides[id])
        pack.overrides[id] = applyOverrides(pack, id, plan.overrides[id]);
      const blob =
        id === 14
          ? blank
            ? await blankBiodata()
            : await profilePdf(source)
          : id === 15
            ? await salarySchedule(pack)
            : await agencyPdf(id, pack);
      if (current.current !== source)
        throw Error(
          "The contract changed. Check the selected case and try again.",
        );
      const suffix = blank
        ? "Blank"
        : String(source.agency.caseReferenceNumber || "") +
          " - " +
          String(source.maid.name || "");
      const name =
        agencyTemplates[id] +
        " - Template - " +
        suffix.replace(/[^a-zA-Z0-9 _-]/g, "-").slice(0, 100) +
        (id === 15 ? ".xlsx" : ".pdf");
      if (action !== "attach") {
        downloadBlob(name, blob);
        return;
      }
      const [file] = await uploadPermitForms(
        [new File([blob], name, { type: blob.type })],
        String(source.agency.caseReferenceNumber),
      );
      if (current.current !== source)
        throw Error(
          "Contract changed during upload. Verify the case before attaching.",
        );
      attach({
        ...file,
        category: templateCategories[id] ?? reviewCategories[id],
      });
      setMessage("Added " + name + ". Save the contract to keep this copy.");
    } catch (e) {
      setMessage(
        e instanceof Error
          ? e.message
          : "Could not create template. Please retry.",
      );
    } finally {
      setBusy(false);
    }
  }
  const button =
    "rounded border border-blue-200 bg-white px-3 py-2 font-semibold text-blue-900 disabled:opacity-50";
  return (
    <details className="border-b border-blue-200 bg-slate-50 text-sm">
      <summary className="cursor-pointer px-4 py-2 font-semibold text-blue-950">
        Agency templates
      </summary>
      <div className="space-y-2 px-4 pb-4">
        <p>
          Add a copy, save the contract, then choose Edit Fillable on the PDF.
          The automatic set stays unchanged.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Agency template"
            disabled={busy || disabled}
            value={id}
            className="max-w-full rounded border bg-white p-2"
            onChange={(e) => {
              setId(Number(e.target.value));
              setMessage("");
            }}
          >
            {["Contract forms", "Agency drafts", "Internal worksheets"].map(
              (group, index) => (
                <optgroup key={group} label={group}>
                  {Object.entries(agencyTemplates)
                    .filter(
                      ([n]) =>
                        (sheets[+n]?.details ? 2 : sheets[+n] ? 1 : 0) ===
                        index,
                    )
                    .map(([n, label]) => (
                      <option key={n} value={n}>
                        {Number(n) < 14 ? n + ". " : ""}
                        {label}
                        {n === "12"
                          ? " (original layout)"
                          : n === "15"
                            ? " (Excel)"
                            : ""}
                      </option>
                    ))}
                </optgroup>
              ),
            )}
          </select>

          <button
            type="button"
            disabled={busy || disabled}
            onClick={() => void make("blank")}
            className={button}
          >
            Download blank
          </button>
          <button
            type="button"
            disabled={busy || disabled}
            className={button}
            onClick={() => void make("filled")}
          >
            Download filled
          </button>
          <button
            type="button"
            disabled={busy || disabled || !source.agency.caseReferenceNumber}
            className={button}
            onClick={() => void make("attach")}
          >
            Add to contract
          </button>
        </div>
        {sheets[id]?.details && (
          <p>
            Internal worksheet only. Use the approved original for signing or
            submission.
          </p>
        )}
        {id >= 16 && id <= 19 && (
          <p>Review draft. Verify charges, payments and totals before use.</p>
        )}
        {id === 14 && <p>Uses the linked worker’s saved biodata and photo.</p>}
        {id === 15 && (
          <p>
            Confirm actual payment dates, prorated salary, loan repayments and
            allowances before use.
          </p>
        )}
        {(message || busy) && (
          <p role="status">{busy ? "Preparing document…" : message}</p>
        )}
      </div>
    </details>
  );
}
