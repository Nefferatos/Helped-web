import { useCallback, useEffect, useState } from "react";
import { Search, FileSignature } from "lucide-react";
import { toast } from "sonner";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import { InPersonTemplateEditor } from "@/components/InPersonTemplateEditor";

type ContractDocument = { category?: string; fileUrl?: string; fileName?: string };
type EmployerResponse = { employer?: { documents?: ContractDocument[] }; error?: string };
type SourcePdf = { name: string; url: string; category: string };

export const ContractSignatureMappingSettings = ({ initialContractRefCode = "" }: { initialContractRefCode?: string }) => {
  const [contractRefCode, setContractRefCode] = useState(initialContractRefCode);
  const [loadedRefCode, setLoadedRefCode] = useState("");
  const [pdfs, setPdfs] = useState<SourcePdf[]>([]);
  const [selectedUrl, setSelectedUrl] = useState("");
  const [loading, setLoading] = useState(false);

  const loadContractPdfs = useCallback(async (reference: string) => {
    const normalized = reference.trim();
    if (!normalized) { toast.error("Enter an employer contract reference first."); return; }
    setLoading(true);
    setSelectedUrl("");
    try {
      const response = await fetch(`/api/employers/${encodeURIComponent(normalized)}`, { headers: getAgencyAdminAuthHeaders(), cache: "no-store" });
      const body = await response.json().catch(() => ({})) as EmployerResponse;
      if (!response.ok || !body.employer) throw new Error(body.error || "Could not load this agency contract.");
      const available = (body.employer.documents ?? [])
        .filter((document): document is Required<ContractDocument> => Boolean(document.fileUrl && document.fileName && /\.pdf$/i.test(document.fileName)))
        .map((document) => ({ name: document.fileName, url: document.fileUrl, category: document.category || "Contract document" }));
      setPdfs(available);
      setLoadedRefCode(normalized);
      if (!available.length) toast.message("No PDF documents are attached to this contract yet.");
    } catch (error) {
      setPdfs([]);
      setLoadedRefCode("");
      toast.error(error instanceof Error ? error.message : "Could not load contract PDFs.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (initialContractRefCode.trim()) void loadContractPdfs(initialContractRefCode);
  }, [initialContractRefCode, loadContractPdfs]);

  const selectedFile = pdfs.find((pdf) => pdf.url === selectedUrl) ?? null;

  return <section className="dash-automation" id="signature-field-mapping" aria-labelledby="signature-mapping-title">
    <div className="dash-automation-head">
      <div><p className="dash-kicker"><FileSignature size={14} /> Contract templates</p><h2 id="signature-mapping-title">Reusable contract templates</h2><p>Save signature and contract data fields once for a template version. The mapping is activated immediately and can be reused for contracts generated from that verified version; arbitrary uploaded PDFs never inherit it.</p></div>
      <FileSignature size={24} aria-hidden="true" />
    </div>
    <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(event) => { event.preventDefault(); void loadContractPdfs(contractRefCode); }}>
      <label className="min-w-52 flex-1 text-xs font-semibold text-slate-700">Employer contract reference
        <input value={contractRefCode} onChange={(event) => setContractRefCode(event.target.value)} className="mt-1 block min-h-10 w-full rounded border border-slate-300 bg-white px-3 text-sm" placeholder="Enter a case reference" />
      </label>
      <button type="submit" disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded bg-slate-800 px-4 text-sm font-bold text-white disabled:opacity-50"><Search size={15} />{loading ? "Loading…" : "Find contract PDFs"}</button>
    </form>
    {loadedRefCode && <div className="mt-3">
      <label className="block text-xs font-semibold text-slate-700">PDF template source
        <select value={selectedUrl} onChange={(event) => setSelectedUrl(event.target.value)} className="mt-1 block min-h-10 w-full rounded border border-slate-300 bg-white px-3 text-sm">
          <option value="">Choose an exact PDF</option>
          {pdfs.map((pdf) => <option key={pdf.url} value={pdf.url}>{pdf.category} · {pdf.name}</option>)}
        </select>
      </label>
      {selectedFile && <InPersonTemplateEditor contractRefCode={loadedRefCode} file={selectedFile} />}
    </div>}
    <p className="mt-3 text-xs leading-5 text-slate-600">Saving creates a new immutable mapping version that is ready to use. Older mappings still waiting for review can be activated from the editor.</p>
  </section>;
};
