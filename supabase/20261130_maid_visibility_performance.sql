-- Speeds up public/hidden maid list reads and the visibility toggle on the
-- legacy app_data storage path used while SUPABASE_USE_NORMALIZED is false.
-- Apply this migration to the Supabase project configured for the Worker.

begin;

-- Keep the existing app_maids view untouched: deployments may have different
-- column orders. This dedicated view gives list requests a small projection.
create or replace view public.app_maids_public as
select
  src.app_id,
  row_number() over () as view_row_id,
  src.reference_code,
  src.full_name,
  src.agency_id,
  src.status,
  src.type,
  src.nationality,
  src.is_public,
  src.has_photo,
  src.created_at,
  src.updated_at,
  jsonb_set(
    src.raw - array[
      'photoDataUrl',
      'photoDataUrls',
      'photoThumbnailDataUrls',
      'photoPortraitDataUrls',
      'videoDataUrl'
    ],
    '{hasVideo}',
    to_jsonb(coalesce(src.raw->>'videoDataUrl', '') <> ''),
    true
  ) as public_record
from (
  select
    ad.id as app_id,
    jsonb_extract_path_text(maid.value, 'referenceCode') as reference_code,
    jsonb_extract_path_text(maid.value, 'fullName') as full_name,
    nullif(jsonb_extract_path_text(maid.value, 'agencyId'), '')::integer as agency_id,
    jsonb_extract_path_text(maid.value, 'status') as status,
    jsonb_extract_path_text(maid.value, 'type') as type,
    jsonb_extract_path_text(maid.value, 'nationality') as nationality,
    coalesce((maid.value->>'isPublic')::boolean, false) as is_public,
    coalesce((maid.value->>'hasPhoto')::boolean, false) as has_photo,
    nullif(jsonb_extract_path_text(maid.value, 'createdAt'), '')::timestamptz as created_at,
    nullif(jsonb_extract_path_text(maid.value, 'updatedAt'), '')::timestamptz as updated_at,
    maid.value as raw
  from public.app_data ad
  cross join lateral jsonb_array_elements(coalesce(ad.data->'maids', '[]'::jsonb)) as maid(value)
) as src;

create or replace function public.update_app_maid_visibility(
  p_app_id text,
  p_reference_code text,
  p_is_public boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_data jsonb;
  v_existing_maid jsonb;
  v_updated_maid jsonb;
  v_next_maids jsonb;
  v_updated_at text := clock_timestamp()::text;
begin
  select data into v_data
  from public.app_data
  where id = p_app_id
  for update;

  if v_data is null then
    return null;
  end if;

  select item.value into v_existing_maid
  from jsonb_array_elements(coalesce(v_data->'maids', '[]'::jsonb)) as item(value)
  where item.value->>'referenceCode' = p_reference_code
  limit 1;

  if v_existing_maid is null then
    return null;
  end if;

  v_updated_maid := jsonb_set(
    jsonb_set(v_existing_maid, '{isPublic}', to_jsonb(p_is_public), true),
    '{updatedAt}', to_jsonb(v_updated_at), true
  );

  -- Aggregate once instead of repeatedly concatenating arrays in a loop.
  select jsonb_agg(
    case
      when item.value->>'referenceCode' = p_reference_code then v_updated_maid
      else item.value
    end
    order by item.ordinality
  )
  into v_next_maids
  from jsonb_array_elements(coalesce(v_data->'maids', '[]'::jsonb)) with ordinality as item(value, ordinality);

  update public.app_data
  set data = jsonb_set(v_data, '{maids}', coalesce(v_next_maids, '[]'::jsonb), true),
      updated_at = clock_timestamp()
  where id = p_app_id;

  return v_updated_maid;
end;
$$;

grant execute on function public.update_app_maid_visibility(text, text, boolean) to service_role;

-- Remove a maid with one database-side JSON update instead of transferring and
-- rewriting the full app_data document through the Worker.
-- Use a new function name so any existing delete_app_maid RPC is left untouched.
create or replace function public.delete_app_maid_fast(
  p_app_id text,
  p_reference_code text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_data jsonb;
  v_existing_maid jsonb;
  v_next_maids jsonb;
begin
  select data into v_data
  from public.app_data
  where id = p_app_id
  for update;

  if v_data is null then
    return jsonb_build_object('deleted', false);
  end if;

  select item.value into v_existing_maid
  from jsonb_array_elements(coalesce(v_data->'maids', '[]'::jsonb)) as item(value)
  where item.value->>'referenceCode' = p_reference_code
  limit 1;

  if v_existing_maid is null then
    return jsonb_build_object('deleted', false);
  end if;

  select coalesce(
    jsonb_agg(item.value order by item.ordinality),
    '[]'::jsonb
  )
  into v_next_maids
  from jsonb_array_elements(coalesce(v_data->'maids', '[]'::jsonb))
    with ordinality as item(value, ordinality)
  where item.value->>'referenceCode' <> p_reference_code;

  update public.app_data
  set data = jsonb_set(v_data, '{maids}', v_next_maids, true),
      updated_at = clock_timestamp()
  where id = p_app_id;

  return jsonb_build_object('deleted', true);
end;
$$;

grant execute on function public.delete_app_maid_fast(text, text) to service_role;

commit;
