-- Keep compact employer/contract query tables current when the normalized
-- save_helped_app_data RPC replaces the canonical rows.
-- The contracts page reads helped_query_employers, while normalized writes
-- replace helped_employers and helped_employment_contracts.

CREATE OR REPLACE FUNCTION public.sync_helped_employer_query_row()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.helped_query_employers
    WHERE app_id = OLD.app_id AND record_id = OLD.record_id;
    RETURN OLD;
  END IF;

  INSERT INTO public.helped_query_employers (
    app_id, record_id, agency_id, ref_code, maid_reference_code,
    employer_name, created_at, updated_at, payload
  ) VALUES (
    NEW.app_id,
    NEW.record_id,
    public.helped_try_int(NEW.payload->>'agencyId'),
    NEW.ref_code,
    NEW.payload#>>'{maid,referenceCode}',
    NEW.payload#>>'{employer,name}',
    NEW.created_at,
    NEW.updated_at,
    NEW.payload
  )
  ON CONFLICT (app_id, record_id) DO UPDATE SET
    agency_id = EXCLUDED.agency_id,
    ref_code = EXCLUDED.ref_code,
    maid_reference_code = EXCLUDED.maid_reference_code,
    employer_name = EXCLUDED.employer_name,
    created_at = EXCLUDED.created_at,
    updated_at = EXCLUDED.updated_at,
    payload = EXCLUDED.payload,
    row_updated_at = clock_timestamp();

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_helped_employment_contract_query_row()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.helped_query_employment_contracts
    WHERE app_id = OLD.app_id AND record_id = OLD.record_id;
    RETURN OLD;
  END IF;

  INSERT INTO public.helped_query_employment_contracts (
    app_id, record_id, agency_id, ref_code, employer_ref_code,
    maid_reference_code, maid_name, employer_name, created_at, updated_at, payload
  ) VALUES (
    NEW.app_id,
    NEW.record_id,
    public.helped_try_int(NEW.payload->>'agencyId'),
    NEW.ref_code,
    NEW.employer_ref_code,
    NEW.maid_reference_code,
    NEW.payload->>'maidName',
    NEW.payload->>'employerName',
    NEW.created_at,
    NEW.updated_at,
    NEW.payload
  )
  ON CONFLICT (app_id, record_id) DO UPDATE SET
    agency_id = EXCLUDED.agency_id,
    ref_code = EXCLUDED.ref_code,
    employer_ref_code = EXCLUDED.employer_ref_code,
    maid_reference_code = EXCLUDED.maid_reference_code,
    maid_name = EXCLUDED.maid_name,
    employer_name = EXCLUDED.employer_name,
    created_at = EXCLUDED.created_at,
    updated_at = EXCLUDED.updated_at,
    payload = EXCLUDED.payload,
    row_updated_at = clock_timestamp();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_helped_employer_query_row ON public.helped_employers;
CREATE TRIGGER trg_sync_helped_employer_query_row
AFTER INSERT OR UPDATE OR DELETE ON public.helped_employers
FOR EACH ROW EXECUTE FUNCTION public.sync_helped_employer_query_row();

DROP TRIGGER IF EXISTS trg_sync_helped_employment_contract_query_row ON public.helped_employment_contracts;
CREATE TRIGGER trg_sync_helped_employment_contract_query_row
AFTER INSERT OR UPDATE OR DELETE ON public.helped_employment_contracts
FOR EACH ROW EXECUTE FUNCTION public.sync_helped_employment_contract_query_row();

-- Backfill any canonical rows written before the synchronization triggers
-- were installed. The upserts are safe to rerun.
INSERT INTO public.helped_query_employers (
  app_id, record_id, agency_id, ref_code, maid_reference_code,
  employer_name, created_at, updated_at, payload
)
SELECT
  app_id,
  record_id,
  public.helped_try_int(payload->>'agencyId'),
  ref_code,
  payload#>>'{maid,referenceCode}',
  payload#>>'{employer,name}',
  created_at,
  updated_at,
  payload
FROM public.helped_employers
ON CONFLICT (app_id, record_id) DO UPDATE SET
  agency_id = EXCLUDED.agency_id,
  ref_code = EXCLUDED.ref_code,
  maid_reference_code = EXCLUDED.maid_reference_code,
  employer_name = EXCLUDED.employer_name,
  created_at = EXCLUDED.created_at,
  updated_at = EXCLUDED.updated_at,
  payload = EXCLUDED.payload,
  row_updated_at = clock_timestamp();

INSERT INTO public.helped_query_employment_contracts (
  app_id, record_id, agency_id, ref_code, employer_ref_code,
  maid_reference_code, maid_name, employer_name, created_at, updated_at, payload
)
SELECT
  app_id,
  record_id,
  public.helped_try_int(payload->>'agencyId'),
  ref_code,
  employer_ref_code,
  maid_reference_code,
  payload->>'maidName',
  payload->>'employerName',
  created_at,
  updated_at,
  payload
FROM public.helped_employment_contracts
ON CONFLICT (app_id, record_id) DO UPDATE SET
  agency_id = EXCLUDED.agency_id,
  ref_code = EXCLUDED.ref_code,
  employer_ref_code = EXCLUDED.employer_ref_code,
  maid_reference_code = EXCLUDED.maid_reference_code,
  maid_name = EXCLUDED.maid_name,
  employer_name = EXCLUDED.employer_name,
  created_at = EXCLUDED.created_at,
  updated_at = EXCLUDED.updated_at,
  payload = EXCLUDED.payload,
  row_updated_at = clock_timestamp();

