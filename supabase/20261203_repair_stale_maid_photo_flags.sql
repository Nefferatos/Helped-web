-- Repair maid photo flags that say "no photo" even though a photo is stored.
-- The Worker uses these flags to decide whether it should request photo bytes.
-- Also copy existing media to photo-less duplicate entries for the same reference.

begin;

update public.app_data as app
set data = jsonb_set(
  app.data,
  '{maids}',
  (
    select jsonb_agg(
      case
        when maid.value->'hasPhoto' is distinct from 'true'::jsonb
          and (
            nullif(btrim(maid.value->>'photoDataUrl'), '') is not null
            or exists (
              select 1
              from jsonb_array_elements(
                case
                  when jsonb_typeof(maid.value->'photoDataUrls') = 'array'
                    then maid.value->'photoDataUrls'
                  else '[]'::jsonb
                end
              ) as photo(value)
              where jsonb_typeof(photo.value) = 'string'
                and nullif(btrim(photo.value #>> '{}'), '') is not null
            )
          )
          then jsonb_set(maid.value, '{hasPhoto}', 'true'::jsonb, true)
        else maid.value
      end
      order by maid.ordinality
    )
    from jsonb_array_elements(
      case
        when jsonb_typeof(app.data->'maids') = 'array' then app.data->'maids'
        else '[]'::jsonb
      end
    ) with ordinality as maid(value, ordinality)
  ),
  true
)
where exists (
  select 1
  from jsonb_array_elements(
    case
      when jsonb_typeof(app.data->'maids') = 'array' then app.data->'maids'
      else '[]'::jsonb
    end
  ) as maid(value)
  where maid.value->'hasPhoto' is distinct from 'true'::jsonb
    and (
      nullif(btrim(maid.value->>'photoDataUrl'), '') is not null
      or exists (
        select 1
        from jsonb_array_elements(
          case
            when jsonb_typeof(maid.value->'photoDataUrls') = 'array'
              then maid.value->'photoDataUrls'
            else '[]'::jsonb
          end
        ) as photo(value)
        where jsonb_typeof(photo.value) = 'string'
          and nullif(btrim(photo.value #>> '{}'), '') is not null
      )
    )
);

with maid_entries as (
  select
    app.id as app_id,
    maid.ordinality,
    maid.value,
    photo_source.value as photo_source,
    photo_source.primary_photo,
    photo_source.value is not null
      and nullif(btrim(maid.value->>'photoDataUrl'), '') is null
      and not exists (
        select 1
        from jsonb_array_elements(
          case
            when jsonb_typeof(maid.value->'photoDataUrls') = 'array'
              then maid.value->'photoDataUrls'
            else '[]'::jsonb
          end
        ) as photo(value)
        where jsonb_typeof(photo.value) = 'string'
          and nullif(btrim(photo.value #>> '{}'), '') is not null
      ) as needs_repair
  from public.app_data as app
  cross join lateral jsonb_array_elements(
    case
      when jsonb_typeof(app.data->'maids') = 'array' then app.data->'maids'
      else '[]'::jsonb
    end
  ) with ordinality as maid(value, ordinality)
  left join lateral (
    select
      sibling.value,
      coalesce(
        nullif(btrim(sibling.value->>'photoDataUrl'), ''),
        (
          select nullif(btrim(photo.value #>> '{}'), '')
          from jsonb_array_elements(
            case
              when jsonb_typeof(sibling.value->'photoDataUrls') = 'array'
                then sibling.value->'photoDataUrls'
              else '[]'::jsonb
            end
          ) with ordinality as photo(value, ordinality)
          where jsonb_typeof(photo.value) = 'string'
            and nullif(btrim(photo.value #>> '{}'), '') is not null
          order by photo.ordinality
          limit 1
        )
      ) as primary_photo
    from jsonb_array_elements(
      case
        when jsonb_typeof(app.data->'maids') = 'array' then app.data->'maids'
        else '[]'::jsonb
      end
    ) with ordinality as sibling(value, ordinality)
    where lower(btrim(sibling.value->>'referenceCode')) =
          lower(btrim(maid.value->>'referenceCode'))
      and sibling.ordinality <> maid.ordinality
      and (
        nullif(btrim(sibling.value->>'photoDataUrl'), '') is not null
        or exists (
          select 1
          from jsonb_array_elements(
            case
              when jsonb_typeof(sibling.value->'photoDataUrls') = 'array'
                then sibling.value->'photoDataUrls'
              else '[]'::jsonb
            end
          ) as photo(value)
          where jsonb_typeof(photo.value) = 'string'
            and nullif(btrim(photo.value #>> '{}'), '') is not null
        )
      )
    order by sibling.ordinality
    limit 1
  ) as photo_source on true
  where jsonb_typeof(app.data->'maids') = 'array'
),
repaired_maid_arrays as (
  select
    app_id,
    jsonb_agg(
      case
        when needs_repair then jsonb_set(
            jsonb_set(
              jsonb_set(
                jsonb_set(
                  jsonb_set(
                    value,
                    '{photoDataUrl}',
                    to_jsonb(primary_photo),
                    true
                  ),
                  '{photoDataUrls}',
                  case
                    when exists (
                      select 1
                      from jsonb_array_elements(
                        case
                          when jsonb_typeof(photo_source->'photoDataUrls') = 'array'
                            then photo_source->'photoDataUrls'
                          else '[]'::jsonb
                        end
                      ) as photo(value)
                      where jsonb_typeof(photo.value) = 'string'
                        and nullif(btrim(photo.value #>> '{}'), '') is not null
                    )
                      then photo_source->'photoDataUrls'
                    else jsonb_build_array(primary_photo)
                  end,
                  true
                ),
                '{photoThumbnailDataUrls}',
                case
                  when jsonb_array_length(
                    case
                      when jsonb_typeof(photo_source->'photoThumbnailDataUrls') = 'array'
                        then photo_source->'photoThumbnailDataUrls'
                      else '[]'::jsonb
                    end
                  ) > 0
                    then photo_source->'photoThumbnailDataUrls'
                  else coalesce(value->'photoThumbnailDataUrls', '[]'::jsonb)
                end,
                true
              ),
              '{photoPortraitDataUrls}',
              case
                when jsonb_array_length(
                  case
                    when jsonb_typeof(photo_source->'photoPortraitDataUrls') = 'array'
                      then photo_source->'photoPortraitDataUrls'
                    else '[]'::jsonb
                  end
                ) > 0
                  then photo_source->'photoPortraitDataUrls'
                else coalesce(value->'photoPortraitDataUrls', '[]'::jsonb)
              end,
              true
            ),
            '{hasPhoto}',
            'true'::jsonb,
            true
          )
        else value
      end
      order by ordinality
    ) as maids
  from maid_entries
  group by app_id
  having bool_or(needs_repair)
)
update public.app_data as app
set data = jsonb_set(app.data, '{maids}', repaired_maid_arrays.maids, true)
from repaired_maid_arrays
where app.id = repaired_maid_arrays.app_id;

do $$
begin
  if to_regclass('public.helped_maids') is not null then
    update public.helped_maids as maid
    set has_photo = true,
        payload = jsonb_set(maid.payload, '{hasPhoto}', 'true'::jsonb, true)
    where not maid.has_photo
      and (
        nullif(btrim(maid.payload->>'photoDataUrl'), '') is not null
        or exists (
          select 1
          from jsonb_array_elements(
            case
              when jsonb_typeof(maid.payload->'photoDataUrls') = 'array'
                then maid.payload->'photoDataUrls'
              else '[]'::jsonb
            end
          ) as photo(value)
          where jsonb_typeof(photo.value) = 'string'
            and nullif(btrim(photo.value #>> '{}'), '') is not null
        )
      );
  end if;
end
$$;

commit;
