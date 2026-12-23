import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { Download, Mail, MessageCircle, Plus, ReceiptText, Search, WalletCards } from "lucide-react";
import { jsPDF } from "jspdf";
import { parsePhoneNumber, type Country } from "react-phone-number-input";
import { toast } from "sonner";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import { calculateFinanceLine, formatMoney, parseMoneyToCents, type FinanceLineInput } from "../../../shared/agency-finance";

type Placement = { contractRefCode: string; employerName: string; employerEmail: string; employerPhone: string; employerCountry?: string; maidName: string; maidReferenceCode: string };
type Line = FinanceLineInput & { subtotalCents: number; taxCents: number; totalCents: number };
type Quote = { id: string; quotation_number: string; employer_name_snapshot: string; employer_ref_code: string; maid_name_snapshot: string | null; total_cents: number; status: string; valid_until: string | null; created_at: string; agency_quotation_lines?: Array<{ description: string; quantity: number; unit_price_cents: number; discount_cents: number; tax_rate_bps: number; subtotal_cents: number; tax_cents: number; total_cents: number }>; converted_invoice_id?: string | null };
type Invoice = { id: string; invoice_number: string; quotation_id: string | null; employer_name_snapshot: string; employer_ref_code: string; maid_name_snapshot: string | null; total_cents: number; paid_cents: number; balance_cents: number; status: string; due_date: string | null; created_at: string; payments?: Array<Record<string, unknown>>; agency_invoice_lines?: Array<{ description: string; quantity: number; unit_price_cents: number; discount_cents: number; tax_rate_bps: number; subtotal_cents: number; tax_cents: number; total_cents: number }> };
type Receipt = { id: string; receipt_number: string; issued_at: string; payment?: Record<string, unknown> | null; invoice?: Invoice | null };
type FeeCategory = { id: string; name: string; default_tax_rate_bps: number };
type AgencyProfile = { name: string; licenseNo: string; address: string; phone: string; email: string };
type Tab = "quotations" | "invoices" | "payments" | "receipts";

