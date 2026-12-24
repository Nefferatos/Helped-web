ALTER TABLE public.whatsapp_marketing_contacts
  ADD COLUMN IF NOT EXISTS preferred_daily_broadcast_slot text;

ALTER TABLE public.whatsapp_marketing_contacts
  DROP CONSTRAINT IF EXISTS whatsapp_marketing_contacts_daily_broadcast_slot_check;

ALTER TABLE public.whatsapp_marketing_contacts
  ADD CONSTRAINT whatsapp_marketing_contacts_daily_broadcast_slot_check
  CHECK (preferred_daily_broadcast_slot IS NULL OR preferred_daily_broadcast_slot IN ('06:00', '08:00', '10:00', '12:00', '14:00'));
