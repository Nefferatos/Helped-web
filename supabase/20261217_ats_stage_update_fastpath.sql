-- Update one ATS application's stage and history atomically without rewriting
-- the entire normalized app snapshot.
create or replace function public.update_helped_ats_application_stage(
  p_app_id text,
  p_agency_id integer,
  p_application_id text,
  p_stage text,
  p_history_id text,
  p_actor text,
  p_reason text,
  p_updated_at timestamptz
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_previous_stage text;
begin
  if p_stage not in (
    'New Applicant', 'Documents Submitted', 'Resume Parsed',
    'Screening Interview', 'Background Check', 'Approved',
    'Ready to Configure Public Profile', 'Ready For Client Matching',
    'Placed', 'Rejected'
  ) then
    raise exception 'Invalid ATS stage';
  end if;

  select status
    into v_previous_stage
    from public.helped_ats_applications
   where app_id = p_app_id
     and agency_id = p_agency_id
     and record_id = p_application_id
   for update;

  if not found then
    return jsonb_build_object('updated', false);
  end if;

  update public.helped_ats_applications
     set status = p_stage,
         updated_at = p_updated_at,
         payload = jsonb_set(
           jsonb_set(payload, '{status}', to_jsonb(p_stage), true),
           '{updatedAt}', to_jsonb(p_updated_at), true
         )
   where app_id = p_app_id
     and agency_id = p_agency_id
     and record_id = p_application_id;

  insert into public.helped_ats_history (
    app_id, record_id, application_id, to_stage, created_at, payload
  ) values (
    p_app_id,
    p_history_id,
    p_application_id,
    p_stage,
    p_updated_at,
    jsonb_build_object(
      'id', p_history_id,
      'fromStage', v_previous_stage,
      'toStage', p_stage,
      'actor', coalesce(nullif(p_actor, ''), 'Agency Staff'),
      'reason', coalesce(nullif(p_reason, ''), 'Stage changed'),
      'createdAt', p_updated_at
    )
  );

  return jsonb_build_object('updated', true);
end;
$$;

revoke all on function public.update_helped_ats_application_stage(text, integer, text, text, text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.update_helped_ats_application_stage(text, integer, text, text, text, text, text, timestamptz) to service_role;
