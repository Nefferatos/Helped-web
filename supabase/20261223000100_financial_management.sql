-- Additive, agency-scoped financial records. Apply only to isolated test databases
-- until the invoice and payment workflows have been reviewed and verified.
CREATE TABLE IF NOT EXISTS public.agency_finance_sequences (
  agency_id INTEGER NOT NULL,
  document_type TEXT NOT NULL CHECK (document_type IN ('QUOTATION','INVOICE','RECEIPT')),
  period_year SMALLINT NOT NULL,
  next_number BIGINT NOT NULL DEFAULT 0 CHECK (next_number >= 0),
  PRIMARY KEY (agency_id, document_type, period_year)
);

CREATE TABLE IF NOT EXISTS public.agency_fee_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 100),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  default_tax_rate_bps INTEGER NOT NULL DEFAULT 0 CHECK (default_tax_rate_bps BETWEEN 0 AND 10000),
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (agency_id, id),
  UNIQUE (agency_id, name)
);

CREATE TABLE IF NOT EXISTS public.agency_quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  quotation_number TEXT NOT NULL,
  employer_ref_code TEXT NOT NULL,
  employer_name_snapshot TEXT NOT NULL,
  maid_reference_code TEXT,
  maid_name_snapshot TEXT,
  contract_ref_code TEXT,
  currency CHAR(3) NOT NULL DEFAULT 'SGD',
  subtotal_cents BIGINT NOT NULL CHECK (subtotal_cents >= 0),
  discount_cents BIGINT NOT NULL CHECK (discount_cents >= 0),
  tax_cents BIGINT NOT NULL CHECK (tax_cents >= 0),
  total_cents BIGINT NOT NULL CHECK (total_cents >= 0),
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','ISSUED','ACCEPTED','REJECTED','EXPIRED','CONVERTED','CANCELLED')),
  valid_until DATE,
  notes TEXT NOT NULL DEFAULT '',
  terms TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL,
  accepted_by TEXT,
  accepted_at TIMESTAMPTZ,
  converted_invoice_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (agency_id, quotation_number),
  UNIQUE (id, agency_id),
  CHECK ((status IN ('ACCEPTED','CONVERTED')) = (accepted_by IS NOT NULL AND accepted_at IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS public.agency_quotation_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  quotation_id UUID NOT NULL,
  line_number INTEGER NOT NULL CHECK (line_number > 0),
  description TEXT NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 200),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 10000),
  unit_price_cents BIGINT NOT NULL CHECK (unit_price_cents >= 0),
  discount_cents BIGINT NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  tax_rate_bps INTEGER NOT NULL DEFAULT 0 CHECK (tax_rate_bps BETWEEN 0 AND 10000),
  subtotal_cents BIGINT NOT NULL CHECK (subtotal_cents >= 0),
  tax_cents BIGINT NOT NULL CHECK (tax_cents >= 0),
  total_cents BIGINT NOT NULL CHECK (total_cents >= 0),
  UNIQUE (agency_id, quotation_id, line_number),
  FOREIGN KEY (quotation_id, agency_id) REFERENCES public.agency_quotations(id, agency_id) ON DELETE RESTRICT,
  CHECK (discount_cents <= quantity * unit_price_cents)
);

CREATE TABLE IF NOT EXISTS public.agency_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  invoice_number TEXT NOT NULL,
  quotation_id UUID,
  employer_ref_code TEXT NOT NULL,
  employer_name_snapshot TEXT NOT NULL,
  maid_reference_code TEXT,
  maid_name_snapshot TEXT,
  contract_ref_code TEXT,
  currency CHAR(3) NOT NULL DEFAULT 'SGD',
  subtotal_cents BIGINT NOT NULL CHECK (subtotal_cents >= 0),
  discount_cents BIGINT NOT NULL CHECK (discount_cents >= 0),
  tax_cents BIGINT NOT NULL CHECK (tax_cents >= 0),
  total_cents BIGINT NOT NULL CHECK (total_cents >= 0),
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','ISSUED','UNPAID','PARTIALLY_PAID','PAID','OVERDUE','CANCELLED','VOIDED')),
  issued_at TIMESTAMPTZ,
  due_date DATE,
  notes TEXT NOT NULL DEFAULT '',
  terms TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (agency_id, invoice_number),
  UNIQUE (quotation_id),
  UNIQUE (id, agency_id),
  FOREIGN KEY (quotation_id, agency_id) REFERENCES public.agency_quotations(id, agency_id) ON DELETE RESTRICT
);

