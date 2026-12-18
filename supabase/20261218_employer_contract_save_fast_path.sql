-- Save one employer contract without loading and rewriting the full app_data snapshot.
-- Counter values are the next IDs to allocate (matching the Worker/store behavior).
CREATE OR REPLACE FUNCTION public.save_helped_employer_contract_fast(
  p_app_id TEXT,
  p_agency_id INTEGER,
  p_existing_ref_code TEXT,
  p_payload JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_maid JSONB;
  v_agency JSONB;
  v_employer JSONB;
  v_spouse JSONB;
  v_family JSONB;
  v_notification JSONB;
  v_documents JSONB;
  v_employer_id INTEGER;
  v_contract_id INTEGER;
  v_employer_counter INTEGER;
  v_contract_counter INTEGER;
  v_ref_code TEXT;
  v_case_reference TEXT;
  v_created_at TIMESTAMPTZ;
  v_contract_created_at TIMESTAMPTZ;
  v_now TIMESTAMPTZ := clock_timestamp();
  v_employer_payload JSONB;
  v_contract_payload JSONB;
BEGIN
  IF p_app_id IS NULL OR btrim(p_app_id) = '' OR p_agency_id IS NULL
     OR jsonb_typeof(p_payload) IS DISTINCT FROM 'object'
     OR nullif(btrim(p_payload#>>'{employer,name}'), '') IS NULL THEN
    RAISE EXCEPTION 'Employer name and contract data are required' USING ERRCODE = '22023';
  END IF;

  v_maid := CASE WHEN jsonb_typeof(p_payload->'maid') = 'object' THEN p_payload->'maid' ELSE '{}'::JSONB END;
  v_agency := CASE WHEN jsonb_typeof(p_payload->'agency') = 'object' THEN p_payload->'agency' ELSE '{}'::JSONB END;
  v_employer := CASE WHEN jsonb_typeof(p_payload->'employer') = 'object' THEN p_payload->'employer' ELSE '{}'::JSONB END;
  v_spouse := CASE WHEN jsonb_typeof(p_payload->'spouse') = 'object' THEN p_payload->'spouse' ELSE '{}'::JSONB END;
  v_family := CASE WHEN jsonb_typeof(p_payload->'familyMembers') = 'array' THEN p_payload->'familyMembers' ELSE '[]'::JSONB END;
  v_notification := CASE WHEN jsonb_typeof(p_payload->'notificationDate') = 'object' THEN p_payload->'notificationDate' ELSE '{}'::JSONB END;
  v_documents := CASE WHEN jsonb_typeof(p_payload->'documents') = 'array' THEN p_payload->'documents' ELSE '[]'::JSONB END;

  -- Serialize contract saves with bulk imports, which use the same counter row.
  INSERT INTO public.helped_counters (app_id, payload)
  VALUES (p_app_id, '{}'::JSONB)
  ON CONFLICT (app_id) DO NOTHING;

  SELECT
    coalesce(nullif(payload->>'employers', '')::INTEGER, 1),
    coalesce(nullif(payload->>'employmentContracts', '')::INTEGER, 1)
  INTO v_employer_counter, v_contract_counter
  FROM public.helped_counters
  WHERE app_id = p_app_id
  FOR UPDATE;

  v_employer_counter := greatest(
    v_employer_counter,
    coalesce((SELECT max(record_id) + 1 FROM public.helped_employers WHERE app_id = p_app_id), 1)
  );
  v_contract_counter := greatest(
    v_contract_counter,
    coalesce((SELECT max(record_id) + 1 FROM public.helped_employment_contracts WHERE app_id = p_app_id), 1)
  );

  IF nullif(btrim(p_existing_ref_code), '') IS NOT NULL THEN
    SELECT record_id, ref_code, created_at
      INTO v_employer_id, v_ref_code, v_created_at
    FROM public.helped_employers
    WHERE app_id = p_app_id
      AND ref_code = p_existing_ref_code
      AND coalesce(public.helped_try_int(payload->>'agencyId'), 1) = p_agency_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'EMPLOYER_CONTRACT_NOT_FOUND' USING ERRCODE = 'P0002';
    END IF;
  ELSE
    v_employer_id := v_employer_counter;
    v_ref_code := lpad(v_employer_id::TEXT, 5, '0');
    v_created_at := v_now;
  END IF;

  v_case_reference := coalesce(nullif(btrim(v_agency->>'caseReferenceNumber'), ''), v_ref_code);
  v_agency := v_agency || jsonb_build_object('caseReferenceNumber', v_case_reference);

  SELECT record_id, created_at
    INTO v_contract_id, v_contract_created_at
  FROM public.helped_employment_contracts
  WHERE app_id = p_app_id AND (ref_code = v_ref_code OR employer_ref_code = v_ref_code)
  ORDER BY record_id
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    v_contract_id := v_contract_counter;
    v_contract_created_at := coalesce(v_created_at, v_now);
  END IF;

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
    'documents', v_documents,
    'createdAt', coalesce(v_created_at, v_now),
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
    'createdAt', coalesce(v_contract_created_at, v_created_at, v_now),
    'updatedAt', v_now
  );

  INSERT INTO public.helped_employers (app_id, record_id, ref_code, created_at, updated_at, payload)
  VALUES (p_app_id, v_employer_id, v_ref_code, coalesce(v_created_at, v_now), v_now, v_employer_payload)
  ON CONFLICT (app_id, record_id) DO UPDATE SET
    ref_code = EXCLUDED.ref_code,
    created_at = EXCLUDED.created_at,
    updated_at = EXCLUDED.updated_at,
    payload = EXCLUDED.payload;

  INSERT INTO public.helped_employment_contracts (
    app_id, record_id, ref_code, employer_ref_code, maid_reference_code, created_at, updated_at, payload
  ) VALUES (
    p_app_id, v_contract_id, v_ref_code, v_ref_code, coalesce(v_maid->>'referenceCode', ''),
    coalesce(v_contract_created_at, v_created_at, v_now), v_now, v_contract_payload
  )
  ON CONFLICT (app_id, record_id) DO UPDATE SET
    ref_code = EXCLUDED.ref_code,
    employer_ref_code = EXCLUDED.employer_ref_code,
    maid_reference_code = EXCLUDED.maid_reference_code,
    created_at = EXCLUDED.created_at,
    updated_at = EXCLUDED.updated_at,
    payload = EXCLUDED.payload;

  UPDATE public.helped_counters
  SET payload = coalesce(payload, '{}'::JSONB) || jsonb_build_object(
        'employers', greatest(v_employer_counter, v_employer_id + CASE WHEN nullif(btrim(p_existing_ref_code), '') IS NULL THEN 1 ELSE 0 END),
        'employmentContracts', greatest(v_contract_counter, v_contract_id + CASE WHEN v_contract_id = v_contract_counter THEN 1 ELSE 0 END)
      ),
      updated_at = v_now
  WHERE app_id = p_app_id;

  RETURN jsonb_build_object('employer', v_employer_payload, 'employmentContract', v_contract_payload);
END;
$$;

REVOKE ALL ON FUNCTION public.save_helped_employer_contract_fast(TEXT, INTEGER, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_helped_employer_contract_fast(TEXT, INTEGER, TEXT, JSONB) TO service_role;
