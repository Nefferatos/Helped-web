-- Persist the agency admin maid-card order independently from profile update dates.
ALTER TABLE public.maids
  ADD COLUMN IF NOT EXISTS sort_order BIGINT NOT NULL DEFAULT 0;

WITH ranked_maids AS (
  SELECT id,
         ROW_NUMBER() OVER (PARTITION BY agency_id ORDER BY updated_at DESC, id DESC) * 1024 AS next_sort_order
  FROM public.maids
  WHERE sort_order = 0
)
UPDATE public.maids AS maid
SET sort_order = ranked_maids.next_sort_order
FROM ranked_maids
WHERE maid.id = ranked_maids.id;

CREATE INDEX IF NOT EXISTS idx_maids_agency_sort_order
  ON public.maids(agency_id, sort_order, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_maids_agency_upper_reference
  ON public.maids(agency_id, UPPER(reference_code));

CREATE TABLE IF NOT EXISTS public.helped_maid_card_orders (
  app_id TEXT NOT NULL,
  agency_id INTEGER NOT NULL DEFAULT 1,
  reference_code TEXT NOT NULL,
  sort_order BIGINT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (app_id, agency_id, reference_code)
);

CREATE INDEX IF NOT EXISTS idx_helped_maid_card_orders_order
  ON public.helped_maid_card_orders(app_id, agency_id, sort_order);

DO $$
BEGIN
  IF to_regclass('public.helped_maids') IS NOT NULL THEN
    INSERT INTO public.helped_maid_card_orders (app_id, agency_id, reference_code, sort_order)
    SELECT app_id,
           COALESCE(agency_id, 1),
           reference_code,
           ROW_NUMBER() OVER (
             PARTITION BY app_id, COALESCE(agency_id, 1)
             ORDER BY updated_at DESC NULLS LAST, record_id DESC
           ) * 1024
    FROM public.helped_maids
    WHERE NULLIF(BTRIM(reference_code), '') IS NOT NULL
    ON CONFLICT (app_id, agency_id, reference_code) DO NOTHING;
  END IF;
END
$$;
