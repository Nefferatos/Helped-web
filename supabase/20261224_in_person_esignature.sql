-- Additive supervised in-person signing schema. Apply only to an isolated
-- development/staging project until the agency's legal review is complete.
CREATE TABLE IF NOT EXISTS public.in_person_signing_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  template_key TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version > 0),
  source_storage_ref TEXT NOT NULL,
  source_name TEXT NOT NULL,
  source_sha256 TEXT NOT NULL CHECK (source_sha256 ~ '^[0-9a-f]{64}$'),
  page_count INTEGER NOT NULL CHECK (page_count > 0),
  fields JSONB NOT NULL CHECK (jsonb_typeof(fields) = 'array'),
  required_signer_roles TEXT[] NOT NULL CHECK (cardinality(required_signer_roles) > 0),
  require_staff_content_review BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'SUPERSEDED')),
  created_by TEXT NOT NULL,
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (agency_id, template_key, version),
  UNIQUE (id, agency_id),
  CHECK ((status = 'APPROVED') = (approved_by IS NOT NULL AND approved_at IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS public.in_person_signing_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  contract_ref_code TEXT NOT NULL,
  template_id UUID NOT NULL,
  source_storage_ref TEXT NOT NULL,
  source_sha256 TEXT NOT NULL CHECK (source_sha256 ~ '^[0-9a-f]{64}$'),
  source_version INTEGER NOT NULL CHECK (source_version > 0),
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'AWAITING_FINALIZATION', 'FINALIZING', 'COMPLETED', 'CANCELLED', 'SUPERSEDED', 'FAILED')),
  finalization_claimed_at TIMESTAMPTZ,
  content_review_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  final_storage_ref TEXT,
  final_sha256 TEXT CHECK (final_sha256 IS NULL OR final_sha256 ~ '^[0-9a-f]{64}$'),
  idempotency_key TEXT NOT NULL,
  UNIQUE (agency_id, idempotency_key),
  UNIQUE (id, agency_id),
  CONSTRAINT in_person_session_template_fk FOREIGN KEY (template_id, agency_id)
    REFERENCES public.in_person_signing_templates(id, agency_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public.in_person_signature_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  session_id UUID NOT NULL,
  signer_role TEXT NOT NULL CHECK (signer_role IN ('EMPLOYER', 'HELPER', 'AGENCY')),
  signer_name TEXT NOT NULL,
  signature_method TEXT NOT NULL CHECK (signature_method IN ('DRAWN', 'TYPED')),
  typed_signature TEXT,
  field_values JSONB NOT NULL DEFAULT '{}'::JSONB CHECK (jsonb_typeof(field_values) = 'object'),
  signature_storage_ref TEXT,
  signature_sha256 TEXT CHECK (signature_sha256 IS NULL OR signature_sha256 ~ '^[0-9a-f]{64}$'),
  identity_check_method TEXT NOT NULL CHECK (identity_check_method IN ('NRIC', 'PASSPORT', 'WORK_PERMIT', 'OTHER')),
  identity_check_result TEXT NOT NULL CHECK (identity_check_result = 'CHECKED_IN_PERSON'),
  verifying_staff_id TEXT NOT NULL,
  verifying_staff_name TEXT NOT NULL,
  identity_checked_at TIMESTAMPTZ NOT NULL,
  consent_text TEXT NOT NULL,
  consent_version TEXT NOT NULL,
  consented_at TIMESTAMPTZ NOT NULL,
  source_sha256 TEXT NOT NULL CHECK (source_sha256 ~ '^[0-9a-f]{64}$'),
  signed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, signer_role),
  CONSTRAINT in_person_signature_session_fk FOREIGN KEY (session_id, agency_id)
    REFERENCES public.in_person_signing_sessions(id, agency_id) ON DELETE RESTRICT,
  CHECK ((signature_method = 'TYPED' AND typed_signature IS NOT NULL AND signature_storage_ref IS NULL)
      OR (signature_method = 'DRAWN' AND typed_signature IS NULL AND signature_storage_ref IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS public.in_person_signing_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  session_id UUID,
  template_id UUID,
  event_type TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT in_person_audit_session_fk FOREIGN KEY (session_id, agency_id)
    REFERENCES public.in_person_signing_sessions(id, agency_id) ON DELETE RESTRICT,
  CONSTRAINT in_person_audit_template_fk FOREIGN KEY (template_id, agency_id)
    REFERENCES public.in_person_signing_templates(id, agency_id) ON DELETE RESTRICT,
  CHECK (session_id IS NOT NULL OR template_id IS NOT NULL)
);

ALTER TABLE public.in_person_signing_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.in_person_signing_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.in_person_signature_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.in_person_signing_audit_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "in_person_esign_service_role_only" ON public.in_person_signing_templates;
CREATE POLICY "in_person_esign_service_role_only" ON public.in_person_signing_templates
  FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "in_person_esign_service_role_only" ON public.in_person_signing_sessions;
CREATE POLICY "in_person_esign_service_role_only" ON public.in_person_signing_sessions
  FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "in_person_esign_service_role_only" ON public.in_person_signature_records;
CREATE POLICY "in_person_esign_service_role_only" ON public.in_person_signature_records
  FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "in_person_esign_service_role_only" ON public.in_person_signing_audit_events;
CREATE POLICY "in_person_esign_service_role_only" ON public.in_person_signing_audit_events
  FOR ALL TO service_role USING (true) WITH CHECK (true);

REVOKE ALL ON public.in_person_signing_templates, public.in_person_signing_sessions,
  public.in_person_signature_records, public.in_person_signing_audit_events
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.in_person_signing_templates,
  public.in_person_signing_sessions, public.in_person_signature_records,
  public.in_person_signing_audit_events TO service_role;

CREATE OR REPLACE FUNCTION public.prevent_in_person_signature_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME IN ('in_person_signature_records', 'in_person_signing_audit_events') THEN
    RAISE EXCEPTION 'In-person signing evidence is append-only';
  END IF;
  IF TG_TABLE_NAME = 'in_person_signing_templates' AND OLD.status = 'APPROVED' THEN
    RAISE EXCEPTION 'Approved template versions are immutable';
  END IF;
  IF TG_TABLE_NAME = 'in_person_signing_sessions' AND OLD.status = 'COMPLETED' THEN
    RAISE EXCEPTION 'Completed in-person signing sessions are immutable';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

DROP TRIGGER IF EXISTS in_person_signature_records_immutable ON public.in_person_signature_records;
CREATE TRIGGER in_person_signature_records_immutable BEFORE UPDATE OR DELETE
  ON public.in_person_signature_records FOR EACH ROW
  EXECUTE FUNCTION public.prevent_in_person_signature_mutation();
DROP TRIGGER IF EXISTS in_person_signing_audit_immutable ON public.in_person_signing_audit_events;
CREATE TRIGGER in_person_signing_audit_immutable BEFORE UPDATE OR DELETE
  ON public.in_person_signing_audit_events FOR EACH ROW
  EXECUTE FUNCTION public.prevent_in_person_signature_mutation();
DROP TRIGGER IF EXISTS in_person_approved_template_immutable ON public.in_person_signing_templates;
CREATE TRIGGER in_person_approved_template_immutable BEFORE UPDATE OR DELETE
  ON public.in_person_signing_templates FOR EACH ROW
  EXECUTE FUNCTION public.prevent_in_person_signature_mutation();
DROP TRIGGER IF EXISTS in_person_completed_session_immutable ON public.in_person_signing_sessions;
CREATE TRIGGER in_person_completed_session_immutable BEFORE UPDATE OR DELETE
  ON public.in_person_signing_sessions FOR EACH ROW
  EXECUTE FUNCTION public.prevent_in_person_signature_mutation();
