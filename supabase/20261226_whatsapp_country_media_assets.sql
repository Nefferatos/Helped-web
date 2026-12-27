-- Store campaign media with its recipient-country category. The Worker still
-- owns all reads and writes; browser roles retain no table access.
ALTER TABLE public.whatsapp_marketing_settings
  ADD COLUMN IF NOT EXISTS ai_daily_broadcast_assets jsonb NOT NULL DEFAULT '[]'::jsonb;

NOTIFY pgrst, 'reload schema';
