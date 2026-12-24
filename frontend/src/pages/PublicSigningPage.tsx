import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";
import { useParams } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  PenLine,
  ShieldCheck,
  Type,
} from "lucide-react";
import * as pdfjsLib from "pdfjs-dist";
import PdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?worker";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import { getClientAuthHeaders } from "@/lib/clientAuth";
import {
  ESIGN_CONSENT_TEXT,
  ESIGN_CONSENT_VERSION,
  validateSignatureSubmissionPayload,
  type SignatureMethod,
  type SignatureSubmissionPayload,
  type SigningLinkStatus,
} from "../../../shared/esignature";
import type { InPersonFieldMapping } from "../../../shared/in-person-esignature";

const createPdfWorker = () => new pdfjsLib.PDFWorker(
  { port: new PdfWorker() } as unknown as ConstructorParameters<typeof pdfjsLib.PDFWorker>[0],
);

type SignatureCanvasHandle = {
  clear: () => void;
  getDataUrl: () => string;
};

const SignatureCanvas = ({
  canvasRef,
  onChange,
}: {
  canvasRef: RefObject<SignatureCanvasHandle>;
  onChange?: (signature: string | null) => void;
}) => {
  const elementRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const hasInkRef = useRef(false);
  const lastRef = useRef({ x: 0, y: 0 });

  const resize = () => {
    const canvas = elementRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
    const context = canvas.getContext("2d");
    if (!context) return;
    context.scale(ratio, ratio);
    context.lineWidth = 2.2;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#0f172a";
  };

  useEffect(() => {
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useImperativeHandle(canvasRef, () => ({
    clear: () => {
      const canvas = elementRef.current;
      const context = canvas?.getContext("2d");
      if (!canvas || !context) return;
      context.clearRect(0, 0, canvas.width, canvas.height);
      hasInkRef.current = false;
      onChange?.(null);
    },
    getDataUrl: () => {
      const canvas = elementRef.current;
      if (!canvas || !hasInkRef.current) {
        throw new Error("Draw your signature before submitting.");
      }
      return canvas.toDataURL("image/png");
    },
  }), [onChange]);

  const point = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = elementRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const start = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = elementRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    hasInkRef.current = true;
    lastRef.current = point(event);
  };

  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = elementRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const next = point(event);
    context.beginPath();
    context.moveTo(lastRef.current.x, lastRef.current.y);
    context.lineTo(next.x, next.y);
    context.stroke();
    lastRef.current = next;
  };

  const stop = () => {
    drawingRef.current = false;
    const canvas = elementRef.current;
    if (canvas && hasInkRef.current) onChange?.(canvas.toDataURL("image/png"));
  };

  return (
    <canvas
      ref={elementRef}
      className="h-48 w-full touch-none rounded-xl border border-slate-300 bg-white"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
      aria-label="Draw your electronic signature"
    />
  );
};

