-- Reduce the sort work performed by load_helped_app_data when it rebuilds
-- ordered JSON arrays from the normalized tables. Keep ordering semantics
-- unchanged while giving PostgreSQL ordered app-scoped index paths.

CREATE INDEX IF NOT EXISTS helped_maids_snapshot_order_idx
  ON public.helped_maids (app_id, updated_at DESC NULLS LAST, record_id DESC);

CREATE INDEX IF NOT EXISTS helped_enquiries_snapshot_order_idx
  ON public.helped_enquiries (app_id, created_at DESC NULLS LAST, record_id DESC);

CREATE INDEX IF NOT EXISTS helped_client_sessions_snapshot_order_idx
  ON public.helped_client_sessions (app_id, created_at DESC NULLS LAST, token);

CREATE INDEX IF NOT EXISTS helped_agency_admin_sessions_snapshot_order_idx
  ON public.helped_agency_admin_sessions (app_id, created_at DESC NULLS LAST, token);

CREATE INDEX IF NOT EXISTS helped_direct_sales_snapshot_order_idx
  ON public.helped_direct_sales (app_id, created_at DESC NULLS LAST, record_id DESC);

CREATE INDEX IF NOT EXISTS helped_chat_messages_snapshot_order_idx
  ON public.helped_chat_messages (app_id, created_at ASC NULLS LAST, record_id ASC);

CREATE INDEX IF NOT EXISTS helped_employers_snapshot_order_idx
  ON public.helped_employers (app_id, updated_at DESC NULLS LAST, record_id DESC);

CREATE INDEX IF NOT EXISTS helped_employment_contracts_snapshot_order_idx
  ON public.helped_employment_contracts (app_id, updated_at DESC NULLS LAST, record_id DESC);

CREATE INDEX IF NOT EXISTS helped_ats_applications_snapshot_order_idx
  ON public.helped_ats_applications (app_id, applied_at DESC NULLS LAST, record_id DESC);

CREATE INDEX IF NOT EXISTS helped_ats_profiles_snapshot_order_idx
  ON public.helped_ats_profiles (app_id, updated_at DESC NULLS LAST, record_id DESC);

CREATE INDEX IF NOT EXISTS helped_ats_history_snapshot_order_idx
  ON public.helped_ats_history (app_id, application_id, created_at DESC NULLS LAST, record_id DESC);

CREATE INDEX IF NOT EXISTS helped_ats_documents_snapshot_order_idx
  ON public.helped_ats_documents (app_id, application_id, uploaded_at DESC NULLS LAST, record_id DESC);

CREATE INDEX IF NOT EXISTS helped_ats_notifications_snapshot_order_idx
  ON public.helped_ats_notifications (app_id, application_id, created_at DESC NULLS LAST, record_id DESC);

CREATE INDEX IF NOT EXISTS helped_ats_presets_snapshot_order_idx
  ON public.helped_ats_presets (app_id, created_at DESC NULLS LAST, record_id DESC);
