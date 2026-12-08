-- Keep agency inbox and maid list reads scoped and bounded.
-- The old agency inbox RPC grouped conversations for every agency before the
-- Worker discarded all but the signed-in agency's conversations. The old
-- normalized maid list fetched every profile (including all order rows) before
-- slicing the requested page in JavaScript.

CREATE INDEX IF NOT EXISTS helped_query_chat_admin_conversation_idx
  ON public.helped_query_chat_messages
    (app_id, agency_id, conversation_type, client_id, record_id DESC)
  INCLUDE (sender_role);

CREATE OR REPLACE FUNCTION public.list_helped_chat_admin_conversations_for_agency(
  p_app_id TEXT,
  p_agency_id INTEGER
)
RETURNS JSONB
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH grouped AS MATERIALIZED (
    SELECT
      cm.client_id,
      cm.conversation_type,
      cm.agency_id,
      max(cm.record_id) AS last_record_id,
      count(*) FILTER (
        WHERE cm.sender_role = 'client'
          AND coalesce((cm.payload->>'readByAgency')::BOOLEAN, false) = false
      ) AS unread_count
    FROM public.helped_query_chat_messages AS cm
    WHERE cm.app_id = p_app_id
      AND cm.agency_id = p_agency_id
      AND cm.conversation_type = 'agency'
      AND cm.client_id IS NOT NULL
    GROUP BY cm.client_id, cm.conversation_type, cm.agency_id
  ),
  enriched AS (
    SELECT
      g.client_id,
      g.conversation_type,
      g.agency_id,
      g.unread_count,
      m.payload->>'message' AS last_message,
      m.created_at AS last_message_at,
      coalesce(m.payload->>'agencyName', '') AS agency_name,
      coalesce(metadata.value->>'status', 'OPEN') AS status,
      coalesce(metadata.value->>'category', 'General Inquiry') AS category,
      coalesce(metadata.value->>'priority', 'MEDIUM') AS priority,
      nullif(metadata.value->>'assignedAdminId', '')::INTEGER AS assigned_admin_id,
      coalesce(metadata.value->>'assignedAdminName', '') AS assigned_admin_name,
      metadata.value->>'subject' AS subject,
      metadata.value->>'description' AS description,
      c.name AS client_name,
      c.email AS client_email,
      c.company AS client_company,
      coalesce(c.payload->>'profileImageUrl', '') AS client_profile_image_url
    FROM grouped AS g
    JOIN public.helped_query_chat_messages AS m
      ON m.app_id = p_app_id AND m.record_id = g.last_record_id
    JOIN public.helped_query_clients AS c
      ON c.app_id = p_app_id AND c.record_id = g.client_id
    LEFT JOIN LATERAL (
      SELECT cm.payload->'conversationMeta' AS value
      FROM public.helped_query_chat_messages AS cm
      WHERE cm.app_id = p_app_id
        AND cm.client_id = g.client_id
        AND cm.agency_id = p_agency_id
        AND cm.conversation_type = 'agency'
        AND cm.payload ? 'conversationMeta'
      ORDER BY cm.payload#>>'{conversationMeta,updatedAt}' DESC NULLS LAST,
        cm.record_id DESC
      LIMIT 1
    ) AS metadata ON true
  )
  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'key', client_id || ':' || conversation_type || ':' || coalesce(agency_id, 0),
        'clientId', client_id,
        'conversationType', conversation_type,
        'agencyId', agency_id,
        'agencyName', agency_name,
        'clientName', coalesce(client_name, ''),
        'clientEmail', coalesce(client_email, ''),
        'clientCompany', coalesce(client_company, ''),
        'clientProfileImageUrl', client_profile_image_url,
        'lastMessage', coalesce(last_message, ''),
        'lastMessageAt', last_message_at,
        'unreadCount', unread_count,
        'status', status,
        'category', category,
        'priority', priority,
        'assignedAdminId', assigned_admin_id,
        'assignedAdminName', assigned_admin_name,
        'subject', subject,
        'description', description
      ) ORDER BY last_message_at DESC NULLS LAST
    ),
    '[]'::JSONB
  )
  FROM enriched;
$$;

CREATE OR REPLACE FUNCTION public.list_helped_admin_maid_profiles(
  p_app_id TEXT,
  p_agency_id INTEGER,
  p_visibility TEXT,
  p_search TEXT,
  p_limit INTEGER,
  p_offset INTEGER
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
      maid.reference_code,
      maid.updated_at,
      card_order.sort_order
    FROM public.helped_maids AS maid
    LEFT JOIN public.helped_maid_card_orders AS card_order
      ON card_order.app_id = maid.app_id
     AND card_order.agency_id = coalesce(maid.agency_id, 1)
     AND upper(btrim(card_order.reference_code)) = upper(btrim(maid.reference_code))
    WHERE maid.app_id = p_app_id
      AND (p_agency_id IS NULL OR maid.agency_id = p_agency_id)
      AND (
        p_visibility NOT IN ('public', 'hidden')
        OR maid.is_public = (p_visibility = 'public')
      )
      AND (
        nullif(btrim(p_search), '') IS NULL
        OR maid.full_name ILIKE '%' || btrim(p_search) || '%'
        OR maid.reference_code ILIKE '%' || btrim(p_search) || '%'
      )
  ),
  page AS MATERIALIZED (
    SELECT *
    FROM filtered
    ORDER BY (sort_order IS NULL), sort_order,
      updated_at DESC NULLS LAST, record_id DESC
    LIMIT greatest(1, least(coalesce(p_limit, 10), 100))
    OFFSET greatest(coalesce(p_offset, 0), 0)
  )
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM filtered),
    'maids', coalesce((
      SELECT jsonb_agg(
        (maid.payload - ARRAY[
          'photoDataUrl', 'photoDataUrls', 'photoThumbnailDataUrls',
          'photoPortraitDataUrls', 'videoDataUrl'
        ]) || jsonb_build_object(
          'id', page.record_id,
          'agencyId', coalesce(page.agency_id, 1),
          'updatedAt', page.updated_at,
          'isPublic', maid.is_public,
          'hasPhoto', maid.has_photo
        ) ORDER BY (page.sort_order IS NULL), page.sort_order,
          page.updated_at DESC NULLS LAST, page.record_id DESC
      )
      FROM page
      JOIN public.helped_maids AS maid
        ON maid.app_id = p_app_id AND maid.record_id = page.record_id
    ), '[]'::JSONB)
  );
$$;

REVOKE ALL ON FUNCTION public.list_helped_chat_admin_conversations_for_agency(TEXT, INTEGER)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_helped_chat_admin_conversations_for_agency(TEXT, INTEGER)
  TO service_role;
REVOKE ALL ON FUNCTION public.list_helped_admin_maid_profiles(TEXT, INTEGER, TEXT, TEXT, INTEGER, INTEGER)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_helped_admin_maid_profiles(TEXT, INTEGER, TEXT, TEXT, INTEGER, INTEGER)
  TO service_role;