const MappedPdfPreview = ({ pdfUrl, fields, signatureImage, typedSignature, signerName }: {
  pdfUrl: string;
  fields: InPersonFieldMapping[];
  signatureImage: string | null;
  typedSignature: string;
  signerName: string;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pdf, setPdf] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let live = true;
    let task: pdfjsLib.PDFDocumentLoadingTask | null = null;
    setLoading(true);
    setLoadError("");
    setPdf(null);
    setPageIndex(0);
    void (async () => {
      try {
        const response = await fetch(pdfUrl);
        if (!response.ok) throw new Error("Could not load the PDF preview.");
        task = pdfjsLib.getDocument({ data: new Uint8Array(await response.arrayBuffer()), worker: createPdfWorker() });
        const loadedPdf = await task.promise;
        if (live) setPdf(loadedPdf);
        else await loadedPdf.destroy();
      } catch (cause) {
        if (live) setLoadError(cause instanceof Error ? cause.message : "Could not load the PDF preview.");
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => { live = false; if (task) void task.destroy(); };
  }, [pdfUrl]);

  useEffect(() => {
    if (!pdf) return;
    let live = true;
    let renderTask: pdfjsLib.RenderTask | undefined;
    void (async () => {
      try {
        const page = await pdf.getPage(pageIndex + 1);
        const viewport = page.getViewport({ scale: 1.4 });
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        if (!canvas || !context || !live) return;
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        renderTask = page.render({ canvasContext: context, viewport });
        await renderTask.promise;
      } catch (cause) {
        if (live) setLoadError(cause instanceof Error ? cause.message : "Could not render the PDF page.");
      }
    })();
    return () => { live = false; renderTask?.cancel(); };
  }, [pdf, pageIndex]);

  const pageFields = fields.filter((field) => field.pageIndex === pageIndex);
  return <div className="mt-3 overflow-hidden rounded-xl border border-slate-300 bg-slate-100">
    <div className="flex items-center justify-between border-b border-slate-300 bg-white px-3 py-2 text-sm">
      <button type="button" disabled={!pdf || pageIndex === 0} onClick={() => setPageIndex((value) => Math.max(0, value - 1))} className="rounded-md border px-3 py-1.5 font-semibold disabled:opacity-40">Previous</button>
      <span className="font-semibold text-slate-700">{pdf ? `Page ${pageIndex + 1} of ${pdf.numPages}` : "Document preview"}</span>
      <button type="button" disabled={!pdf || pageIndex + 1 >= (pdf?.numPages ?? 0)} onClick={() => setPageIndex((value) => Math.min((pdf?.numPages ?? 1) - 1, value + 1))} className="rounded-md border px-3 py-1.5 font-semibold disabled:opacity-40">Next</button>
    </div>
    {loadError ? <p role="alert" className="p-4 text-sm text-rose-800">{loadError}</p> : loading ? <div className="flex h-64 items-center justify-center gap-2 text-sm text-slate-600"><Loader2 className="h-5 w-5 animate-spin" /> Loading mapped PDF…</div> : <div className="max-h-[70vh] overflow-auto p-3">
      <div className="relative mx-auto w-full max-w-3xl bg-white shadow-md">
        <canvas ref={canvasRef} className="block h-auto w-full" aria-label={`PDF page ${pageIndex + 1}`} />
        <div className="pointer-events-none absolute inset-0">
          {pageFields.map((field) => <div key={field.id} aria-label={field.label || field.type.replaceAll("_", " ")} className="absolute overflow-hidden border-2 border-emerald-700 bg-emerald-300/30 p-0.5 text-[9px] font-bold leading-tight text-emerald-950 shadow-sm sm:text-[11px]" style={{ left: `${field.x * 100}%`, top: `${field.y * 100}%`, width: `${field.width * 100}%`, height: `${field.height * 100}%` }}>
            {field.type !== "SIGNATURE" && <span className="absolute left-0.5 top-0.5 z-10 rounded bg-white/90 px-1 py-0.5">{field.label || field.type.replaceAll("_", " ")}</span>}
            {field.type === "SIGNATURE" && signatureImage && <img src={signatureImage} alt="Signature placement preview" className="h-full w-full object-contain" />}
            {field.type === "SIGNATURE" && !signatureImage && typedSignature.trim() && <span className="flex h-full items-center justify-center text-lg italic" style={{ fontFamily: '"Segoe Script", "Brush Script MT", "Comic Sans MS", cursive' }}>{typedSignature.trim()}</span>}
            {field.type === "PRINTED_NAME" && <span className="flex h-full items-end px-1 pb-0.5 pt-3 text-[10px] sm:text-xs">{signerName}</span>}
            {field.type === "SIGNING_DATE" && <span className="flex h-full items-end px-1 pb-0.5 pt-3 text-[10px] sm:text-xs">{new Date().toLocaleDateString("en-SG", { timeZone: "Asia/Singapore" })}</span>}
          </div>)}
        </div>
      </div>
    </div>}
    <div className="border-t border-slate-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-950">
      {pageFields.length ? "Your mapped signature fields are highlighted here. Once entered, your drawn or typed signature previews in the signature box and is saved there after confirmation." : fields.length ? "There are no mapped signature fields on this page. Use the page controls to find the highlighted signing position." : "No signer fields were returned for this document. Contact the agency before signing."}
    </div>
  </div>;
};

const randomNonce = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

const PublicSigningPage = () => {
  const { token = "" } = useParams();
  const [status, setStatus] = useState<SigningLinkStatus | null>(null);
  const [grant, setGrant] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [signatureMethod, setSignatureMethod] = useState<SignatureMethod>("DRAWN");
  const [typedSignature, setTypedSignature] = useState("");
  const [signaturePreview, setSignaturePreview] = useState<string | null>(null);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const canvasRef = useRef<SignatureCanvasHandle>(null);

  const authHeaders = () => {
    if (status?.signerRole === "EMPLOYER") return getClientAuthHeaders();
    if (status?.signerRole === "AGENCY") return getAgencyAdminAuthHeaders();
    return {};
  };

  const routePrefix = () => {
    if (status?.signerRole === "EMPLOYER") return "/employer";
    if (status?.signerRole === "AGENCY") return "/agency";
    return "";
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(
          `/api/public/signing/${encodeURIComponent(token)}/status`,
        );
        const body = await response.json() as SigningLinkStatus & { error?: string };
        if (!response.ok) throw new Error(body.error || "This signing link is invalid.");
        if (!cancelled) setStatus(body);
      } catch (cause) {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "Could not load this signing link.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!status && error) document.title = "Signing link unavailable | AT The Agency Singapore";
  }, [error, status]);

  useEffect(() => {
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  useEffect(() => {
    if (!status || status.signerStatus === "SIGNED") return;
    let live = true;
    const loadDocument = async () => {
      setBusy(true);
      setError("");
      if (status.signerRole === "AGENCY" && !authHeaders().Authorization) {
        setError("Sign in to the agency admin portal, then return to this signing link.");
        setBusy(false);
        return;
      }
      try {
        const prefix = status.signerRole === "EMPLOYER" ? "/employer" : status.signerRole === "AGENCY" ? "/agency" : "";
        const response = await fetch(
          `/api/public/signing/${encodeURIComponent(token)}${prefix}/pdf?grant=${encodeURIComponent(token)}`,
          { headers: authHeaders(), cache: "no-store" },
        );
        if (!response.ok) {
          const detail = await response.json().catch(() => ({})) as { error?: string };
          throw new Error(detail.error || "Could not load the document.");
        }
        const nextPdfUrl = URL.createObjectURL(await response.blob());
        if (!live) { URL.revokeObjectURL(nextPdfUrl); return; }
        setPdfUrl(nextPdfUrl);
        setGrant(token);
      } catch (cause) {
        if (live) setError(cause instanceof Error ? cause.message : "Could not load the document.");
      } finally {
        if (live) setBusy(false);
      }
    };
    void loadDocument();
    return () => { live = false; };
  }, [status?.signerId, status?.signerRole, status?.signerStatus, token]);

  const submitSignature = async () => {
    if (!status || !grant) return;
    setBusy(true);
    setError("");
    try {
      let signatureImageDataUrl: string | undefined;
      if (signatureMethod === "DRAWN") {
        signatureImageDataUrl = canvasRef.current?.getDataUrl();
      }
      const payload: SignatureSubmissionPayload = {
        grant,
        submissionNonce: randomNonce(),
        signatureMethod,
        typedSignature:
          signatureMethod === "TYPED" ? typedSignature.trim() : undefined,
        signatureImageDataUrl,
        consentAccepted: true,
        consentVersion: ESIGN_CONSENT_VERSION,
      };
      const validationError = validateSignatureSubmissionPayload(payload);
      if (validationError) throw new Error(validationError);
      const response = await fetch(
        `/api/public/signing/${encodeURIComponent(token)}${routePrefix()}/submit`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
          body: JSON.stringify(payload),
        },
      );
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error || "Could not submit your signature.");
      setSubmitted(true);
      setConfirmOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not submit your signature.");
    } finally {
      setBusy(false);
    }
  };

  const continueToSignatureConfirmation = () => {
    setError("");
    if (signatureMethod === "DRAWN") {
      try {
        setSignaturePreview(canvasRef.current?.getDataUrl() ?? null);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Draw your signature before continuing.");
        return;
      }
    }
    setConfirmOpen(true);
  };

  if (!status && !error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <section className="mx-auto max-w-5xl rounded-2xl border border-slate-200 bg-white shadow-sm">
        <header className="border-b border-slate-200 p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-950">Electronic signature</h1>
              {status && (
                <div>
                  <p className="mt-1 text-sm text-slate-600">
                    {status.documentName} · {status.signerRole.toLowerCase()} signer
                  </p>
                  <p className="mt-1 text-xs text-slate-500">This private signing link opens the document directly. No email verification code is needed.</p>
                  {status.mappingVersion !== undefined && <p className="mt-1 text-xs font-semibold text-emerald-800">Approved mapping v{status.mappingVersion} loaded · {status.mappedFields?.length ?? 0} signer field{status.mappedFields?.length === 1 ? "" : "s"} highlighted in the preview</p>}
                </div>
              )}
            </div>
          </div>
          {status?.legalReviewStatus !== "APPROVED" && (
            <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <strong>Technical preview:</strong> legal review is pending. Signing is disabled until the workflow has been approved for production use.
            </div>
          )}
        </header>

        {error && (
          <div role="alert" className="m-5 flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {!status ? (
          <div className="p-7 text-sm text-slate-700">This signing link could not be loaded.</div>
        ) : submitted || status.signerStatus === "SIGNED" ? (
          <div className="p-7 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
            <h2 className="mt-4 text-xl font-bold text-slate-950">Signature submitted</h2>
            <p className="mt-2 text-sm text-slate-600">
              Your signature has been recorded. The document will be completed when all required signers have signed.
            </p>
          </div>
        ) : !grant ? (
          <div className="flex min-h-64 items-center justify-center gap-2 p-7 text-sm text-slate-600" role="status">
            {busy && <Loader2 className="h-5 w-5 animate-spin text-emerald-700" />}
            {busy ? "Opening your secure signing link…" : "The document could not be opened. Please contact the agency."}
          </div>
        ) : (
          <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,.8fr)]">
            <section>
              <h2 className="text-lg font-bold text-slate-950">Review the document</h2>
              {pdfUrl ? (
                <MappedPdfPreview pdfUrl={pdfUrl} fields={status.mappedFields ?? []} signatureImage={signatureMethod === "DRAWN" ? signaturePreview : null} typedSignature={signatureMethod === "TYPED" ? typedSignature : ""} signerName={status.signerName} />
              ) : (
                <div className="mt-3 flex h-64 items-center justify-center rounded-xl border border-slate-300">
                  <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
                </div>
              )}
            </section>

            <section className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-950">Add your signature</h2>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSignatureMethod("DRAWN")}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold ${signatureMethod === "DRAWN" ? "border-emerald-700 bg-emerald-50 text-emerald-900" : "border-slate-300 text-slate-700"}`}
                  >
                    <PenLine className="h-4 w-4" /> Draw
                  </button>
                  <button
                    type="button"
                    onClick={() => setSignatureMethod("TYPED")}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold ${signatureMethod === "TYPED" ? "border-emerald-700 bg-emerald-50 text-emerald-900" : "border-slate-300 text-slate-700"}`}
                  >
                    <Type className="h-4 w-4" /> Type
                  </button>
                </div>
              </div>

              {signatureMethod === "DRAWN" ? (
                <div>
                  <SignatureCanvas canvasRef={canvasRef} onChange={setSignaturePreview} />
                  <button
                    type="button"
                    onClick={() => canvasRef.current?.clear()}
                    className="mt-2 text-sm font-semibold text-slate-700 underline"
                  >
                    Clear signature
                  </button>
                </div>
              ) : (
                <input
                  value={typedSignature}
                  onChange={(event) => setTypedSignature(event.target.value.slice(0, 120))}
                  placeholder="Type your full name"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-xl"
                />
              )}

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-300 bg-slate-50 p-4 text-sm leading-6 text-slate-800">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(event) => setConsentAccepted(event.target.checked)}
                  className="mt-1 h-4 w-4"
                />
                <span>{ESIGN_CONSENT_TEXT}</span>
              </label>

              <button
                type="button"
                onClick={continueToSignatureConfirmation}
                disabled={
                  busy ||
                  !consentAccepted ||
                  status.legalReviewStatus !== "APPROVED"
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white disabled:opacity-60"
              >
                <PenLine className="h-4 w-4" /> Continue to signature confirmation
              </button>
            </section>
          </div>
        )}

        {confirmOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
              <h2 className="text-xl font-bold text-slate-950">Confirm electronic signature</h2>
              <p className="mt-3 text-sm leading-6 text-slate-700">
                Your signature will be placed in the highlighted field on the PDF. Select Confirm and submit to finish signing after reviewing the complete document.
              </p>
              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="flex-1 rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void submitSignature()}
                  disabled={busy}
                  className="flex-1 rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white disabled:opacity-60"
                >
                  {busy ? "Submitting…" : "Confirm and submit"}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
};

export default PublicSigningPage;
