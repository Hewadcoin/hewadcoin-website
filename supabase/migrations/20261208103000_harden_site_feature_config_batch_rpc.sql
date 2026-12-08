-- Keep the batch RPC invoker-scoped; it delegates each key to the
-- existing public read-only SECURITY DEFINER function with identical output.
create or replace function public.hwc_site_feature_configs(p_feature_keys text[])
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_result jsonb;
begin
  if coalesce(cardinality(p_feature_keys), 0) > 100 then
    raise exception 'Too many feature keys requested.' using errcode = '22023';
  end if;

  select coalesce(jsonb_object_agg(k.feature_key, c.config), '{}'::jsonb)
    into v_result
  from (
    select distinct u.feature_key
    from unnest(coalesce(p_feature_keys, array[]::text[])) as u(feature_key)
    where nullif(btrim(u.feature_key), '') is not null
  ) as k
  cross join lateral (
    select public.hwc_site_feature_config(k.feature_key) as config
  ) as c
  where c.config is not null;

  return v_result;
end;
$$;

revoke all on function public.hwc_site_feature_configs(text[]) from public;
revoke all on function public.hwc_site_feature_configs(text[]) from anon, authenticated;
grant execute on function public.hwc_site_feature_configs(text[]) to anon, authenticated;
