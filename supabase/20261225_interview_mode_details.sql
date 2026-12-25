-- Store phone-call instructions or the office address for maid interviews.
ALTER TABLE public.interviews
  ADD COLUMN IF NOT EXISTS interview_details TEXT NOT NULL DEFAULT '';

COMMENT ON COLUMN public.interviews.interview_details IS
  'Phone-call instructions or in-person office address included with an interview booking.';
