import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { Download, FileText } from "lucide-react";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import { buildContractData, documentValues, packFilename, renderContractPack, type ContractSource } from "@/lib/contractPack";
import { loadPage } from "@/lib/fdwReview";
import { downloadBlob } from "@/lib/employerPdf";
import { reviewEdition } from "@/lib/contractPermit";

// This page never attaches a file or saves an employer. All reads use the
// signed-in agency session and the existing record and template permissions.
async function read(path: string, signal: AbortSignal) {
  const response = await fetch("/api/" + path, { method: "GET", cache: "no-store", signal, headers: getAgencyAdminAuthHeaders() });
  if (!response.ok) throw Error("Could not access this contract. Check your agency sign-in.");
  return response.json();
}

async function currentPack(ref: string, signal: AbortSignal) {
  const { admin } = await read("agency-auth/me", signal);
  if (Number(admin?.agencyId ?? admin?.agency_id) !== 1) throw Error("This document is unavailable for this agency.");
  const { employer: record } = await read("employers/" + encodeURIComponent(ref), signal);
  if (!record || String(record.refCode) !== ref || !record.maid || !record.employer || !record.agency)
    throw Error("Cannot verify the contract reference.");
  const source: ContractSource = {
    agencyId: 1, agency: record.agency, maid: record.maid, employer: record.employer,
    spouse: record.spouse ?? {}, familyMembers: record.familyMembers ?? [],
  };
  const wpId = source.agency.wpApplicationId;
  const linked = wpId ? (await read("work-permit-applications/" + encodeURIComponent(String(wpId)), signal)).application?.application_data : undefined;
  if (wpId && !linked) throw Error("Unable to verify the linked work permit.");
  const { companyProfile } = await read("company", signal);
  const pack=buildContractData(source, companyProfile ?? {}, [], linked);
  const draft=record.agency.documentAutomation?.entries?.[12];
  if(draft?.overrides){
    const {applyOverrides}=await import("@/lib/contractAutomation");
    pack.overrides[12]=applyOverrides(pack,12,draft.overrides);
  }
  return pack;
}

export default function HandoverDownload() {
  const {refCode = ""} = useParams();
  return <Handover key={refCode} reference={refCode} />;
}

function Handover({ reference }: {reference: string}) {
  const [info,setInfo] = useState<{name:string; caseId:string}>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => {
    const initial = new AbortController();
    currentPack(reference, initial.signal).then(pack => {
      if (!initial.signal.aborted) setInfo({name:packFilename(pack,12), caseId:pack.data.applicationReference});
    }).catch(() => {
      if (!initial.signal.aborted) setError("This handover is unavailable. Check your agency access and the linked contract.");
    });
    return () => { initial.abort(); request.current?.abort(); };
  },[reference]);

  async function download(word: boolean) {
    if (!info || busy) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    try {
      const pack = await currentPack(reference, controller.signal);
      if (packFilename(pack,12) !== info.name || pack.data.applicationReference !== info.caseId)
        throw Error("The contract changed. Refresh before downloading.");
      const file = word
        ? await (await import("@/lib/handoverWord")).handoverWord(documentValues(pack,12))
        : (await renderContractPack(pack,loadPage,undefined,[12],true)).get(12);
      if (!file?.size) throw Error("Could not generate the handover.");
      if (!controller.signal.aborted) downloadBlob(word ? info.name.replace(/\.pdf$/, ".docx") : info.name, file);
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Download failed. Refresh and retry.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return <main className="min-h-screen bg-slate-50 flex items-center justify-center p-5">
    <section className="max-w-xl w-full rounded-2xl border bg-white shadow-sm p-7 sm:p-10">
      <div className="flex items-center gap-2 text-sm font-semibold text-teal-800"><FileText size={20}/>{reviewEdition} Review Edition</div>
      <h1 className="mt-4 text-3xl font-bold text-slate-900">Handover form</h1>
      {info ? <>
        <p className="mt-2 text-slate-600">Case {info.caseId} · Unsigned draft</p>
        <p className="mt-6 break-words font-medium">{info.name}</p>
        <div className="flex flex-wrap gap-3 mt-4">
          <button disabled={busy} className="flex items-center gap-2 bg-teal-800 text-white px-4 py-3 rounded-lg font-semibold disabled:opacity-50" onClick={() => void download(false)}><Download size={17}/>Download editable PDF</button>
          <button disabled={busy} className="border px-4 py-3 rounded-lg font-semibold text-slate-800 disabled:opacity-50" onClick={() => void download(true)}>Download Word</button>
        </div>
        <p className="mt-5 text-sm text-slate-600">Each download uses the current contract details. Edit the downloaded copy and use Save As to keep the fields editable. This page makes no changes to the case.</p>
      </> : !error && <p role="status">Checking contract access…</p>}
      {busy && <p role="status">Preparing download…</p>}
      {error && <p className="mt-4 text-red-700" role="alert">{error}</p>}
    </section>
  </main>;
}
