-- Agency-scoped editable Work Permit application drafts and immutable snapshots.
-- Run only after review through the existing Supabase SQL Editor.
CREATE TABLE IF NOT EXISTS public.work_permit_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id INTEGER NOT NULL,
  application_reference TEXT NOT NULL DEFAULT '',
  employer_id TEXT,
  maid_id TEXT,
  placement_id UUID,
  source_pdf_storage_ref TEXT,
  generated_pdf_storage_ref TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'READY_FOR_REVIEW', 'READY_FOR_SUBMISSION', 'SUBMITTED_TO_MOM')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  application_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (id, agency_id)
);

CREATE INDEX IF NOT EXISTS work_permit_applications_agency_updated_idx
  ON public.work_permit_applications (agency_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS work_permit_applications_placement_idx
  ON public.work_permit_applications (agency_id, placement_id) WHERE placement_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.work_permit_application_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id UUID NOT NULL,
  agency_id INTEGER NOT NULL,
  version INTEGER NOT NULL CHECK (version > 0),
  application_data JSONB NOT NULL,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (application_id, version),
  FOREIGN KEY (application_id, agency_id)
    REFERENCES public.work_permit_applications(id, agency_id) ON DELETE RESTRICT
);

CREATE OR REPLACE FUNCTION public.snapshot_work_permit_application_version()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO public.work_permit_application_versions (application_id, agency_id, version, application_data, created_by)
  VALUES (NEW.id, NEW.agency_id, NEW.version, NEW.application_data, NEW.updated_by);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS work_permit_application_version_snapshot ON public.work_permit_applications;
CREATE TRIGGER work_permit_application_version_snapshot
  AFTER INSERT OR UPDATE OF version, application_data ON public.work_permit_applications
  FOR EACH ROW EXECUTE FUNCTION public.snapshot_work_permit_application_version();

ALTER TABLE public.work_permit_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_permit_application_versions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS work_permit_applications_service_role_only ON public.work_permit_applications;
CREATE POLICY work_permit_applications_service_role_only ON public.work_permit_applications
  FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS work_permit_application_versions_service_role_only ON public.work_permit_application_versions;
CREATE POLICY work_permit_application_versions_service_role_only ON public.work_permit_application_versions
  FOR ALL TO service_role USING (true) WITH CHECK (true);
REVOKE ALL ON public.work_permit_applications, public.work_permit_application_versions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.work_permit_applications TO service_role;
GRANT SELECT, INSERT ON public.work_permit_application_versions TO service_role;

COMMENT ON TABLE public.work_permit_applications IS
  'Agency-scoped Work Permit application drafts. PDF generation does not indicate MOM submission.';
