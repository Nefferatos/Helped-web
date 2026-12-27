-- Daily WhatsApp review previews go to one fixed WaSender number. The wider
-- audience remains a draft until an agency admin explicitly approves it.
ALTER TABLE public.whatsapp_marketing_campaigns
  ADD COLUMN IF NOT EXISTS daily_review_status text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS daily_review_phone text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS daily_review_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS daily_review_message_id text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS daily_reviewed_by text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS daily_reviewed_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_whatsapp_daily_review_status
  ON public.whatsapp_marketing_campaigns (agency_id, daily_review_status, created_at DESC)
  WHERE daily_review_status <> '';

-- If the former unattended planner left future batches in the queue, stop
-- those batches before enabling the review-first workflow.
UPDATE public.whatsapp_marketing_campaigns
SET campaign_status = 'cancelled', updated_at = now()
WHERE created_by = 'AI WhatsApp Autopilot'
  AND campaign_status = 'scheduled'
  AND scheduled_at > now();

