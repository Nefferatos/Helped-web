import { getDocument, PDFWorker } from "pdfjs-dist";
import Worker from "pdfjs-dist/build/pdf.worker.min.mjs?worker";
import { getAgencyAdminAuthHeaders } from "./agencyAdminAuth";
import { getEmployerDocumentUrl } from "./employerPdf";
import { readAgreementAmounts } from "./agreementAmounts";

export async function scanAgreement(
  files: { name: string; url: string; category: string }[],
  reference: string,
  employer: string,
  signal: AbortSignal,
) {
  const matches = files.filter(
    (file) =>
      !/^Service agreement - Template - .+\.pdf$/i.test(file.name) &&
      !/ - Fillable revision \d+\.pdf$/i.test(file.name) &&
      !/^(?:Review 3 - Service agreement|Service Agreement 2027 - .+|Service Agreement - .+ - v[0-9]+)\.pdf$/i.test(file.name) &&
      /\.pdf$/i.test(file.name) &&
      (/service\s+agreement/i.test(file.name) ||
        /standard contract between employer & employment agency/i.test(
          file.category,
        )),
  );
  if (!matches.length) return;
  if (matches.length !== 1) throw Error("Multiple agreements");
  const path = getEmployerDocumentUrl(matches[0].url);
  if (!path.startsWith("/api/employer-files/view?"))
    throw Error("Unsupported file location");
  const response = await fetch(path, {
    headers: getAgencyAdminAuthHeaders(),
    signal,
    cache: "no-store",
  });
  if (!response.ok) throw Error("Could not read agreement");
  const data = await response.arrayBuffer();
  signal.throwIfAborted();
  const port = new Worker();
  const worker = new PDFWorker({ port } as unknown as ConstructorParameters<
    typeof PDFWorker
  >[0]);
  const task = getDocument({ data, worker });
  const stop = () => {
    void task.destroy().catch(() => undefined);
  };
  signal.addEventListener("abort", stop, { once: true });
  try {
    const pdf = await task.promise;
    if (pdf.numPages !== 6) throw Error("Unexpected page count");
    const page = await pdf.getPage(1);
    const view = page.getViewport({ scale: 1 });
    const text = (await page.getTextContent()).items
      .map((i) => ("str" in i ? i.str : ""))
      .join("")
      .toLowerCase()
      .replace(/[^a-z]/g, "");
    if (
      Math.abs(view.width - 595) > 2 ||
      Math.abs(view.height - 842) > 2 ||
      !text.includes("totalpackagefee") ||
      !text.includes("placementfee")
    )
      throw Error("Unexpected agreement layout");
    const entries = (await page.getAnnotations())
      .filter(
        (a) => a.subtype === "FreeText" && a.rect && !(a.annotationFlags & 35),
      )
      .map((a) => {
        const [x, y] = view.convertToViewportPoint(a.rect[0], a.rect[3]);
        return { x, y, text: String(a.contentsObj?.str ?? a.contents ?? "") };
      });
    return readAgreementAmounts(entries, reference, employer);
  } finally {
    signal.removeEventListener("abort", stop);
    await task.destroy().catch(() => undefined);
    worker.destroy();
    port.terminate();
  }
}
