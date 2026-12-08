-- Batch read-only Site Control settings to avoid one RPC round trip per feature key.
-- Output is intentionally identical to hwc_site_feature_config(text), only grouped by key.
create or replace function public.hwc_site_feature_configs(p_feature_keys text[])
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if coalesce(cardinality(p_feature_keys), 0) > 100 then
    raise exception 'Too many feature keys requested.' using errcode = '22023';
  end if;

  with recursive requested as (
    select distinct u.feature_key
    from unnest(coalesce(p_feature_keys, array[]::text[])) as u(feature_key)
    where nullif(btrim(u.feature_key), '') is not null
  ),
  ancestors as (
    select
      r.feature_key as requested_key,
      f.feature_key,
      f.parent_key,
      f.status,
      f.settings,
      0 as depth
    from requested r
    join public.site_feature_controls f on f.feature_key = r.feature_key

    union all

    select
      a.requested_key,
      p.feature_key,
      p.parent_key,
      p.status,
      p.settings,
      a.depth + 1
    from ancestors a
    join public.site_feature_controls p on p.feature_key = a.parent_key
  ),
  effective as (
    select
      r.feature_key,
      case
        when not exists (
          select 1 from ancestors a where a.requested_key = r.feature_key
        ) then 'off'
        else coalesce((
          select a.status
          from ancestors a
          where a.requested_key = r.feature_key
            and a.status in ('off', 'coming_soon')
          order by a.depth desc
          limit 1
        ), 'on')
      end as status,
      (
        select a.settings ->> 'coming_soon_message'
        from ancestors a
        where a.requested_key = r.feature_key
          and a.status = 'coming_soon'
        order by a.depth desc
        limit 1
      ) as coming_soon_message
    from requested r
  )
  select coalesce(
    jsonb_object_agg(
      f.feature_key,
      jsonb_build_object(
        'feature_key', f.feature_key,
        'status', e.status,
        'label', f.label,
        'description', f.description,
        'icon', coalesce(f.settings ->> 'icon', ''),
        'coming_soon_message',
          case
            when e.status = 'coming_soon'
              then coalesce(e.coming_soon_message, 'This feature is coming soon.')
            else ''
          end
      )
    ),
    '{}'::jsonb
  )
  into v_result
  from requested r
  join public.site_feature_controls f on f.feature_key = r.feature_key
  join effective e on e.feature_key = f.feature_key;

  return v_result;
end;
$$;

revoke all on function public.hwc_site_feature_configs(text[]) from public;
revoke all on function public.hwc_site_feature_configs(text[]) from anon, authenticated;
grant execute on function public.hwc_site_feature_configs(text[]) to anon, authenticated;
