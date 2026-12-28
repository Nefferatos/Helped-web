CREATE TABLE IF NOT EXISTS public.agency_price_plans (
  agency_id integer PRIMARY KEY,
  plans jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT agency_price_plans_plans_array CHECK (jsonb_typeof(plans) = 'array')
);

CREATE INDEX IF NOT EXISTS idx_agency_price_plans_updated_at
  ON public.agency_price_plans (updated_at DESC);

ALTER TABLE public.agency_quotations
  ADD COLUMN IF NOT EXISTS case_reference_no text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS agency_witness text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS public.agency_invoice_settings (
  agency_id integer PRIMARY KEY,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT agency_invoice_settings_object CHECK (jsonb_typeof(settings) = 'object')
);

ALTER TABLE public.agency_invoices
  ALTER COLUMN employer_ref_code DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS employer_phone text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS employer_email text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS employer_address text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS maid_passport_no text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS maid_case_reference text NOT NULL DEFAULT '';

ALTER TABLE public.agency_fee_categories
  ADD COLUMN IF NOT EXISTS code text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS unit_price_cents bigint NOT NULL DEFAULT 0 CHECK (unit_price_cents >= 0);

CREATE UNIQUE INDEX IF NOT EXISTS idx_agency_fee_categories_code
  ON public.agency_fee_categories (agency_id, code)
  WHERE code <> '';

CREATE OR REPLACE FUNCTION public.next_agency_finance_number(p_agency_id INTEGER, p_document_type TEXT, p_year SMALLINT)
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_number BIGINT;
  v_settings JSONB;
  v_prefix TEXT;
  v_digits INTEGER;
  v_include_year BOOLEAN;
BEGIN
  SELECT settings INTO v_settings FROM public.agency_invoice_settings WHERE agency_id = p_agency_id;
  v_prefix := CASE p_document_type
    WHEN 'QUOTATION' THEN coalesce(nullif(trim(v_settings->>'quotationPrefix'), ''), 'QUO')
    WHEN 'INVOICE' THEN coalesce(nullif(trim(v_settings->>'invoicePrefix'), ''), 'INV')
    WHEN 'RECEIPT' THEN coalesce(nullif(trim(v_settings->>'receiptPrefix'), ''), 'RCP')
    ELSE 'DOC'
  END;
  v_digits := greatest(3, least(10, coalesce((v_settings->>'numberDigits')::INTEGER, 6)));
  v_include_year := coalesce((v_settings->>'includeYear')::BOOLEAN, TRUE);
  INSERT INTO public.agency_finance_sequences(agency_id, document_type, period_year, next_number)
    VALUES (p_agency_id, p_document_type, p_year, 1)
    ON CONFLICT (agency_id, document_type, period_year)
    DO UPDATE SET next_number = agency_finance_sequences.next_number + 1
    RETURNING next_number INTO v_number;
  RETURN v_prefix || CASE WHEN v_include_year THEN '-' || p_year::TEXT ELSE '' END || '-' || lpad(v_number::TEXT, v_digits, '0');
END $$;

CREATE OR REPLACE FUNCTION public.create_agency_invoice_manual(
  p_agency_id INTEGER, p_employer_name TEXT, p_employer_phone TEXT, p_employer_email TEXT,
  p_employer_address TEXT, p_maid_name TEXT, p_maid_passport_no TEXT, p_maid_reference_code TEXT,
  p_maid_case_reference TEXT, p_lines JSONB, p_due_date DATE, p_notes TEXT, p_terms TEXT, p_created_by TEXT
) RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id UUID := gen_random_uuid(); v_line JSONB; v_index INTEGER := 0;
  v_quantity INTEGER; v_unit BIGINT; v_discount BIGINT; v_tax_rate INTEGER;
  v_subtotal BIGINT; v_tax BIGINT; v_total BIGINT;
  v_sum_subtotal BIGINT := 0; v_sum_discount BIGINT := 0; v_sum_tax BIGINT := 0; v_sum_total BIGINT := 0;
  v_number TEXT;
BEGIN
  IF p_agency_id <= 0 OR length(trim(coalesce(p_employer_name, ''))) = 0
     OR p_lines IS NULL OR jsonb_typeof(p_lines) <> 'array' OR jsonb_array_length(p_lines) = 0 OR jsonb_array_length(p_lines) > 100 THEN
    RAISE EXCEPTION 'Employer name and invoice lines are required' USING ERRCODE = '22023';
  END IF;
  v_number := public.next_agency_finance_number(p_agency_id, 'INVOICE', EXTRACT(YEAR FROM CURRENT_DATE)::SMALLINT);
  INSERT INTO public.agency_invoices(id, agency_id, invoice_number, employer_ref_code, employer_name_snapshot,
    maid_name_snapshot, maid_reference_code, contract_ref_code, employer_phone, employer_email, employer_address,
    maid_passport_no, maid_case_reference, subtotal_cents, discount_cents, tax_cents, total_cents, status,
    issued_at, due_date, notes, terms, created_by)
  VALUES (v_id, p_agency_id, v_number, '', trim(p_employer_name), nullif(trim(coalesce(p_maid_name, '')), ''),
    nullif(trim(coalesce(p_maid_reference_code, '')), ''), NULL, left(coalesce(p_employer_phone, ''), 80),
    left(coalesce(p_employer_email, ''), 254), left(coalesce(p_employer_address, ''), 1000),
    left(coalesce(p_maid_passport_no, ''), 100), left(coalesce(p_maid_case_reference, ''), 100),
    0, 0, 0, 0, 'UNPAID', NOW(), p_due_date, coalesce(p_notes, ''), coalesce(p_terms, ''), p_created_by);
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
    total_cents = v_sum_total WHERE id = v_id AND agency_id = p_agency_id;
  INSERT INTO public.agency_finance_audit_events(agency_id, entity_type, entity_id, event_type, actor_id)
    VALUES (p_agency_id, 'INVOICE', v_id, 'CREATED_DIRECTLY', p_created_by);
  RETURN v_id;
END $$;

REVOKE ALL ON FUNCTION public.create_agency_invoice_manual(INTEGER,TEXT,TEXT,TEXT,TEXT,TEXT,TEXT,TEXT,TEXT,JSONB,DATE,TEXT,TEXT,TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_agency_invoice_manual(INTEGER,TEXT,TEXT,TEXT,TEXT,TEXT,TEXT,TEXT,TEXT,JSONB,DATE,TEXT,TEXT,TEXT) TO service_role;
