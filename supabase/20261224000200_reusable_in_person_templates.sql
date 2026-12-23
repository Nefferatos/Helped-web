-- Trusted generated contract instances retain a link to an approved immutable
-- template version while recording the hash of each generated PDF separately.
-- Arbitrary uploaded files are never matched by name or page count.
CREATE TABLE IF NOT EXISTS public.in_person_contract_document_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  contract_ref_code TEXT NOT NULL,
  template_id UUID NOT NULL,
  template_version INTEGER NOT NULL CHECK (template_version > 0),
  document_storage_ref TEXT NOT NULL,
  document_name TEXT NOT NULL,
  document_sha256 TEXT NOT NULL CHECK (document_sha256 ~ '^[0-9a-f]{64}$'),
  template_source_sha256 TEXT NOT NULL CHECK (template_source_sha256 ~ '^[0-9a-f]{64}$'),
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (agency_id, document_storage_ref),
  UNIQUE (id, agency_id),
  CONSTRAINT in_person_document_template_fk FOREIGN KEY (template_id, agency_id)
    REFERENCES public.in_person_signing_templates(id, agency_id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS in_person_document_instances_contract_idx
  ON public.in_person_contract_document_instances(agency_id, contract_ref_code, created_at DESC);

-- Preserve compatibility for sessions created before this migration while
-- linking every new generated-document session to its provenance row.
ALTER TABLE public.in_person_signing_sessions
  ADD COLUMN IF NOT EXISTS document_instance_id UUID;
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'in_person_session_document_instance_fk'
      AND conrelid = 'public.in_person_signing_sessions'::regclass
  ) THEN
    ALTER TABLE public.in_person_signing_sessions
      ADD CONSTRAINT in_person_session_document_instance_fk
      FOREIGN KEY (document_instance_id, agency_id)
      REFERENCES public.in_person_contract_document_instances(id, agency_id) ON DELETE RESTRICT;
  END IF;
END $$;

ALTER TABLE public.in_person_contract_document_instances ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS in_person_esign_service_role_only ON public.in_person_contract_document_instances;
CREATE POLICY in_person_esign_service_role_only ON public.in_person_contract_document_instances
  FOR ALL TO service_role USING (true) WITH CHECK (true);
REVOKE ALL ON public.in_person_contract_document_instances FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.in_person_contract_document_instances TO service_role;

CREATE OR REPLACE FUNCTION public.prevent_in_person_generated_document_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Generated contract provenance is append-only';
END;
$$;

DROP TRIGGER IF EXISTS in_person_generated_document_immutable ON public.in_person_contract_document_instances;
CREATE TRIGGER in_person_generated_document_immutable
  BEFORE UPDATE OR DELETE ON public.in_person_contract_document_instances
  FOR EACH ROW EXECUTE FUNCTION public.prevent_in_person_generated_document_mutation();
