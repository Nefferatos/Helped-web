import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, FileText, Mail, MessageCircle, Plus, ReceiptText, Search, Settings2, WalletCards, X } from "lucide-react";
import { jsPDF } from "jspdf";
import { parsePhoneNumber, type Country } from "react-phone-number-input";
import { toast } from "sonner";
import { Link, useNavigate } from "react-router-dom";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import { findMatchingPricePlan, inferMaidType, loadPricePlans, type PricePlan } from "@/lib/pricePlans";
import { adminPath } from "@/lib/routes";
import { calculateFinanceLine, formatMoney, parseMoneyToCents, type FinanceLineInput } from "../../../shared/agency-finance";

type Placement = { contractRefCode: string; caseReferenceNumber?: string; agencyWitness?: string; employerName: string; employerEmail: string; employerPhone: string; employerCountry?: string; maidName: string; maidReferenceCode: string; maidPassportNo?: string };
type Line = FinanceLineInput & { subtotalCents: number; taxCents: number; totalCents: number };
type Quote = { id: string; quotation_number: string; employer_name_snapshot: string; employer_ref_code: string; maid_name_snapshot: string | null; case_reference_no?: string; agency_witness?: string; total_cents: number; status: string; valid_until: string | null; created_at: string; agency_quotation_lines?: Array<{ description: string; quantity: number; unit_price_cents: number; discount_cents: number; tax_rate_bps: number; subtotal_cents: number; tax_cents: number; total_cents: number }>; converted_invoice_id?: string | null };
type Invoice = { id: string; contract_ref_code?: string | null; invoice_number: string; quotation_id: string | null; employer_name_snapshot: string; employer_ref_code: string | null; employer_phone?: string; employer_email?: string; employer_address?: string; maid_name_snapshot: string | null; maid_reference_code?: string | null; maid_passport_no?: string; maid_case_reference?: string; notes?: string; terms?: string; total_cents: number; paid_cents: number; balance_cents: number; status: string; due_date: string | null; created_at: string; payments?: Array<Record<string, unknown>>; agency_invoice_lines?: Array<{ description: string; quantity: number; unit_price_cents: number; discount_cents: number; tax_rate_bps: number; subtotal_cents: number; tax_cents: number; total_cents: number }> };
type Receipt = { id: string; receipt_number: string; issued_at: string; payment?: Record<string, unknown> | null; invoice?: Invoice | null };
type FeeCategory = { id: string; code?: string; name: string; unit_price_cents?: number; default_tax_rate_bps: number };
type InvoiceSettings = { invoicePrefix: string; quotationPrefix: string; receiptPrefix: string; numberDigits: number; includeYear: boolean; uen: string; dueDays: number; gstRateBps: number; paymentInstructions: string; terms: string; copies: string };
type AgencyProfile = { name: string; licenseNo: string; address: string; phone: string; email: string };
type Tab = "quotations" | "invoices" | "payments" | "receipts";
const DEFAULT_INVOICE_SETTINGS: InvoiceSettings = { invoicePrefix: "INV", quotationPrefix: "QUO", receiptPrefix: "RCP", numberDigits: 5, includeYear: false, uen: "", dueDays: 0, gstRateBps: 0, paymentInstructions: "", terms: "", copies: "" };

const getJson = async <T,>(url: string): Promise<T> => {
  let response: Response;
  try { response = await fetch(url, { headers: getAgencyAdminAuthHeaders(), signal: AbortSignal.timeout(20000) }); }
  catch (cause) { if (cause instanceof DOMException && cause.name === "TimeoutError") throw new Error("Financial records took too long to load. Please try again."); throw cause; }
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
  pdf.setFontSize(8); if (agency.licenseNo) pdf.text(`Registration: ${agency.licenseNo}`, 14, 24); if (agency.address) pdf.text(agency.address.slice(0, 120), 14, 29); if (agency.phone || agency.email) pdf.text([agency.phone, agency.email].filter(Boolean).join(" Ã‚Â· ").slice(0, 120), 14, 34);
  pdf.setFontSize(19); pdf.text(kind, 14, 49);
  pdf.setFontSize(10); pdf.text(number, 14, 57); pdf.text(`Employer: ${employer}`.slice(0, 120), 14, 65); pdf.text(`Placement: ${ref}`, 14, 72);
  let y = 82;
  for (const detail of details) { pdf.setFontSize(9); pdf.text(detail.slice(0, 140), 14, y); y += 6; }
  y += 3;
  for (const line of lines) {
    if (y > 260) { pdf.addPage(); y = 20; }
    pdf.setFontSize(10); pdf.text(line.description.slice(0, 90), 14, y);
    pdf.text(`${line.quantity} Ãƒâ€” ${formatMoney(line.unitPriceCents)}`, 14, y + 6);
    pdf.text(formatMoney(line.totalCents), 165, y + 6, { align: "right" });
    y += 17;
  }
  pdf.setFontSize(13); pdf.text(`${kind === "Official Receipt" ? "Amount received" : "Total"}: ${formatMoney(totalCents)}`, 165, Math.min(y + 5, 280), { align: "right" });
  pdf.setFontSize(8); pdf.setTextColor(100); pdf.text("Prepared in Helped-web. For agency records.", 14, 285);
  pdf.save(`${number}.pdf`);
};

const lineFromRow = (line: Partial<Line>): Line => calculateFinanceLine({ description: String(line.description ?? ""), quantity: Number(line.quantity ?? 1), unitPriceCents: Number(line.unitPriceCents ?? 0), discountCents: Number(line.discountCents ?? 0), taxRateBps: Number(line.taxRateBps ?? 0) });

