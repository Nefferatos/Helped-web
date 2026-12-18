-- Preserve an intentionally selected WhatsApp audience for future campaigns.
-- The Worker rechecks consent at send time and excludes contacts who opted out.
ALTER TABLE public.whatsapp_marketing_campaigns
  ADD COLUMN IF NOT EXISTS scheduled_contact_ids UUID[] NOT NULL DEFAULT '{}';
