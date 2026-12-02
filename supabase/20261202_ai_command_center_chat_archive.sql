ALTER TABLE public.ai_command_conversations
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_ai_command_conversations_active_actor
  ON public.ai_command_conversations (agency_id, actor_id, updated_at DESC)
  WHERE archived_at IS NULL;
