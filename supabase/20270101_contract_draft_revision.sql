-- Run after 20261218_employer_contract_save_fast_path. No existing payloads are rewritten.
BEGIN;
CREATE OR REPLACE FUNCTION public.save_helped_employer_contract_revision(
  p_app_id text, p_agency_id integer, p_existing_ref_code text, p_payload jsonb
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public,pg_temp AS $$
DECLARE
  v_state jsonb := p_payload#>'{agency,documentAutomation}';
  v_ref text := nullif(btrim(p_existing_ref_code),'');
  v_case text := nullif(btrim(p_payload#>>'{agency,caseReferenceNumber}'),'');
  v_old jsonb;
BEGIN
  IF v_case IS NULL OR p_agency_id IS NULL OR p_app_id IS NULL
    OR nullif(v_state->>'token','') IS NULL OR v_state->>'previous' IS NULL THEN
    RAISE EXCEPTION 'INVALID_DRAFT_VERSION';
  END IF;
  -- Reuse the fast save's lock order. Keep the comparison and both record writes in one transaction.
  INSERT INTO public.helped_counters(app_id,payload) VALUES(p_app_id,'{}'::jsonb) ON CONFLICT DO NOTHING;
  PERFORM 1 FROM public.helped_counters WHERE app_id=p_app_id FOR UPDATE;
  IF v_ref IS NOT NULL THEN
    SELECT payload INTO v_old FROM public.helped_employers
      WHERE app_id=p_app_id AND ref_code=v_ref AND coalesce(public.helped_try_int(payload->>'agencyId'),1)=p_agency_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'EMPLOYER_CONTRACT_NOT_FOUND'; END IF;
  END IF;
  IF v_state->>'previous' <> coalesce(v_old#>>'{agency,documentAutomation,token}','')
     OR v_state->>'previous'=v_state->>'token' THEN
    RAISE EXCEPTION 'DRAFT_REVISION_CONFLICT';
  END IF;
  IF (v_ref IS NULL OR v_case IS DISTINCT FROM v_old#>>'{agency,caseReferenceNumber}')
    AND EXISTS (SELECT 1 FROM public.helped_employers WHERE app_id=p_app_id
      AND coalesce(public.helped_try_int(payload->>'agencyId'),1)=p_agency_id
      AND lower(btrim(payload#>>'{agency,caseReferenceNumber}'))=lower(v_case)
      AND ref_code IS DISTINCT FROM v_ref) THEN
    RAISE EXCEPTION 'DUPLICATE_CONTRACT_CASE';
  END IF;
  RETURN public.save_helped_employer_contract_fast(p_app_id,p_agency_id,v_ref,p_payload);
END;
$$;
REVOKE ALL ON FUNCTION public.save_helped_employer_contract_revision(text,integer,text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_helped_employer_contract_revision(text,integer,text,jsonb) TO service_role;
COMMIT;
