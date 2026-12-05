-- Delete selected legacy app_data maid records by their stable record IDs.
-- Reference codes are not unique across hidden and public copies.
CREATE OR REPLACE FUNCTION public.delete_app_maids_by_id(
  p_app_id TEXT,
  p_agency_id INTEGER,
  p_targets JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_data JSONB;
  v_next_maids JSONB;
  v_target_count INTEGER;
  v_match_count INTEGER;
BEGIN
  IF jsonb_typeof(p_targets) <> 'array' OR jsonb_array_length(p_targets) = 0 THEN
    RETURN jsonb_build_object('deleted', 0);
  END IF;

  v_target_count := jsonb_array_length(p_targets);

  SELECT data INTO v_data
  FROM public.app_data
  WHERE id = p_app_id
  FOR UPDATE;

  IF v_data IS NULL THEN
    RETURN jsonb_build_object('deleted', 0);
  END IF;

  SELECT COUNT(*) INTO v_match_count
  FROM jsonb_array_elements(p_targets) AS target(value)
  WHERE EXISTS (
    SELECT 1
    FROM jsonb_array_elements(COALESCE(v_data->'maids', '[]'::JSONB)) AS maid(value)
    WHERE maid.value->>'id' = target.value->>'id'
      AND UPPER(BTRIM(maid.value->>'referenceCode')) = UPPER(BTRIM(target.value->>'referenceCode'))
      AND COALESCE(NULLIF(maid.value->>'agencyId', '')::INTEGER, 1) = p_agency_id
      AND COALESCE((maid.value->>'isPublic')::BOOLEAN, FALSE) = (target.value->>'isPublic')::BOOLEAN
  );

  IF v_match_count <> v_target_count THEN
    RETURN jsonb_build_object('deleted', 0);
  END IF;

  SELECT COALESCE(jsonb_agg(maid.value ORDER BY maid.ordinality), '[]'::JSONB)
  INTO v_next_maids
  FROM jsonb_array_elements(COALESCE(v_data->'maids', '[]'::JSONB))
    WITH ORDINALITY AS maid(value, ordinality)
  WHERE NOT EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_targets) AS target(value)
    WHERE maid.value->>'id' = target.value->>'id'
      AND UPPER(BTRIM(maid.value->>'referenceCode')) = UPPER(BTRIM(target.value->>'referenceCode'))
      AND COALESCE(NULLIF(maid.value->>'agencyId', '')::INTEGER, 1) = p_agency_id
      AND COALESCE((maid.value->>'isPublic')::BOOLEAN, FALSE) = (target.value->>'isPublic')::BOOLEAN
  );

  UPDATE public.app_data
  SET data = jsonb_set(v_data, '{maids}', v_next_maids, TRUE),
      updated_at = clock_timestamp()
  WHERE id = p_app_id;

  RETURN jsonb_build_object('deleted', v_target_count);
END;
$$;

GRANT EXECUTE ON FUNCTION public.delete_app_maids_by_id(TEXT, INTEGER, JSONB) TO service_role;
