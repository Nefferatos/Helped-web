-- Return the dashboard's three app_data-backed totals from the small read
-- tables maintained by the app_data sync trigger. Read-only; no records change.

begin;

create or replace function public.get_helped_operations_dashboard_counts(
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
    'totalApplicants', (
      select count(*)
      from public.helped_query_ats_applications a
      where a.app_id = p_app_id
        and a.agency_id = p_agency_id
        and a.source is distinct from 'synced_from_maid'
    ),
    'totalEmployers', (
      select count(*)
      from public.helped_query_employers e
      where e.app_id = p_app_id
        and coalesce(e.agency_id, 1) = p_agency_id
    ),
    'newInquiries', (
      select count(*)
      from public.helped_query_enquiries e
      where e.app_id = p_app_id
        and coalesce(
          case
            when coalesce(e.payload->>'agencyId', '') ~ '^[0-9]+$' then (e.payload->>'agencyId')::integer
            else null
          end,
          1
        ) = p_agency_id
        and (coalesce(e.payload->>'status', '') = '' or e.payload->>'status' = 'new')
    )
  )
  from (select 1) as seed;
$$;

grant execute on function public.get_helped_operations_dashboard_counts(text, integer) to service_role;

-- Keep the six-month chart's response small too. This avoids downloading the
-- full app_data document when the chart first enters view or staff refresh it.
create or replace function public.get_helped_dashboard_activity(
  p_app_id text,
  p_agency_id integer,
  p_since timestamptz
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'maids', coalesce((
      select jsonb_agg(jsonb_build_object('createdAt', m.created_at, 'isPublic', m.is_public))
      from public.helped_query_maids m
      where m.app_id = p_app_id
        and coalesce(m.agency_id, 1) = p_agency_id
        and m.created_at >= p_since
    ), '[]'::jsonb),
    'applicants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'appliedAt', a.applied_at,
        'createdAt', a.payload->>'createdAt'
      ))
      from public.helped_query_ats_applications a
      where a.app_id = p_app_id
        and a.agency_id = p_agency_id
        and a.source is distinct from 'synced_from_maid'
        and coalesce(a.applied_at, public.helped_try_timestamptz(a.payload->>'createdAt')) >= p_since
    ), '[]'::jsonb),
    'enquiries', coalesce((
      select jsonb_agg(jsonb_build_object('createdAt', e.created_at))
      from public.helped_query_enquiries e
      where e.app_id = p_app_id
        and coalesce(
          case
            when coalesce(e.payload->>'agencyId', '') ~ '^[0-9]+$' then (e.payload->>'agencyId')::integer
            else null
          end,
          1
        ) = p_agency_id
        and e.created_at >= p_since
    ), '[]'::jsonb),
    'contracts', coalesce((
      select jsonb_agg(jsonb_build_object('createdAt', e.created_at))
      from public.helped_query_employers e
      where e.app_id = p_app_id
        and coalesce(e.agency_id, 1) = p_agency_id
        and e.created_at >= p_since
    ), '[]'::jsonb)
  )
  from (select 1) as seed;
$$;

grant execute on function public.get_helped_dashboard_activity(text, integer, timestamptz) to service_role;

-- Compact profile ledger counts straight from the current app_data source.
-- Reading the canonical blob here preserves fresh hide/delete counts without
-- returning maid photos, videos, or other large fields to the Worker/browser.
create or replace function public.get_helped_company_profile_summary(p_app_id text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with source as (
    select coalesce(ad.data, '{}'::jsonb) as data
    from public.app_data ad
    where ad.id = p_app_id
  ),
  maids as (
    select item.value
    from source
    cross join lateral jsonb_array_elements(coalesce(source.data->'maids', '[]'::jsonb)) as item(value)
  ),
  enquiries as (
    select item.value
    from source
    cross join lateral jsonb_array_elements(coalesce(source.data->'enquiries', '[]'::jsonb)) as item(value)
  ),
  chats as (
    select item.value
    from source
    cross join lateral jsonb_array_elements(coalesce(source.data->'chatMessages', '[]'::jsonb)) as item(value)
  ),
  requests as (
    select item.value
    from source
    cross join lateral jsonb_array_elements(coalesce(source.data->'directSales', '[]'::jsonb)) as item(value)
  )
  select jsonb_build_object(
    'publicMaids', (select count(*) from maids where coalesce((value->>'isPublic')::boolean, false)),
    'hiddenMaids', (select count(*) from maids where not coalesce((value->>'isPublic')::boolean, false)),
    'totalMaids', (select count(*) from maids),
    'maidsWithPhotos', (
      select count(*) from maids
      where coalesce((value->>'hasPhoto')::boolean, false)
        or coalesce(value->>'photoDataUrl', '') <> ''
        or case when jsonb_typeof(value->'photoDataUrls') = 'array'
          then jsonb_array_length(value->'photoDataUrls') > 0 else false end
    ),
    'enquiries', (select count(*) from enquiries where value->>'viewedAt' is null),
    'unreadEnquiries', (select count(*) from enquiries where value->>'viewedAt' is null),
    'totalEnquiries', (select count(*) from enquiries),
    'requests', (select count(*) from requests),
    'pendingRequests', (select count(*) from requests where value->>'status' = 'pending'),
    'unreadAgencyChats', (
      select count(*) from chats
      where value->>'senderRole' = 'client'
        and coalesce((value->>'readByAgency')::boolean, false) = false
    ),
    'momPersonnel', case
      when jsonb_typeof((select data->'momPersonnel' from source)) = 'array'
        then jsonb_array_length((select data->'momPersonnel' from source)) else 0 end,
    'testimonials', case
      when jsonb_typeof((select data->'testimonials' from source)) = 'array'
        then jsonb_array_length((select data->'testimonials' from source)) else 0 end,
    'galleryImages', case
      when jsonb_typeof((select data#>'{companyProfile,gallery_image_data_urls}' from source)) = 'array'
        then jsonb_array_length((select data#>'{companyProfile,gallery_image_data_urls}' from source)) else 0 end
  )
  from source;
$$;

grant execute on function public.get_helped_company_profile_summary(text) to service_role;

commit;
