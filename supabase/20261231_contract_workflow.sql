-- Apply after 20261224_in_person_esignature and reusable templates.
-- Resolve duplicate active sessions manually before creating the unique index.
BEGIN;
ALTER TABLE public.in_person_signing_templates ADD COLUMN IF NOT EXISTS reusable boolean NOT NULL DEFAULT false;
ALTER TABLE public.in_person_signing_sessions ADD COLUMN IF NOT EXISTS finalized_by text;
ALTER TABLE public.in_person_signing_sessions ADD COLUMN IF NOT EXISTS case_sha256 text;
ALTER TABLE public.in_person_contract_document_instances ADD COLUMN IF NOT EXISTS case_sha256 text;
CREATE UNIQUE INDEX IF NOT EXISTS in_person_active_document ON public.in_person_signing_sessions
(agency_id,contract_ref_code,source_storage_ref) WHERE status IN ('IN_PROGRESS','FINALIZING','AWAITING_FINALIZATION');
CREATE OR REPLACE FUNCTION public.audit_contract_signing_transition() RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
BEGIN
 IF TG_TABLE_NAME='in_person_signature_records' THEN
   INSERT INTO public.in_person_signing_audit_events(agency_id,session_id,event_type,actor_id,payload)
   VALUES(NEW.agency_id,NEW.session_id,'SIGNER_COMPLETED',NEW.verifying_staff_id,
     jsonb_build_object('signerRole',NEW.signer_role,'sourceSha256',NEW.source_sha256,'signatureMethod',NEW.signature_method,'identityCheckMethod',NEW.identity_check_method));
 ELSIF TG_OP='INSERT' THEN
   INSERT INTO public.in_person_signing_audit_events(agency_id,session_id,event_type,actor_id,payload)
   VALUES(NEW.agency_id,NEW.id,'SIGNING_SESSION_CREATED',NEW.created_by,
     jsonb_build_object('templateId',NEW.template_id,'templateVersion',NEW.source_version,'sourceSha256',NEW.source_sha256,'contentReviewConfirmed',NEW.content_review_confirmed));
 ELSIF NEW.status='COMPLETED' AND OLD.status <> 'COMPLETED' THEN
   IF NEW.final_storage_ref IS NULL OR NEW.final_sha256 IS NULL OR NEW.finalized_by IS NULL THEN
     RAISE EXCEPTION 'Incomplete final document';
   END IF;
   INSERT INTO public.in_person_signing_audit_events(agency_id,session_id,event_type,actor_id,payload)
   VALUES(NEW.agency_id,NEW.id,'SESSION_COMPLETED',NEW.finalized_by,
     jsonb_build_object('sourceSha256',NEW.source_sha256,'finalSha256',NEW.final_sha256));
 END IF;
 RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS audit_contract_session ON public.in_person_signing_sessions;
CREATE TRIGGER audit_contract_session AFTER INSERT OR UPDATE OF status ON public.in_person_signing_sessions
 FOR EACH ROW EXECUTE FUNCTION public.audit_contract_signing_transition();
DROP TRIGGER IF EXISTS audit_contract_signature ON public.in_person_signature_records;
CREATE TRIGGER audit_contract_signature AFTER INSERT ON public.in_person_signature_records
 FOR EACH ROW EXECUTE FUNCTION public.audit_contract_signing_transition();
COMMIT;
