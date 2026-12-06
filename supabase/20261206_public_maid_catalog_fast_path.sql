-- Speed up public maid catalogue reads without exposing or transferring media
-- blobs. Biodata is retained for the public profile-card projection; photo and
-- video bytes continue to be served by their dedicated preview endpoints.

CREATE INDEX IF NOT EXISTS helped_maids_public_list_idx
  ON public.helped_maids (app_id, updated_at DESC NULLS LAST, record_id DESC)
  WHERE is_public = true;

CREATE OR REPLACE FUNCTION public.list_helped_public_maid_profiles(
  p_app_id TEXT,
  p_agency_id INTEGER DEFAULT NULL,
  p_search TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 5000,
  p_offset INTEGER DEFAULT 0
)
RETURNS JSONB
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH filtered AS MATERIALIZED (
    SELECT
      maid.record_id,
      maid.agency_id,
      maid.updated_at,
      maid.payload,
      card_order.sort_order
    FROM public.helped_maids AS maid
    LEFT JOIN public.helped_maid_card_orders AS card_order
      ON card_order.app_id = maid.app_id
     AND card_order.agency_id = coalesce(maid.agency_id, 1)
     AND upper(btrim(card_order.reference_code)) = upper(btrim(maid.reference_code))
    WHERE maid.app_id = p_app_id
      AND maid.is_public = true
      AND (p_agency_id IS NULL OR maid.agency_id = p_agency_id)
      AND (
        nullif(btrim(p_search), '') IS NULL
        OR maid.full_name ILIKE '%' || btrim(p_search) || '%'
        OR maid.reference_code ILIKE '%' || btrim(p_search) || '%'
      )
  ),
  page AS (
    SELECT *
    FROM filtered
    ORDER BY (sort_order IS NULL), sort_order, updated_at DESC NULLS LAST, record_id DESC
    LIMIT greatest(1, least(coalesce(p_limit, 5000), 5000))
    OFFSET greatest(coalesce(p_offset, 0), 0)
  )
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM filtered),
    'maids', coalesce(
      (
        SELECT jsonb_agg(
          (page.payload - ARRAY[
            'photoDataUrl',
            'photoDataUrls',
            'photoThumbnailDataUrls',
            'photoPortraitDataUrls',
            'videoDataUrl'
          ]) || jsonb_build_object(
            'id', page.record_id,
            'agencyId', coalesce(page.agency_id, 1),
            'updatedAt', page.updated_at,
            'photoDataUrl', CASE
              WHEN coalesce((page.payload->>'hasPhoto')::BOOLEAN, false)
                OR nullif(page.payload->>'photoDataUrl', '') IS NOT NULL
                OR jsonb_typeof(page.payload->'photoDataUrls') = 'array'
                  AND jsonb_array_length(page.payload->'photoDataUrls') > 0
                THEN 'preview-1'
              ELSE ''
            END,
            'photoDataUrls', coalesce(
              (
                SELECT jsonb_agg(to_jsonb('preview-' || photo_index::TEXT) ORDER BY photo_index)
                FROM generate_series(
                  1,
                  CASE
                    WHEN jsonb_typeof(page.payload->'photoDataUrls') = 'array'
                      AND jsonb_array_length(page.payload->'photoDataUrls') > 0
                      THEN jsonb_array_length(page.payload->'photoDataUrls')
                    WHEN nullif(page.payload->>'photoDataUrl', '') IS NOT NULL THEN 1
                    ELSE 0
                  END
                ) AS photo_index
              ),
              '[]'::JSONB
            ),
            'hasPhoto', coalesce((page.payload->>'hasPhoto')::BOOLEAN, false)
              OR jsonb_typeof(page.payload->'photoDataUrls') = 'array'
              AND jsonb_array_length(page.payload->'photoDataUrls') > 0
              OR nullif(page.payload->>'photoDataUrl', '') IS NOT NULL,
            'hasVideo', coalesce((page.payload->>'hasVideo')::BOOLEAN, false)
              OR nullif(page.payload->>'videoDataUrl', '') IS NOT NULL,
            'isPublic', true
          )
          ORDER BY (page.sort_order IS NULL), page.sort_order,
            page.updated_at DESC NULLS LAST, page.record_id DESC
        )
        FROM page
      ),
      '[]'::JSONB
    )
  );
$$;

REVOKE ALL ON FUNCTION public.list_helped_public_maid_profiles(TEXT, INTEGER, TEXT, INTEGER, INTEGER)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_helped_public_maid_profiles(TEXT, INTEGER, TEXT, INTEGER, INTEGER)
  TO service_role;
