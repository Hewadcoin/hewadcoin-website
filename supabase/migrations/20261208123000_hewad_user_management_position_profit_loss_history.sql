-- Add daily profit/loss records to the existing User Management position detail RPC.
-- Read-only extension: no staking calculations, balances, position dates or 360-day rules are changed.
create or replace function public.hwc_um_position_detail(p_position_id uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare out jsonb;
begin
 if not (public.hwc_um_authorized() or public.admin_mgmt_has_permission('position_management')) then
  raise exception 'Position Management permission required.' using errcode='42501';
 end if;
 select jsonb_build_object(
  'position',jsonb_build_object(
   'id',sp.id,'user_id',sp.user_id,'user_name',concat_ws(' ',p.first_name,p.last_name),
   'email',u.email,'plan_name',sp.plan_name,'asset',sp.asset,'principal',sp.principal,
   'original_principal',sp.original_principal,'duration_days',sp.duration_days,'status',sp.status,
   'started_at',sp.started_at,'matures_at',sp.matures_at,'admin_blocked',sp.admin_blocked,
   'admin_restricted',sp.admin_restricted,'admin_block_reason',sp.admin_block_reason,
   'admin_action_at',sp.admin_action_at,
   'total_profit',coalesce((select sum(r.amount) from public.staking_daily_results r where r.position_id=sp.id and lower(r.result_type)='profit'),0),
   'total_loss',coalesce((select sum(r.amount) from public.staking_daily_results r where r.position_id=sp.id and lower(r.result_type)='loss'),0)
  ),
  'profit_loss_history',coalesce((
   select jsonb_agg(jsonb_build_object(
    'id',r.id,'batch_id',r.batch_id,'result_type',r.result_type,'percent',r.percent,
    'amount',r.amount,'balance_deducted',r.balance_deducted,
    'principal_deducted',r.principal_deducted,'principal_after',r.principal_after,
    'created_at',r.created_at
   ) order by r.created_at desc)
   from public.staking_daily_results r where r.position_id=sp.id
  ),'[]'::jsonb),
  'history',coalesce((
   select jsonb_agg(jsonb_build_object(
    'action',a.action,'reason',a.note,'admin_id',a.actor_id,
    'details',a.details,'created_at',a.created_at
   ) order by a.created_at desc)
   from private.staking_admin_audit a where a.position_id=sp.id
  ),'[]'::jsonb)
 ) into out
 from public.staking_positions sp
 join public.profiles p on p.id=sp.user_id
 join auth.users u on u.id=sp.user_id
 where sp.id=p_position_id;
 if out is null then raise exception 'Position not found.'; end if;
 return out;
end;
$$;
revoke all on function public.hwc_um_position_detail(uuid) from public,anon;
grant execute on function public.hwc_um_position_detail(uuid) to authenticated;
