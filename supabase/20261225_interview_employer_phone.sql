-- Store the employer contact phone shown on the maid interview booking form.
ALTER TABLE public.interviews
  ADD COLUMN IF NOT EXISTS employer_phone TEXT NOT NULL DEFAULT '';

COMMENT ON COLUMN public.interviews.employer_phone IS
  'Optional employer contact phone captured when agency staff book a maid interview.';
