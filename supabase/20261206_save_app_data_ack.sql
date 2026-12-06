-- Same atomic normalized snapshot write as save_helped_app_data, but return only an acknowledgement.
-- This removes a second full app snapshot aggregation after every write.
create or replace function public.save_helped_app_data_fast(
  p_app_id text,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
begin
  delete from public.helped_mom_personnel where app_id = p_app_id;
  delete from public.helped_testimonials where app_id = p_app_id;
  delete from public.helped_maids where app_id = p_app_id;
  delete from public.helped_enquiries where app_id = p_app_id;
  delete from public.helped_clients where app_id = p_app_id;
  delete from public.helped_client_sessions where app_id = p_app_id;
  delete from public.helped_agency_admins where app_id = p_app_id;
  delete from public.helped_agency_admin_sessions where app_id = p_app_id;
  delete from public.helped_direct_sales where app_id = p_app_id;
  delete from public.helped_chat_messages where app_id = p_app_id;
  delete from public.helped_employers where app_id = p_app_id;
  delete from public.helped_employment_contracts where app_id = p_app_id;
  delete from public.helped_ats_applications where app_id = p_app_id;
  delete from public.helped_ats_profiles where app_id = p_app_id;
  delete from public.helped_ats_scores where app_id = p_app_id;
  delete from public.helped_ats_history where app_id = p_app_id;
  delete from public.helped_ats_documents where app_id = p_app_id;
  delete from public.helped_ats_notifications where app_id = p_app_id;
  delete from public.helped_ats_presets where app_id = p_app_id;

  delete from public.helped_company_profiles where app_id = p_app_id;
  insert into public.helped_company_profiles (
    app_id,
    company_id,
    updated_at,
    payload,
    created_at
  )
  select
    p_app_id,
    coalesce(nullif(p_payload#>>'{companyProfile,id}', '')::integer, 1),
    coalesce(nullif(p_payload#>>'{companyProfile,updated_at}', '')::timestamptz, v_now),
    coalesce(p_payload->'companyProfile', '{}'::jsonb),
    coalesce(nullif(p_payload#>>'{companyProfile,created_at}', '')::timestamptz, v_now);

  insert into public.helped_mom_personnel (app_id, record_id, company_id, created_at, payload)
  select
    p_app_id,
    coalesce(nullif(item->>'id', '')::integer, row_number() over ()),
    nullif(item->>'company_id', '')::integer,
    nullif(item->>'created_at', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload->'momPersonnel', '[]'::jsonb)) item;

  insert into public.helped_testimonials (app_id, record_id, company_id, created_at, payload)
  select
    p_app_id,
    coalesce(nullif(item->>'id', '')::integer, row_number() over ()),
    nullif(item->>'company_id', '')::integer,
    nullif(item->>'created_at', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload->'testimonials', '[]'::jsonb)) item;

  insert into public.helped_maids (
    app_id, record_id, agency_id, reference_code, full_name, status, nationality,
    maid_type, is_public, has_photo, created_at, updated_at, payload
  )
  select
    p_app_id,
    coalesce(nullif(item->>'id', '')::integer, row_number() over ()),
    nullif(item->>'agencyId', '')::integer,
    item->>'referenceCode',
    item->>'fullName',
    item->>'status',
    item->>'nationality',
    item->>'type',
    coalesce((item->>'isPublic')::boolean, false),
    coalesce((item->>'hasPhoto')::boolean, false),
    nullif(item->>'createdAt', '')::timestamptz,
    nullif(item->>'updatedAt', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload->'maids', '[]'::jsonb)) item;

  insert into public.helped_enquiries (app_id, record_id, username, email, phone, created_at, payload)
  select
    p_app_id,
    coalesce(nullif(item->>'id', '')::integer, row_number() over ()),
    item->>'username',
    item->>'email',
    item->>'phone',
    nullif(item->>'createdAt', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload->'enquiries', '[]'::jsonb)) item;

  insert into public.helped_clients (
    app_id, record_id, supabase_user_id, email, name, company, phone, created_at, payload
  )
  select
    p_app_id,
    coalesce(nullif(item->>'id', '')::integer, row_number() over ()),
    item->>'supabaseUserId',
    item->>'email',
    item->>'name',
    item->>'company',
    item->>'phone',
    nullif(item->>'createdAt', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload->'clients', '[]'::jsonb)) item;

  insert into public.helped_client_sessions (app_id, token, client_id, created_at, payload)
  select
    p_app_id,
    item->>'token',
    coalesce(nullif(item->>'clientId', '')::integer, 0),
    nullif(item->>'createdAt', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload->'clientSessions', '[]'::jsonb)) item
  where coalesce(item->>'token', '') <> '';

  insert into public.helped_agency_admins (
    app_id, record_id, agency_id, username, email, supabase_user_id, agency_name, created_at, payload
  )
  select
    p_app_id,
    coalesce(nullif(item->>'id', '')::integer, row_number() over ()),
    nullif(item->>'agencyId', '')::integer,
    item->>'username',
    item->>'email',
    item->>'supabaseUserId',
    item->>'agencyName',
    nullif(item->>'createdAt', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload->'agencyAdmins', '[]'::jsonb)) item;

  insert into public.helped_agency_admin_sessions (app_id, token, admin_id, created_at, payload)
  select
    p_app_id,
    item->>'token',
    coalesce(nullif(item->>'adminId', '')::integer, 0),
    nullif(item->>'createdAt', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload->'agencyAdminSessions', '[]'::jsonb)) item
  where coalesce(item->>'token', '') <> '';

  insert into public.helped_direct_sales (app_id, record_id, client_id, maid_reference_code, status, created_at, payload)
  select
    p_app_id,
    coalesce(nullif(item->>'id', '')::integer, row_number() over ()),
    nullif(item->>'clientId', '')::integer,
    item->>'maidReferenceCode',
    item->>'status',
    nullif(item->>'createdAt', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload->'directSales', '[]'::jsonb)) item;

  insert into public.helped_chat_messages (
    app_id, record_id, client_id, agency_id, conversation_type, sender_role, created_at, payload
  )
  select
    p_app_id,
    coalesce(nullif(item->>'id', '')::integer, row_number() over ()),
    nullif(item->>'clientId', '')::integer,
    nullif(item->>'agencyId', '')::integer,
    item->>'conversationType',
    item->>'senderRole',
    nullif(item->>'createdAt', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload->'chatMessages', '[]'::jsonb)) item;

  insert into public.helped_employers (app_id, record_id, ref_code, created_at, updated_at, payload)
  select
    p_app_id,
    coalesce(nullif(item->>'id', '')::integer, row_number() over ()),
    item->>'refCode',
    nullif(item->>'createdAt', '')::timestamptz,
    nullif(item->>'updatedAt', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload->'employers', '[]'::jsonb)) item;

  insert into public.helped_employment_contracts (
    app_id, record_id, ref_code, employer_ref_code, maid_reference_code, created_at, updated_at, payload
  )
  select
    p_app_id,
    coalesce(nullif(item->>'id', '')::integer, row_number() over ()),
    item->>'refCode',
    item->>'employerRefCode',
    item->>'maidReferenceCode',
    nullif(item->>'createdAt', '')::timestamptz,
    nullif(item->>'updatedAt', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload->'employmentContracts', '[]'::jsonb)) item;

  insert into public.helped_ats_applications (
    app_id, record_id, agency_id, profile_id, application_code, status, source, applied_at, updated_at, payload
  )
  select
    p_app_id,
    coalesce(item->>'id', gen_random_uuid()::text),
    nullif(item->>'agencyId', '')::integer,
    item->>'profileId',
    item->>'applicationCode',
    item->>'status',
    item->>'source',
    nullif(item->>'appliedAt', '')::timestamptz,
    nullif(item->>'updatedAt', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload#>'{ats,applications}', '[]'::jsonb)) item;

  insert into public.helped_ats_profiles (
    app_id, record_id, application_id, full_name, email, contact_number, nationality,
    years_of_experience, expected_salary, created_at, updated_at, payload
  )
  select
    p_app_id,
    coalesce(item->>'id', gen_random_uuid()::text),
    coalesce(item->>'applicationId', ''),
    item->>'fullName',
    item->>'email',
    item->>'contactNumber',
    item->>'nationality',
    nullif(item->>'yearsOfExperience', '')::numeric,
    nullif(item->>'expectedSalary', '')::numeric,
    nullif(item->>'createdAt', '')::timestamptz,
    nullif(item->>'updatedAt', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload#>'{ats,profiles}', '[]'::jsonb)) item;

  insert into public.helped_ats_scores (app_id, application_id, score, category, payload)
  select
    p_app_id,
    score_entry.key,
    nullif(score_entry.value->>'score', '')::numeric,
    score_entry.value->>'category',
    score_entry.value
  from jsonb_each(coalesce(p_payload#>'{ats,scores}', '{}'::jsonb)) score_entry;

  insert into public.helped_ats_history (app_id, record_id, application_id, to_stage, created_at, payload)
  select
    p_app_id,
    coalesce(history_item->>'id', gen_random_uuid()::text),
    history_entry.key,
    history_item->>'toStage',
    nullif(history_item->>'createdAt', '')::timestamptz,
    history_item
  from jsonb_each(coalesce(p_payload#>'{ats,history}', '{}'::jsonb)) history_entry
  cross join lateral jsonb_array_elements(coalesce(history_entry.value, '[]'::jsonb)) history_item;

  insert into public.helped_ats_documents (
    app_id, record_id, application_id, document_type, file_name, uploaded_at, file_size, payload
  )
  select
    p_app_id,
    coalesce(document_item->>'id', gen_random_uuid()::text),
    document_entry.key,
    document_item->>'type',
    document_item->>'name',
    nullif(document_item->>'uploadedAt', '')::timestamptz,
    nullif(document_item->>'size', '')::bigint,
    document_item
  from jsonb_each(coalesce(p_payload#>'{ats,documents}', '{}'::jsonb)) document_entry
  cross join lateral jsonb_array_elements(coalesce(document_entry.value, '[]'::jsonb)) document_item;

  insert into public.helped_ats_notifications (
    app_id, record_id, application_id, event, channel, created_at, payload
  )
  select
    p_app_id,
    coalesce(notification_item->>'id', gen_random_uuid()::text),
    notification_entry.key,
    notification_item->>'event',
    notification_item->>'channel',
    nullif(notification_item->>'createdAt', '')::timestamptz,
    notification_item
  from jsonb_each(coalesce(p_payload#>'{ats,notifications}', '{}'::jsonb)) notification_entry
  cross join lateral jsonb_array_elements(coalesce(notification_entry.value, '[]'::jsonb)) notification_item;

  insert into public.helped_ats_presets (app_id, record_id, agency_id, preset_name, created_at, payload)
  select
    p_app_id,
    coalesce(item->>'id', gen_random_uuid()::text),
    nullif(item->>'agencyId', '')::integer,
    item->>'name',
    nullif(item->>'createdAt', '')::timestamptz,
    item
  from jsonb_array_elements(coalesce(p_payload#>'{ats,presets}', '[]'::jsonb)) item;

  insert into public.helped_counters (app_id, payload)
  values (p_app_id, coalesce(p_payload->'counters', '{}'::jsonb))
  on conflict (app_id) do update
  set payload = excluded.payload,
      updated_at = v_now;

  insert into public.helped_storage_meta (app_id, last_saved_at, source, notes)
  values (p_app_id, v_now, 'normalized', jsonb_build_object('savedBy', 'save_helped_app_data'))
  on conflict (app_id) do update
  set last_saved_at = excluded.last_saved_at,
      source = excluded.source,
      notes = excluded.notes;

  -- The caller only needs confirmation; avoid rebuilding and returning the entire app snapshot.
  return jsonb_build_object('saved', true);
end;
$$;


REVOKE ALL ON FUNCTION public.save_helped_app_data_fast(TEXT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_helped_app_data_fast(TEXT, JSONB) TO service_role;


