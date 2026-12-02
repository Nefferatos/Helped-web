-- Return accurate contract summary-card totals without loading the full
-- app_data JSON or transferring contract payloads to the application.
-- Read-only: this function does not modify contract or maid records.

create or replace function public.get_helped_contract_list_summary(
  p_app_id text,
  p_agency_id integer
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total', count(*),
    'employers', count(*) filter (
      where nullif(btrim(payload#>>'{employer,name}'), '') is not null
    ),
    'spouses', count(*) filter (
      where nullif(btrim(payload#>>'{spouse,name}'), '') is not null
    ),
    'maids', count(*) filter (
      where nullif(btrim(payload#>>'{maid,name}'), '') is not null
    )
  )
  from public.helped_query_employers
  where app_id = p_app_id
    and coalesce(agency_id, 1) = p_agency_id;
$$;

grant execute on function public.get_helped_contract_list_summary(text, integer)
  to service_role;
