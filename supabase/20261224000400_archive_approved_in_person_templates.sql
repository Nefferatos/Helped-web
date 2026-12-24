-- Allow staff to remove an approved mapping from future template choices while
-- preserving the immutable mapping row for existing signing requests/sessions.
CREATE OR REPLACE FUNCTION public.prevent_in_person_signature_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME IN ('in_person_signature_records', 'in_person_signing_audit_events') THEN
    RAISE EXCEPTION 'In-person signing evidence is append-only';
  END IF;
  IF TG_TABLE_NAME = 'in_person_signing_templates' AND OLD.status = 'APPROVED' THEN
    IF TG_OP = 'UPDATE'
      AND NEW.status = 'SUPERSEDED'
      AND NEW.approved_by IS NULL
      AND NEW.approved_at IS NULL
      AND (to_jsonb(NEW) - ARRAY['status', 'approved_by', 'approved_at']) =
          (to_jsonb(OLD) - ARRAY['status', 'approved_by', 'approved_at']) THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Approved template versions are immutable except for archival';
  END IF;
  IF TG_TABLE_NAME = 'in_person_signing_sessions' AND OLD.status = 'COMPLETED' THEN
    RAISE EXCEPTION 'Completed in-person signing sessions are immutable';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;
