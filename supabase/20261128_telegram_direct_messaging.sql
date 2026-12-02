-- Private MTProto sessions and direct-message audit history.
-- The Node backend uses its trusted PostgreSQL connection; browser roles must
-- never read Telegram login sessions, phone numbers, or message history.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.telegram_direct_accounts (
  agency_id INTEGER PRIMARY KEY,
  encrypted_session TEXT,
  pending_auth TEXT,
  account_phone TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.telegram_direct_broadcasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  idempotency_key TEXT NOT NULL,
  message TEXT NOT NULL,
  media_type TEXT CHECK (media_type IN ('image','video')),
  media_file_name TEXT,
  total_recipients INTEGER NOT NULL DEFAULT 0,
  consent_acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
  matched_count INTEGER NOT NULL DEFAULT 0,
  successful_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('sending','completed','partial','failed','uncertain')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  UNIQUE (agency_id, idempotency_key)
);

ALTER TABLE public.telegram_direct_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.telegram_direct_broadcasts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.telegram_direct_accounts, public.telegram_direct_broadcasts FROM anon, authenticated;
GRANT ALL ON public.telegram_direct_accounts, public.telegram_direct_broadcasts TO service_role;
