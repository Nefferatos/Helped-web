-- Import contracts directly into normalized storage. This avoids loading and
-- rewriting the complete app_data document for a small PDF import batch.
CREATE OR REPLACE FUNCTION public.insert_helped_contract_imports(
  p_app_id TEXT,
  p_agency_id INTEGER,
  p_imports JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
  v_distinct_refs INTEGER;
  v_employer_counter INTEGER;
  v_contract_counter INTEGER;
  v_index INTEGER := 0;
  v_import JSONB;
  v_maid JSONB;
  v_agency JSONB;
  v_employer JSONB;
  v_spouse JSONB;
  v_family JSONB;
  v_notification JSONB;
  v_employer_id INTEGER;
  v_contract_id INTEGER;
  v_ref_code TEXT;
  v_case_reference TEXT;
  v_employer_payload JSONB;
  v_contract_payload JSONB;
  v_created JSONB := '[]'::JSONB;
  v_now TIMESTAMPTZ;
BEGIN
  IF p_app_id IS NULL OR btrim(p_app_id) = '' OR p_agency_id IS NULL
     OR jsonb_typeof(p_imports) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_imports) = 0
     OR jsonb_array_length(p_imports) > 25 THEN
    RAISE EXCEPTION 'Invalid contract import batch' USING ERRCODE = '22023';
  END IF;

  v_count := jsonb_array_length(p_imports);

  SELECT COUNT(DISTINCT lower(btrim(item.value#>>'{agency,caseReferenceNumber}')))
    INTO v_distinct_refs
  FROM jsonb_array_elements(p_imports) AS item(value);

  IF v_distinct_refs <> v_count
     OR EXISTS (
       SELECT 1
       FROM jsonb_array_elements(p_imports) AS item(value)
       WHERE nullif(btrim(item.value#>>'{employer,name}'), '') IS NULL
          OR nullif(btrim(item.value#>>'{agency,caseReferenceNumber}'), '') IS NULL
     ) THEN
    RAISE EXCEPTION 'Each contract needs an employer name and a unique case reference' USING ERRCODE = '22023';
  END IF;

  -- Serialize contract imports and full snapshot saves for this app. Snapshot
  -- saves also lock this row when they update counters, preventing id reuse.
  INSERT INTO public.helped_counters (app_id, payload)
  VALUES (p_app_id, '{}'::JSONB)
  ON CONFLICT (app_id) DO NOTHING;

  SELECT
    coalesce(nullif(payload->>'employers', '')::INTEGER, 0),
    coalesce(nullif(payload->>'employmentContracts', '')::INTEGER, 0)
  INTO v_employer_counter, v_contract_counter
  FROM public.helped_counters
  WHERE app_id = p_app_id
  FOR UPDATE;

  v_employer_counter := greatest(v_employer_counter, coalesce((SELECT max(record_id) FROM public.helped_employers WHERE app_id = p_app_id), 0));
  v_contract_counter := greatest(v_contract_counter, coalesce((SELECT max(record_id) FROM public.helped_employment_contracts WHERE app_id = p_app_id), 0));

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_imports) AS incoming(value)
    JOIN public.helped_query_employers AS saved
      ON saved.app_id = p_app_id
     AND coalesce(saved.agency_id, 1) = p_agency_id
     AND lower(btrim(saved.payload#>>'{agency,caseReferenceNumber}')) =
         lower(btrim(incoming.value#>>'{agency,caseReferenceNumber}'))
  ) THEN
    RETURN jsonb_build_object('saved', 0, 'conflict', TRUE, 'employers', '[]'::JSONB);
  END IF;

  FOR v_import IN SELECT value FROM jsonb_array_elements(p_imports)
  LOOP
    v_index := v_index + 1;
    v_employer_id := v_employer_counter + v_index;
    v_contract_id := v_contract_counter + v_index;
    v_ref_code := lpad(v_employer_id::TEXT, 5, '0');
    v_now := clock_timestamp();
    v_maid := CASE WHEN jsonb_typeof(v_import->'maid') = 'object' THEN v_import->'maid' ELSE '{}'::JSONB END;
    v_agency := CASE WHEN jsonb_typeof(v_import->'agency') = 'object' THEN v_import->'agency' ELSE '{}'::JSONB END;
    v_employer := CASE WHEN jsonb_typeof(v_import->'employer') = 'object' THEN v_import->'employer' ELSE '{}'::JSONB END;
    v_spouse := CASE WHEN jsonb_typeof(v_import->'spouse') = 'object' THEN v_import->'spouse' ELSE '{}'::JSONB END;
    v_family := CASE WHEN jsonb_typeof(v_import->'familyMembers') = 'array' THEN v_import->'familyMembers' ELSE '[]'::JSONB END;
    v_notification := CASE WHEN jsonb_typeof(v_import->'notificationDate') = 'object' THEN v_import->'notificationDate' ELSE '{}'::JSONB END;
    v_case_reference := coalesce(nullif(btrim(v_agency->>'caseReferenceNumber'), ''), v_ref_code);
    v_agency := v_agency || jsonb_build_object('caseReferenceNumber', v_case_reference);

    v_employer_payload := jsonb_build_object(
      'id', v_employer_id,
      'agencyId', p_agency_id,
      'refCode', v_ref_code,
      'maid', v_maid,
      'agency', v_agency,
      'employer', v_employer,
      'spouse', v_spouse,
      'familyMembers', v_family,
      'notificationDate', v_notification,
      'documents', '[]'::JSONB,
      'createdAt', v_now,
      'updatedAt', v_now
    );

    v_contract_payload := jsonb_build_object(
      'id', v_contract_id,
      'refCode', v_ref_code,
      'employerRefCode', v_ref_code,
      'employerId', v_employer_id,
      'maidId', coalesce(public.helped_try_int(v_maid->>'id'), public.helped_try_int(v_maid->>'maidId')),
      'maidReferenceCode', coalesce(v_maid->>'referenceCode', ''),
      'maidName', coalesce(nullif(btrim(v_maid->>'fullName'), ''), nullif(btrim(v_maid->>'name'), ''), ''),
      'employerName', coalesce(v_employer->>'name', ''),
      'caseReferenceNumber', v_case_reference,
      'contractDate', coalesce(v_agency->>'contractDate', ''),
      'serviceFee', coalesce(v_agency->>'serviceFee', ''),
      'placementFee', coalesce(v_agency->>'placementFee', ''),
      'agencyWitness', coalesce(v_agency->>'agencyWitness', ''),
      'employerSnapshot', v_employer,
      'maidSnapshot', v_maid,
      'createdAt', v_now,
      'updatedAt', v_now
    );

    INSERT INTO public.helped_employers (
      app_id, record_id, ref_code, created_at, updated_at, payload
    ) VALUES (
      p_app_id, v_employer_id, v_ref_code, v_now, v_now, v_employer_payload
    );

    INSERT INTO public.helped_employment_contracts (
      app_id, record_id, ref_code, employer_ref_code, maid_reference_code,
      created_at, updated_at, payload
    ) VALUES (
      p_app_id, v_contract_id, v_ref_code, v_ref_code,
      coalesce(v_maid->>'referenceCode', ''), v_now, v_now, v_contract_payload
    );

    v_created := v_created || jsonb_build_array(jsonb_build_object(
      'refCode', v_ref_code,
      'caseReferenceNumber', v_case_reference
    ));
  END LOOP;

  UPDATE public.helped_counters
  SET payload = coalesce(payload, '{}'::JSONB) || jsonb_build_object(
        'employers', v_employer_counter + v_count,
        'employmentContracts', v_contract_counter + v_count
      ),
      updated_at = clock_timestamp()
  WHERE app_id = p_app_id;

  RETURN jsonb_build_object('saved', v_count, 'conflict', FALSE, 'employers', v_created);
END;
$$;

REVOKE ALL ON FUNCTION public.insert_helped_contract_imports(TEXT, INTEGER, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.insert_helped_contract_imports(TEXT, INTEGER, JSONB) TO service_role;
