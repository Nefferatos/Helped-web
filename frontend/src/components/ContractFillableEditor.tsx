import {contractPdfChanges,type ContractDelta} from "@/lib/contractPdfChanges";
import { agencyTemplates as titles, agencyPdf } from "@/lib/agencyTemplates";
import { useEffect, useState } from "react";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import WorkPermitPdfEditor from "./WorkPermitPdfEditor";
import {
  readDraft,
  exportDraft,
  type Values,
} from "@/lib/workPermitEditablePdf";
import { storedDocument } from "@/lib/employerPdf";
import { openFields, fillableId } from "@/lib/contractFillable";
import { loadPage } from "@/lib/fdwReview";
import { prepareContract } from "@/lib/prepareContract";
import {
  renderContractPack,
  type ContractSource,
} from "@/lib/contractPack";
import type { ContractAttachment } from "@/lib/contractPermit";
import { applyOverrides, type DraftPlan } from "@/lib/contractAutomation";

async function loadEditor(blob: Blob, id: number) {
  const fields = await openFields(blob);
  if (!fields) {
    if (id !== 1) return null;
    const draft = await readDraft(
      new File([blob], "draft.pdf", { type: "application/pdf" }),
    ).catch(() => null);
    if (!draft) return null;
    return {
      draft,
      count: 1,
      page: async () => draft,
      save: (values: Values) =>
        exportDraft(draft.base, values, draft.fields, "editable"),
    };
  }
  const native = fields;
  GlobalWorkerOptions.workerSrc = worker;
  async function paint(data: ArrayBuffer, index: number) {
    const task = getDocument({
      data: new Uint8Array(data),
      isEvalSupported: false,
      verbosity: 0,
    });
    try {
      const p = await (await task.promise).getPage(index + 1);
      const viewport = p.getViewport({ scale: 3 });
      if (viewport.width * viewport.height > 16000000)
        throw Error("This page exceeds the supported template size.");
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await p.render({ canvasContext: canvas.getContext("2d")!, viewport })
        .promise;
      return canvas;
    } finally {
      await task.destroy();
    }
  }
  async function page(index: number) {
    const base = await paint(native.preview.slice().buffer, index);
    const source = await paint(await blob.arrayBuffer(), index);
    return {
      base,
      source,
      fields: native.layouts[index],
      values: native.values,
    };
  }
  return {
    draft: await page(0),
    page,
    count: fields.layouts.length,
    save: fields.save,
  };
}

export default function ContractFillableEditor({
  file,
  source,
  plan,
  close,
  save,
}: {
  file: ContractAttachment;
  source: ContractSource;
  plan: DraftPlan;
  close: () => void;
  save: (pdf: Blob,delta?:ContractDelta) => Promise<void>;
}) {
  const id = fillableId(file);
  const [updateDetails,setUpdateDetails]=useState(true);
  const [fresh, setFresh] = useState(false);
  const [editor, setEditor] =
    useState<Awaited<ReturnType<typeof loadEditor>>>();
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    async function open() {
      if (!id) throw Error("Choose an unsigned contract form.");
      if (!fresh) return loadEditor(await storedDocument(file), id);
      const { pack, original } = await prepareContract(source, signal);
      pack.overrides[id] = applyOverrides(pack, id, plan.overrides[id] ?? {});
      if(id===5||id>=16)return loadEditor(await agencyPdf(id,pack),id);
      const copy = (
        await renderContractPack(
          pack,
          loadPage,
          id === 1 ? await original() : undefined,
          [id],
          true,
        )
      ).get(id);
      if (!copy) throw Error("Could not prepare this form.");
      return loadEditor(copy, id);
    }
    void open()
      .then((value) => {
        if (!signal.aborted) setEditor(value);
      })
      .catch((e) => {
        if (!signal.aborted)
          setError(e instanceof Error ? e.message : "Unable to open the PDF.");
      });
    return () => controller.abort();
  }, [file, fresh, id, source, plan]);
  if (editor)
    return (
      <WorkPermitPdfEditor
        initialDraft={editor.draft}
        contractLayout={{
          title: fresh ? titles[id] + " (new copy from contract)" : file.name,
          updateDetails,toggleDetails:setUpdateDetails,
          count: editor.count,
          page: editor.page,
        }}
        onClose={close}
        onSave={async (_,values)=>{
          const delta=updateDetails?contractPdfChanges(id,source,editor.draft.values,values):undefined;
          if(delta && (delta.changes.length||delta.local.length)){
            const message=[
              "Save a new PDF revision for case "+String(source.agency.caseReferenceNumber)+"?",
              delta.changes.length?"Update Contract Details for this case only\n"+delta.changes.join("\n"):"",
              delta.local.length?"PDF only\n"+delta.local.join(", "):"",
              "Existing signatures and master profiles stay unchanged."
            ].filter(Boolean).join("\n\n");
            if(!window.confirm(message))throw Error("No changes saved. Review the fields or uncheck Update Contract Details to save only the PDF.");
          }
          await save(await editor.save(values),delta?.changes.length?delta:undefined);
        }}
      />
    );
  return (
    <div className="mx-auto max-w-xl space-y-4 rounded-lg bg-white p-6 shadow">
      <button className="text-blue-800" onClick={close}>
        Back to contract documents
      </button>
      <h2 className="font-bold">{file.name}</h2>
      {error ? (
        <p role="alert">{error}</p>
      ) : editor === null ? (
        <>
          <p>
            This PDF has no supported editable fields. You can create a separate
            unsigned {titles[id]} from the current contract. Marks, signatures
            and edits from the uploaded file will stay only in the original.
          </p>
          {!fresh && (
            <button
              className="rounded bg-blue-800 p-3 text-white"
              onClick={() => {
                setEditor(undefined);
                setFresh(true);
              }}
            >
              Create fillable copy from contract
            </button>
          )}
        </>
      ) : (
        <p role="status">Opening PDF…</p>
      )}
    </div>
  );
}
