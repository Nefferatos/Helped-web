-- Keep agency notification polling out of the large app_data JSON document.
-- These counts are derived from normalized tables that are updated by the
-- existing app-data save and direct request/application write paths.

CREATE INDEX IF NOT EXISTS helped_enquiries_unread_idx
  ON public.helped_enquiries (app_id, record_id)
  WHERE payload->>'viewedAt' IS NULL;

CREATE INDEX IF NOT EXISTS helped_direct_sales_pending_idx
  ON public.helped_direct_sales (app_id, record_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS helped_query_requests_pending_idx
  ON public.helped_query_requests (app_id, agency_id, request_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS helped_ats_applications_unread_idx
  ON public.helped_ats_applications (app_id, agency_id, record_id)
  WHERE coalesce(payload->>'source', '') <> 'synced_from_maid'
    AND payload->>'viewedAt' IS NULL;

CREATE INDEX IF NOT EXISTS helped_chat_messages_unread_agency_idx
  ON public.helped_chat_messages (app_id, record_id)
  WHERE sender_role = 'client'
    AND payload->>'readByAgency' IS DISTINCT FROM 'true';

-- Keep dashboard and portal notification counts on the normalized source of
-- truth. The former function detoasted and scanned the entire app_data blob
-- for every 30-second portal notification poll.
CREATE OR REPLACE FUNCTION public.get_helped_company_profile_summary(p_app_id TEXT)
RETURNS JSONB
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'publicMaids', (SELECT count(*) FROM public.helped_maids WHERE app_id = p_app_id AND is_public),
    'hiddenMaids', (SELECT count(*) FROM public.helped_maids WHERE app_id = p_app_id AND NOT is_public),
    'totalMaids', (SELECT count(*) FROM public.helped_maids WHERE app_id = p_app_id),
    'maidsWithPhotos', (SELECT count(*) FROM public.helped_maids WHERE app_id = p_app_id AND has_photo),
    'maidReferenceCodes', coalesce((
      SELECT jsonb_agg(reference_code)
      FROM public.helped_maids
      WHERE app_id = p_app_id AND reference_code IS NOT NULL
    ), '[]'::jsonb),
    'enquiries', (SELECT count(*) FROM public.helped_enquiries WHERE app_id = p_app_id AND payload->>'viewedAt' IS NULL),
    'unreadEnquiries', (SELECT count(*) FROM public.helped_enquiries WHERE app_id = p_app_id AND payload->>'viewedAt' IS NULL),
    'totalEnquiries', (SELECT count(*) FROM public.helped_enquiries WHERE app_id = p_app_id),
    'requests',
      (SELECT count(*) FROM public.helped_direct_sales WHERE app_id = p_app_id)
      + (SELECT count(*) FROM public.helped_query_requests WHERE app_id = p_app_id),
    'pendingRequests',
      (SELECT count(*) FROM public.helped_direct_sales WHERE app_id = p_app_id AND status = 'pending')
      + (SELECT count(*) FROM public.helped_query_requests WHERE app_id = p_app_id AND status = 'pending'),
    'unreadAgencyChats', (
      SELECT count(*)
      FROM public.helped_chat_messages
      WHERE app_id = p_app_id
        AND sender_role = 'client'
        AND payload->>'readByAgency' IS DISTINCT FROM 'true'
    ),
    'momPersonnel', (SELECT count(*) FROM public.helped_mom_personnel WHERE app_id = p_app_id),
    'testimonials', (SELECT count(*) FROM public.helped_testimonials WHERE app_id = p_app_id),
    'galleryImages', coalesce((
      SELECT CASE
        WHEN jsonb_typeof(payload->'gallery_image_data_urls') = 'array'
          THEN jsonb_array_length(payload->'gallery_image_data_urls')
        ELSE 0
      END
      FROM public.helped_company_profiles
      WHERE app_id = p_app_id
      LIMIT 1
    ), 0)
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_helped_company_profile_summary(TEXT)
  TO service_role;

CREATE OR REPLACE FUNCTION public.get_helped_admin_unread_counts(
  p_app_id TEXT,
  p_agency_id INTEGER
)
RETURNS JSONB
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'unreadEnquiries', (
      SELECT count(*)
      FROM public.helped_enquiries AS enquiry
      WHERE enquiry.app_id = p_app_id
        AND enquiry.payload->>'viewedAt' IS NULL
    ),
    'unreadRequests',
      (
        SELECT count(*)
        FROM public.helped_direct_sales AS sale
        WHERE sale.app_id = p_app_id
          AND sale.status = 'pending'
          AND (
            nullif(sale.payload->>'agencyId', '') IS NULL
            OR nullif(sale.payload->>'agencyId', '')::INTEGER = p_agency_id
          )
      ) + (
        SELECT count(*)
        FROM public.helped_query_requests AS request
        WHERE request.app_id = p_app_id
          AND request.agency_id = p_agency_id
          AND request.status = 'pending'
      ),
    'unreadApplicants', (
      SELECT count(*)
      FROM public.helped_ats_applications AS application
      WHERE application.app_id = p_app_id
        AND application.agency_id = p_agency_id
        AND coalesce(application.payload->>'source', '') <> 'synced_from_maid'
        AND application.payload->>'viewedAt' IS NULL
    )
  );
$$;

REVOKE ALL ON FUNCTION public.get_helped_admin_unread_counts(TEXT, INTEGER)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_helped_admin_unread_counts(TEXT, INTEGER)
  TO service_role;