ALTER TABLE public.agency_quotations DROP CONSTRAINT IF EXISTS agency_quotations_converted_invoice_fk;
ALTER TABLE public.agency_quotations ADD CONSTRAINT agency_quotations_converted_invoice_fk
  FOREIGN KEY (converted_invoice_id, agency_id) REFERENCES public.agency_invoices(id, agency_id) ON DELETE RESTRICT;

CREATE TABLE IF NOT EXISTS public.agency_invoice_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  invoice_id UUID NOT NULL,
  line_number INTEGER NOT NULL CHECK (line_number > 0),
  description TEXT NOT NULL CHECK (length(trim(description)) BETWEEN 1 AND 200),
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 10000),
  unit_price_cents BIGINT NOT NULL CHECK (unit_price_cents >= 0),
  discount_cents BIGINT NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  tax_rate_bps INTEGER NOT NULL DEFAULT 0 CHECK (tax_rate_bps BETWEEN 0 AND 10000),
  subtotal_cents BIGINT NOT NULL CHECK (subtotal_cents >= 0),
  tax_cents BIGINT NOT NULL CHECK (tax_cents >= 0),
  total_cents BIGINT NOT NULL CHECK (total_cents >= 0),
  UNIQUE (agency_id, invoice_id, line_number),
  FOREIGN KEY (invoice_id, agency_id) REFERENCES public.agency_invoices(id, agency_id) ON DELETE RESTRICT,
  CHECK (discount_cents <= quantity * unit_price_cents)
);

