-- Store nationality separately so the WhatsApp contact list can filter reliably.
ALTER TABLE public.whatsapp_marketing_contacts
  ADD COLUMN IF NOT EXISTS nationality text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_wa_marketing_contacts_agency_nationality
  ON public.whatsapp_marketing_contacts (agency_id, nationality);
