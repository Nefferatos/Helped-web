-- Additive employer electronic-signature schema.
-- This migration does not alter existing contract tables or production rows.

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE TABLE IF NOT EXISTS public.signing_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  employer_ref_code TEXT NOT NULL,
  contract_ref_code TEXT NOT NULL,
  signing_mode TEXT NOT NULL CHECK (signing_mode IN ('PARALLEL', 'SEQUENTIAL')),
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'SENT', 'PARTIAL', 'AWAITING_FINALIZATION', 'FINALIZING', 'COMPLETED', 'REVOKED', 'EXPIRED')),
  legal_review_status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (legal_review_status IN ('PENDING', 'APPROVED')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_by TEXT NOT NULL,
  revoked_by TEXT,
  revoked_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, agency_id)
);

CREATE TABLE IF NOT EXISTS public.signing_request_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  request_id UUID NOT NULL,
  source_storage_ref TEXT NOT NULL,
  source_name TEXT NOT NULL,
  source_mime_type TEXT NOT NULL DEFAULT 'application/pdf',
  source_size_bytes BIGINT NOT NULL CHECK (source_size_bytes > 0),
  source_sha256 TEXT NOT NULL CHECK (source_sha256 ~ '^[0-9a-f]{64}$'),
  source_version INTEGER NOT NULL DEFAULT 1 CHECK (source_version > 0),
  signing_mode TEXT NOT NULL CHECK (signing_mode IN ('PARALLEL', 'SEQUENTIAL')),
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'SIGNED', 'FINALIZING', 'COMPLETED', 'REVOKED')),
  final_storage_ref TEXT,
  final_sha256 TEXT CHECK (final_sha256 IS NULL OR final_sha256 ~ '^[0-9a-f]{64}$'),
  final_size_bytes BIGINT CHECK (final_size_bytes IS NULL OR final_size_bytes > 0),
  signed_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, agency_id),
  CONSTRAINT signing_request_documents_request_fk
    FOREIGN KEY (request_id, agency_id)
    REFERENCES public.signing_requests(id, agency_id)
    ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public.signing_request_signers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  request_id UUID NOT NULL,
  document_id UUID NOT NULL,
  signer_role TEXT NOT NULL CHECK (signer_role IN ('EMPLOYER', 'HELPER', 'AGENCY')),
  signer_name TEXT NOT NULL,
  signer_email TEXT NOT NULL,
  auth_method TEXT NOT NULL
    CHECK (auth_method IN ('EMAIL_OTP', 'PORTAL_PLUS_EMAIL_OTP', 'AGENCY_AUTH_PLUS_EMAIL_OTP')),
  identity_provider TEXT,
  portal_identity_subject TEXT,
  signing_order INTEGER NOT NULL DEFAULT 1 CHECK (signing_order > 0),
  required BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'SENT', 'VIEWED', 'SIGNED', 'REVOKED', 'EXPIRED')),
  token_hash TEXT NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  token_expires_at TIMESTAMPTZ NOT NULL,
  token_revoked_at TIMESTAMPTZ,
  otp_hash TEXT CHECK (otp_hash IS NULL OR otp_hash ~ '^[0-9a-f]{64}$'),
  otp_expires_at TIMESTAMPTZ,
  otp_attempts INTEGER NOT NULL DEFAULT 0 CHECK (otp_attempts BETWEEN 0 AND 5),
  code_sent_at TIMESTAMPTZ,
  grant_hash TEXT CHECK (grant_hash IS NULL OR grant_hash ~ '^[0-9a-f]{64}$'),
  grant_expires_at TIMESTAMPTZ,
  viewed_at TIMESTAMPTZ,
  signed_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, agency_id),
  UNIQUE (request_id, document_id, signer_role),
  CONSTRAINT signing_request_signers_request_fk
    FOREIGN KEY (request_id, agency_id)
    REFERENCES public.signing_requests(id, agency_id)
    ON DELETE RESTRICT,
  CONSTRAINT signing_request_signers_document_fk
    FOREIGN KEY (document_id, agency_id)
    REFERENCES public.signing_request_documents(id, agency_id)
    ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public.signature_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  request_id UUID NOT NULL,
  document_id UUID NOT NULL,
  signer_id UUID NOT NULL,
  signature_method TEXT NOT NULL CHECK (signature_method IN ('DRAWN', 'TYPED')),
  typed_signature TEXT,
  signature_image_storage_ref TEXT,
  signature_image_sha256 TEXT CHECK (signature_image_sha256 IS NULL OR signature_image_sha256 ~ '^[0-9a-f]{64}$'),
  consent_version TEXT NOT NULL,
  consent_text_hash TEXT NOT NULL CHECK (consent_text_hash ~ '^[0-9a-f]{64}$'),
  consented_at TIMESTAMPTZ NOT NULL,
  document_sha256 TEXT NOT NULL CHECK (document_sha256 ~ '^[0-9a-f]{64}$'),
  identity_provider TEXT NOT NULL,
  identity_subject TEXT NOT NULL,
  identity_email_hash TEXT NOT NULL CHECK (identity_email_hash ~ '^[0-9a-f]{64}$'),
  auth_method TEXT NOT NULL,
  auth_verified_at TIMESTAMPTZ NOT NULL,
  user_agent_hash TEXT CHECK (user_agent_hash IS NULL OR user_agent_hash ~ '^[0-9a-f]{64}$'),
  submitted_ip_hash TEXT CHECK (submitted_ip_hash IS NULL OR submitted_ip_hash ~ '^[0-9a-f]{64}$'),
  submission_nonce TEXT NOT NULL UNIQUE CHECK (submission_nonce ~ '^[0-9a-f]{64}$'),
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, agency_id),
  UNIQUE (signer_id),
  CONSTRAINT signature_submissions_request_fk
    FOREIGN KEY (request_id, agency_id)
    REFERENCES public.signing_requests(id, agency_id)
    ON DELETE RESTRICT,
  CONSTRAINT signature_submissions_document_fk
    FOREIGN KEY (document_id, agency_id)
    REFERENCES public.signing_request_documents(id, agency_id)
    ON DELETE RESTRICT,
  CONSTRAINT signature_submissions_signer_fk
    FOREIGN KEY (signer_id, agency_id)
    REFERENCES public.signing_request_signers(id, agency_id)
    ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public.signing_audit_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  request_id UUID NOT NULL,
  document_id UUID,
  signer_id UUID,
  event_type TEXT NOT NULL,
  actor_type TEXT NOT NULL,
  actor_id TEXT NOT NULL DEFAULT 'system',
  payload JSONB NOT NULL DEFAULT '{}'::JSONB,
  previous_event_hash TEXT CHECK (previous_event_hash IS NULL OR previous_event_hash ~ '^[0-9a-f]{64}$'),
  event_hash TEXT NOT NULL UNIQUE CHECK (event_hash ~ '^[0-9a-f]{64}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, agency_id),
  CONSTRAINT signing_audit_events_request_fk
    FOREIGN KEY (request_id, agency_id)
    REFERENCES public.signing_requests(id, agency_id)
    ON DELETE RESTRICT,
  CONSTRAINT signing_audit_events_document_fk
    FOREIGN KEY (document_id, agency_id)
    REFERENCES public.signing_request_documents(id, agency_id)
    ON DELETE RESTRICT,
  CONSTRAINT signing_audit_events_signer_fk
    FOREIGN KEY (signer_id, agency_id)
    REFERENCES public.signing_request_signers(id, agency_id)
    ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS signing_requests_agency_status_idx
  ON public.signing_requests (agency_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS signing_requests_contract_idx
  ON public.signing_requests (agency_id, contract_ref_code, created_at DESC);
CREATE INDEX IF NOT EXISTS signing_request_documents_request_idx
  ON public.signing_request_documents (request_id, agency_id, status);
CREATE INDEX IF NOT EXISTS signing_request_signers_request_idx
  ON public.signing_request_signers (request_id, agency_id, status, signing_order);
CREATE INDEX IF NOT EXISTS signing_request_signers_token_idx
  ON public.signing_request_signers (token_hash, agency_id);
CREATE INDEX IF NOT EXISTS signature_submissions_request_idx
  ON public.signature_submissions (request_id, agency_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS signing_audit_events_request_idx
  ON public.signing_audit_events (request_id, agency_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.set_signing_row_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := clock_timestamp();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS signing_requests_updated_at ON public.signing_requests;
CREATE TRIGGER signing_requests_updated_at
BEFORE UPDATE ON public.signing_requests
FOR EACH ROW EXECUTE FUNCTION public.set_signing_row_updated_at();

DROP TRIGGER IF EXISTS signing_request_documents_updated_at ON public.signing_request_documents;
CREATE TRIGGER signing_request_documents_updated_at
BEFORE UPDATE ON public.signing_request_documents
FOR EACH ROW EXECUTE FUNCTION public.set_signing_row_updated_at();

DROP TRIGGER IF EXISTS signing_request_signers_updated_at ON public.signing_request_signers;
CREATE TRIGGER signing_request_signers_updated_at
BEFORE UPDATE ON public.signing_request_signers
FOR EACH ROW EXECUTE FUNCTION public.set_signing_row_updated_at();

CREATE OR REPLACE FUNCTION public.prevent_completed_signing_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Completed signing records are immutable';
  END IF;

  IF TG_TABLE_NAME = 'signing_requests' AND OLD.status = 'COMPLETED' THEN
    RAISE EXCEPTION 'Completed signing requests are immutable';
  END IF;
  IF TG_TABLE_NAME = 'signing_request_documents' AND OLD.status = 'COMPLETED' THEN
    RAISE EXCEPTION 'Completed signing documents are immutable';
  END IF;
  IF TG_TABLE_NAME = 'signing_request_signers' AND OLD.status = 'SIGNED' THEN
    RAISE EXCEPTION 'Signed signer records are immutable';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS signing_requests_completed_immutable ON public.signing_requests;
CREATE TRIGGER signing_requests_completed_immutable
BEFORE UPDATE OR DELETE ON public.signing_requests
FOR EACH ROW EXECUTE FUNCTION public.prevent_completed_signing_mutation();

DROP TRIGGER IF EXISTS signing_request_documents_completed_immutable ON public.signing_request_documents;
CREATE TRIGGER signing_request_documents_completed_immutable
BEFORE UPDATE OR DELETE ON public.signing_request_documents
FOR EACH ROW EXECUTE FUNCTION public.prevent_completed_signing_mutation();

DROP TRIGGER IF EXISTS signing_request_signers_signed_immutable ON public.signing_request_signers;
CREATE TRIGGER signing_request_signers_signed_immutable
BEFORE UPDATE OR DELETE ON public.signing_request_signers
FOR EACH ROW EXECUTE FUNCTION public.prevent_completed_signing_mutation();

CREATE OR REPLACE FUNCTION public.prevent_signature_submission_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Signature submissions are immutable';
END;
$$;

DROP TRIGGER IF EXISTS signature_submissions_immutable ON public.signature_submissions;
CREATE TRIGGER signature_submissions_immutable
BEFORE UPDATE OR DELETE ON public.signature_submissions
FOR EACH ROW EXECUTE FUNCTION public.prevent_signature_submission_mutation();

CREATE OR REPLACE FUNCTION public.prevent_signing_audit_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Signing audit events are immutable';
END;
$$;

DROP TRIGGER IF EXISTS signing_audit_events_immutable ON public.signing_audit_events;
CREATE TRIGGER signing_audit_events_immutable
BEFORE UPDATE OR DELETE ON public.signing_audit_events
FOR EACH ROW EXECUTE FUNCTION public.prevent_signing_audit_mutation();

CREATE OR REPLACE FUNCTION public.append_signing_audit_event(
  p_agency_id INTEGER,
  p_request_id UUID,
  p_document_id UUID,
  p_signer_id UUID,
  p_event_type TEXT,
  p_actor_type TEXT,
  p_actor_id TEXT,
  p_payload JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_event_id UUID := gen_random_uuid();
  v_created_at TIMESTAMPTZ := clock_timestamp();
  v_previous_hash TEXT;
  v_event_hash TEXT;
BEGIN
  IF p_agency_id IS NULL OR p_agency_id <= 0 OR p_request_id IS NULL
     OR nullif(btrim(p_event_type), '') IS NULL
     OR nullif(btrim(p_actor_type), '') IS NULL THEN
    RAISE EXCEPTION 'Invalid signing audit event' USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.signing_requests
    WHERE id = p_request_id AND agency_id = p_agency_id
  ) THEN
    RAISE EXCEPTION 'Signing request not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT event_hash
    INTO v_previous_hash
  FROM public.signing_audit_events
  WHERE request_id = p_request_id AND agency_id = p_agency_id
  ORDER BY created_at DESC, id DESC
  LIMIT 1;

  v_event_hash := encode(
    extensions.digest(
      coalesce(v_previous_hash, '') || '|' ||
      p_event_type || '|' ||
      p_request_id::TEXT || '|' ||
      coalesce(p_document_id::TEXT, '') || '|' ||
      coalesce(p_signer_id::TEXT, '') || '|' ||
      coalesce(p_payload::TEXT, '{}') || '|' ||
      v_created_at::TEXT,
      'sha256'
    ),
    'hex'
  );

  INSERT INTO public.signing_audit_events (
    id, agency_id, request_id, document_id, signer_id,
    event_type, actor_type, actor_id, payload,
    previous_event_hash, event_hash, created_at
  ) VALUES (
    v_event_id, p_agency_id, p_request_id, p_document_id, p_signer_id,
    p_event_type, p_actor_type, coalesce(nullif(btrim(p_actor_id), ''), 'system'),
    coalesce(p_payload, '{}'::JSONB), v_previous_hash, v_event_hash, v_created_at
  );

  RETURN v_event_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_employer_signing_request(
  p_agency_id INTEGER,
  p_employer_ref_code TEXT,
  p_contract_ref_code TEXT,
  p_created_by TEXT,
  p_signing_mode TEXT,
  p_expires_at TIMESTAMPTZ,
  p_legal_review_status TEXT,
  p_documents JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_request_id UUID := gen_random_uuid();
  v_document_id UUID;
  v_signer_id UUID;
  v_document JSONB;
  v_signer JSONB;
  v_now TIMESTAMPTZ := clock_timestamp();
  v_documents_result JSONB := '[]'::JSONB;
  v_signers_result JSONB;
BEGIN
  IF p_agency_id IS NULL OR p_agency_id <= 0
     OR nullif(btrim(p_employer_ref_code), '') IS NULL
     OR nullif(btrim(p_contract_ref_code), '') IS NULL
     OR nullif(btrim(p_created_by), '') IS NULL
     OR coalesce(p_signing_mode, '') NOT IN ('PARALLEL', 'SEQUENTIAL')
     OR p_expires_at IS NULL OR p_expires_at <= v_now
     OR coalesce(p_legal_review_status, '') NOT IN ('PENDING', 'APPROVED')
     OR jsonb_typeof(p_documents) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_documents) < 1 THEN
    RAISE EXCEPTION 'Invalid signing request' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.signing_requests (
    id, agency_id, employer_ref_code, contract_ref_code,
    signing_mode, status, legal_review_status, expires_at,
    created_by, created_at, updated_at
  ) VALUES (
    v_request_id, p_agency_id, btrim(p_employer_ref_code), btrim(p_contract_ref_code),
    p_signing_mode, 'SENT', p_legal_review_status, p_expires_at,
    btrim(p_created_by), v_now, v_now
  );

  FOR v_document IN SELECT value FROM jsonb_array_elements(p_documents)
  LOOP
    IF nullif(btrim(v_document->>'sourceStorageRef'), '') IS NULL
       OR nullif(btrim(v_document->>'sourceName'), '') IS NULL
       OR nullif(btrim(v_document->>'sourceMimeType'), '') IS NULL
       OR lower(v_document->>'sourceMimeType') <> 'application/pdf'
       OR coalesce((v_document->>'sourceSizeBytes')::BIGINT, 0) <= 0
       OR coalesce(v_document->>'sourceSha256', '') !~ '^[0-9a-f]{64}$'
       OR coalesce((v_document->>'sourceVersion')::INTEGER, 0) <= 0
       OR coalesce(v_document->>'signingMode', '') NOT IN ('PARALLEL', 'SEQUENTIAL')
       OR jsonb_typeof(v_document->'signers') IS DISTINCT FROM 'array'
       OR jsonb_array_length(v_document->'signers') < 1 THEN
      RAISE EXCEPTION 'Invalid signing request document' USING ERRCODE = '22023';
    END IF;

    v_document_id := gen_random_uuid();
    v_signers_result := '[]'::JSONB;

    INSERT INTO public.signing_request_documents (
      id, agency_id, request_id, source_storage_ref, source_name,
      source_mime_type, source_size_bytes, source_sha256, source_version,
      signing_mode, status, created_at, updated_at
    ) VALUES (
      v_document_id, p_agency_id, v_request_id,
      btrim(v_document->>'sourceStorageRef'),
      btrim(v_document->>'sourceName'),
      btrim(v_document->>'sourceMimeType'),
      (v_document->>'sourceSizeBytes')::BIGINT,
      lower(v_document->>'sourceSha256'),
      (v_document->>'sourceVersion')::INTEGER,
      v_document->>'signingMode', 'PENDING', v_now, v_now
    );

    FOR v_signer IN SELECT value FROM jsonb_array_elements(v_document->'signers')
    LOOP
      IF coalesce(v_signer->>'signerRole', '') NOT IN ('EMPLOYER', 'HELPER', 'AGENCY')
         OR nullif(btrim(v_signer->>'signerName'), '') IS NULL
         OR nullif(btrim(v_signer->>'signerEmail'), '') IS NULL
         OR (v_signer->>'signerEmail') !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
         OR coalesce(v_signer->>'authMethod', '') NOT IN ('EMAIL_OTP', 'PORTAL_PLUS_EMAIL_OTP', 'AGENCY_AUTH_PLUS_EMAIL_OTP')
         OR coalesce(v_signer->>'tokenHash', '') !~ '^[0-9a-f]{64}$'
         OR coalesce((v_signer->>'signingOrder')::INTEGER, 0) <= 0
         OR jsonb_typeof(v_signer->'required') IS DISTINCT FROM 'boolean' THEN
        RAISE EXCEPTION 'Invalid signing request signer' USING ERRCODE = '22023';
      END IF;

      v_signer_id := gen_random_uuid();
      INSERT INTO public.signing_request_signers (
        id, agency_id, request_id, document_id, signer_role,
        signer_name, signer_email, auth_method, identity_provider,
        signing_order, required, status, token_hash, token_expires_at,
        created_at, updated_at
      ) VALUES (
        v_signer_id, p_agency_id, v_request_id, v_document_id,
        v_signer->>'signerRole',
        btrim(v_signer->>'signerName'),
        lower(btrim(v_signer->>'signerEmail')),
        v_signer->>'authMethod',
        nullif(btrim(v_signer->>'identityProvider'), ''),
        (v_signer->>'signingOrder')::INTEGER,
        (v_signer->>'required')::BOOLEAN,
        'PENDING', lower(v_signer->>'tokenHash'), p_expires_at,
        v_now, v_now
      );

      v_signers_result := v_signers_result || jsonb_build_object(
        'id', v_signer_id,
        'role', v_signer->>'signerRole',
        'signingOrder', (v_signer->>'signingOrder')::INTEGER
      );
    END LOOP;

    v_documents_result := v_documents_result || jsonb_build_object(
      'id', v_document_id,
      'sourceName', v_document->>'sourceName',
      'signers', v_signers_result
    );
  END LOOP;

  PERFORM public.append_signing_audit_event(
    p_agency_id, v_request_id, NULL, NULL,
    'REQUEST_CREATED', 'agency_staff', p_created_by,
    jsonb_build_object(
      'contractRefCode', p_contract_ref_code,
      'employerRefCode', p_employer_ref_code,
      'documentCount', jsonb_array_length(p_documents),
      'legalReviewStatus', p_legal_review_status
    )
  );

  RETURN jsonb_build_object(
    'requestId', v_request_id,
    'status', 'SENT',
    'documents', v_documents_result
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.set_employer_signing_otp(
  p_agency_id INTEGER,
  p_signer_id UUID,
  p_otp_hash TEXT,
  p_otp_expires_at TIMESTAMPTZ,
  p_code_sent_at TIMESTAMPTZ
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request_id UUID;
  v_document_id UUID;
  v_request_status TEXT;
  v_signer_status TEXT;
  v_token_expires_at TIMESTAMPTZ;
  v_token_revoked_at TIMESTAMPTZ;
  v_code_sent_at TIMESTAMPTZ;
BEGIN
  SELECT s.request_id, s.document_id, r.status, s.status,
         s.token_expires_at, s.token_revoked_at, s.code_sent_at
    INTO v_request_id, v_document_id, v_request_status, v_signer_status,
         v_token_expires_at, v_token_revoked_at, v_code_sent_at
  FROM public.signing_request_signers s
  JOIN public.signing_requests r ON r.id = s.request_id AND r.agency_id = s.agency_id
  WHERE s.id = p_signer_id AND s.agency_id = p_agency_id
  FOR UPDATE OF s;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Signing signer not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_request_status NOT IN ('SENT', 'PARTIAL')
     OR v_signer_status IN ('SIGNED', 'REVOKED', 'EXPIRED')
     OR v_token_revoked_at IS NOT NULL OR v_token_expires_at <= clock_timestamp() THEN
    RAISE EXCEPTION 'Signing link is no longer valid' USING ERRCODE = 'P0001';
  END IF;
  IF coalesce(p_otp_hash, '') !~ '^[0-9a-f]{64}$'
     OR p_otp_expires_at IS NULL OR p_otp_expires_at <= clock_timestamp()
     OR p_code_sent_at IS NULL THEN
    RAISE EXCEPTION 'Invalid OTP payload' USING ERRCODE = '22023';
  END IF;
  IF v_code_sent_at IS NOT NULL AND p_code_sent_at - v_code_sent_at < INTERVAL '60 seconds' THEN
    RETURN 'throttled';
  END IF;

  UPDATE public.signing_request_signers
  SET otp_hash = lower(p_otp_hash),
      otp_expires_at = p_otp_expires_at,
      otp_attempts = 0,
      code_sent_at = p_code_sent_at,
      grant_hash = NULL,
      grant_expires_at = NULL,
      status = CASE WHEN status = 'PENDING' THEN 'SENT' ELSE status END
  WHERE id = p_signer_id AND agency_id = p_agency_id;

  PERFORM public.append_signing_audit_event(
    p_agency_id, v_request_id, v_document_id, p_signer_id,
    'OTP_SENT', 'signer', p_signer_id::TEXT,
    jsonb_build_object('expiresAt', p_otp_expires_at)
  );
  RETURN 'sent';
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_employer_signing_otp(
  p_agency_id INTEGER,
  p_signer_id UUID,
  p_otp_hash TEXT,
  p_grant_hash TEXT,
  p_grant_expires_at TIMESTAMPTZ
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request_id UUID;
  v_document_id UUID;
  v_request_status TEXT;
  v_signer_status TEXT;
  v_otp_hash TEXT;
  v_otp_expires_at TIMESTAMPTZ;
  v_attempts INTEGER;
BEGIN
  SELECT s.request_id, s.document_id, r.status, s.status,
         s.otp_hash, s.otp_expires_at, s.otp_attempts
    INTO v_request_id, v_document_id, v_request_status, v_signer_status,
         v_otp_hash, v_otp_expires_at, v_attempts
  FROM public.signing_request_signers s
  JOIN public.signing_requests r ON r.id = s.request_id AND r.agency_id = s.agency_id
  WHERE s.id = p_signer_id AND s.agency_id = p_agency_id
  FOR UPDATE OF s;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Signing signer not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_request_status NOT IN ('SENT', 'PARTIAL')
     OR v_signer_status IN ('SIGNED', 'REVOKED', 'EXPIRED') THEN
    RETURN 'expired';
  END IF;
  IF v_otp_hash IS NULL OR v_otp_expires_at IS NULL OR v_otp_expires_at <= clock_timestamp() THEN
    RETURN 'code_expired';
  END IF;
  IF v_attempts >= 5 THEN
    RETURN 'locked';
  END IF;
  IF coalesce(p_otp_hash, '') !~ '^[0-9a-f]{64}$'
     OR coalesce(p_grant_hash, '') !~ '^[0-9a-f]{64}$'
     OR p_grant_expires_at IS NULL OR p_grant_expires_at <= clock_timestamp() THEN
    RAISE EXCEPTION 'Invalid OTP verification payload' USING ERRCODE = '22023';
  END IF;
  IF v_otp_hash <> lower(p_otp_hash) THEN
    UPDATE public.signing_request_signers
    SET otp_attempts = otp_attempts + 1
    WHERE id = p_signer_id AND agency_id = p_agency_id;
    PERFORM public.append_signing_audit_event(
      p_agency_id, v_request_id, v_document_id, p_signer_id,
      'OTP_INVALID', 'signer', p_signer_id::TEXT,
      jsonb_build_object('attempt', v_attempts + 1)
    );
    RETURN 'invalid';
  END IF;

  UPDATE public.signing_request_signers
  SET otp_hash = NULL,
      otp_expires_at = NULL,
      otp_attempts = 0,
      grant_hash = lower(p_grant_hash),
      grant_expires_at = p_grant_expires_at,
      viewed_at = clock_timestamp(),
      status = 'VIEWED'
  WHERE id = p_signer_id AND agency_id = p_agency_id;

  PERFORM public.append_signing_audit_event(
    p_agency_id, v_request_id, v_document_id, p_signer_id,
    'OTP_VERIFIED', 'signer', p_signer_id::TEXT,
    jsonb_build_object('grantExpiresAt', p_grant_expires_at)
  );
  RETURN 'verified';
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_employer_signature(
  p_agency_id INTEGER,
  p_signer_id UUID,
  p_grant_hash TEXT,
  p_submission_nonce TEXT,
  p_signature_method TEXT,
  p_typed_signature TEXT,
  p_signature_image_storage_ref TEXT,
  p_signature_image_sha256 TEXT,
  p_consent_version TEXT,
  p_consent_text_hash TEXT,
  p_document_sha256 TEXT,
  p_identity_provider TEXT,
  p_identity_subject TEXT,
  p_identity_email_hash TEXT,
  p_auth_method TEXT,
  p_auth_verified_at TIMESTAMPTZ,
  p_user_agent_hash TEXT,
  p_ip_hash TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_request_id UUID;
  v_document_id UUID;
  v_request_status TEXT;
  v_signer_status TEXT;
  v_signing_mode TEXT;
  v_signing_order INTEGER;
  v_grant_hash TEXT;
  v_grant_expires_at TIMESTAMPTZ;
  v_auth_method TEXT;
  v_source_sha256 TEXT;
  v_next_order INTEGER;
  v_all_signed BOOLEAN;
  v_submission_id UUID := gen_random_uuid();
  v_now TIMESTAMPTZ := clock_timestamp();
BEGIN
  SELECT s.request_id, s.document_id, r.status, s.status,
         d.signing_mode, s.signing_order, s.grant_hash,
         s.grant_expires_at, s.auth_method, d.source_sha256
    INTO v_request_id, v_document_id, v_request_status, v_signer_status,
         v_signing_mode, v_signing_order, v_grant_hash,
         v_grant_expires_at, v_auth_method, v_source_sha256
  FROM public.signing_request_signers s
  JOIN public.signing_requests r ON r.id = s.request_id AND r.agency_id = s.agency_id
  JOIN public.signing_request_documents d ON d.id = s.document_id AND d.agency_id = s.agency_id
  WHERE s.id = p_signer_id AND s.agency_id = p_agency_id
  FOR UPDATE OF s;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Signing signer not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_request_status NOT IN ('SENT', 'PARTIAL') THEN
    RAISE EXCEPTION 'Signing request is not accepting signatures' USING ERRCODE = 'P0001';
  END IF;
  IF v_signer_status = 'SIGNED' THEN
    RAISE EXCEPTION 'SIGNATURE_ALREADY_SUBMITTED' USING ERRCODE = 'P0001';
  END IF;
  IF coalesce(p_grant_hash, '') !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Invalid signing grant' USING ERRCODE = '22023';
  END IF;
  IF v_signer_status IN ('REVOKED', 'EXPIRED') OR v_grant_hash IS NULL
     OR v_grant_expires_at IS NULL OR v_grant_expires_at <= v_now
     OR v_grant_hash <> lower(p_grant_hash) THEN
    RAISE EXCEPTION 'Signing grant is invalid or expired' USING ERRCODE = 'P0001';
  END IF;
  IF coalesce(p_document_sha256, '') !~ '^[0-9a-f]{64}$'
     OR v_source_sha256 <> lower(p_document_sha256) THEN
    RAISE EXCEPTION 'Document integrity check failed' USING ERRCODE = 'P0001';
  END IF;
  IF coalesce(p_auth_method, '') NOT IN ('EMAIL_OTP', 'PORTAL_PLUS_EMAIL_OTP', 'AGENCY_AUTH_PLUS_EMAIL_OTP')
     OR v_auth_method <> p_auth_method THEN
    RAISE EXCEPTION 'Signer authentication method mismatch' USING ERRCODE = 'P0001';
  END IF;
  IF p_auth_verified_at IS NULL OR p_auth_verified_at < v_now - INTERVAL '10 minutes'
     OR p_auth_verified_at > v_now THEN
    RAISE EXCEPTION 'Signer authentication verification is stale' USING ERRCODE = 'P0001';
  END IF;
  IF coalesce(p_signature_method, '') NOT IN ('DRAWN', 'TYPED') THEN
    RAISE EXCEPTION 'Invalid signature method' USING ERRCODE = '22023';
  END IF;
  IF p_signature_method = 'DRAWN'
     AND (nullif(btrim(p_signature_image_storage_ref), '') IS NULL
          OR p_signature_image_sha256 !~ '^[0-9a-f]{64}$') THEN
    RAISE EXCEPTION 'Drawn signature is invalid' USING ERRCODE = '22023';
  END IF;
  IF p_signature_method = 'TYPED'
     AND (nullif(btrim(p_typed_signature), '') IS NULL OR length(btrim(p_typed_signature)) > 120) THEN
    RAISE EXCEPTION 'Typed signature is invalid' USING ERRCODE = '22023';
  END IF;
  IF nullif(btrim(p_consent_version), '') IS NULL
     OR nullif(btrim(p_identity_provider), '') IS NULL
     OR nullif(btrim(p_identity_subject), '') IS NULL
     OR p_consent_text_hash !~ '^[0-9a-f]{64}$'
     OR p_identity_email_hash !~ '^[0-9a-f]{64}$'
     OR p_submission_nonce !~ '^[0-9a-f]{64}$'
     OR (p_user_agent_hash IS NOT NULL AND p_user_agent_hash !~ '^[0-9a-f]{64}$')
     OR (p_ip_hash IS NOT NULL AND p_ip_hash !~ '^[0-9a-f]{64}$') THEN
    RAISE EXCEPTION 'Invalid signature submission metadata' USING ERRCODE = '22023';
  END IF;

  IF v_signing_mode = 'SEQUENTIAL' THEN
    SELECT min(signing_order)
      INTO v_next_order
    FROM public.signing_request_signers
    WHERE document_id = v_document_id
      AND agency_id = p_agency_id
      AND required = TRUE
      AND status <> 'SIGNED';
    IF v_next_order IS NULL OR v_signing_order <> v_next_order THEN
      RAISE EXCEPTION 'SIGNING_ORDER_NOT_CURRENT' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  INSERT INTO public.signature_submissions (
    id, agency_id, request_id, document_id, signer_id,
    signature_method, typed_signature, signature_image_storage_ref,
    signature_image_sha256, consent_version, consent_text_hash,
    consented_at, document_sha256, identity_provider, identity_subject,
    identity_email_hash, auth_method, auth_verified_at,
    user_agent_hash, submitted_ip_hash, submission_nonce, submitted_at
  ) VALUES (
    v_submission_id, p_agency_id, v_request_id, v_document_id, p_signer_id,
    p_signature_method, CASE WHEN p_signature_method = 'TYPED' THEN btrim(p_typed_signature) ELSE NULL END,
    CASE WHEN p_signature_method = 'DRAWN' THEN btrim(p_signature_image_storage_ref) ELSE NULL END,
    CASE WHEN p_signature_method = 'DRAWN' THEN lower(p_signature_image_sha256) ELSE NULL END,
    p_consent_version, lower(p_consent_text_hash), v_now,
    lower(p_document_sha256), p_identity_provider, p_identity_subject,
    lower(p_identity_email_hash), p_auth_method, p_auth_verified_at,
    lower(p_user_agent_hash), lower(p_ip_hash), lower(p_submission_nonce), v_now
  );

  UPDATE public.signing_request_signers
  SET status = 'SIGNED',
      signed_at = v_now,
      grant_hash = NULL,
      grant_expires_at = NULL
  WHERE id = p_signer_id AND agency_id = p_agency_id;

  PERFORM public.append_signing_audit_event(
    p_agency_id, v_request_id, v_document_id, p_signer_id,
    'SIGNATURE_SUBMITTED', 'signer', p_signer_id::TEXT,
    jsonb_build_object(
      'signatureMethod', p_signature_method,
      'documentSha256', lower(p_document_sha256),
      'consentVersion', p_consent_version
    )
  );

  UPDATE public.signing_request_documents d
  SET status = 'SIGNED',
      signed_at = v_now
  WHERE d.id = v_document_id
    AND d.agency_id = p_agency_id
    AND NOT EXISTS (
      SELECT 1 FROM public.signing_request_signers s
      WHERE s.document_id = d.id
        AND s.agency_id = p_agency_id
        AND s.required = TRUE
        AND s.status <> 'SIGNED'
    );

  SELECT bool_and(status = 'SIGNED')
    INTO v_all_signed
  FROM public.signing_request_documents
  WHERE request_id = v_request_id AND agency_id = p_agency_id;

  UPDATE public.signing_requests
  SET status = CASE WHEN coalesce(v_all_signed, FALSE) THEN 'AWAITING_FINALIZATION' ELSE 'PARTIAL' END
  WHERE id = v_request_id AND agency_id = p_agency_id;

  PERFORM public.append_signing_audit_event(
    p_agency_id, v_request_id, v_document_id, p_signer_id,
    CASE WHEN coalesce(v_all_signed, FALSE) THEN 'REQUEST_AWAITING_FINALIZATION' ELSE 'DOCUMENT_SIGNED' END,
    'signer', p_signer_id::TEXT,
    jsonb_build_object('allDocumentsSigned', coalesce(v_all_signed, FALSE))
  );

  RETURN jsonb_build_object(
    'requestId', v_request_id,
    'documentId', v_document_id,
    'requestStatus', CASE WHEN coalesce(v_all_signed, FALSE) THEN 'AWAITING_FINALIZATION' ELSE 'PARTIAL' END,
    'documentStatus', (SELECT status FROM public.signing_request_documents WHERE id = v_document_id)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.revoke_employer_signing_request(
  p_agency_id INTEGER,
  p_request_id UUID,
  p_revoked_by TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status TEXT;
BEGIN
  SELECT status INTO v_status
  FROM public.signing_requests
  WHERE id = p_request_id AND agency_id = p_agency_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Signing request not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_status = 'COMPLETED' THEN
    RAISE EXCEPTION 'Completed signing requests are immutable' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.signing_request_signers
  SET status = 'REVOKED',
      token_revoked_at = clock_timestamp(),
      grant_hash = NULL,
      grant_expires_at = NULL,
      revoked_at = clock_timestamp()
  WHERE request_id = p_request_id AND agency_id = p_agency_id
    AND status <> 'SIGNED';

  UPDATE public.signing_request_documents
  SET status = 'REVOKED'
  WHERE request_id = p_request_id AND agency_id = p_agency_id
    AND status <> 'COMPLETED';

  UPDATE public.signing_requests
  SET status = 'REVOKED',
      revoked_by = p_revoked_by,
      revoked_at = clock_timestamp()
  WHERE id = p_request_id AND agency_id = p_agency_id;

  PERFORM public.append_signing_audit_event(
    p_agency_id, p_request_id, NULL, NULL,
    'REQUEST_REVOKED', 'agency_staff', p_revoked_by,
    jsonb_build_object('revokedAt', clock_timestamp())
  );
  RETURN 'REVOKED';
END;
$$;

CREATE OR REPLACE FUNCTION public.claim_employer_signing_request_finalization(
  p_agency_id INTEGER,
  p_request_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status TEXT;
BEGIN
  SELECT status INTO v_status
  FROM public.signing_requests
  WHERE id = p_request_id AND agency_id = p_agency_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Signing request not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_status <> 'AWAITING_FINALIZATION' THEN
    RAISE EXCEPTION 'Signing request is not ready for finalization' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.signing_requests
  SET status = 'FINALIZING'
  WHERE id = p_request_id AND agency_id = p_agency_id;

  PERFORM public.append_signing_audit_event(
    p_agency_id, p_request_id, NULL, NULL,
    'FINALIZATION_STARTED', 'system', 'worker',
    jsonb_build_object('startedAt', clock_timestamp())
  );

  RETURN jsonb_build_object('requestId', p_request_id, 'status', 'FINALIZING');
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_employer_signing_request(
  p_agency_id INTEGER,
  p_request_id UUID,
  p_documents JSONB
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status TEXT;
  v_document JSONB;
  v_updated INTEGER;
BEGIN
  SELECT status INTO v_status
  FROM public.signing_requests
  WHERE id = p_request_id AND agency_id = p_agency_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Signing request not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_status <> 'FINALIZING' THEN
    RAISE EXCEPTION 'Signing request is not in finalization' USING ERRCODE = 'P0001';
  END IF;
  IF jsonb_typeof(p_documents) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_documents) < 1 THEN
    RAISE EXCEPTION 'Finalized documents are required' USING ERRCODE = '22023';
  END IF;

  FOR v_document IN SELECT value FROM jsonb_array_elements(p_documents)
  LOOP
    IF (v_document->>'documentId') IS NULL
       OR nullif(btrim(v_document->>'finalStorageRef'), '') IS NULL
       OR (v_document->>'finalSha256') !~ '^[0-9a-f]{64}$'
       OR (v_document->>'finalSizeBytes')::BIGINT <= 0 THEN
      RAISE EXCEPTION 'Invalid finalized document' USING ERRCODE = '22023';
    END IF;

    UPDATE public.signing_request_documents
    SET status = 'COMPLETED',
        final_storage_ref = btrim(v_document->>'finalStorageRef'),
        final_sha256 = lower(v_document->>'finalSha256'),
        final_size_bytes = (v_document->>'finalSizeBytes')::BIGINT,
        completed_at = clock_timestamp()
    WHERE id = (v_document->>'documentId')::UUID
      AND request_id = p_request_id
      AND agency_id = p_agency_id;

    GET DIAGNOSTICS v_updated = ROW_COUNT;
    IF v_updated <> 1 THEN
      RAISE EXCEPTION 'Finalized document not found' USING ERRCODE = 'P0002';
    END IF;
  END LOOP;

  IF (SELECT count(*) FROM public.signing_request_documents
      WHERE request_id = p_request_id AND agency_id = p_agency_id
        AND status <> 'COMPLETED') > 0 THEN
    RAISE EXCEPTION 'Not all signing documents are finalized' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.signing_requests
  SET status = 'COMPLETED',
      completed_at = clock_timestamp()
  WHERE id = p_request_id AND agency_id = p_agency_id;

  PERFORM public.append_signing_audit_event(
    p_agency_id, p_request_id, NULL, NULL,
    'REQUEST_COMPLETED', 'system', 'worker',
    jsonb_build_object('completedAt', clock_timestamp())
  );
  RETURN 'COMPLETED';
END;
$$;

ALTER TABLE public.signing_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.signing_request_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.signing_request_signers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.signature_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.signing_audit_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "signing_requests_service_role_only" ON public.signing_requests;
CREATE POLICY "signing_requests_service_role_only"
  ON public.signing_requests FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "signing_request_documents_service_role_only" ON public.signing_request_documents;
CREATE POLICY "signing_request_documents_service_role_only"
  ON public.signing_request_documents FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "signing_request_signers_service_role_only" ON public.signing_request_signers;
CREATE POLICY "signing_request_signers_service_role_only"
  ON public.signing_request_signers FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "signature_submissions_service_role_only" ON public.signature_submissions;
CREATE POLICY "signature_submissions_service_role_only"
  ON public.signature_submissions FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "signing_audit_events_service_role_only" ON public.signing_audit_events;
CREATE POLICY "signing_audit_events_service_role_only"
  ON public.signing_audit_events FOR ALL TO service_role USING (true) WITH CHECK (true);

REVOKE ALL ON TABLE public.signing_requests FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.signing_request_documents FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.signing_request_signers FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.signature_submissions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.signing_audit_events FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.signing_requests TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.signing_request_documents TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.signing_request_signers TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.signature_submissions TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.signing_audit_events TO service_role;

REVOKE ALL ON FUNCTION public.append_signing_audit_event(INTEGER, UUID, UUID, UUID, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.create_employer_signing_request(INTEGER, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_employer_signing_otp(INTEGER, UUID, TEXT, TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.verify_employer_signing_otp(INTEGER, UUID, TEXT, TEXT, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.submit_employer_signature(INTEGER, UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.revoke_employer_signing_request(INTEGER, UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_employer_signing_request_finalization(INTEGER, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.complete_employer_signing_request(INTEGER, UUID, JSONB) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.append_signing_audit_event(INTEGER, UUID, UUID, UUID, TEXT, TEXT, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.create_employer_signing_request(INTEGER, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.set_employer_signing_otp(INTEGER, UUID, TEXT, TIMESTAMPTZ, TIMESTAMPTZ) TO service_role;
GRANT EXECUTE ON FUNCTION public.verify_employer_signing_otp(INTEGER, UUID, TEXT, TEXT, TIMESTAMPTZ) TO service_role;
GRANT EXECUTE ON FUNCTION public.submit_employer_signature(INTEGER, UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TEXT, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.revoke_employer_signing_request(INTEGER, UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.claim_employer_signing_request_finalization(INTEGER, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_employer_signing_request(INTEGER, UUID, JSONB) TO service_role;
