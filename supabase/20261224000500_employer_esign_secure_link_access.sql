-- Allow the private, high-entropy e-sign link to authorize document review and
-- submission without an email OTP. The normal consent and immutable signing
-- evidence checks still run when the signature is submitted.
CREATE OR REPLACE FUNCTION public.grant_employer_signing_link_access(
  p_agency_id INTEGER,
  p_signer_id UUID,
  p_token_hash TEXT,
  p_grant_hash TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_now TIMESTAMPTZ := clock_timestamp();
  v_request_id UUID;
  v_document_id UUID;
BEGIN
  IF p_agency_id IS NULL OR p_agency_id <= 0 OR p_signer_id IS NULL
     OR coalesce(p_token_hash, '') !~ '^[0-9a-f]{64}$'
     OR coalesce(p_grant_hash, '') !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Invalid signing link access grant' USING ERRCODE = '22023';
  END IF;

  UPDATE public.signing_request_signers s
  SET grant_hash = lower(p_grant_hash),
      grant_expires_at = LEAST(s.token_expires_at, v_now + INTERVAL '10 minutes'),
      otp_hash = NULL,
      otp_expires_at = NULL,
      otp_attempts = 0
  FROM public.signing_requests r, public.signing_request_documents d
  WHERE s.id = p_signer_id
    AND s.agency_id = p_agency_id
    AND s.token_hash = lower(p_token_hash)
    AND s.token_expires_at > v_now
    AND s.token_revoked_at IS NULL
    AND s.status IN ('PENDING', 'SENT', 'VIEWED')
    AND r.id = s.request_id
    AND r.agency_id = s.agency_id
    AND r.status IN ('SENT', 'PARTIAL')
    AND r.legal_review_status = 'APPROVED'
    AND r.expires_at > v_now
    AND d.id = s.document_id
    AND d.agency_id = s.agency_id
  RETURNING s.request_id, s.document_id INTO v_request_id, v_document_id;

  IF v_request_id IS NULL THEN
    RAISE EXCEPTION 'SIGNING_LINK_NOT_ACTIVE' USING ERRCODE = 'P0001';
  END IF;

  PERFORM public.append_signing_audit_event(
    p_agency_id, v_request_id, v_document_id, p_signer_id,
    'SECURE_LINK_ACCESS_GRANTED', 'signer_link', p_token_hash,
    jsonb_build_object('authentication', 'bearer signing link', 'otpRequired', FALSE)
  );
  RETURN 'granted';
END;
$$;

REVOKE ALL ON FUNCTION public.grant_employer_signing_link_access(INTEGER, UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_employer_signing_link_access(INTEGER, UUID, TEXT, TEXT) TO service_role;
