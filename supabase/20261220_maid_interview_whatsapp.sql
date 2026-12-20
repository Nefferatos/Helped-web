-- Store an optional WhatsApp number for staff-initiated interview coordination.
-- This does not enable automatic calls or automatic message sending.
ALTER TABLE public.interviews
  ADD COLUMN IF NOT EXISTS candidate_whatsapp TEXT NOT NULL DEFAULT '';

COMMENT ON COLUMN public.interviews.candidate_whatsapp IS
  'Optional candidate WhatsApp number in international format, used to open a staff-reviewed WhatsApp interview message.';
