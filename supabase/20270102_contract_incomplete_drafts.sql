-- Apply after 20270101_contract_draft_revision.sql. No row updates.
-- Preserve the installed save implementation, ACLs and transaction locks.
BEGIN;
DO $migration$
DECLARE
  body text := pg_get_functiondef('public.save_helped_employer_contract_fast(text,integer,text,jsonb)'::regprocedure);
  original text := $guard$OR nullif(btrim(p_payload#>>'{employer,name}'), '') IS NULL THEN$guard$;
BEGIN
  IF position('incompleteDraft' IN body)>0 THEN RETURN; END IF;
  IF position(original IN body)=0 THEN RAISE EXCEPTION 'Unexpected employer save function version'; END IF;
  EXECUTE replace(body,original,$guard$OR (nullif(btrim(p_payload#>>'{employer,name}'), '') IS NULL AND NOT coalesce(
    p_agency_id=1 AND jsonb_typeof(p_payload->'employer')='object'
    AND p_payload#>'{agency,incompleteDraft}'='true'::jsonb
    AND nullif(btrim(p_payload#>>'{agency,caseReferenceNumber}'),'') IS NOT NULL
    AND nullif(btrim(p_payload#>>'{agency,contractDate}'),'') IS NOT NULL
    AND nullif(p_payload#>>'{agency,documentAutomation,token}','') IS NOT NULL,false)) THEN$guard$);
END;
$migration$;
COMMIT;
