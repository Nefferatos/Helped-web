ALTER TABLE public.telegram_direct_broadcasts
  ADD COLUMN IF NOT EXISTS media_type TEXT CHECK (media_type IN ('image','video')),
  ADD COLUMN IF NOT EXISTS media_file_name TEXT;