const getJson = async <T,>(url: string): Promise<T> => {
  const response = await fetch(url, { headers: getAgencyAdminAuthHeaders() });
  const body = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw new Error(body.error || `Request failed (${response.status}).`);
  return body;
};
const postJson = async <T,>(url: string, body: unknown): Promise<T> => {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() }, body: JSON.stringify(body) });
  const payload = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status}).`);
  return payload;
};

const downloadPdf = (kind: string, number: string, employer: string, ref: string, lines: Line[], totalCents: number, agency: AgencyProfile = { name: "", licenseNo: "", address: "", phone: "", email: "" }, details: string[] = []) => {
  const pdf = new jsPDF();
  pdf.setTextColor(20); pdf.setFontSize(15); pdf.text(agency.name || "Agency", 14, 18);
  pdf.setFontSize(8); if (agency.licenseNo) pdf.text(`Registration: ${agency.licenseNo}`, 14, 24); if (agency.address) pdf.text(agency.address.slice(0, 120), 14, 29); if (agency.phone || agency.email) pdf.text([agency.phone, agency.email].filter(Boolean).join(" · ").slice(0, 120), 14, 34);
  pdf.setFontSize(19); pdf.text(kind, 14, 49);
  pdf.setFontSize(10); pdf.text(number, 14, 57); pdf.text(`Employer: ${employer}`.slice(0, 120), 14, 65); pdf.text(`Placement: ${ref}`, 14, 72);
  let y = 82;
  for (const detail of details) { pdf.setFontSize(9); pdf.text(detail.slice(0, 140), 14, y); y += 6; }
  y += 3;
  for (const line of lines) {
    if (y > 260) { pdf.addPage(); y = 20; }
    pdf.setFontSize(10); pdf.text(line.description.slice(0, 90), 14, y);
    pdf.text(`${line.quantity} × ${formatMoney(line.unitPriceCents)}`, 14, y + 6);
    pdf.text(formatMoney(line.totalCents), 165, y + 6, { align: "right" });
    y += 17;
  }
  pdf.setFontSize(13); pdf.text(`${kind === "Official Receipt" ? "Amount received" : "Total"}: ${formatMoney(totalCents)}`, 165, Math.min(y + 5, 280), { align: "right" });
  pdf.setFontSize(8); pdf.setTextColor(100); pdf.text("Prepared in Helped-web. For agency records.", 14, 285);
  pdf.save(`${number}.pdf`);
};

const lineFromRow = (line: Partial<Line>): Line => calculateFinanceLine({ description: String(line.description ?? ""), quantity: Number(line.quantity ?? 1), unitPriceCents: Number(line.unitPriceCents ?? 0), discountCents: Number(line.discountCents ?? 0), taxRateBps: Number(line.taxRateBps ?? 0) });

export default function AgencyFinancePage() {
  const [tab, setTab] = useState<Tab>("quotations");
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [agency, setAgency] = useState<AgencyProfile>({ name: "", licenseNo: "", address: "", phone: "", email: "" });
  const [categories, setCategories] = useState<FeeCategory[]>([]);
  const [quotations, setQuotations] = useState<Quote[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [contractRefCode, setContractRefCode] = useState("");
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unitPrice, setUnitPrice] = useState("");
  const [discount, setDiscount] = useState("0.00");
  const [taxRate, setTaxRate] = useState("0");
  const [draftLines, setDraftLines] = useState<Line[]>([]);
  const [validUntil, setValidUntil] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [paymentInvoice, setPaymentInvoice] = useState<Invoice | null>(null);
  const [adjustmentPayment, setAdjustmentPayment] = useState<Record<string, unknown> | null>(null);
  const [adjustmentAmount, setAdjustmentAmount] = useState("");
  const [adjustmentType, setAdjustmentType] = useState("REFUND");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [expandedInvoiceId, setExpandedInvoiceId] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState("PAYNOW");
  const [categoryName, setCategoryName] = useState("");
  const [categoryTax, setCategoryTax] = useState("0");

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [placeBody, quoteBody, invoiceBody, receiptBody, feeBody] = await Promise.all([
        getJson<{ placements: Placement[]; agencyProfile: AgencyProfile }>("/api/agency-finance/placements"),
        getJson<{ quotations: Quote[] }>("/api/agency-finance/quotations"),
        getJson<{ invoices: Invoice[] }>("/api/agency-finance/invoices"),
        getJson<{ receipts: Receipt[] }>("/api/agency-finance/receipts"),
        getJson<{ categories: FeeCategory[] }>("/api/agency-finance/fee-categories"),
      ]);
      setPlacements(placeBody.placements); setAgency(placeBody.agencyProfile); setQuotations(quoteBody.quotations); setInvoices(invoiceBody.invoices); setReceipts(receiptBody.receipts); setCategories(feeBody.categories);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load agency financial records."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const selectedPlacement = placements.find((item) => item.contractRefCode === contractRefCode);
  const visibleQuotes = useMemo(() => quotations.filter((row) => (statusFilter === "ALL" || row.status === statusFilter) && `${row.quotation_number} ${row.employer_name_snapshot} ${row.maid_name_snapshot ?? ""} ${row.employer_ref_code}`.toLowerCase().includes(search.toLowerCase())), [quotations, search, statusFilter]);
  const visibleInvoices = useMemo(() => invoices.filter((row) => (statusFilter === "ALL" || row.status === statusFilter) && `${row.invoice_number} ${row.employer_name_snapshot} ${row.maid_name_snapshot ?? ""} ${row.employer_ref_code}`.toLowerCase().includes(search.toLowerCase())), [invoices, search, statusFilter]);
  const summary = useMemo(() => ({
    invoiced: invoices.filter((invoice) => !["DRAFT", "CANCELLED", "VOIDED"].includes(invoice.status)).reduce((sum, invoice) => sum + Number(invoice.total_cents), 0),
    received: invoices.reduce((sum, invoice) => sum + Number(invoice.paid_cents ?? 0), 0),
    outstanding: invoices.reduce((sum, invoice) => sum + Number(invoice.balance_cents ?? invoice.total_cents), 0),
    overdue: invoices.filter((invoice) => invoice.status === "OVERDUE").reduce((sum, invoice) => sum + Number(invoice.balance_cents ?? invoice.total_cents), 0),
  }), [invoices]);

  const addLine = () => {
    try {
      const line = lineFromRow({ description, quantity: Number(quantity), unitPriceCents: parseMoneyToCents(unitPrice), discountCents: parseMoneyToCents(discount), taxRateBps: Number(taxRate) });
      setDraftLines((current) => [...current, line]); setDescription(""); setUnitPrice(""); setDiscount("0.00");
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Check the line item."); }
  };

  const createDocument = async (kind: "quotation" | "invoice") => {
    if (!selectedPlacement || !draftLines.length) { toast.error("Choose an employer placement and add at least one line item."); return; }
    setBusy(true);
    try {
      await postJson(`/api/agency-finance/${kind === "quotation" ? "quotations" : "invoices"}`, { contractRefCode, lines: draftLines.map((line) => ({ description: line.description, quantity: line.quantity, unitPriceCents: line.unitPriceCents, discountCents: line.discountCents ?? 0, taxRateBps: line.taxRateBps ?? 0 })), validUntil: kind === "quotation" ? validUntil || null : undefined, dueDate: kind === "invoice" ? dueDate || null : undefined });
      setDraftLines([]); setContractRefCode(""); setTab(kind === "quotation" ? "quotations" : "invoices"); await refresh(); toast.success(`${kind === "quotation" ? "Quotation" : "Invoice"} created.`);
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : `Could not create ${kind}.`); }
    finally { setBusy(false); }
  };

  const createCategory = async () => {
    try { await postJson("/api/agency-finance/fee-categories", { name: categoryName, defaultTaxRateBps: Number(categoryTax) }); setCategoryName(""); await refresh(); toast.success("Fee category saved."); }
    catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not save category."); }
  };

  const actOnQuote = async (quote: Quote, action: "issue" | "accept" | "convert") => {
    setBusy(true);
    try {
      if (action === "convert") await postJson(`/api/agency-finance/quotations/${quote.id}/convert`, { dueDate: dueDate || null });
      else await postJson(`/api/agency-finance/quotations/${quote.id}/${action}`, {});
      await refresh(); toast.success(action === "convert" ? "Invoice created from the accepted quotation." : `Quotation ${action === "issue" ? "issued" : "acceptance recorded"}.`);
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Quotation action failed."); }
    finally { setBusy(false); }
  };

  const recordPayment = async () => {
    if (!paymentInvoice) return;
    setBusy(true);
    try {
      await postJson(`/api/agency-finance/invoices/${paymentInvoice.id}/payments`, { amountCents: parseMoneyToCents(paymentAmount), paymentDate, paymentMethod, idempotencyKey: crypto.randomUUID().replace(/-/g, ""), notes: "" });
      setPaymentInvoice(null); setPaymentAmount(""); await refresh(); toast.success("Payment recorded and receipt number reserved.");
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not record payment."); }
    finally { setBusy(false); }
  };

  const adjustPayment = async () => {
    if (!adjustmentPayment) return;
    setBusy(true);
    try {
      await postJson(`/api/agency-finance/payments/${String(adjustmentPayment.id)}/adjustments`, { adjustmentType, amountCents: parseMoneyToCents(adjustmentAmount), reason: adjustmentReason, idempotencyKey: crypto.randomUUID().replace(/-/g, "") });
      setAdjustmentPayment(null); setAdjustmentAmount(""); setAdjustmentReason(""); await refresh(); toast.success(`${adjustmentType === "REFUND" ? "Refund" : "Reversal"} recorded.`);
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not adjust payment."); }
    finally { setBusy(false); }
  };

  const shareEmailDraft = (placement: Placement | undefined, subject: string, number: string) => {
    if (!placement?.employerEmail) { toast.error("This employer has no email. Download the PDF and share it manually."); return; }
    const body = `Hello ${placement.employerName},\n\nPlease find document ${number} attached. Download the PDF from Helped-web before sending; this draft does not attach files automatically.`;
    window.location.href = `mailto:${encodeURIComponent(placement.employerEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    toast.info("Email draft opened. Attach the downloaded PDF before sending.");
  };
  const shareWhatsAppDraft = (placement: Placement | undefined, number: string) => {
    const countryName = (placement?.employerCountry ?? "").toLowerCase();
    const country: Country = countryName.includes("india") ? "IN" : countryName.includes("myanmar") ? "MM" : countryName.includes("philipp") ? "PH" : countryName.includes("indonesia") ? "ID" : "SG";
    let phone = "";
    try { const parsed = placement?.employerPhone ? parsePhoneNumber(placement.employerPhone, country) : undefined; if (parsed?.isPossible()) phone = parsed.number.slice(1); } catch { phone = ""; }
    if (!phone) { toast.error("This employer phone number is missing or invalid. Download the PDF and share it manually."); return; }
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(`Hello ${placement?.employerName}, I have prepared document ${number}. I will attach the PDF here.`)}`, "_blank", "noopener,noreferrer");
    toast.info("WhatsApp opened. Attach and send the PDF manually.");
  };

  const pdfLinesForQuote = (quote: Quote) => (quote.agency_quotation_lines ?? []).map((line) => lineFromRow({ description: line.description, quantity: line.quantity, unitPriceCents: Number(line.unit_price_cents), discountCents: Number(line.discount_cents), taxRateBps: Number(line.tax_rate_bps) }));

  return <main className="mx-auto w-full max-w-7xl px-4 py-5">
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-900">Quotation, Invoices & Payments</h1><p className="mt-1 text-sm text-slate-600">Agency financial records linked to employer placements. Amounts are stored in cents.</p></div><div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700"><WalletCards className="h-4 w-4 text-sky-700" />SGD</div></header>
    {error && <div role="alert" className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">{error}{/relation|schema|financial records require/i.test(error) && <span className="block mt-1">The isolated finance migration must be applied to the test database before this page can load.</span>}</div>}
    <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-200">
      {([["quotations", "Quotations"], ["invoices", "Invoices"], ["payments", "Invoice & Payments"], ["receipts", "Official Receipts"]] as const).map(([value, label]) => <button key={value} type="button" onClick={() => setTab(value)} className={`min-h-10 border-b-2 px-3 text-sm font-semibold ${tab === value ? "border-sky-700 text-sky-800" : "border-transparent text-slate-600"}`}>{label}</button>)}
    </div>
    {(tab === "quotations" || tab === "invoices") && <section className="mb-5 rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-base font-bold">Create {tab === "quotations" ? "quotation" : "invoice"}</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-3"><label className="text-xs font-semibold text-slate-700">Employer placement<select value={contractRefCode} onChange={(event) => setContractRefCode(event.target.value)} className="mt-1 block min-h-10 w-full rounded border border-slate-300 px-2 text-sm"><option value="">Select an existing contract</option>{placements.map((placement) => <option key={placement.contractRefCode} value={placement.contractRefCode}>{placement.contractRefCode} · {placement.employerName}{placement.maidName ? ` · ${placement.maidName}` : ""}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-700">Fee category<select value={description} onChange={(event) => { const category = categories.find((item) => item.name === event.target.value); setDescription(event.target.value); if (category) setTaxRate(String(category.default_tax_rate_bps)); }} className="mt-1 block min-h-10 w-full rounded border border-slate-300 px-2 text-sm"><option value="">Choose or enter below</option>{categories.map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}</select><input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Line description" className="mt-1 min-h-10 w-full rounded border border-slate-300 px-2 text-sm" /></label>
        <div className="grid grid-cols-2 gap-2"><label className="text-xs font-semibold text-slate-700">Quantity<input type="number" min="1" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="mt-1 min-h-10 w-full rounded border border-slate-300 px-2 text-sm" /></label><label className="text-xs font-semibold text-slate-700">Unit price (SGD)<input value={unitPrice} onChange={(event) => setUnitPrice(event.target.value)} inputMode="decimal" className="mt-1 min-h-10 w-full rounded border border-slate-300 px-2 text-sm" /></label><label className="text-xs font-semibold text-slate-700">Discount (SGD)<input value={discount} onChange={(event) => setDiscount(event.target.value)} inputMode="decimal" className="mt-1 min-h-10 w-full rounded border border-slate-300 px-2 text-sm" /></label><label className="text-xs font-semibold text-slate-700">Tax rate (basis points)<input type="number" min="0" max="10000" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} className="mt-1 min-h-10 w-full rounded border border-slate-300 px-2 text-sm" /></label></div></div>
      <div className="mt-3 flex flex-wrap items-end gap-2">{tab === "quotations" ? <label className="text-xs font-semibold text-slate-700">Valid until<input type="date" value={validUntil} onChange={(event) => setValidUntil(event.target.value)} className="mt-1 block min-h-10 rounded border border-slate-300 px-2 text-sm" /></label> : <label className="text-xs font-semibold text-slate-700">Due date<input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="mt-1 block min-h-10 rounded border border-slate-300 px-2 text-sm" /></label>}<button type="button" onClick={addLine} className="inline-flex min-h-10 items-center gap-1 rounded border border-slate-300 px-3 text-sm font-semibold"><Plus className="h-4 w-4" />Add line</button><button type="button" onClick={() => void createDocument(tab === "quotations" ? "quotation" : "invoice")} disabled={busy || !selectedPlacement || !draftLines.length} className="min-h-10 rounded bg-sky-800 px-4 text-sm font-bold text-white disabled:opacity-40">{busy ? "Saving…" : `Create ${tab === "quotations" ? "quotation" : "invoice"}`}</button></div>
      {draftLines.length > 0 && <ul className="mt-3 divide-y divide-slate-100 rounded border border-slate-200">{draftLines.map((line, index) => <li key={`${line.description}-${index}`} className="flex items-center justify-between gap-2 p-2 text-sm"><span>{line.description} · {line.quantity} × {formatMoney(line.unitPriceCents)}</span><span className="font-bold">{formatMoney(line.totalCents)} <button type="button" onClick={() => setDraftLines((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="ml-2 text-xs text-red-700 underline">Remove</button></span></li>)}</ul>}
      <details className="mt-3"><summary className="cursor-pointer text-xs font-semibold text-slate-600">Configure agency fee categories</summary><div className="mt-2 flex flex-wrap gap-2"><input value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="New category" className="min-h-9 rounded border border-slate-300 px-2 text-sm" /><input type="number" value={categoryTax} onChange={(event) => setCategoryTax(event.target.value)} aria-label="Default tax rate in basis points" className="min-h-9 w-32 rounded border border-slate-300 px-2 text-sm" /><button type="button" onClick={() => void createCategory()} disabled={!categoryName.trim()} className="min-h-9 rounded border border-slate-300 px-3 text-xs font-bold disabled:opacity-40">Save category</button></div></details>
    </section>}
    {tab === "payments" && <section aria-label="Agency financial totals" className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Invoiced", summary.invoiced], ["Received", summary.received], ["Outstanding", summary.outstanding], ["Overdue", summary.overdue]].map(([label, value]) => <div key={String(label)} className="rounded border border-slate-200 bg-white p-3"><p className="text-xs text-slate-600">{label}</p><p className="mt-1 text-base font-bold text-slate-900">{formatMoney(Number(value))}</p></div>)}</section>}
    {tab !== "receipts" && <div className="mb-3 flex flex-wrap gap-2"><label className="flex max-w-md flex-1 items-center gap-2 rounded border border-slate-300 bg-white px-3"><Search className="h-4 w-4 text-slate-500" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search employer, maid or number" className="min-h-10 w-full text-sm outline-none" /></label><select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-h-10 rounded border border-slate-300 bg-white px-3 text-sm"><option value="ALL">All statuses</option>{(tab === "quotations" ? ["DRAFT", "ISSUED", "ACCEPTED", "CONVERTED", "REJECTED", "EXPIRED", "CANCELLED"] : ["DRAFT", "UNPAID", "PARTIALLY_PAID", "PAID", "OVERDUE", "CANCELLED", "VOIDED"]).map((status) => <option key={status}>{status}</option>)}</select></div>}
    {loading ? <p role="status" className="py-8 text-center text-sm text-slate-600">Loading financial records…</p> : <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white"><table className="w-full min-w-[740px] border-collapse text-left text-sm"><thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600"><tr>{(tab === "quotations" ? ["Quotation", "Date", "Employer / maid", "Total", "Status", "Actions"] : tab === "invoices" || tab === "payments" ? ["Invoice", "Employer / maid", "Total", "Paid", "Balance", "Status", "Actions"] : ["Receipt", "Date", "Invoice", "Amount", "Method", "Actions"]).map((column) => <th key={column} className="px-3 py-3">{column}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">
      {tab === "quotations" && visibleQuotes.map((quote) => { const placement = placements.find((item) => item.contractRefCode === quote.employer_ref_code); const lines = pdfLinesForQuote(quote); return <tr key={quote.id}><td className="px-3 py-3 font-semibold">{quote.quotation_number}</td><td className="px-3 py-3">{new Date(quote.created_at).toLocaleDateString()}</td><td className="px-3 py-3">{quote.employer_name_snapshot}<span className="block text-xs text-slate-500">{quote.maid_name_snapshot || quote.employer_ref_code}</span></td><td className="px-3 py-3">{formatMoney(Number(quote.total_cents))}</td><td className="px-3 py-3">{quote.status}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-1"><button type="button" onClick={() => downloadPdf("Quotation", quote.quotation_number, quote.employer_name_snapshot, quote.employer_ref_code, lines, Number(quote.total_cents), agency)} title="Download PDF" className="rounded border p-1.5"><Download className="h-4 w-4" /></button><button type="button" onClick={() => shareEmailDraft(placement, `Quotation ${quote.quotation_number}`, quote.quotation_number)} title="Prepare email" className="rounded border p-1.5"><Mail className="h-4 w-4" /></button><button type="button" onClick={() => shareWhatsAppDraft(placement, quote.quotation_number)} title="Open WhatsApp draft" className="rounded border p-1.5"><MessageCircle className="h-4 w-4" /></button>{quote.status === "DRAFT" && <button type="button" disabled={busy} onClick={() => void actOnQuote(quote, "issue")} className="rounded border px-2 py-1 text-xs font-semibold">Issue</button>}{quote.status === "ISSUED" && <button type="button" disabled={busy} onClick={() => void actOnQuote(quote, "accept")} className="rounded border px-2 py-1 text-xs font-semibold">Record acceptance</button>}{quote.status === "ACCEPTED" && <button type="button" disabled={busy} onClick={() => void actOnQuote(quote, "convert")} className="rounded border px-2 py-1 text-xs font-semibold">Convert to invoice</button>}</div></td></tr>; })}
      {(tab === "invoices" || tab === "payments") && visibleInvoices.map((invoice) => {
        const placement = placements.find((item) => item.contractRefCode === invoice.employer_ref_code);
        const lines = (invoice.agency_invoice_lines ?? []).map((line) => lineFromRow({ description: line.description, quantity: line.quantity, unitPriceCents: Number(line.unit_price_cents), discountCents: Number(line.discount_cents), taxRateBps: Number(line.tax_rate_bps) }));
        return <Fragment key={invoice.id}>
          <tr><td className="px-3 py-3 font-semibold">{invoice.invoice_number}</td><td className="px-3 py-3">{invoice.employer_name_snapshot}<span className="block text-xs text-slate-500">{invoice.maid_name_snapshot || invoice.employer_ref_code}</span></td><td className="px-3 py-3">{formatMoney(Number(invoice.total_cents))}</td><td className="px-3 py-3">{formatMoney(Number(invoice.paid_cents || 0))}</td><td className="px-3 py-3 font-semibold">{formatMoney(Number(invoice.balance_cents ?? invoice.total_cents))}</td><td className="px-3 py-3">{invoice.status}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-1"><button type="button" onClick={() => downloadPdf("Invoice", invoice.invoice_number, invoice.employer_name_snapshot, invoice.employer_ref_code, lines, Number(invoice.total_cents), agency)} title="Download PDF" className="rounded border p-1.5"><Download className="h-4 w-4" /></button><button type="button" onClick={() => shareEmailDraft(placement, `Invoice ${invoice.invoice_number}`, invoice.invoice_number)} title="Prepare email" className="rounded border p-1.5"><Mail className="h-4 w-4" /></button><button type="button" onClick={() => shareWhatsAppDraft(placement, invoice.invoice_number)} title="Open WhatsApp draft" className="rounded border p-1.5"><MessageCircle className="h-4 w-4" /></button>{invoice.balance_cents > 0 && <button type="button" onClick={() => { setPaymentInvoice(invoice); setPaymentAmount((Number(invoice.balance_cents) / 100).toFixed(2)); }} className="rounded bg-emerald-700 px-2 py-1 text-xs font-bold text-white">Record payment</button>}<button type="button" onClick={() => setExpandedInvoiceId((current) => current === invoice.id ? "" : invoice.id)} className="rounded border px-2 py-1 text-xs font-semibold">{expandedInvoiceId === invoice.id ? "Hide payments" : "Payment history"}</button></div></td></tr>
          {expandedInvoiceId === invoice.id && <tr><td colSpan={7} className="bg-slate-50 px-4 py-3"><h3 className="mb-2 text-xs font-bold uppercase text-slate-700">Payments and receipts</h3>{(invoice.payments ?? []).length ? <ul className="space-y-2">{invoice.payments?.map((payment) => <li key={String(payment.id)} className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 bg-white p-2 text-xs"><span><strong>{formatMoney(Number(payment.amount_cents))}</strong> · {String(payment.payment_date)} · {String(payment.payment_method)} · {String(payment.status)}{payment.receipt && <span className="ml-2 font-semibold">Receipt {String((payment.receipt as Record<string, unknown>).receipt_number)}</span>}</span><span className="flex gap-2">{Number(payment.net_amount_cents) > 0 && payment.status === "RECORDED" && <><button type="button" onClick={() => { setAdjustmentPayment(payment); setAdjustmentAmount((Number(payment.net_amount_cents) / 100).toFixed(2)); setAdjustmentType("REFUND"); }} className="rounded border px-2 py-1 font-semibold">Refund</button><button type="button" onClick={() => { setAdjustmentPayment(payment); setAdjustmentAmount((Number(payment.net_amount_cents) / 100).toFixed(2)); setAdjustmentType("REVERSAL"); }} className="rounded border px-2 py-1 font-semibold">Reverse</button></>}</span></li>)}</ul> : <p className="text-xs text-slate-500">No payments recorded.</p>}</td></tr>}
        </Fragment>;
      })}
      {tab === "receipts" && receipts.map((receipt) => <tr key={receipt.id}><td className="px-3 py-3 font-semibold">{receipt.receipt_number}</td><td className="px-3 py-3">{new Date(receipt.issued_at).toLocaleDateString()}</td><td className="px-3 py-3">{receipt.invoice?.invoice_number || "—"}</td><td className="px-3 py-3">{formatMoney(Number(receipt.payment?.amount_cents ?? 0))}</td><td className="px-3 py-3">{String(receipt.payment?.payment_method ?? "—")}</td><td className="px-3 py-3"><button type="button" onClick={() => downloadPdf("Official Receipt", receipt.receipt_number, receipt.invoice?.employer_name_snapshot ?? "Employer", receipt.invoice?.employer_ref_code ?? "", [], Number(receipt.payment?.amount_cents ?? 0), agency, [`Invoice: ${receipt.invoice?.invoice_number ?? "—"}`, `Date received: ${String(receipt.payment?.payment_date ?? "—")}`, `Method: ${String(receipt.payment?.payment_method ?? "—")}`, `Reference: ${String(receipt.payment?.transaction_reference ?? "—")}`])} title="Download receipt PDF" className="rounded border p-1.5"><ReceiptText className="h-4 w-4" /></button></td></tr>)}
      {((tab === "quotations" && !visibleQuotes.length) || ((tab === "invoices" || tab === "payments") && !visibleInvoices.length) || (tab === "receipts" && !receipts.length)) && <tr><td colSpan={tab === "quotations" || tab === "receipts" ? 6 : 7} className="px-3 py-10 text-center text-sm text-slate-500">No records yet.</td></tr>}
    </tbody></table></div>}
    {paymentInvoice && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation"><section role="dialog" aria-modal="true" aria-labelledby="record-payment-title" className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl"><h2 id="record-payment-title" className="text-lg font-bold">Record payment</h2><p className="mt-1 text-sm text-slate-600">{paymentInvoice.invoice_number} · Balance {formatMoney(Number(paymentInvoice.balance_cents))}</p><label className="mt-4 block text-sm font-semibold">Amount (SGD)<input autoFocus value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} inputMode="decimal" className="mt-1 min-h-11 w-full rounded border border-slate-300 px-3" /></label><div className="mt-3 grid grid-cols-2 gap-3"><label className="text-sm font-semibold">Payment date<input type="date" value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} className="mt-1 min-h-10 w-full rounded border border-slate-300 px-2" /></label><label className="text-sm font-semibold">Method<select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} className="mt-1 min-h-10 w-full rounded border border-slate-300 px-2">{["CASH", "PAYNOW", "BANK_TRANSFER", "CHEQUE", "CARD_EXTERNAL", "OTHER"].map((method) => <option key={method}>{method}</option>)}</select></label></div><p className="mt-3 text-xs text-slate-600">Recording a payment creates its official receipt in the same database transaction. No online payment is made.</p><div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setPaymentInvoice(null)} className="min-h-10 rounded border px-3 text-sm font-semibold">Cancel</button><button type="button" disabled={busy} onClick={() => void recordPayment()} className="min-h-10 rounded bg-emerald-700 px-4 text-sm font-bold text-white disabled:opacity-40">{busy ? "Saving…" : "Record payment"}</button></div></section></div>}
    {adjustmentPayment && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation"><section role="dialog" aria-modal="true" aria-labelledby="adjust-payment-title" className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl"><h2 id="adjust-payment-title" className="text-lg font-bold">{adjustmentType === "REFUND" ? "Record refund" : "Reverse payment"}</h2><p className="mt-1 text-sm text-slate-600">This change is audited and updates the invoice balance. The original receipt remains in history.</p><label className="mt-4 block text-sm font-semibold">Amount (SGD)<input autoFocus value={adjustmentAmount} onChange={(event) => setAdjustmentAmount(event.target.value)} inputMode="decimal" className="mt-1 min-h-11 w-full rounded border border-slate-300 px-3" /></label><label className="mt-3 block text-sm font-semibold">Reason<textarea value={adjustmentReason} onChange={(event) => setAdjustmentReason(event.target.value)} maxLength={500} className="mt-1 min-h-20 w-full rounded border border-slate-300 p-2" /></label><div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setAdjustmentPayment(null)} className="min-h-10 rounded border px-3 text-sm font-semibold">Cancel</button><button type="button" disabled={busy || !adjustmentReason.trim()} onClick={() => void adjustPayment()} className="min-h-10 rounded bg-rose-700 px-4 text-sm font-bold text-white disabled:opacity-40">{busy ? "Saving…" : "Confirm adjustment"}</button></div></section></div>}
  </main>;
}
