
create or replace function public.hwc_admin_process_due_staking_profit_batches()
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if auth.uid() is null or not (
    public.admin_mgmt_has_permission('staking_management')
    or public.admin_mgmt_has_permission('position_management')
  ) then
    raise exception 'Staking Management permission required.' using errcode='42501';
  end if;
  return private.hwc_process_pending_staking_profit_batches();
end;
$function$;
revoke all on function public.hwc_admin_process_due_staking_profit_batches() from public,anon;
grant execute on function public.hwc_admin_process_due_staking_profit_batches() to authenticated;