export default function AgencyFinancePage() {
  const navigate = useNavigate();
  const initialSearchParams = new URLSearchParams(window.location.search);
  const isContractModal = initialSearchParams.get("modal") === "1";
  const [tab, setTab] = useState<Tab>(() => initialSearchParams.get("tab") === "quotations" ? "quotations" : "invoices");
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
  const [contractRefCode, setContractRefCode] = useState(() => initialSearchParams.get("contractRef") ?? "");
  const [agencyWitness, setAgencyWitness] = useState("Balamurugan S/O Subramaniam (R1218275)");
  const [showCreateForm, setShowCreateForm] = useState(() => initialSearchParams.get("modal") === "1" ? initialSearchParams.get("compose") === "1" : initialSearchParams.has("contractRef") || initialSearchParams.get("new") === "1");
  const [invoiceSettings, setInvoiceSettings] = useState(DEFAULT_INVOICE_SETTINGS);
  const [invoiceSettingsLoaded, setInvoiceSettingsLoaded] = useState(false);
  const [manualDetails, setManualDetails] = useState({ employerName: "", employerPhone: "", employerEmail: "", employerAddress: "", maidName: "", maidPassportNo: "", maidReferenceCode: "", maidCaseReference: "" });
  const [invoiceNotes, setInvoiceNotes] = useState("");
  const [pricePlans, setPricePlans] = useState<PricePlan[]>([]);
  const [maidNationality, setMaidNationality] = useState("");
  const [maidType, setMaidType] = useState("");
  const [maidDetailsLoaded, setMaidDetailsLoaded] = useState(false);
  const autoAppliedPlanKey = useRef("");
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

  useEffect(() => { let active = true; void getJson<{ settings: InvoiceSettings }>("/api/agency-finance/settings").then((body) => { if (active) setInvoiceSettings({ ...DEFAULT_INVOICE_SETTINGS, ...body.settings }); }).catch(() => { /* Invoice form keeps safe defaults until settings are available. */ }).finally(() => { if (active) setInvoiceSettingsLoaded(true); }); return () => { active = false; }; }, []);
  useEffect(() => {
    if (!showCreateForm || tab !== "invoices" || !invoiceSettingsLoaded) return;
    if (!dueDate) { const due = new Date(); due.setDate(due.getDate() + invoiceSettings.dueDays); setDueDate(due.toISOString().slice(0, 10)); }
    if (taxRate === "0" && invoiceSettings.gstRateBps > 0) setTaxRate(String(invoiceSettings.gstRateBps));
  }, [showCreateForm, tab, dueDate, taxRate, invoiceSettingsLoaded, invoiceSettings.dueDays, invoiceSettings.gstRateBps]);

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
  useEffect(() => { if (selectedPlacement) setAgencyWitness(selectedPlacement.agencyWitness || "Balamurugan S/O Subramaniam (R1218275)"); }, [selectedPlacement?.contractRefCode, selectedPlacement?.agencyWitness]);
  const applyPricePlan = useCallback((plan: PricePlan) => {
    const feeLabels: Array<[keyof PricePlan["fees"], string]> = [
      ["serviceFee", "Agency service fee"], ["deposit", "Deposit"], ["sipFee", "Settling In Program (SIP) Fee"],
      ["medicalFee", "Medical fee"], ["transportFee", "Transport fee"], ["documentFee", "Document fee"],
      ["poeaFee", "POEA fee"], ["placementFee", "Placement fee (maid loan)"], ["insuranceFee", "Insurance"],
    ];
    const lines = feeLabels.flatMap(([key, label]) => {
      const amount = plan.fees[key]?.trim();
      if (!amount) return [];
      try { return [lineFromRow({ description: label, quantity: 1, unitPriceCents: parseMoneyToCents(amount), discountCents: 0, taxRateBps: invoiceSettings.gstRateBps })]; }
      catch { return []; }
    });
    setDraftLines(lines);
    setSelectedPlanId(plan.id);
  }, [invoiceSettings.gstRateBps]);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const matchingPricePlan = useMemo(() => findMatchingPricePlan(pricePlans, maidNationality, maidType), [pricePlans, maidNationality, maidType]);
  useEffect(() => { let active = true; void loadPricePlans().then((plans) => { if (active) setPricePlans(plans); }).catch(() => { if (active) setPricePlans([]); }); return () => { active = false; }; }, []);
  useEffect(() => {
    let active = true;
    setMaidDetailsLoaded(!selectedPlacement?.maidReferenceCode);
    setMaidNationality(""); setMaidType("");
    if (!selectedPlacement?.maidReferenceCode) return () => { active = false; };
    void getJson<{ maid?: Record<string, unknown> }>(`/api/maids/${encodeURIComponent(selectedPlacement.maidReferenceCode)}`).then(({ maid }) => {
      if (!active) return;
      const record = maid ?? {};
      setMaidNationality(String(record.nationality ?? ""));
      const fdw = record.fdw && typeof record.fdw === "object" ? record.fdw as Record<string, unknown> : {};
      const introduction = record.introduction && typeof record.introduction === "object" ? record.introduction as Record<string, unknown> : {};
      setMaidType(inferMaidType({ ...record, ...fdw, ...introduction }));
    }).catch(() => { /* Plans still remain selectable if maid details cannot load. */ }).finally(() => { if (active) setMaidDetailsLoaded(true); });
    return () => { active = false; };
  }, [selectedPlacement?.contractRefCode, selectedPlacement?.maidReferenceCode]);
  useEffect(() => {
    setSelectedPlanId("");
    setDraftLines([]);
    autoAppliedPlanKey.current = "";
  }, [selectedPlacement?.contractRefCode]);
  useEffect(() => {
    if (!selectedPlacement || !pricePlans.length || !maidDetailsLoaded) return;
    const key = `${selectedPlacement.contractRefCode}:${maidNationality}:${maidType}`;
    if (autoAppliedPlanKey.current === key) return;
    const plan = findMatchingPricePlan(pricePlans, maidNationality, maidType);
    if (!plan) return;
    autoAppliedPlanKey.current = key;
    applyPricePlan(plan);
  }, [selectedPlacement, pricePlans, maidDetailsLoaded, maidNationality, maidType, applyPricePlan]);
  const visibleQuotes = useMemo(() => quotations.filter((row) => (statusFilter === "ALL" || row.status === statusFilter) && `${row.quotation_number} ${row.employer_name_snapshot} ${row.maid_name_snapshot ?? ""} ${row.employer_ref_code}`.toLowerCase().includes(search.toLowerCase())), [quotations, search, statusFilter]);
  const visibleInvoices = useMemo(() => invoices.filter((row) => {
    const matchesStatus = statusFilter === "ALL" ||
      (statusFilter === "NOT_FULLY_PAID" && ["UNPAID", "PARTIALLY_PAID", "OVERDUE"].includes(row.status)) ||
      (statusFilter === "UNPAID" && ["UNPAID", "OVERDUE"].includes(row.status)) ||
      (statusFilter === "PARTIALLY_PAID" && row.status === "PARTIALLY_PAID") ||
      (statusFilter === "PAID" && row.status === "PAID") ||
      (statusFilter === "CANCELLED" && ["CANCELLED", "VOIDED"].includes(row.status));
    return matchesStatus && `${row.invoice_number} ${row.employer_name_snapshot} ${row.maid_name_snapshot ?? ""} ${row.employer_ref_code}`.toLowerCase().includes(search.toLowerCase());
  }), [invoices, search, statusFilter]);
  const contractInvoices = selectedPlacement ? invoices.filter((row) => row.contract_ref_code === selectedPlacement.contractRefCode || row.employer_ref_code === selectedPlacement.contractRefCode) : [];
  const summary = useMemo(() => ({
    invoiced: invoices.filter((invoice) => !["DRAFT", "CANCELLED", "VOIDED"].includes(invoice.status)).reduce((sum, invoice) => sum + Number(invoice.total_cents), 0),
    received: invoices.reduce((sum, invoice) => sum + Number(invoice.paid_cents ?? 0), 0),
    outstanding: invoices.reduce((sum, invoice) => sum + Number(invoice.balance_cents ?? invoice.total_cents), 0),
    overdue: invoices.filter((invoice) => invoice.status === "OVERDUE").reduce((sum, invoice) => sum + Number(invoice.balance_cents ?? invoice.total_cents), 0),
  }), [invoices]);
  const invoiceDashboardStats = useMemo(() => {
    const month = new Date().toISOString().slice(0, 7);
    const payable = invoices.filter((invoice) => !["CANCELLED", "VOIDED"].includes(invoice.status) && Number(invoice.balance_cents ?? invoice.total_cents) > 0);
    const invoicedThisMonth = invoices.filter((invoice) => invoice.created_at.startsWith(month) && !["DRAFT", "CANCELLED", "VOIDED"].includes(invoice.status));
    const receivedThisMonth = invoices.flatMap((invoice) => invoice.payments ?? []).filter((payment) => String(payment.payment_date ?? "").startsWith(month) && payment.status === "RECORDED").reduce((sum, payment) => sum + Number(payment.amount_cents ?? 0), 0);
    return {
      stillToBePaid: payable.reduce((sum, invoice) => sum + Number(invoice.balance_cents ?? invoice.total_cents), 0),
      unpaidCount: payable.length,
      receivedThisMonth,
      invoicedThisMonth: invoicedThisMonth.reduce((sum, invoice) => sum + Number(invoice.total_cents), 0),
      invoicedCount: invoicedThisMonth.length,
    };
  }, [invoices]);

  const addLine = () => {
    try {
      const line = lineFromRow({ description, quantity: Number(quantity), unitPriceCents: parseMoneyToCents(unitPrice), discountCents: parseMoneyToCents(discount), taxRateBps: Number(taxRate) });
      setDraftLines((current) => [...current, line]); setDescription(""); setUnitPrice(""); setDiscount("0.00");
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Check the line item."); }
  };

  const createDocument = async (kind: "quotation" | "invoice") => {
    if (!draftLines.length || (kind === "quotation" && !selectedPlacement) || (kind === "invoice" && !selectedPlacement && !manualDetails.employerName.trim())) { toast.error(kind === "quotation" ? "Choose an employer placement and add at least one line item." : "Choose an employer contract or enter the employer details, then add at least one line item."); return; }
    setBusy(true);
    try {
      await postJson(`/api/agency-finance/${kind === "quotation" ? "quotations" : "invoices"}`, { contractRefCode: contractRefCode || undefined, ...(kind === "quotation" ? { agencyWitness } : {}), ...(kind === "invoice" && !contractRefCode ? manualDetails : {}), lines: draftLines.map((line) => ({ description: line.description, quantity: line.quantity, unitPriceCents: line.unitPriceCents, discountCents: line.discountCents ?? 0, taxRateBps: line.taxRateBps ?? 0 })), validUntil: kind === "quotation" ? validUntil || null : undefined, dueDate: kind === "invoice" ? dueDate || null : undefined, notes: invoiceNotes || invoiceSettings.paymentInstructions, terms: invoiceSettings.terms });
      setDraftLines([]); setContractRefCode(""); setManualDetails({ employerName: "", employerPhone: "", employerEmail: "", employerAddress: "", maidName: "", maidPassportNo: "", maidReferenceCode: "", maidCaseReference: "" }); setInvoiceNotes(""); setShowCreateForm(false); setTab(kind === "quotation" ? "quotations" : "invoices"); await refresh(); toast.success(`${kind === "quotation" ? "Quotation" : "Invoice"} created.`); if (isContractModal) navigate(-1);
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
  const downloadInvoicePdf = (invoice: Invoice, lines: Line[]) => downloadPdf("Invoice", invoice.invoice_number, invoice.employer_name_snapshot, invoice.employer_ref_code ?? "", lines, Number(invoice.total_cents), agency, [
    invoiceSettings.uen ? `UEN / ROC: ${invoiceSettings.uen}` : "",
    invoice.due_date ? `Pay by: ${invoice.due_date}` : "",
    invoice.notes || invoiceSettings.paymentInstructions,
    invoice.terms || invoiceSettings.terms,
    invoiceSettings.copies ? `Copies: ${invoiceSettings.copies}` : "",
  ].filter(Boolean));

  const closeComposer = () => { if (isContractModal) navigate(-1); else { setShowCreateForm(false); setDraftLines([]); setContractRefCode(""); } };

  return <main role={isContractModal ? "dialog" : undefined} aria-modal={isContractModal || undefined} aria-label={isContractModal ? (showCreateForm ? `New ${tab === "quotations" ? "quotation" : "invoice"}` : "Contract invoices") : undefined} className={isContractModal ? "fixed inset-y-1 inset-x-1 z-[100] flex flex-col overflow-hidden rounded-lg border border-slate-300 bg-white shadow-[0_0_0_9999px_rgba(15,23,42,0.45),0_20px_60px_rgba(0,0,0,0.25)] md:inset-y-[3%] md:inset-x-[7.5%]" : "mx-auto w-full max-w-7xl px-4 py-5"}>
    <header className={isContractModal ? "flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-3" : "mb-5 flex flex-wrap items-center justify-between gap-3"}>{isContractModal ? <><h1 className="flex items-center gap-2 text-lg font-semibold text-slate-900"><WalletCards className="h-5 w-5 text-blue-600" />Invoices &amp; payments</h1><div className="flex items-center gap-3"><button type="button" onClick={() => navigate(adminPath("/invoices"))} className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200">All invoices</button><button type="button" aria-label="Close quotation" onClick={closeComposer} className="px-1 text-slate-900"><X className="h-7 w-7" /></button></div></> : <><div><h1 className="text-2xl font-semibold text-slate-900"><span className="text-slate-400">Home - </span>Invoices</h1></div><div className="flex flex-wrap items-center gap-2"><Link to={adminPath("/invoices/settings")} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-slate-100 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-200"><Settings2 className="h-4 w-4" />Price list &amp; settings</Link><button type="button" onClick={() => { setTab((current) => current === "quotations" ? "quotations" : "invoices"); setContractRefCode(""); setDraftLines([]); setShowCreateForm(true); setStatusFilter("ALL"); }} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-700"><Plus className="h-4 w-4" />New {tab === "quotations" ? "quotation" : "invoice"}</button></div></>}</header>
    {!isContractModal && <section aria-label="Invoice totals" className="mb-4 grid gap-3 sm:grid-cols-3">{[["Still to be paid", invoiceDashboardStats.stillToBePaid, `${invoiceDashboardStats.unpaidCount} invoices not fully paid`, "text-slate-950"], ["Received this month", invoiceDashboardStats.receivedThisMonth, "payments recorded", "text-emerald-600"], ["Invoiced this month", invoiceDashboardStats.invoicedThisMonth, `${invoiceDashboardStats.invoicedCount} invoices`, "text-slate-950"]].map(([label, value, detail, color]) => <article key={String(label)} className="rounded-xl border border-slate-100 bg-white px-6 py-5 shadow-sm"><p className="text-sm text-slate-500">{label}</p><p className={`mt-1 text-3xl font-semibold ${color}`}>{formatMoney(Number(value))}</p><p className="mt-1 text-sm text-slate-400">{detail}</p></article>)}</section>}
    {error && <div role="alert" className="m-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">{error}{/relation|schema|financial records require/i.test(error) && <span className="block mt-1">The finance migration must be applied before this page can load.</span>}<button type="button" onClick={() => void refresh()} className="mt-2 rounded bg-amber-100 px-3 py-1 font-semibold text-amber-950 hover:bg-amber-200">Try again</button></div>}
    {!isContractModal && <div className="mb-4 flex flex-wrap gap-2 border-b border-slate-200">
      {([["invoices", "Invoices"], ["quotations", "Quotations"], ["payments", "Invoice & Payments"], ["receipts", "Official Receipts"]] as const).map(([value, label]) => <button key={value} type="button" onClick={() => { setTab(value); setShowCreateForm(false); setStatusFilter("ALL"); }} className={`min-h-10 border-b-2 px-3 text-sm font-semibold ${tab === value ? "border-sky-700 text-sky-800" : "border-transparent text-slate-600"}`}>{label}</button>)}
    </div>}
    {!isContractModal && !showCreateForm && tab === "invoices" && <div className="mb-3 flex flex-wrap gap-2">{([["ALL", "All"], ["NOT_FULLY_PAID", "Not fully paid"], ["UNPAID", "Unpaid"], ["PARTIALLY_PAID", "Part paid"], ["PAID", "Paid"], ["CANCELLED", "Cancelled"]] as const).map(([value, label]) => <button key={value} type="button" onClick={() => setStatusFilter(value)} className={`min-h-10 rounded-lg px-4 text-sm font-semibold ${statusFilter === value ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-800 hover:bg-slate-200"}`}>{label}</button>)}</div>}
    {isContractModal && !showCreateForm && selectedPlacement && <section className="m-5 min-h-[315px] rounded-xl border border-slate-100 bg-white p-6 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-semibold text-black">{selectedPlacement.employerName}</h2><div className="flex flex-wrap gap-2"><button type="button" onClick={() => { setTab("quotations"); setShowCreateForm(true); }} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-blue-50 px-5 text-base font-semibold text-blue-700 hover:bg-blue-100"><FileText className="h-5 w-5" />New quotation</button><button type="button" onClick={() => { setTab("invoices"); setShowCreateForm(true); }} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-blue-600 px-5 text-base font-bold text-white hover:bg-blue-700"><Plus className="h-5 w-5" />New invoice</button></div></div>{contractInvoices.length ? <div className="mt-8 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b text-black"><tr><th className="py-3">Invoice</th><th className="py-3">Date</th><th className="py-3">Total</th><th className="py-3">Status</th></tr></thead><tbody className="divide-y">{contractInvoices.map((invoice) => <tr key={invoice.id}><td className="py-3 font-semibold">{invoice.invoice_number}</td><td className="py-3">{new Date(invoice.created_at).toLocaleDateString()}</td><td className="py-3">{formatMoney(Number(invoice.total_cents))}</td><td className="py-3">{invoice.status}</td></tr>)}</tbody></table></div> : <div className="flex flex-col items-center justify-center py-16 text-center"><WalletCards className="mb-5 h-12 w-12 text-slate-300"/><p className="text-lg text-black">No invoice for this contract yet.</p><p className="mt-1 text-sm text-black">Press <strong>New invoice</strong>: the employer, maid and fees are filled in from the contract.</p></div>}</section>}
    {isContractModal && showCreateForm && (tab === "quotations" || tab === "invoices") && <section className="min-h-0 flex-1 overflow-y-auto bg-slate-50/40 px-5 py-5 [&_input::placeholder]:text-black [&_textarea::placeholder]:text-black">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-2xl font-bold text-black">New {tab === "quotations" ? "quotation" : "invoice"}</h2><div className="flex gap-2"><button type="button" onClick={() => setShowCreateForm(false)} className="rounded-lg bg-slate-100 px-5 py-3 text-sm font-medium text-black hover:bg-slate-200">Cancel</button><button type="button" disabled={busy || !selectedPlacement || !draftLines.length} onClick={() => void createDocument(tab === "quotations" ? "quotation" : "invoice")} className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-bold text-white disabled:opacity-40">{busy ? "Saving…" : "Save"}</button></div></div>
        <div className="grid gap-3 md:grid-cols-3"><label className="text-sm font-medium text-black">{tab === "quotations" ? "Quotation" : "Invoice"} number <Link to={adminPath("/invoices/settings")} className="ml-2 text-xs font-semibold text-blue-600">Change numbering</Link><input readOnly value="Assigned when saved" className="mt-1 h-12 w-full rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm text-black" /></label><label className="text-sm font-medium text-black">{tab === "quotations" ? "Quotation" : "Invoice"} date<input readOnly value={new Date().toLocaleDateString("en-GB")} className="mt-1 h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm text-black" /></label><label className="text-sm font-medium text-black">{tab === "quotations" ? "Valid until" : "Pay by"}<input type="date" value={tab === "quotations" ? validUntil : dueDate} onChange={(event) => tab === "quotations" ? setValidUntil(event.target.value) : setDueDate(event.target.value)} className="mt-1 h-12 w-full rounded-lg border border-slate-200 bg-white px-4 text-sm text-black" /></label></div>
        <div className="mt-5 grid gap-4 lg:grid-cols-2"><section><h3 className="mb-2 text-lg font-semibold text-black">Employer</h3><input readOnly value={selectedPlacement?.employerName ?? "Select a contract below"} className="h-12 w-full rounded-lg border border-slate-200 px-4 text-sm text-black"/><div className="mt-2 grid grid-cols-2 gap-2"><input readOnly value={selectedPlacement?.employerPhone || ""} placeholder="Phone" className="h-12 w-full rounded-lg border border-slate-200 px-4 text-sm text-black"/><input readOnly value={selectedPlacement?.employerEmail || ""} placeholder="Email" className="h-12 w-full rounded-lg border border-slate-200 px-4 text-sm text-black"/></div><input readOnly value="" placeholder="Address" className="mt-2 h-12 w-full rounded-lg border border-slate-200 px-4 text-sm text-black"/></section><section><h3 className="mb-2 text-lg font-semibold text-black">Maid</h3><div className="grid grid-cols-2 gap-2"><input readOnly value={selectedPlacement?.maidName ?? ""} placeholder="Maid name" className="h-12 min-w-0 rounded-lg border border-slate-200 px-4 text-sm text-black"/><input readOnly value={selectedPlacement?.maidPassportNo ?? ""} placeholder="Passport no." className="h-12 min-w-0 rounded-lg border border-slate-200 px-4 text-sm text-black"/><input readOnly value={selectedPlacement?.caseReferenceNumber || selectedPlacement?.contractRefCode || ""} placeholder="Case reference no." className="h-12 min-w-0 rounded-lg border border-slate-200 px-4 text-sm text-black"/><select aria-label="Agency witness" value={agencyWitness} onChange={(event) => setAgencyWitness(event.target.value)} className="h-12 min-w-0 rounded-lg border border-slate-200 bg-white px-4 text-sm text-black"><option value="">Agency witness</option><option value="Balamurugan S/O Subramaniam (R1218275)">Balamurugan S/O Subramaniam (R1218275)</option><option value="HO BAH WANG (R1106320)">HO BAH WANG (R1106320)</option></select></div></section></div>
      </div>
      <section className="mt-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-2xl font-bold text-black">Items</h2>
        {pricePlans.length > 0 && <div className="mb-4 rounded-lg border border-dashed border-blue-200 p-4"><div className="flex flex-wrap items-center gap-3"><h3 className="font-semibold text-black">Choose Price Plan</h3><Link to={adminPath("/price-plans")} className="rounded-lg bg-blue-600 px-4 py-3 text-sm font-bold text-white">Edit price plans</Link></div><div className="mt-3 flex flex-wrap gap-2">{pricePlans.map((plan) => { const amount = Object.values(plan.fees).reduce((sum, value) => { try { return sum + (value.trim() ? parseMoneyToCents(value) : 0); } catch { return sum; } }, 0); const fits = matchingPricePlan?.id === plan.id; return <button key={plan.id} type="button" onClick={() => applyPricePlan(plan)} className={`rounded-lg border px-4 py-3 text-sm ${selectedPlanId === plan.id ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-black"}`}><span>{plan.name}</span><strong className="ml-2">{formatMoney(amount)}</strong>{fits && <span className="ml-2 rounded bg-emerald-500 px-2 py-1 text-xs font-bold text-white">fits this maid</span>}</button>; })}</div><p className="mt-3 text-sm text-black">{selectedPlacement ? `This contract’s maid: ${maidType || "Type unknown"}${maidNationality ? ` · ${maidNationality}` : ""}. ` : ""}Choose a plan to fill in the fees. You can still change each line.</p></div>}
        <div className="grid grid-cols-[60px_minmax(120px,1fr)_60px_100px_100px] gap-2 text-xs font-semibold text-black sm:grid-cols-[80px_minmax(150px,1fr)_70px_120px_110px] xl:grid-cols-[110px_minmax(180px,1fr)_90px_130px_115px]"><span>CODE</span><span>ITEM</span><span>QTY</span><span>PRICE (S$)</span><span>AMOUNT</span></div>
        <div className="mt-2 space-y-2">{draftLines.map((line, index) => <div key={`${line.description}-${index}`} className="grid grid-cols-[60px_minmax(120px,1fr)_60px_100px_100px] items-center gap-2 sm:grid-cols-[80px_minmax(150px,1fr)_70px_120px_110px] xl:grid-cols-[110px_minmax(180px,1fr)_90px_130px_115px]"><input aria-label={`Item ${index + 1} code`} readOnly value="" className="h-11 rounded-lg border border-slate-200 px-3 text-sm text-black"/><input aria-label={`Item ${index + 1} description`} value={line.description} onChange={(event) => setDraftLines((current) => current.map((item, row) => row === index ? lineFromRow({ ...item, description: event.target.value }) : item))} className="h-11 min-w-0 rounded-lg border border-slate-200 px-3 text-sm text-black"/><input aria-label={`Item ${index + 1} quantity`} type="number" min="1" value={line.quantity} onChange={(event) => setDraftLines((current) => current.map((item, row) => row === index ? lineFromRow({ ...item, quantity: Number(event.target.value) }) : item))} className="h-11 rounded-lg border border-slate-200 px-3 text-sm text-black"/><input aria-label={`Item ${index + 1} price`} inputMode="decimal" value={(line.unitPriceCents / 100).toFixed(2)} onChange={(event) => { try { const cents = parseMoneyToCents(event.target.value); setDraftLines((current) => current.map((item, row) => row === index ? lineFromRow({ ...item, unitPriceCents: cents }) : item)); } catch { /* Keep the last valid amount until the entry is complete. */ } }} className="h-11 rounded-lg border border-slate-200 px-3 text-sm text-black"/><div className="flex items-center justify-between gap-2"><strong className="text-sm text-black">{formatMoney(line.totalCents)}</strong><button type="button" aria-label={`Remove ${line.description}`} onClick={() => setDraftLines((current) => current.filter((_, row) => row !== index))} className="rounded-lg bg-rose-50 px-3 py-2 text-rose-600">×</button></div></div>)}</div>
        <div className="mt-4 grid gap-3 lg:grid-cols-2"><div className="flex flex-wrap items-end gap-2"><label className="min-w-44 flex-1 text-xs font-semibold text-black">Item<select value={description} onChange={(event) => { const category = categories.find((item) => item.name === event.target.value); setDescription(event.target.value); if (category) { setTaxRate(String(category.default_tax_rate_bps)); setUnitPrice((Number(category.unit_price_cents ?? 0) / 100).toFixed(2)); } }} className="mt-1 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"><option value="">Choose an item</option>{categories.map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}</select></label><label className="w-20 text-xs font-semibold text-black">Qty<input type="number" min="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"/></label><label className="w-32 text-xs font-semibold text-black">Price (S$)<input value={unitPrice} onChange={(event) => setUnitPrice(event.target.value)} className="mt-1 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm"/></label><button type="button" onClick={addLine} className="h-11 rounded-lg bg-blue-50 px-4 text-sm font-semibold text-blue-700">+ Add a line</button></div><div className="flex flex-col gap-3"><label className="text-sm font-semibold text-black">Note on this {tab === "quotations" ? "quotation" : "invoice"}<textarea rows={3} value={invoiceNotes} onChange={(event) => setInvoiceNotes(event.target.value)} placeholder="Add a note" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-black"/></label><div className="ml-auto w-full max-w-md space-y-2 text-sm text-black"><div className="flex justify-between"><span>Subtotal</span><span>{formatMoney(draftLines.reduce((sum, line) => sum + line.subtotalCents, 0))}</span></div><div className="flex justify-between border-t pt-2 text-lg font-bold"><span>Total</span><span>{formatMoney(draftLines.reduce((sum, line) => sum + line.totalCents, 0))}</span></div></div></div></div>
      </section>
    </section>}
    {!isContractModal && showCreateForm && (tab === "quotations" || tab === "invoices") && <section className="mb-5 rounded-lg border border-slate-200 bg-white p-4">
      <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-2xl font-bold">New {tab === "quotations" ? "quotation" : "invoice"}</h2><div className="flex gap-2"><button type="button" onClick={closeComposer} className="rounded-lg bg-slate-100 px-5 py-3 text-sm font-medium text-slate-900 hover:bg-slate-200">Cancel</button><button type="button" disabled={busy || (tab === "quotations" ? !selectedPlacement : !selectedPlacement && !manualDetails.employerName.trim()) || !draftLines.length} onClick={() => void createDocument(tab === "quotations" ? "quotation" : "invoice")} className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-bold text-white disabled:opacity-40">{busy ? "Savingâ€¦" : "Save"}</button></div></div>
      {pricePlans.length > 0 && <div className="mt-3 rounded-lg border border-dashed border-blue-200 bg-blue-50/40 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-sm font-bold text-slate-900">Choose Price Plan</h3>{selectedPlacement && <p className="mt-1 text-xs text-black">{maidDetailsLoaded ? <>This contractÃ¢â‚¬â„¢s maid: <strong>{maidType || "Type unknown"}{maidNationality ? ` Ã‚Â· ${maidNationality}` : ""}</strong>. {matchingPricePlan ? `${matchingPricePlan.name} is the closest match.` : "Choose a plan to add its fees."} You can still edit each line.</> : "Checking maid details for a matching planÃ¢â‚¬Â¦"}</p>}</div><Link to={adminPath("/price-plans")} className="rounded-md bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700">Edit price plans</Link></div><div className="mt-3 flex flex-wrap gap-2">{pricePlans.map((plan) => { const amount = Object.values(plan.fees).reduce((sum, value) => { try { return sum + (value.trim() ? parseMoneyToCents(value) : 0); } catch { return sum; } }, 0); const fits = matchingPricePlan?.id === plan.id; return <button key={plan.id} type="button" onClick={() => applyPricePlan(plan)} className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${selectedPlanId === plan.id ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-black hover:border-blue-400"}`}><span className="block font-semibold">{plan.name}</span><span className="mt-0.5 block font-bold">{formatMoney(amount)}</span>{fits && <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${selectedPlanId === plan.id ? "bg-emerald-400 text-slate-950" : "bg-emerald-100 text-emerald-800"}`}>{selectedPlanId === plan.id ? "Fits this maid Ã‚Â· Selected" : "Fits this maid"}</span>}</button>; })}</div></div>}
      {pricePlans.length === 0 && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-blue-200 bg-blue-50/40 p-3 text-sm"><span className="text-black">No price plans are set up yet.</span><Link to={adminPath("/price-plans")} className="rounded-md bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700">Set Up Price Plans</Link></div>}
      {isContractModal && selectedPlacement && <div className="mt-4 grid gap-3 rounded-lg border border-slate-200 p-4 sm:grid-cols-2"><div><h3 className="font-semibold text-slate-900">Employer</h3><p className="mt-2 text-sm text-slate-800">{selectedPlacement.employerName}</p><p className="mt-1 text-xs text-black">Contract {selectedPlacement.contractRefCode}</p></div><div><h3 className="font-semibold text-slate-900">Maid</h3><p className="mt-2 text-sm text-slate-800">{selectedPlacement.maidName || "—"}</p>{selectedPlacement.maidReferenceCode && <p className="mt-1 text-xs text-black">Ref. {selectedPlacement.maidReferenceCode}</p>}</div></div>}
      <div className="mt-3 grid gap-3 md:grid-cols-3"><label className="text-xs font-semibold text-black">Employer placement<select value={contractRefCode} onChange={(event) => setContractRefCode(event.target.value)} className="mt-1 block min-h-10 w-full rounded border border-slate-300 px-2 text-sm"><option value="">Select an existing contract</option>{placements.map((placement) => <option key={placement.contractRefCode} value={placement.contractRefCode}>{placement.contractRefCode} Ã‚Â· {placement.employerName}{placement.maidName ? ` Ã‚Â· ${placement.maidName}` : ""}</option>)}</select></label>
        <label className="text-xs font-semibold text-black">Fee category<select value={description} onChange={(event) => { const category = categories.find((item) => item.name === event.target.value); setDescription(event.target.value); if (category) { setTaxRate(String(category.default_tax_rate_bps)); setUnitPrice((Number(category.unit_price_cents ?? 0) / 100).toFixed(2)); } }} className="mt-1 block min-h-10 w-full rounded border border-slate-300 px-2 text-sm"><option value="">Choose or enter below</option>{categories.map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}</select><input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Line description" className="mt-1 min-h-10 w-full rounded border border-slate-300 px-2 text-sm" /></label>
        <div className="grid grid-cols-2 gap-2"><label className="text-xs font-semibold text-black">Quantity<input type="number" min="1" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="mt-1 min-h-10 w-full rounded border border-slate-300 px-2 text-sm" /></label><label className="text-xs font-semibold text-black">Unit price (SGD)<input value={unitPrice} onChange={(event) => setUnitPrice(event.target.value)} inputMode="decimal" className="mt-1 min-h-10 w-full rounded border border-slate-300 px-2 text-sm" /></label><label className="text-xs font-semibold text-black">Discount (SGD)<input value={discount} onChange={(event) => setDiscount(event.target.value)} inputMode="decimal" className="mt-1 min-h-10 w-full rounded border border-slate-300 px-2 text-sm" /></label><label className="text-xs font-semibold text-black">Tax rate (basis points)<input type="number" min="0" max="10000" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} className="mt-1 min-h-10 w-full rounded border border-slate-300 px-2 text-sm" /></label></div></div>
      {tab === "invoices" && !contractRefCode && <fieldset className="mt-4 rounded-lg border border-blue-100 bg-blue-50/60 p-3"><legend className="px-1 text-sm font-bold text-slate-800">Employer and maid details</legend><p className="mb-3 text-xs text-black">No contract selected. Enter the invoice details below; you can create the contract from the saved invoice later.</p><div className="grid gap-3 md:grid-cols-2"><label className="text-xs font-semibold">Employer name<input required value={manualDetails.employerName} onChange={(event) => setManualDetails({ ...manualDetails, employerName: event.target.value })} className="mt-1 min-h-10 w-full rounded border border-slate-300 bg-white px-3 text-sm"/></label><label className="text-xs font-semibold">Phone<input value={manualDetails.employerPhone} onChange={(event) => setManualDetails({ ...manualDetails, employerPhone: event.target.value })} className="mt-1 min-h-10 w-full rounded border border-slate-300 bg-white px-3 text-sm"/></label><label className="text-xs font-semibold">Email<input type="email" value={manualDetails.employerEmail} onChange={(event) => setManualDetails({ ...manualDetails, employerEmail: event.target.value })} className="mt-1 min-h-10 w-full rounded border border-slate-300 bg-white px-3 text-sm"/></label><label className="text-xs font-semibold">Address<input value={manualDetails.employerAddress} onChange={(event) => setManualDetails({ ...manualDetails, employerAddress: event.target.value })} className="mt-1 min-h-10 w-full rounded border border-slate-300 bg-white px-3 text-sm"/></label><label className="text-xs font-semibold">Maid name<input value={manualDetails.maidName} onChange={(event) => setManualDetails({ ...manualDetails, maidName: event.target.value })} className="mt-1 min-h-10 w-full rounded border border-slate-300 bg-white px-3 text-sm"/></label><label className="text-xs font-semibold">Passport no.<input value={manualDetails.maidPassportNo} onChange={(event) => setManualDetails({ ...manualDetails, maidPassportNo: event.target.value })} className="mt-1 min-h-10 w-full rounded border border-slate-300 bg-white px-3 text-sm"/></label><label className="text-xs font-semibold">Maid reference<input value={manualDetails.maidReferenceCode} onChange={(event) => setManualDetails({ ...manualDetails, maidReferenceCode: event.target.value })} className="mt-1 min-h-10 w-full rounded border border-slate-300 bg-white px-3 text-sm"/></label><label className="text-xs font-semibold">Case reference no.<input value={manualDetails.maidCaseReference} onChange={(event) => setManualDetails({ ...manualDetails, maidCaseReference: event.target.value })} className="mt-1 min-h-10 w-full rounded border border-slate-300 bg-white px-3 text-sm"/></label></div></fieldset>}
      {tab === "invoices" && <label className="mt-4 block text-xs font-semibold">Note on this invoice<textarea rows={3} value={invoiceNotes} onChange={(event) => setInvoiceNotes(event.target.value)} placeholder={invoiceSettings.paymentInstructions || "Add a note or payment instructions"} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"/></label>}
      <div className="mt-3 flex flex-wrap items-end gap-2">{tab === "quotations" ? <label className="text-xs font-semibold text-black">Valid until<input type="date" value={validUntil} onChange={(event) => setValidUntil(event.target.value)} className="mt-1 block min-h-10 rounded border border-slate-300 px-2 text-sm" /></label> : <label className="text-xs font-semibold text-black">Due date<input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="mt-1 block min-h-10 rounded border border-slate-300 px-2 text-sm" /></label>}<button type="button" onClick={addLine} className="inline-flex min-h-10 items-center gap-1 rounded border border-slate-300 px-3 text-sm font-semibold"><Plus className="h-4 w-4" />Add line</button><button type="button" onClick={() => void createDocument(tab === "quotations" ? "quotation" : "invoice")} disabled={busy || (tab === "quotations" ? !selectedPlacement : !selectedPlacement && !manualDetails.employerName.trim()) || !draftLines.length} className="min-h-10 rounded bg-sky-800 px-4 text-sm font-bold text-white disabled:opacity-40">{busy ? "SavingÃ¢â‚¬Â¦" : `Create ${tab === "quotations" ? "quotation" : "invoice"}`}</button></div>
      {draftLines.length > 0 && <ul className="mt-3 divide-y divide-slate-100 rounded border border-slate-200">{draftLines.map((line, index) => <li key={`${line.description}-${index}`} className="flex items-center justify-between gap-2 p-2 text-sm"><span>{line.description} Ã‚Â· {line.quantity} Ãƒâ€” {formatMoney(line.unitPriceCents)}</span><span className="font-bold">{formatMoney(line.totalCents)} <button type="button" onClick={() => setDraftLines((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="ml-2 text-xs text-red-700 underline">Remove</button></span></li>)}</ul>}
      <details className="mt-3"><summary className="cursor-pointer text-xs font-semibold text-black">Configure agency fee categories</summary><div className="mt-2 flex flex-wrap gap-2"><input value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="New category" className="min-h-9 rounded border border-slate-300 px-2 text-sm" /><input type="number" value={categoryTax} onChange={(event) => setCategoryTax(event.target.value)} aria-label="Default tax rate in basis points" className="min-h-9 w-32 rounded border border-slate-300 px-2 text-sm" /><button type="button" onClick={() => void createCategory()} disabled={!categoryName.trim()} className="min-h-9 rounded border border-slate-300 px-3 text-xs font-bold disabled:opacity-40">Save category</button></div></details>
    </section>}
    {tab === "payments" && <section aria-label="Agency financial totals" className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Invoiced", summary.invoiced], ["Received", summary.received], ["Outstanding", summary.outstanding], ["Overdue", summary.overdue]].map(([label, value]) => <div key={String(label)} className="rounded border border-slate-200 bg-white p-3"><p className="text-xs text-slate-600">{label}</p><p className="mt-1 text-base font-bold text-slate-900">{formatMoney(Number(value))}</p></div>)}</section>}
    {!showCreateForm && tab !== "receipts" && <div className="mb-3 flex flex-wrap gap-2"><label className="flex max-w-md flex-1 items-center gap-2 rounded border border-slate-300 bg-white px-3"><Search className="h-4 w-4 text-slate-500" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Invoice no., employer, maid" className="min-h-10 w-full text-sm outline-none" /></label>{tab !== "invoices" && <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="min-h-10 rounded border border-slate-300 bg-white px-3 text-sm"><option value="ALL">All statuses</option>{["DRAFT", "ISSUED", "ACCEPTED", "CONVERTED", "REJECTED", "EXPIRED", "CANCELLED"].map((status) => <option key={status}>{status}</option>)}</select>}</div>}
    {!showCreateForm && (loading ? <p role="status" className="py-8 text-center text-sm text-slate-600">Loading financial records...</p> : <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white"><table className="w-full min-w-[740px] border-collapse text-left text-sm"><thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600"><tr>{(tab === "quotations" ? ["Quotation", "Date", "Employer / maid", "Total", "Status", "Actions"] : tab === "invoices" || tab === "payments" ? ["Invoice", "Employer / maid", "Total", "Paid", "Balance", "Status", "Actions"] : ["Receipt", "Date", "Invoice", "Amount", "Method", "Actions"]).map((column) => <th key={column} className="px-3 py-3">{column}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">
      {tab === "quotations" && visibleQuotes.map((quote) => { const placement = placements.find((item) => item.contractRefCode === quote.employer_ref_code); const lines = pdfLinesForQuote(quote); return <tr key={quote.id}><td className="px-3 py-3 font-semibold">{quote.quotation_number}</td><td className="px-3 py-3">{new Date(quote.created_at).toLocaleDateString()}</td><td className="px-3 py-3">{quote.employer_name_snapshot}<span className="block text-xs text-slate-500">{quote.maid_name_snapshot || quote.employer_ref_code}</span></td><td className="px-3 py-3">{formatMoney(Number(quote.total_cents))}</td><td className="px-3 py-3">{quote.status}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-1"><button type="button" onClick={() => downloadPdf("Quotation", quote.quotation_number, quote.employer_name_snapshot, quote.employer_ref_code, lines, Number(quote.total_cents), agency)} title="Download PDF" className="rounded border p-1.5"><Download className="h-4 w-4" /></button><button type="button" onClick={() => shareEmailDraft(placement, `Quotation ${quote.quotation_number}`, quote.quotation_number)} title="Prepare email" className="rounded border p-1.5"><Mail className="h-4 w-4" /></button><button type="button" onClick={() => shareWhatsAppDraft(placement, quote.quotation_number)} title="Open WhatsApp draft" className="rounded border p-1.5"><MessageCircle className="h-4 w-4" /></button>{quote.status === "DRAFT" && <button type="button" disabled={busy} onClick={() => void actOnQuote(quote, "issue")} className="rounded border px-2 py-1 text-xs font-semibold">Issue</button>}{quote.status === "ISSUED" && <button type="button" disabled={busy} onClick={() => void actOnQuote(quote, "accept")} className="rounded border px-2 py-1 text-xs font-semibold">Record acceptance</button>}{quote.status === "ACCEPTED" && <button type="button" disabled={busy} onClick={() => void actOnQuote(quote, "convert")} className="rounded border px-2 py-1 text-xs font-semibold">Convert to invoice</button>}</div></td></tr>; })}
      {(tab === "invoices" || tab === "payments") && visibleInvoices.map((invoice) => {
        const placement = placements.find((item) => item.contractRefCode === invoice.employer_ref_code);
        const lines = (invoice.agency_invoice_lines ?? []).map((line) => lineFromRow({ description: line.description, quantity: line.quantity, unitPriceCents: Number(line.unit_price_cents), discountCents: Number(line.discount_cents), taxRateBps: Number(line.tax_rate_bps) }));
        return <Fragment key={invoice.id}>
          <tr><td className="px-3 py-3 font-semibold">{invoice.invoice_number}</td><td className="px-3 py-3">{invoice.employer_name_snapshot}<span className="block text-xs text-slate-500">{invoice.maid_name_snapshot || invoice.employer_ref_code}</span></td><td className="px-3 py-3">{formatMoney(Number(invoice.total_cents))}</td><td className="px-3 py-3">{formatMoney(Number(invoice.paid_cents || 0))}</td><td className="px-3 py-3 font-semibold">{formatMoney(Number(invoice.balance_cents ?? invoice.total_cents))}</td><td className="px-3 py-3">{invoice.status}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-1"><button type="button" onClick={() => downloadInvoicePdf(invoice, lines)} title="Download PDF" className="rounded border p-1.5"><Download className="h-4 w-4" /></button><button type="button" onClick={() => shareEmailDraft(placement, `Invoice ${invoice.invoice_number}`, invoice.invoice_number)} title="Prepare email" className="rounded border p-1.5"><Mail className="h-4 w-4" /></button><button type="button" onClick={() => shareWhatsAppDraft(placement, invoice.invoice_number)} title="Open WhatsApp draft" className="rounded border p-1.5"><MessageCircle className="h-4 w-4" /></button>{invoice.balance_cents > 0 && <button type="button" onClick={() => { setPaymentInvoice(invoice); setPaymentAmount((Number(invoice.balance_cents) / 100).toFixed(2)); }} className="rounded bg-emerald-700 px-2 py-1 text-xs font-bold text-white">Record payment</button>}<button type="button" onClick={() => setExpandedInvoiceId((current) => current === invoice.id ? "" : invoice.id)} className="rounded border px-2 py-1 text-xs font-semibold">{expandedInvoiceId === invoice.id ? "Hide payments" : "Payment history"}</button></div></td></tr>
          {!invoice.employer_ref_code && <tr><td colSpan={7} className="bg-blue-50/50 px-4 py-2 text-right"><button type="button" onClick={() => navigate(adminPath("/employment-contracts/new"), { state: { invoiceDraft: { employer: { name: invoice.employer_name_snapshot, mobileNumber: invoice.employer_phone ?? "", email: invoice.employer_email ?? "", addressLine1: invoice.employer_address ?? "" }, maid: { name: invoice.maid_name_snapshot ?? "", passportNo: invoice.maid_passport_no ?? "", referenceCode: invoice.maid_reference_code ?? "" }, agency: { caseReferenceNumber: invoice.maid_case_reference ?? "" } } } })} className="rounded-md bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700">Create contract from invoice</button></td></tr>}
          {expandedInvoiceId === invoice.id && <tr><td colSpan={7} className="bg-slate-50 px-4 py-3"><h3 className="mb-2 text-xs font-bold uppercase text-slate-700">Payments and receipts</h3>{(invoice.payments ?? []).length ? <ul className="space-y-2">{invoice.payments?.map((payment) => <li key={String(payment.id)} className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 bg-white p-2 text-xs"><span><strong>{formatMoney(Number(payment.amount_cents))}</strong> Ã‚Â· {String(payment.payment_date)} Ã‚Â· {String(payment.payment_method)} Ã‚Â· {String(payment.status)}{payment.receipt && <span className="ml-2 font-semibold">Receipt {String((payment.receipt as Record<string, unknown>).receipt_number)}</span>}</span><span className="flex gap-2">{Number(payment.net_amount_cents) > 0 && payment.status === "RECORDED" && <><button type="button" onClick={() => { setAdjustmentPayment(payment); setAdjustmentAmount((Number(payment.net_amount_cents) / 100).toFixed(2)); setAdjustmentType("REFUND"); }} className="rounded border px-2 py-1 font-semibold">Refund</button><button type="button" onClick={() => { setAdjustmentPayment(payment); setAdjustmentAmount((Number(payment.net_amount_cents) / 100).toFixed(2)); setAdjustmentType("REVERSAL"); }} className="rounded border px-2 py-1 font-semibold">Reverse</button></>}</span></li>)}</ul> : <p className="text-xs text-slate-500">No payments recorded.</p>}</td></tr>}
        </Fragment>;
      })}
      {tab === "receipts" && receipts.map((receipt) => <tr key={receipt.id}><td className="px-3 py-3 font-semibold">{receipt.receipt_number}</td><td className="px-3 py-3">{new Date(receipt.issued_at).toLocaleDateString()}</td><td className="px-3 py-3">{receipt.invoice?.invoice_number || "Ã¢â‚¬â€"}</td><td className="px-3 py-3">{formatMoney(Number(receipt.payment?.amount_cents ?? 0))}</td><td className="px-3 py-3">{String(receipt.payment?.payment_method ?? "Ã¢â‚¬â€")}</td><td className="px-3 py-3"><button type="button" onClick={() => downloadPdf("Official Receipt", receipt.receipt_number, receipt.invoice?.employer_name_snapshot ?? "Employer", receipt.invoice?.employer_ref_code ?? "", [], Number(receipt.payment?.amount_cents ?? 0), agency, [`Invoice: ${receipt.invoice?.invoice_number ?? "Ã¢â‚¬â€"}`, `Date received: ${String(receipt.payment?.payment_date ?? "Ã¢â‚¬â€")}`, `Method: ${String(receipt.payment?.payment_method ?? "Ã¢â‚¬â€")}`, `Reference: ${String(receipt.payment?.transaction_reference ?? "Ã¢â‚¬â€")}`])} title="Download receipt PDF" className="rounded border p-1.5"><ReceiptText className="h-4 w-4" /></button></td></tr>)}
      {((tab === "quotations" && !visibleQuotes.length) || ((tab === "invoices" || tab === "payments") && !visibleInvoices.length) || (tab === "receipts" && !receipts.length)) && <tr><td colSpan={tab === "quotations" || tab === "receipts" ? 6 : 7} className="px-3 py-10 text-center text-sm text-slate-500">{tab === "invoices" && invoices.length === 0 ? <>No invoices yet. Press <strong>New invoice</strong>, or open a contract and press <strong>+ Invoice</strong> there.</> : "No matching records yet."}</td></tr>}
    </tbody></table></div>)}
    {paymentInvoice && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation"><section role="dialog" aria-modal="true" aria-labelledby="record-payment-title" className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl"><h2 id="record-payment-title" className="text-lg font-bold">Record payment</h2><p className="mt-1 text-sm text-slate-600">{paymentInvoice.invoice_number} Ã‚Â· Balance {formatMoney(Number(paymentInvoice.balance_cents))}</p><label className="mt-4 block text-sm font-semibold">Amount (SGD)<input autoFocus value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} inputMode="decimal" className="mt-1 min-h-11 w-full rounded border border-slate-300 px-3" /></label><div className="mt-3 grid grid-cols-2 gap-3"><label className="text-sm font-semibold">Payment date<input type="date" value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} className="mt-1 min-h-10 w-full rounded border border-slate-300 px-2" /></label><label className="text-sm font-semibold">Method<select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} className="mt-1 min-h-10 w-full rounded border border-slate-300 px-2">{["CASH", "PAYNOW", "BANK_TRANSFER", "CHEQUE", "CARD_EXTERNAL", "OTHER"].map((method) => <option key={method}>{method}</option>)}</select></label></div><p className="mt-3 text-xs text-slate-600">Recording a payment creates its official receipt in the same database transaction. No online payment is made.</p><div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setPaymentInvoice(null)} className="min-h-10 rounded border px-3 text-sm font-semibold">Cancel</button><button type="button" disabled={busy} onClick={() => void recordPayment()} className="min-h-10 rounded bg-emerald-700 px-4 text-sm font-bold text-white disabled:opacity-40">{busy ? "SavingÃ¢â‚¬Â¦" : "Record payment"}</button></div></section></div>}
    {adjustmentPayment && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="presentation"><section role="dialog" aria-modal="true" aria-labelledby="adjust-payment-title" className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl"><h2 id="adjust-payment-title" className="text-lg font-bold">{adjustmentType === "REFUND" ? "Record refund" : "Reverse payment"}</h2><p className="mt-1 text-sm text-slate-600">This change is audited and updates the invoice balance. The original receipt remains in history.</p><label className="mt-4 block text-sm font-semibold">Amount (SGD)<input autoFocus value={adjustmentAmount} onChange={(event) => setAdjustmentAmount(event.target.value)} inputMode="decimal" className="mt-1 min-h-11 w-full rounded border border-slate-300 px-3" /></label><label className="mt-3 block text-sm font-semibold">Reason<textarea value={adjustmentReason} onChange={(event) => setAdjustmentReason(event.target.value)} maxLength={500} className="mt-1 min-h-20 w-full rounded border border-slate-300 p-2" /></label><div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setAdjustmentPayment(null)} className="min-h-10 rounded border px-3 text-sm font-semibold">Cancel</button><button type="button" disabled={busy || !adjustmentReason.trim()} onClick={() => void adjustPayment()} className="min-h-10 rounded bg-rose-700 px-4 text-sm font-bold text-white disabled:opacity-40">{busy ? "SavingÃ¢â‚¬Â¦" : "Confirm adjustment"}</button></div></section></div>}
  </main>;
}
