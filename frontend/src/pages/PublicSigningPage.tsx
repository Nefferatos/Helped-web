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
  FileText,
  Loader2,
  PenLine,
  ShieldCheck,
  Type,
} from "lucide-react";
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

type SignatureCanvasHandle = {
  clear: () => void;
  getDataUrl: () => string;
};

const SignatureCanvas = ({
  canvasRef,
}: {
  canvasRef: RefObject<SignatureCanvasHandle>;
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
    },
    getDataUrl: () => {
      const canvas = elementRef.current;
      if (!canvas || !hasInkRef.current) {
        throw new Error("Draw your signature before submitting.");
      }
      return canvas.toDataURL("image/png");
    },
  }));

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

const randomNonce = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

const PublicSigningPage = () => {
  const { token = "" } = useParams();
  const [status, setStatus] = useState<SigningLinkStatus | null>(null);
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [grant, setGrant] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [signatureMethod, setSignatureMethod] = useState<SignatureMethod>("DRAWN");
  const [typedSignature, setTypedSignature] = useState("");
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
    return () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    };
  }, [pdfUrl]);

  const sendCode = async () => {
    if (!status) return;
    if (
      (status.signerRole === "EMPLOYER" || status.signerRole === "AGENCY") &&
      !authHeaders().Authorization
    ) {
      setError(
        status.signerRole === "EMPLOYER"
          ? "Sign in to the employer portal, then return to this signing link."
          : "Sign in to the agency admin portal, then return to this signing link.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        `/api/public/signing/${encodeURIComponent(token)}${routePrefix()}/send-code`,
        {
          method: "POST",
          headers: authHeaders(),
        },
      );
      const body = await response.json() as { error?: string; emailHint?: string };
      if (!response.ok) throw new Error(body.error || "Could not send the one-time password.");
      setCodeSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send the one-time password.");
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async () => {
    if (!status) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        `/api/public/signing/${encodeURIComponent(token)}${routePrefix()}/verify`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...authHeaders(),
          },
          body: JSON.stringify({ code }),
        },
      );
      const body = await response.json() as { grant?: string; error?: string };
      if (!response.ok || !body.grant) {
        throw new Error(body.error || "Could not verify the one-time password.");
      }
      setGrant(body.grant);
      const pdfResponse = await fetch(
        `/api/public/signing/${encodeURIComponent(token)}${routePrefix()}/pdf?grant=${encodeURIComponent(body.grant)}`,
        {
          headers: authHeaders(),
          cache: "no-store",
        },
      );
      if (!pdfResponse.ok) {
        const detail = await pdfResponse.json().catch(() => ({})) as { error?: string };
        throw new Error(detail.error || "Could not load the document.");
      }
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      setPdfUrl(URL.createObjectURL(await pdfResponse.blob()));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not verify the one-time password.");
    } finally {
      setBusy(false);
    }
  };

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
                <p className="mt-1 text-sm text-slate-600">
                  {status.documentName} · {status.signerRole.toLowerCase()} signer
                </p>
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
        ) : !codeSent ? (
          <div className="p-5 sm:p-7">
            <p className="text-sm leading-6 text-slate-700">
              Verify your identity with a one-time password before reviewing and signing.
            </p>
            <button
              type="button"
              onClick={() => void sendCode()}
              disabled={busy || status.legalReviewStatus !== "APPROVED"}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              Send one-time password
            </button>
          </div>
        ) : !grant ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void verifyCode();
            }}
            className="p-5 sm:p-7"
          >
            <p className="text-sm text-slate-700">
              Enter the six-digit password sent to <strong>{status.emailHint}</strong>.
            </p>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              className="mt-5 w-full rounded-xl border border-slate-300 px-4 py-3 text-center text-2xl tracking-[0.4em]"
              placeholder="••••••"
            />
            <button
              type="submit"
              disabled={busy || code.length !== 6}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              Verify and open document
            </button>
          </form>
        ) : (
          <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,.8fr)]">
            <section>
              <h2 className="text-lg font-bold text-slate-950">Review the document</h2>
              {pdfUrl ? (
                <iframe
                  title="Document to sign"
                  src={pdfUrl}
                  className="mt-3 h-[70vh] w-full rounded-xl border border-slate-300"
                />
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
                  <SignatureCanvas canvasRef={canvasRef} />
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
                onClick={() => setConfirmOpen(true)}
                disabled={
                  busy ||
                  !consentAccepted ||
                  status.legalReviewStatus !== "APPROVED"
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white disabled:opacity-60"
              >
                <Download className="h-4 w-4" /> Review and submit signature
              </button>
            </section>
          </div>
        )}

        {confirmOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
              <h2 className="text-xl font-bold text-slate-950">Confirm electronic signature</h2>
              <p className="mt-3 text-sm leading-6 text-slate-700">
                Your signature and consent will be recorded for this document. Confirm only after reviewing the complete PDF.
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
