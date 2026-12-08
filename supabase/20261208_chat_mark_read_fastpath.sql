-- Mark a whole chat conversation read with two set-based updates.
-- The previous Worker implementation issued one PostgREST PATCH per message
-- (twice, for the canonical and query tables), then the client path rewrote
-- the entire app_data blob. This RPC updates the normalized rows atomically.

create index if not exists helped_chat_messages_read_lookup_idx
  on public.helped_chat_messages (app_id, client_id, conversation_type, agency_id, sender_role);
create index if not exists helped_query_chat_messages_read_lookup_idx
  on public.helped_query_chat_messages (app_id, client_id, conversation_type, agency_id, sender_role);

create or replace function public.mark_helped_chat_conversation_read(
  p_app_id text,
  p_client_id integer,
  p_conversation_type text,
  p_agency_id integer default null,
  p_reader_role text default 'agency'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender_role text;
  v_read_key text;
  v_canonical_count integer := 0;
  v_query_count integer := 0;
begin
  if p_reader_role not in ('agency', 'client') then
    raise exception 'Invalid chat reader role';
  end if;
  if p_conversation_type not in ('agency', 'support') then
    raise exception 'Invalid chat conversation type';
  end if;

  v_sender_role := case when p_reader_role = 'client' then 'agency' else 'client' end;
  v_read_key := case when p_reader_role = 'client' then 'readByClient' else 'readByAgency' end;

  update public.helped_chat_messages
  set payload = jsonb_set(payload, array[v_read_key], 'true'::jsonb, true),
      row_updated_at = now()
  where app_id = p_app_id
    and client_id = p_client_id
    and sender_role = v_sender_role
    and conversation_type = p_conversation_type
    and (p_conversation_type = 'support' or agency_id is not distinct from p_agency_id)
    and coalesce(payload->>v_read_key, 'false') <> 'true';
  get diagnostics v_canonical_count = row_count;

  update public.helped_query_chat_messages
  set payload = jsonb_set(payload, array[v_read_key], 'true'::jsonb, true),
      row_updated_at = now()
  where app_id = p_app_id
    and client_id = p_client_id
    and sender_role = v_sender_role
    and conversation_type = p_conversation_type
    and (p_conversation_type = 'support' or agency_id is not distinct from p_agency_id)
    and coalesce(payload->>v_read_key, 'false') <> 'true';
  get diagnostics v_query_count = row_count;

  return jsonb_build_object('updated', greatest(v_canonical_count, v_query_count));
end;
$$;

revoke execute on function public.mark_helped_chat_conversation_read(text, integer, text, integer, text)
  from public, anon, authenticated;
grant execute on function public.mark_helped_chat_conversation_read(text, integer, text, integer, text)
  to service_role;
