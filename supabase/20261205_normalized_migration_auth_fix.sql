-- Rebuild the normalized snapshot from the active legacy app_data record.
-- Preserve agency sessions, which are stored in separate app_data rows.
-- This migration is safe to rerun while legacy app_data remains the writer.
CREATE OR REPLACE FUNCTION public.migrate_helped_blob_to_normalized(p_app_id text DEFAULT 'default')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payload jsonb;
  v_sessions jsonb;
BEGIN
  -- Serialize the snapshot with writes to the primary app_data row.
  SELECT data INTO v_payload
  FROM public.app_data
  WHERE id = p_app_id
  FOR UPDATE;

  IF v_payload IS NULL THEN
    RAISE EXCEPTION 'No legacy app_data row found for app_id %', p_app_id;
  END IF;

  -- The legacy worker stores sessions in an aggregate row and one row per
  -- token. Include currently active sessions and the normalized snapshot's
  -- active sessions, then deduplicate by token before rebuilding all tables.
  WITH candidates AS (
    SELECT item.value AS session
    FROM jsonb_array_elements(COALESCE(v_payload->'agencyAdminSessions', '[]'::jsonb)) item

    UNION ALL

    SELECT item.value AS session
    FROM public.app_data legacy
    CROSS JOIN LATERAL jsonb_array_elements(
      COALESCE(legacy.data->'agencyAdminSessions', '[]'::jsonb)
    ) item
    WHERE legacy.id = p_app_id || ':agency-admin-sessions'

    UNION ALL

    SELECT legacy.data->'agencyAdminSession' AS session
    FROM public.app_data legacy
    WHERE left(legacy.id, length(p_app_id || ':agency-admin-session:')) =
      p_app_id || ':agency-admin-session:'
      AND jsonb_typeof(legacy.data->'agencyAdminSession') = 'object'

    UNION ALL

    SELECT normalized.payload AS session
    FROM public.helped_agency_admin_sessions normalized
    WHERE normalized.app_id = p_app_id
  ), valid_sessions AS (
    SELECT
      session,
      session->>'token' AS token,
      NULLIF(session->>'createdAt', '')::timestamptz AS created_at
    FROM candidates
    WHERE COALESCE(session->>'token', '') <> ''
      AND (
        NULLIF(session->>'createdAt', '') IS NULL
        OR NULLIF(session->>'createdAt', '')::timestamptz >= now() - interval '90 days'
      )
  ), deduplicated_sessions AS (
    SELECT DISTINCT ON (token) session, token, created_at
    FROM valid_sessions
    ORDER BY token, created_at DESC NULLS LAST
  )
  SELECT COALESCE(
    jsonb_agg(session ORDER BY created_at DESC NULLS LAST, token),
    '[]'::jsonb
  ) INTO v_sessions
  FROM deduplicated_sessions;

  v_payload := jsonb_set(v_payload, '{agencyAdminSessions}', v_sessions, TRUE);

  PERFORM public.save_helped_app_data(p_app_id, v_payload);

  RETURN jsonb_build_object(
    'app_id', p_app_id,
    'migrated', TRUE,
    'maid_count', jsonb_array_length(COALESCE(v_payload->'maids', '[]'::jsonb)),
    'session_count', jsonb_array_length(v_sessions),
    'storage_meta', (
      SELECT jsonb_build_object('last_saved_at', last_saved_at, 'source', source)
      FROM public.helped_storage_meta
      WHERE app_id = p_app_id
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.migrate_helped_blob_to_normalized(text) TO service_role;
