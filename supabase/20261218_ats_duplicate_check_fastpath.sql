-- Keep public ATS duplicate checks scoped to the submitted identity and agency.
-- The old Worker path loaded the full app snapshot (including maids and chat)
-- for every application submission, which caused Postgres statement timeouts.

CREATE INDEX IF NOT EXISTS helped_ats_profiles_email_lookup_idx
  ON public.helped_ats_profiles (app_id, lower(btrim(email)))
  WHERE email IS NOT NULL AND email <> '';

CREATE INDEX IF NOT EXISTS helped_ats_profiles_phone_lookup_idx
  ON public.helped_ats_profiles (
    app_id,
    (regexp_replace(regexp_replace(contact_number, '[^0-9]', '', 'g'), '^0+', ''))
  )
  WHERE contact_number IS NOT NULL AND contact_number <> '';

CREATE INDEX IF NOT EXISTS helped_ats_profiles_application_lookup_idx
  ON public.helped_ats_profiles (app_id, application_id);

CREATE OR REPLACE FUNCTION public.has_helped_ats_duplicate_applicant(
  p_app_id text,
  p_agency_id integer,
  p_full_name text,
  p_email text,
  p_contact_number text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.helped_ats_profiles AS profile
    JOIN public.helped_ats_applications AS application
      ON application.app_id = profile.app_id
     AND application.record_id = profile.application_id
    WHERE profile.app_id = p_app_id
      AND application.agency_id = p_agency_id
      AND (
        (
          NULLIF(btrim(regexp_replace(lower(coalesce(profile.full_name, '')), '[^[:alnum:]]+', ' ', 'g')), '') IS NOT NULL
          AND btrim(regexp_replace(lower(coalesce(profile.full_name, '')), '[^[:alnum:]]+', ' ', 'g'))
            = btrim(regexp_replace(lower(coalesce(p_full_name, '')), '[^[:alnum:]]+', ' ', 'g'))
          AND (
            (NULLIF(lower(btrim(coalesce(p_email, ''))), '') IS NOT NULL
             AND lower(btrim(coalesce(profile.email, ''))) = lower(btrim(p_email)))
            OR
            (NULLIF(regexp_replace(regexp_replace(coalesce(p_contact_number, ''), '[^0-9]', '', 'g'), '^0+', ''), '') IS NOT NULL
             AND regexp_replace(regexp_replace(coalesce(profile.contact_number, ''), '[^0-9]', '', 'g'), '^0+', '')
               = regexp_replace(regexp_replace(coalesce(p_contact_number, ''), '[^0-9]', '', 'g'), '^0+', ''))
          )
        )
        OR
        (
          NULLIF(lower(btrim(coalesce(p_email, ''))), '') IS NOT NULL
          AND lower(btrim(coalesce(profile.email, ''))) = lower(btrim(p_email))
          AND NULLIF(regexp_replace(regexp_replace(coalesce(p_contact_number, ''), '[^0-9]', '', 'g'), '^0+', ''), '') IS NOT NULL
          AND regexp_replace(regexp_replace(coalesce(profile.contact_number, ''), '[^0-9]', '', 'g'), '^0+', '')
            = regexp_replace(regexp_replace(coalesce(p_contact_number, ''), '[^0-9]', '', 'g'), '^0+', '')
        )
      )
  );
$$;

REVOKE ALL ON FUNCTION public.has_helped_ats_duplicate_applicant(text, integer, text, text, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_helped_ats_duplicate_applicant(text, integer, text, text, text)
  TO service_role;

-- Keep the allowlist in sync with every outbox writer in the Worker. The
-- missing applicant_document_review value caused SQLSTATE 23514 on enqueue.
ALTER TABLE public.make_webhook_deliveries
  DROP CONSTRAINT IF EXISTS make_webhook_deliveries_hook_key_check;

ALTER TABLE public.make_webhook_deliveries
  ADD CONSTRAINT make_webhook_deliveries_hook_key_check
  CHECK (hook_key IN (
    'applicant_intake', 'applicant_document_review', 'fdw_event',
    'maid_referral_sheet', 'placement_milestone', 'contractor_arrival',
    'interview_scheduled', 'rolling_arrival_report', 'deployment_task_event',
    'deployment_task_assignment', 'marketing_campaign_event'
  ));
