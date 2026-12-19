-- Single-use links let referred people opt in to WhatsApp directly.
ALTER TABLE public.ats_referral_leads
  ADD COLUMN IF NOT EXISTS whatsapp_optin_token TEXT,
  ADD COLUMN IF NOT EXISTS whatsapp_optin_expires_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS ats_referral_leads_whatsapp_optin_token_idx
  ON public.ats_referral_leads (whatsapp_optin_token)
  WHERE whatsapp_optin_token IS NOT NULL;
