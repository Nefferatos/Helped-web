-- Reserve WhatsApp recipients per Singapore calendar day so manual and AI
-- scheduled campaigns share one hard limit and cannot overbook concurrently.
ALTER TABLE public.whatsapp_marketing_settings
  ADD COLUMN IF NOT EXISTS ai_daily_broadcast_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS ai_daily_broadcast_topic text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ai_daily_broadcast_source text NOT NULL DEFAULT $draft$🇸🇬 *LOOKING FOR A JOB IN SINGAPORE? LET'S HELP MORE PEOPLE!*

Hello! 👋 This is Sir Ricky.

Since 2005, I have been helping women find employment opportunities in Singapore. I am truly grateful to everyone who has trusted me and introduced their friends and relatives over the years. Thank you for being part of this journey! 🙏

❤️ *NO PLACEMENT FEE. ZERO DEDUCTIONS.*

Since 2007, I have maintained my commitment to helping women without charging them placement fees.

If you are currently in Singapore or the Philippines and looking for a job in Singapore, feel free to reply to this WhatsApp message.

*One small favour!* If you know a friend, sister, relative, or someone who is looking for a job in Singapore, please share my contact details with them or forward this message. You might help someone find a better opportunity and a brighter future. ❤️

📱 *CONTACT US:*
- Ricky: +65 8073 0757
- Tenzin: +65 8694 4709

Thank you for your trust and support!

*At The Agency* 🇸🇬$draft$,
  ADD COLUMN IF NOT EXISTS ai_daily_broadcast_media_type text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ai_daily_broadcast_media_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ai_daily_broadcast_media_urls text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS ai_daily_broadcast_media_mime_type text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ai_daily_broadcast_media_file_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS ai_daily_broadcast_last_date date;

ALTER TABLE public.whatsapp_marketing_campaigns
  ADD COLUMN IF NOT EXISTS localized_message_variants jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS public.whatsapp_marketing_daily_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id integer NOT NULL,
  local_date date NOT NULL,
  contact_id uuid NOT NULL,
  campaign_id uuid NOT NULL,
  reserved_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (agency_id, local_date, contact_id)
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_daily_reservations_date
  ON public.whatsapp_marketing_daily_reservations (agency_id, local_date);

CREATE TABLE IF NOT EXISTS public.whatsapp_marketing_ai_daily_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id integer NOT NULL,
  local_date date NOT NULL,
  status text NOT NULL CHECK (status IN ('planning','scheduled','failed','empty')),
  topic text NOT NULL DEFAULT '',
  draft_campaign_id uuid,
  campaign_ids uuid[] NOT NULL DEFAULT '{}',
  error_category text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (agency_id, local_date)
);

ALTER TABLE public.whatsapp_marketing_daily_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_marketing_ai_daily_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.whatsapp_marketing_daily_reservations FROM anon, authenticated;
REVOKE ALL ON public.whatsapp_marketing_ai_daily_runs FROM anon, authenticated;
GRANT ALL ON public.whatsapp_marketing_daily_reservations TO service_role;
GRANT ALL ON public.whatsapp_marketing_ai_daily_runs TO service_role;

CREATE OR REPLACE FUNCTION public.reserve_whatsapp_broadcast_recipients(
  p_agency_id integer,
  p_local_date date,
  p_campaign_id uuid,
  p_contact_ids uuid[]
) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  requested_count integer;
  inserted_count integer;
  already_reserved_count integer;
  reserved_count integer;
BEGIN
  IF p_agency_id < 1 OR p_local_date IS NULL OR p_campaign_id IS NULL THEN
    RAISE EXCEPTION 'Invalid WhatsApp recipient reservation';
  END IF;
  PERFORM pg_advisory_xact_lock(p_agency_id, (p_local_date - DATE '2000-01-01'));
  SELECT count(*) INTO requested_count FROM (SELECT DISTINCT contact_id FROM unnest(coalesce(p_contact_ids, '{}'::uuid[])) AS t(contact_id)) selected;
  IF requested_count < 1 OR requested_count > 50 THEN
    RAISE EXCEPTION 'WhatsApp broadcasts are limited to 50 recipients per day';
  END IF;
  INSERT INTO whatsapp_marketing_daily_reservations (agency_id, local_date, contact_id, campaign_id)
    SELECT p_agency_id, p_local_date, selected.contact_id, p_campaign_id
    FROM (SELECT DISTINCT contact_id FROM unnest(coalesce(p_contact_ids, '{}'::uuid[])) AS t(contact_id)) selected
    ON CONFLICT (agency_id, local_date, contact_id) DO NOTHING;
  GET DIAGNOSTICS inserted_count = ROW_COUNT;
  SELECT count(*) INTO already_reserved_count
    FROM whatsapp_marketing_daily_reservations r
    WHERE r.agency_id = p_agency_id AND r.local_date = p_local_date
      AND r.campaign_id = p_campaign_id
      AND r.contact_id = ANY(coalesce(p_contact_ids, '{}'::uuid[]));
  IF already_reserved_count <> requested_count THEN
    RAISE EXCEPTION 'A selected contact already has a WhatsApp broadcast reserved for this day';
  END IF;
  SELECT count(*) INTO reserved_count
    FROM whatsapp_marketing_daily_reservations
    WHERE agency_id = p_agency_id AND local_date = p_local_date;
  IF reserved_count > 50 THEN
    RAISE EXCEPTION 'WhatsApp broadcasts are limited to 50 recipients per day';
  END IF;
  RETURN reserved_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.release_whatsapp_broadcast_reservations(p_agency_id integer, p_campaign_id uuid)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE released_count integer;
BEGIN
  DELETE FROM whatsapp_marketing_daily_reservations
    WHERE agency_id = p_agency_id AND campaign_id = p_campaign_id;
  GET DIAGNOSTICS released_count = ROW_COUNT;
  RETURN released_count;
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_whatsapp_broadcast_recipients(integer, date, uuid, uuid[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.release_whatsapp_broadcast_reservations(integer, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_whatsapp_broadcast_recipients(integer, date, uuid, uuid[]) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_whatsapp_broadcast_reservations(integer, uuid) TO service_role;
