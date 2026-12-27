-- A1 AI referral marketing: configuration, approved knowledge and review queue.
-- These tables are private; all access is through authenticated Worker routes.
CREATE TABLE IF NOT EXISTS public.a1_language_map (
  agency_id integer NOT NULL DEFAULT 1,
  language_code text NOT NULL,
  audience text NOT NULL DEFAULT '',
  language text NOT NULL,
  scenery text NOT NULL DEFAULT '',
  voice text NOT NULL DEFAULT '',
  whatsapp_template_id text NOT NULL DEFAULT '',
  active_status boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (agency_id, language_code)
);

CREATE TABLE IF NOT EXISTS public.a1_knowledge_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id integer NOT NULL DEFAULT 1,
  title text NOT NULL,
  topic text NOT NULL DEFAULT '',
  body text NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','restricted')),
  created_by text NOT NULL DEFAULT '',
  approved_by text NOT NULL DEFAULT '',
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_a1_knowledge_agency_status
  ON public.a1_knowledge_documents (agency_id, status, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.a1_content_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id integer NOT NULL DEFAULT 1,
  parent_content_id uuid REFERENCES public.a1_content_items(id) ON DELETE SET NULL,
  language_code text NOT NULL,
  audience text NOT NULL DEFAULT '',
  format text NOT NULL CHECK (format IN ('poster','video','jingle')),
  topic text NOT NULL,
  generated_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  generated_asset_url text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending_approval'
    CHECK (status IN ('pending_approval','approved','rejected','edit_requested')),
  edit_note text NOT NULL DEFAULT '',
  approved_by text NOT NULL DEFAULT '',
  approved_at timestamptz,
  performance_score numeric,
  created_by text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_a1_content_agency_status
  ON public.a1_content_items (agency_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_a1_content_agency_language
  ON public.a1_content_items (agency_id, language_code, format, created_at DESC);

CREATE TABLE IF NOT EXISTS public.a1_test_send_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id integer NOT NULL DEFAULT 1,
  content_id uuid NOT NULL REFERENCES public.a1_content_items(id) ON DELETE RESTRICT,
  test_phone text NOT NULL,
  provider_message_id text NOT NULL DEFAULT '',
  result text NOT NULL CHECK (result IN ('accepted','failed')),
  created_by text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_a1_test_send_agency_created
  ON public.a1_test_send_logs (agency_id, created_at DESC);

ALTER TABLE public.a1_language_map ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.a1_knowledge_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.a1_content_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.a1_test_send_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.a1_language_map, public.a1_knowledge_documents,
  public.a1_content_items, public.a1_test_send_logs FROM anon, authenticated;
GRANT ALL ON public.a1_language_map, public.a1_knowledge_documents,
  public.a1_content_items, public.a1_test_send_logs TO service_role;

INSERT INTO public.a1_language_map
  (agency_id, language_code, audience, language, scenery, voice, active_status)
VALUES
  (1, 'HI', 'Nepalese / North Indian', 'Hindi', 'Singapore city and everyday community settings', 'Warm Hindi voice', true),
  (1, 'EN', 'Northeast Indian / English audience', 'English', 'Singapore city and everyday community settings', 'Warm English voice', true),
  (1, 'MY', 'Myanmar', 'Burmese', 'Myanmar community and Singapore city settings', 'Warm Burmese voice', true),
  (1, 'ID', 'Indonesian', 'Bahasa Indonesia', 'Indonesian community and Singapore city settings', 'Warm Indonesian voice', true),
  (1, 'KM', 'Cambodian', 'Khmer', 'Cambodian community and Singapore city settings', 'Warm Khmer voice', true),
  (1, 'PA', 'Punjabi', 'Punjabi', 'Punjabi community and Singapore city settings', 'Warm Punjabi voice', true),
  (1, 'TA', 'South Indian', 'Tamil', 'Tamil community and Singapore city settings', 'Warm Tamil voice', true),
  (1, 'TL', 'Philippines / Tagalog', 'Tagalog', 'Filipino community and Singapore city settings', 'Warm Tagalog voice', false)
ON CONFLICT (agency_id, language_code) DO NOTHING;

INSERT INTO public.a1_knowledge_documents
  (agency_id, title, topic, body, status, created_by)
VALUES
  (1, 'A1 safety baseline', 'restricted claims',
   'Do not make salary claims, referral fee claims, refund promises, employment guarantees, MOM regulatory claims, or zero-deduction promises unless Ricky supplies and approves the exact wording, eligibility, conditions, exceptions, and effective date. Flag missing facts for review.',
   'approved', 'system')
ON CONFLICT DO NOTHING;
