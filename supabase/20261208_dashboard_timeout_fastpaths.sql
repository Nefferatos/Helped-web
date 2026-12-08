-- Remove dashboard statement-timeout hotspots found in pg_stat_statements:
-- * client authentication filters by (app_id, supabase_user_id), but the
--   original index put email between those columns;
-- * dashboard summaries used to unpack the complete app_data JSON document.

create index if not exists helped_clients_supabase_user_idx
  on public.helped_clients (app_id, supabase_user_id)
  where supabase_user_id is not null;

create or replace function public.get_helped_company_profile_summary(p_app_id text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_data jsonb;
  v_public_maids integer := 0;
  v_hidden_maids integer := 0;
  v_total_maids integer := 0;
  v_photo_maids integer := 0;
  v_maid_refs jsonb := '[]'::jsonb;
  v_unread_enquiries integer := 0;
  v_total_enquiries integer := 0;
  v_requests integer := 0;
  v_pending_requests integer := 0;
  v_unread_chats integer := 0;
  v_mom_personnel integer := 0;
  v_testimonials integer := 0;
  v_gallery_images integer := 0;
begin
  -- app_data is the live source of truth. Read and detoast it once, then count
  -- each array in one pass. The old SQL CTE rescanned the large JSON document
  -- for every dashboard counter and could approach the 5-second statement cap.
  select coalesce(data, '{}'::jsonb)
    into v_data
    from public.app_data
    where id = p_app_id;
  if not found then
    return null;
  end if;

  select
    count(*) filter (where coalesce((item->>'isPublic')::boolean, false)),
    count(*) filter (where not coalesce((item->>'isPublic')::boolean, false)),
    count(*),
    count(*) filter (
      where coalesce((item->>'hasPhoto')::boolean, false)
        or coalesce(item->>'photoDataUrl', '') <> ''
        or case
          when jsonb_typeof(item->'photoDataUrls') = 'array'
            then jsonb_array_length(item->'photoDataUrls') > 0
          else false
        end
    ),
    coalesce(jsonb_agg(item->>'referenceCode') filter (where item->>'referenceCode' is not null), '[]'::jsonb)
  into v_public_maids, v_hidden_maids, v_total_maids, v_photo_maids, v_maid_refs
  from jsonb_array_elements(coalesce(v_data->'maids', '[]'::jsonb)) as maid(item);

  select
    count(*) filter (where item->>'viewedAt' is null),
    count(*)
  into v_unread_enquiries, v_total_enquiries
  from jsonb_array_elements(coalesce(v_data->'enquiries', '[]'::jsonb)) as enquiry(item);

  select count(*) filter (
    where item->>'senderRole' = 'client'
      and coalesce((item->>'readByAgency')::boolean, false) = false
  )
  into v_unread_chats
  from jsonb_array_elements(coalesce(v_data->'chatMessages', '[]'::jsonb)) as chat(item);

  select count(*), count(*) filter (where item->>'status' = 'pending')
    into v_requests, v_pending_requests
    from jsonb_array_elements(coalesce(v_data->'directSales', '[]'::jsonb)) as request(item);

  v_mom_personnel := case when jsonb_typeof(v_data->'momPersonnel') = 'array'
    then jsonb_array_length(v_data->'momPersonnel') else 0 end;
  v_testimonials := case when jsonb_typeof(v_data->'testimonials') = 'array'
    then jsonb_array_length(v_data->'testimonials') else 0 end;
  v_gallery_images := case
    when jsonb_typeof(v_data#>'{companyProfile,gallery_image_data_urls}') = 'array'
      then jsonb_array_length(v_data#>'{companyProfile,gallery_image_data_urls}')
    else 0
  end;

  return jsonb_build_object(
    'publicMaids', v_public_maids,
    'hiddenMaids', v_hidden_maids,
    'totalMaids', v_total_maids,
    'maidsWithPhotos', v_photo_maids,
    'enquiries', v_unread_enquiries,
    'unreadEnquiries', v_unread_enquiries,
    'totalEnquiries', v_total_enquiries,
    'requests', v_requests,
    'pendingRequests', v_pending_requests,
    'unreadAgencyChats', v_unread_chats,
    'momPersonnel', v_mom_personnel,
    'testimonials', v_testimonials,
    'galleryImages', v_gallery_images,
    'maidReferenceCodes', v_maid_refs
  );
end;
$$;

grant execute on function public.get_helped_company_profile_summary(text)
  to service_role;