CREATE TABLE IF NOT EXISTS public.agency_invoice_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  invoice_id UUID NOT NULL,
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  payment_date DATE NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('CASH','PAYNOW','BANK_TRANSFER','CHEQUE','CARD_EXTERNAL','OTHER')),
  transaction_reference TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'RECORDED' CHECK (status IN ('RECORDED','REVERSED','REFUNDED')),
  idempotency_key TEXT NOT NULL,
  recorded_by TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (agency_id, idempotency_key),
  UNIQUE (id, agency_id),
  FOREIGN KEY (invoice_id, agency_id) REFERENCES public.agency_invoices(id, agency_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public.agency_payment_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  payment_id UUID NOT NULL,
  adjustment_type TEXT NOT NULL CHECK (adjustment_type IN ('REVERSAL','REFUND')),
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  idempotency_key TEXT NOT NULL,
  reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 1 AND 500),
  adjusted_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (agency_id, idempotency_key),
  FOREIGN KEY (payment_id, agency_id) REFERENCES public.agency_invoice_payments(id, agency_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public.agency_official_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  payment_id UUID NOT NULL,
  invoice_id UUID NOT NULL,
  receipt_number TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  issued_by TEXT NOT NULL,
  UNIQUE (payment_id),
  UNIQUE (agency_id, receipt_number),
  UNIQUE (id, agency_id),
  FOREIGN KEY (payment_id, agency_id) REFERENCES public.agency_invoice_payments(id, agency_id) ON DELETE RESTRICT,
  FOREIGN KEY (invoice_id, agency_id) REFERENCES public.agency_invoices(id, agency_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public.agency_finance_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('QUOTATION','INVOICE','PAYMENT','RECEIPT')),
  entity_id UUID NOT NULL,
  event_type TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS agency_quotations_agency_status_created_idx ON public.agency_quotations(agency_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS agency_invoices_agency_status_due_idx ON public.agency_invoices(agency_id, status, due_date);
CREATE INDEX IF NOT EXISTS agency_invoice_payments_agency_invoice_date_idx ON public.agency_invoice_payments(agency_id, invoice_id, payment_date DESC);
CREATE INDEX IF NOT EXISTS agency_official_receipts_agency_issued_idx ON public.agency_official_receipts(agency_id, issued_at DESC);

DO $$ DECLARE table_name TEXT; BEGIN
  FOREACH table_name IN ARRAY ARRAY['agency_finance_sequences','agency_fee_categories','agency_quotations','agency_quotation_lines','agency_invoices','agency_invoice_lines','agency_invoice_payments','agency_payment_adjustments','agency_official_receipts','agency_finance_audit_events'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('DROP POLICY IF EXISTS agency_finance_service_role_only ON public.%I', table_name);
    EXECUTE format('CREATE POLICY agency_finance_service_role_only ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true)', table_name);
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.next_agency_finance_number(p_agency_id INTEGER, p_document_type TEXT, p_year SMALLINT)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_number BIGINT;
BEGIN
  INSERT INTO public.agency_finance_sequences(agency_id, document_type, period_year, next_number)
  VALUES (p_agency_id, p_document_type, p_year, 1)
  ON CONFLICT (agency_id, document_type, period_year)
  DO UPDATE SET next_number = agency_finance_sequences.next_number + 1
  RETURNING next_number INTO v_number;
  RETURN CASE p_document_type WHEN 'QUOTATION' THEN 'Q' WHEN 'INVOICE' THEN 'INV' WHEN 'RECEIPT' THEN 'RCP' ELSE 'DOC' END
    || '-' || p_year::TEXT || '-' || lpad(v_number::TEXT, 6, '0');
END $$;

CREATE OR REPLACE FUNCTION public.create_agency_quotation(
  p_agency_id INTEGER, p_employer_ref_code TEXT, p_employer_name TEXT,
  p_maid_reference_code TEXT, p_maid_name TEXT, p_contract_ref_code TEXT,
  p_lines JSONB, p_valid_until DATE, p_notes TEXT, p_terms TEXT, p_created_by TEXT
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id UUID := gen_random_uuid(); v_line JSONB; v_index INTEGER := 0;
  v_quantity INTEGER; v_unit BIGINT; v_discount BIGINT; v_tax_rate INTEGER;
  v_subtotal BIGINT; v_tax BIGINT; v_total BIGINT;
  v_sum_subtotal BIGINT := 0; v_sum_discount BIGINT := 0; v_sum_tax BIGINT := 0; v_sum_total BIGINT := 0;
  v_number TEXT; v_year SMALLINT := EXTRACT(YEAR FROM CURRENT_DATE)::SMALLINT;
BEGIN
  IF p_agency_id <= 0 OR length(trim(p_employer_ref_code)) = 0 OR length(trim(p_employer_name)) = 0
     OR p_lines IS NULL OR jsonb_typeof(p_lines) <> 'array' OR jsonb_array_length(p_lines) = 0 OR jsonb_array_length(p_lines) > 100 THEN
    RAISE EXCEPTION 'Invalid quotation input' USING ERRCODE = '22023';
  END IF;
  v_number := public.next_agency_finance_number(p_agency_id, 'QUOTATION', v_year);
  INSERT INTO public.agency_quotations(id, agency_id, quotation_number, employer_ref_code, employer_name_snapshot,
    maid_reference_code, maid_name_snapshot, contract_ref_code, subtotal_cents, discount_cents, tax_cents,
    total_cents, valid_until, notes, terms, created_by)
  VALUES (v_id, p_agency_id, v_number, trim(p_employer_ref_code), trim(p_employer_name), nullif(trim(p_maid_reference_code),''),
    nullif(trim(p_maid_name),''), nullif(trim(p_contract_ref_code),''), 0, 0, 0, 0, p_valid_until,
    coalesce(p_notes,''), coalesce(p_terms,''), p_created_by);
  FOR v_line IN SELECT value FROM jsonb_array_elements(p_lines) LOOP
    v_index := v_index + 1;
    v_quantity := (v_line->>'quantity')::INTEGER; v_unit := (v_line->>'unitPriceCents')::BIGINT;
    v_discount := coalesce((v_line->>'discountCents')::BIGINT, 0); v_tax_rate := coalesce((v_line->>'taxRateBps')::INTEGER, 0);
    IF v_quantity NOT BETWEEN 1 AND 10000 OR v_unit < 0 OR v_discount < 0 OR v_tax_rate NOT BETWEEN 0 AND 10000
       OR v_discount > v_quantity * v_unit OR length(trim(coalesce(v_line->>'description',''))) NOT BETWEEN 1 AND 200 THEN
      RAISE EXCEPTION 'Invalid quotation line %', v_index USING ERRCODE = '22023';
    END IF;
    v_subtotal := v_quantity * v_unit - v_discount;
    v_tax := (v_subtotal * v_tax_rate + 5000) / 10000;
    v_total := v_subtotal + v_tax;
    INSERT INTO public.agency_quotation_lines(agency_id, quotation_id, line_number, description, quantity, unit_price_cents,
      discount_cents, tax_rate_bps, subtotal_cents, tax_cents, total_cents)
    VALUES (p_agency_id, v_id, v_index, trim(v_line->>'description'), v_quantity, v_unit, v_discount, v_tax_rate, v_subtotal, v_tax, v_total);
    v_sum_subtotal := v_sum_subtotal + v_quantity * v_unit; v_sum_discount := v_sum_discount + v_discount;
    v_sum_tax := v_sum_tax + v_tax; v_sum_total := v_sum_total + v_total;
  END LOOP;
  UPDATE public.agency_quotations SET subtotal_cents = v_sum_subtotal, discount_cents = v_sum_discount,
    tax_cents = v_sum_tax, total_cents = v_sum_total WHERE id = v_id AND agency_id = p_agency_id;
  INSERT INTO public.agency_finance_audit_events(agency_id, entity_type, entity_id, event_type, actor_id)
    VALUES (p_agency_id, 'QUOTATION', v_id, 'CREATED', p_created_by);
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.issue_agency_quotation(p_agency_id INTEGER, p_quotation_id UUID, p_actor_id TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_status TEXT;
BEGIN
  SELECT status INTO v_status FROM public.agency_quotations WHERE id = p_quotation_id AND agency_id = p_agency_id FOR UPDATE;
  IF NOT FOUND OR v_status <> 'DRAFT' THEN RETURN FALSE; END IF;
  UPDATE public.agency_quotations SET status = 'ISSUED', updated_at = NOW() WHERE id = p_quotation_id AND agency_id = p_agency_id;
  INSERT INTO public.agency_finance_audit_events(agency_id, entity_type, entity_id, event_type, actor_id)
    VALUES (p_agency_id, 'QUOTATION', p_quotation_id, 'ISSUED', p_actor_id);
  RETURN TRUE;
END $$;

CREATE OR REPLACE FUNCTION public.accept_agency_quotation(p_agency_id INTEGER, p_quotation_id UUID, p_actor_id TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_status TEXT; v_valid_until DATE;
BEGIN
  SELECT status, valid_until INTO v_status, v_valid_until FROM public.agency_quotations
    WHERE id = p_quotation_id AND agency_id = p_agency_id FOR UPDATE;
  IF NOT FOUND OR v_status <> 'ISSUED' OR (v_valid_until IS NOT NULL AND v_valid_until < CURRENT_DATE) THEN RETURN FALSE; END IF;
  UPDATE public.agency_quotations SET status = 'ACCEPTED', accepted_by = p_actor_id, accepted_at = NOW(), updated_at = NOW()
    WHERE id = p_quotation_id AND agency_id = p_agency_id;
  INSERT INTO public.agency_finance_audit_events(agency_id, entity_type, entity_id, event_type, actor_id)
    VALUES (p_agency_id, 'QUOTATION', p_quotation_id, 'ACCEPTED', p_actor_id);
  RETURN TRUE;
END $$;

CREATE OR REPLACE FUNCTION public.create_agency_invoice(
  p_agency_id INTEGER, p_employer_ref_code TEXT, p_employer_name TEXT,
  p_maid_reference_code TEXT, p_maid_name TEXT, p_contract_ref_code TEXT,
  p_lines JSONB, p_due_date DATE, p_notes TEXT, p_terms TEXT, p_created_by TEXT
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id UUID := gen_random_uuid(); v_line JSONB; v_index INTEGER := 0;
  v_quantity INTEGER; v_unit BIGINT; v_discount BIGINT; v_tax_rate INTEGER;
  v_subtotal BIGINT; v_tax BIGINT; v_total BIGINT;
  v_sum_subtotal BIGINT := 0; v_sum_discount BIGINT := 0; v_sum_tax BIGINT := 0; v_sum_total BIGINT := 0;
  v_number TEXT;
BEGIN
  IF p_agency_id <= 0 OR length(trim(p_employer_ref_code)) = 0 OR length(trim(p_employer_name)) = 0
     OR p_lines IS NULL OR jsonb_typeof(p_lines) <> 'array' OR jsonb_array_length(p_lines) = 0 OR jsonb_array_length(p_lines) > 100 THEN
    RAISE EXCEPTION 'Invalid invoice input' USING ERRCODE = '22023';
  END IF;
  v_number := public.next_agency_finance_number(p_agency_id, 'INVOICE', EXTRACT(YEAR FROM CURRENT_DATE)::SMALLINT);
  INSERT INTO public.agency_invoices(id, agency_id, invoice_number, employer_ref_code, employer_name_snapshot,
    maid_reference_code, maid_name_snapshot, contract_ref_code, subtotal_cents, discount_cents, tax_cents, total_cents,
    status, issued_at, due_date, notes, terms, created_by)
  VALUES (v_id, p_agency_id, v_number, trim(p_employer_ref_code), trim(p_employer_name), nullif(trim(p_maid_reference_code),''),
    nullif(trim(p_maid_name),''), nullif(trim(p_contract_ref_code),''), 0, 0, 0, 0, 'UNPAID', NOW(), p_due_date,
    coalesce(p_notes,''), coalesce(p_terms,''), p_created_by);
  FOR v_line IN SELECT value FROM jsonb_array_elements(p_lines) LOOP
    v_index := v_index + 1;
    v_quantity := (v_line->>'quantity')::INTEGER; v_unit := (v_line->>'unitPriceCents')::BIGINT;
    v_discount := coalesce((v_line->>'discountCents')::BIGINT, 0); v_tax_rate := coalesce((v_line->>'taxRateBps')::INTEGER, 0);
    IF v_quantity NOT BETWEEN 1 AND 10000 OR v_unit < 0 OR v_discount < 0 OR v_tax_rate NOT BETWEEN 0 AND 10000
       OR v_discount > v_quantity * v_unit OR length(trim(coalesce(v_line->>'description',''))) NOT BETWEEN 1 AND 200 THEN
      RAISE EXCEPTION 'Invalid invoice line %', v_index USING ERRCODE = '22023';
    END IF;
    v_subtotal := v_quantity * v_unit - v_discount; v_tax := (v_subtotal * v_tax_rate + 5000) / 10000; v_total := v_subtotal + v_tax;
    INSERT INTO public.agency_invoice_lines(agency_id, invoice_id, line_number, description, quantity, unit_price_cents,
      discount_cents, tax_rate_bps, subtotal_cents, tax_cents, total_cents)
    VALUES (p_agency_id, v_id, v_index, trim(v_line->>'description'), v_quantity, v_unit, v_discount, v_tax_rate, v_subtotal, v_tax, v_total);
    v_sum_subtotal := v_sum_subtotal + v_quantity * v_unit; v_sum_discount := v_sum_discount + v_discount;
    v_sum_tax := v_sum_tax + v_tax; v_sum_total := v_sum_total + v_total;
  END LOOP;
  IF v_sum_total <= 0 THEN RAISE EXCEPTION 'An invoice must have a positive total' USING ERRCODE = '22023'; END IF;
  UPDATE public.agency_invoices SET subtotal_cents = v_sum_subtotal, discount_cents = v_sum_discount, tax_cents = v_sum_tax,
    total_cents = v_sum_total, status = 'UNPAID'
    WHERE id = v_id AND agency_id = p_agency_id;
  INSERT INTO public.agency_finance_audit_events(agency_id, entity_type, entity_id, event_type, actor_id)
    VALUES (p_agency_id, 'INVOICE', v_id, 'CREATED_DIRECTLY', p_created_by);
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.convert_agency_quotation_to_invoice(
  p_agency_id INTEGER, p_quotation_id UUID, p_due_date DATE, p_created_by TEXT
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE q public.agency_quotations%ROWTYPE; v_id UUID := gen_random_uuid(); v_number TEXT;
BEGIN
  SELECT * INTO q FROM public.agency_quotations WHERE id = p_quotation_id AND agency_id = p_agency_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Quotation not found' USING ERRCODE = 'P0002'; END IF;
  IF q.converted_invoice_id IS NOT NULL THEN RETURN q.converted_invoice_id; END IF;
  IF q.status <> 'ACCEPTED' THEN RAISE EXCEPTION 'Only accepted quotations may be converted' USING ERRCODE = '22023'; END IF;
  IF q.total_cents <= 0 THEN RAISE EXCEPTION 'An invoice must have a positive total' USING ERRCODE = '22023'; END IF;
  v_number := public.next_agency_finance_number(p_agency_id, 'INVOICE', EXTRACT(YEAR FROM CURRENT_DATE)::SMALLINT);
  INSERT INTO public.agency_invoices(id, agency_id, invoice_number, quotation_id, employer_ref_code, employer_name_snapshot,
    maid_reference_code, maid_name_snapshot, contract_ref_code, currency, subtotal_cents, discount_cents, tax_cents,
    total_cents, status, issued_at, due_date, notes, terms, created_by)
  VALUES (v_id, p_agency_id, v_number, q.id, q.employer_ref_code, q.employer_name_snapshot, q.maid_reference_code,
    q.maid_name_snapshot, q.contract_ref_code, q.currency, q.subtotal_cents, q.discount_cents, q.tax_cents,
    q.total_cents, CASE WHEN q.total_cents = 0 THEN 'PAID' ELSE 'UNPAID' END, NOW(), p_due_date, q.notes, q.terms, p_created_by);
  INSERT INTO public.agency_invoice_lines(agency_id, invoice_id, line_number, description, quantity, unit_price_cents,
    discount_cents, tax_rate_bps, subtotal_cents, tax_cents, total_cents)
  SELECT agency_id, v_id, line_number, description, quantity, unit_price_cents, discount_cents, tax_rate_bps,
    subtotal_cents, tax_cents, total_cents FROM public.agency_quotation_lines WHERE quotation_id = q.id AND agency_id = p_agency_id;
  UPDATE public.agency_quotations SET status = 'CONVERTED', converted_invoice_id = v_id, updated_at = NOW()
    WHERE id = q.id AND agency_id = p_agency_id;
  INSERT INTO public.agency_finance_audit_events(agency_id, entity_type, entity_id, event_type, actor_id)
    VALUES (p_agency_id, 'INVOICE', v_id, 'CREATED_FROM_QUOTATION', p_created_by);
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.record_agency_invoice_payment(
  p_agency_id INTEGER, p_invoice_id UUID, p_amount_cents BIGINT, p_payment_date DATE,
  p_payment_method TEXT, p_transaction_reference TEXT, p_notes TEXT, p_idempotency_key TEXT, p_actor_id TEXT
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inv public.agency_invoices%ROWTYPE; pay public.agency_invoice_payments%ROWTYPE;
  v_paid BIGINT; v_balance BIGINT; v_receipt_id UUID; v_receipt_number TEXT; v_existing UUID;
BEGIN
  IF p_amount_cents <= 0 OR length(trim(p_idempotency_key)) NOT BETWEEN 16 AND 120 THEN
    RAISE EXCEPTION 'Invalid payment amount or idempotency key' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_advisory_xact_lock(p_agency_id, hashtext(p_idempotency_key));
  SELECT id INTO v_existing FROM public.agency_invoice_payments WHERE agency_id = p_agency_id AND idempotency_key = p_idempotency_key;
  IF v_existing IS NOT NULL THEN
    SELECT * INTO pay FROM public.agency_invoice_payments WHERE id = v_existing AND agency_id = p_agency_id;
    SELECT id, receipt_number INTO v_receipt_id, v_receipt_number FROM public.agency_official_receipts WHERE payment_id = v_existing AND agency_id = p_agency_id;
    RETURN jsonb_build_object('paymentId', pay.id, 'receiptId', v_receipt_id, 'receiptNumber', v_receipt_number, 'idempotentReplay', TRUE);
  END IF;
  SELECT * INTO inv FROM public.agency_invoices WHERE id = p_invoice_id AND agency_id = p_agency_id FOR UPDATE;
  IF NOT FOUND OR inv.status IN ('DRAFT','CANCELLED','VOIDED') THEN RAISE EXCEPTION 'Issued invoice not found' USING ERRCODE = 'P0002'; END IF;
  SELECT coalesce(sum(amount_cents),0) INTO v_paid FROM public.agency_invoice_payments WHERE invoice_id = p_invoice_id AND agency_id = p_agency_id AND status = 'RECORDED';
  v_balance := inv.total_cents - v_paid;
  IF p_amount_cents > v_balance THEN RAISE EXCEPTION 'Payment exceeds the outstanding balance' USING ERRCODE = '22023'; END IF;
  INSERT INTO public.agency_invoice_payments(agency_id, invoice_id, amount_cents, payment_date, payment_method,
    transaction_reference, notes, idempotency_key, recorded_by)
  VALUES (p_agency_id, p_invoice_id, p_amount_cents, p_payment_date, p_payment_method,
    coalesce(p_transaction_reference,''), coalesce(p_notes,''), p_idempotency_key, p_actor_id) RETURNING * INTO pay;
  v_receipt_number := public.next_agency_finance_number(p_agency_id, 'RECEIPT', EXTRACT(YEAR FROM p_payment_date)::SMALLINT);
  INSERT INTO public.agency_official_receipts(agency_id, payment_id, invoice_id, receipt_number, issued_by)
    VALUES (p_agency_id, pay.id, p_invoice_id, v_receipt_number, p_actor_id) RETURNING id INTO v_receipt_id;
  v_paid := v_paid + p_amount_cents;
  UPDATE public.agency_invoices SET status = CASE WHEN v_paid = total_cents THEN 'PAID' ELSE 'PARTIALLY_PAID' END, updated_at = NOW()
    WHERE id = p_invoice_id AND agency_id = p_agency_id;
  INSERT INTO public.agency_finance_audit_events(agency_id, entity_type, entity_id, event_type, actor_id, payload)
    VALUES (p_agency_id, 'PAYMENT', pay.id, 'RECORDED', p_actor_id, jsonb_build_object('invoiceId', p_invoice_id, 'amountCents', p_amount_cents));
  RETURN jsonb_build_object('paymentId', pay.id, 'receiptId', v_receipt_id, 'receiptNumber', v_receipt_number,
    'paidCents', v_paid, 'balanceCents', inv.total_cents - v_paid, 'idempotentReplay', FALSE);
END $$;

CREATE OR REPLACE FUNCTION public.adjust_agency_invoice_payment(
  p_agency_id INTEGER, p_payment_id UUID, p_adjustment_type TEXT, p_amount_cents BIGINT,
  p_reason TEXT, p_idempotency_key TEXT, p_actor_id TEXT
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pay public.agency_invoice_payments%ROWTYPE; inv public.agency_invoices%ROWTYPE;
  v_adjusted BIGINT; v_net_paid BIGINT; v_balance BIGINT; v_existing UUID;
BEGIN
  IF p_adjustment_type NOT IN ('REVERSAL','REFUND') OR p_amount_cents <= 0 OR length(trim(p_reason)) NOT BETWEEN 1 AND 500 OR length(trim(p_idempotency_key)) NOT BETWEEN 16 AND 120 THEN
    RAISE EXCEPTION 'Invalid payment adjustment' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_advisory_xact_lock(p_agency_id, hashtext(p_idempotency_key));
  SELECT id INTO v_existing FROM public.agency_payment_adjustments WHERE agency_id = p_agency_id AND idempotency_key = p_idempotency_key;
  IF v_existing IS NOT NULL THEN RETURN jsonb_build_object('adjustmentId', v_existing, 'idempotentReplay', TRUE); END IF;
  SELECT * INTO pay FROM public.agency_invoice_payments WHERE id = p_payment_id AND agency_id = p_agency_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found' USING ERRCODE = 'P0002'; END IF;
  SELECT * INTO inv FROM public.agency_invoices WHERE id = pay.invoice_id AND agency_id = p_agency_id FOR UPDATE;
  IF NOT FOUND OR pay.status <> 'RECORDED' THEN RAISE EXCEPTION 'Payment is not adjustable' USING ERRCODE = '22023'; END IF;
  SELECT coalesce(sum(amount_cents),0) INTO v_adjusted FROM public.agency_payment_adjustments WHERE payment_id = pay.id AND agency_id = p_agency_id;
  IF p_amount_cents > pay.amount_cents - v_adjusted THEN RAISE EXCEPTION 'Adjustment exceeds the unadjusted payment amount' USING ERRCODE = '22023'; END IF;
  INSERT INTO public.agency_payment_adjustments(agency_id, payment_id, adjustment_type, amount_cents, idempotency_key, reason, adjusted_by)
    VALUES (p_agency_id, pay.id, p_adjustment_type, p_amount_cents, p_idempotency_key, trim(p_reason), p_actor_id) RETURNING id INTO v_existing;
  v_adjusted := v_adjusted + p_amount_cents;
  IF v_adjusted = pay.amount_cents THEN
    UPDATE public.agency_invoice_payments SET status = CASE WHEN p_adjustment_type = 'REVERSAL' THEN 'REVERSED' ELSE 'REFUNDED' END
      WHERE id = pay.id AND agency_id = p_agency_id;
  END IF;
  SELECT coalesce(sum(p.amount_cents - coalesce(a.adjusted_cents,0)),0) INTO v_net_paid
    FROM public.agency_invoice_payments p
    LEFT JOIN (SELECT payment_id, sum(amount_cents) AS adjusted_cents FROM public.agency_payment_adjustments WHERE agency_id = p_agency_id GROUP BY payment_id) a ON a.payment_id = p.id
    WHERE p.invoice_id = inv.id AND p.agency_id = p_agency_id;
  v_balance := inv.total_cents - v_net_paid;
  UPDATE public.agency_invoices SET status = CASE WHEN v_balance = 0 THEN 'PAID' WHEN v_net_paid > 0 THEN 'PARTIALLY_PAID' WHEN due_date < CURRENT_DATE THEN 'OVERDUE' ELSE 'UNPAID' END, updated_at = NOW()
    WHERE id = inv.id AND agency_id = p_agency_id;
  INSERT INTO public.agency_finance_audit_events(agency_id, entity_type, entity_id, event_type, actor_id, payload)
    VALUES (p_agency_id, 'PAYMENT', pay.id, p_adjustment_type, p_actor_id, jsonb_build_object('amountCents', p_amount_cents, 'reason', trim(p_reason), 'invoiceId', inv.id));
  RETURN jsonb_build_object('adjustmentId', v_existing, 'paymentId', pay.id, 'invoiceId', inv.id, 'adjustedCents', v_adjusted, 'paidCents', v_net_paid, 'balanceCents', v_balance, 'idempotentReplay', FALSE);
END $$;

REVOKE ALL ON FUNCTION public.next_agency_finance_number(INTEGER,TEXT,SMALLINT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.create_agency_quotation(INTEGER,TEXT,TEXT,TEXT,TEXT,TEXT,JSONB,DATE,TEXT,TEXT,TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.accept_agency_quotation(INTEGER,UUID,TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.issue_agency_quotation(INTEGER,UUID,TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.create_agency_invoice(INTEGER,TEXT,TEXT,TEXT,TEXT,TEXT,JSONB,DATE,TEXT,TEXT,TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.convert_agency_quotation_to_invoice(INTEGER,UUID,DATE,TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_agency_invoice_payment(INTEGER,UUID,BIGINT,DATE,TEXT,TEXT,TEXT,TEXT,TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.adjust_agency_invoice_payment(INTEGER,UUID,TEXT,BIGINT,TEXT,TEXT,TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_agency_quotation(INTEGER,TEXT,TEXT,TEXT,TEXT,TEXT,JSONB,DATE,TEXT,TEXT,TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.accept_agency_quotation(INTEGER,UUID,TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.issue_agency_quotation(INTEGER,UUID,TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.create_agency_invoice(INTEGER,TEXT,TEXT,TEXT,TEXT,TEXT,JSONB,DATE,TEXT,TEXT,TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.convert_agency_quotation_to_invoice(INTEGER,UUID,DATE,TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.record_agency_invoice_payment(INTEGER,UUID,BIGINT,DATE,TEXT,TEXT,TEXT,TEXT,TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.adjust_agency_invoice_payment(INTEGER,UUID,TEXT,BIGINT,TEXT,TEXT,TEXT) TO service_role;
