-- Automatically register newly added dashboard tiles for owner-only Site Control.
create or replace function public.hwc_site_control_register_dashboard_feature(
  p_feature_key text,
  p_label text,
  p_description text default 'Automatically registered dashboard option'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.site_feature_controls%rowtype;
  v_inserted integer := 0;
  v_sort integer;
begin
  if auth.uid() is null or not public.is_hewad_owner() then
    raise exception 'Site Control permission required.' using errcode='42501';
  end if;

  if p_feature_key is null
     or p_feature_key !~ '^dashboard\.[a-z0-9]+(\.[a-z0-9]+)*$'
     or length(p_feature_key) > 100 then
    raise exception 'Invalid dashboard feature key.';
  end if;
  if nullif(btrim(p_label), '') is null or length(p_label) > 80 then
    raise exception 'Invalid dashboard feature label.';
  end if;

  select coalesce(max(sort_order), 0) + 10 into v_sort
  from public.site_feature_controls
  where scope = 'dashboard';

  insert into public.site_feature_controls
    (feature_key, scope, parent_key, label, description, status, settings, sort_order, updated_by)
  values
    (p_feature_key, 'dashboard', 'dashboard', btrim(p_label),
     coalesce(nullif(btrim(p_description), ''), 'Automatically registered dashboard option'),
     'on', '{}'::jsonb, v_sort, auth.uid())
  on conflict (feature_key) do nothing;

  get diagnostics v_inserted = row_count;

  select * into v_row
  from public.site_feature_controls
  where feature_key = p_feature_key;

  if v_inserted = 1 then
    insert into public.site_feature_control_audit
      (feature_key, old_status, new_status, old_settings, new_settings,
       changed_by, old_label, new_label, old_description, new_description)
    values
      (v_row.feature_key, null, v_row.status, '{}'::jsonb, v_row.settings,
       auth.uid(), null, v_row.label, null, v_row.description);
  end if;

  return jsonb_build_object(
    'success', true,
    'created', v_inserted = 1,
    'feature_key', v_row.feature_key,
    'label', v_row.label,
    'status', v_row.status
  );
end;
$$;

revoke all on function public.hwc_site_control_register_dashboard_feature(text,text,text) from public, anon;
grant execute on function public.hwc_site_control_register_dashboard_feature(text,text,text) to authenticated;
