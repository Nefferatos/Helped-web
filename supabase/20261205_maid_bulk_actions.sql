-- Atomic, single-write bulk actions for the legacy app_data maid store.
-- These RPCs avoid transferring and rewriting the entire app_data document
-- once per selected maid.

CREATE OR REPLACE FUNCTION public.update_app_maids_visibility_batch(
  p_app_id TEXT,
  p_reference_codes TEXT[],
  p_is_public BOOLEAN,
  p_agency_id INTEGER DEFAULT 1
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_data JSONB;
  v_next_maids JSONB;
  v_match_count INTEGER;
  v_updated_at TEXT := clock_timestamp()::TEXT;
BEGIN
  SELECT data INTO v_data
  FROM public.app_data
  WHERE id = p_app_id
  FOR UPDATE;

  SELECT COUNT(*) INTO v_match_count
  FROM jsonb_array_elements(COALESCE(v_data->'maids', '[]'::JSONB)) AS item(value)
  WHERE UPPER(BTRIM(item.value->>'referenceCode')) = ANY(p_reference_codes)
    AND COALESCE(NULLIF(item.value->>'agencyId', '')::INTEGER, 1) = p_agency_id;

  IF v_match_count <> cardinality(p_reference_codes) THEN
    RETURN jsonb_build_object('updated', 0);
  END IF;

  SELECT jsonb_agg(
    CASE
      WHEN v_match_count = cardinality(p_reference_codes)
       AND UPPER(BTRIM(item.value->>'referenceCode')) = ANY(p_reference_codes)
       AND COALESCE(NULLIF(item.value->>'agencyId', '')::INTEGER, 1) = p_agency_id
      THEN jsonb_set(
        jsonb_set(item.value, '{isPublic}', to_jsonb(p_is_public), true),
        '{updatedAt}', to_jsonb(v_updated_at), true
      )
      ELSE item.value
    END
    ORDER BY item.ordinality
  ) INTO v_next_maids
  FROM jsonb_array_elements(COALESCE(v_data->'maids', '[]'::JSONB))
    WITH ORDINALITY AS item(value, ordinality);

  UPDATE public.app_data
  SET data = jsonb_set(v_data, '{maids}', COALESCE(v_next_maids, '[]'::JSONB), true),
      updated_at = clock_timestamp()
  WHERE id = p_app_id;

  RETURN jsonb_build_object('updated', CASE WHEN v_match_count = cardinality(p_reference_codes) THEN v_match_count ELSE 0 END);
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_app_maids_visibility_batch(TEXT, TEXT[], BOOLEAN, INTEGER) TO service_role;

CREATE OR REPLACE FUNCTION public.delete_app_maids_batch(
  p_app_id TEXT,
  p_reference_codes TEXT[],
  p_agency_id INTEGER DEFAULT 1
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_data JSONB;
  v_next_maids JSONB;
  v_match_count INTEGER;
BEGIN
  SELECT data INTO v_data
  FROM public.app_data
  WHERE id = p_app_id
  FOR UPDATE;

  SELECT COUNT(*) INTO v_match_count
  FROM jsonb_array_elements(COALESCE(v_data->'maids', '[]'::JSONB)) AS item(value)
  WHERE UPPER(BTRIM(item.value->>'referenceCode')) = ANY(p_reference_codes)
    AND COALESCE(NULLIF(item.value->>'agencyId', '')::INTEGER, 1) = p_agency_id;

  IF v_match_count <> cardinality(p_reference_codes) THEN
    RETURN jsonb_build_object('deleted', 0);
  END IF;

  SELECT COALESCE(jsonb_agg(item.value ORDER BY item.ordinality), '[]'::JSONB)
  INTO v_next_maids
  FROM jsonb_array_elements(COALESCE(v_data->'maids', '[]'::JSONB))
    WITH ORDINALITY AS item(value, ordinality)
  WHERE NOT (v_match_count = cardinality(p_reference_codes) AND (
    UPPER(BTRIM(item.value->>'referenceCode')) = ANY(p_reference_codes)
    AND COALESCE(NULLIF(item.value->>'agencyId', '')::INTEGER, 1) = p_agency_id
  ));

  UPDATE public.app_data
  SET data = jsonb_set(v_data, '{maids}', v_next_maids, true),
      updated_at = clock_timestamp()
  WHERE id = p_app_id;

  RETURN jsonb_build_object('deleted', CASE WHEN v_match_count = cardinality(p_reference_codes) THEN v_match_count ELSE 0 END);
END;
$$;

GRANT EXECUTE ON FUNCTION public.delete_app_maids_batch(TEXT, TEXT[], INTEGER) TO service_role;

-- Atomic paths for the normalized maid table. Keep the JSON payload and its
-- indexed projection columns in sync so public profile reads respect visibility.
CREATE OR REPLACE FUNCTION public.update_helped_maids_visibility_batch(
  p_app_id TEXT,
  p_agency_id INTEGER,
  p_reference_codes TEXT[],
  p_is_public BOOLEAN
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_match_count INTEGER;
  v_updated_at TIMESTAMPTZ := clock_timestamp();
BEGIN
  PERFORM record_id
  FROM public.helped_maids
  WHERE app_id = p_app_id
    AND agency_id = p_agency_id
    AND UPPER(BTRIM(reference_code)) = ANY(p_reference_codes)
  FOR UPDATE;

  SELECT COUNT(*) INTO v_match_count
  FROM public.helped_maids
  WHERE app_id = p_app_id
    AND agency_id = p_agency_id
    AND UPPER(BTRIM(reference_code)) = ANY(p_reference_codes);

  IF v_match_count <> cardinality(p_reference_codes) THEN
    RETURN jsonb_build_object('updated', 0);
  END IF;

  UPDATE public.helped_maids
  SET is_public = p_is_public,
      updated_at = v_updated_at,
      payload = jsonb_set(
        jsonb_set(payload, '{isPublic}', to_jsonb(p_is_public), true),
        '{updatedAt}', to_jsonb(v_updated_at::TEXT), true
      )
  WHERE app_id = p_app_id
    AND agency_id = p_agency_id
    AND v_match_count = cardinality(p_reference_codes)
    AND UPPER(BTRIM(reference_code)) = ANY(p_reference_codes);

  GET DIAGNOSTICS v_match_count = ROW_COUNT;
  RETURN jsonb_build_object('updated', v_match_count);
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_helped_maids_visibility_batch(TEXT, INTEGER, TEXT[], BOOLEAN) TO service_role;

CREATE OR REPLACE FUNCTION public.delete_helped_maids_batch(
  p_app_id TEXT,
  p_agency_id INTEGER,
  p_reference_codes TEXT[]
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_match_count INTEGER;
BEGIN
  PERFORM record_id
  FROM public.helped_maids
  WHERE app_id = p_app_id
    AND agency_id = p_agency_id
    AND UPPER(BTRIM(reference_code)) = ANY(p_reference_codes)
  FOR UPDATE;

  SELECT COUNT(*) INTO v_match_count
  FROM public.helped_maids
  WHERE app_id = p_app_id
    AND agency_id = p_agency_id
    AND UPPER(BTRIM(reference_code)) = ANY(p_reference_codes);

  IF v_match_count <> cardinality(p_reference_codes) THEN
    RETURN jsonb_build_object('deleted', 0);
  END IF;

  DELETE FROM public.helped_maids
  WHERE app_id = p_app_id
    AND agency_id = p_agency_id
    AND v_match_count = cardinality(p_reference_codes)
    AND UPPER(BTRIM(reference_code)) = ANY(p_reference_codes);

  GET DIAGNOSTICS v_match_count = ROW_COUNT;
  RETURN jsonb_build_object('deleted', v_match_count);
END;
$$;

GRANT EXECUTE ON FUNCTION public.delete_helped_maids_batch(TEXT, INTEGER, TEXT[]) TO service_role;
