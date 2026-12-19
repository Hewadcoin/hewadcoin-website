CREATE OR REPLACE FUNCTION public.hwc_admin_referral_history(p_limit integer DEFAULT 100)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
declare
  v_result jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then
    raise exception 'Referral management permission required.' using errcode = '42501';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', cp.id,
        'leader_id', cp.leader_id,
        'leader_name', trim(coalesce(lp.first_name, '') || ' ' || coalesce(lp.last_name, '')),
        'staker_id', cp.staker_id,
        'staker_name', trim(coalesce(sp.first_name, '') || ' ' || coalesce(sp.last_name, '')),
        'position_id', cp.staking_position_id,
        'level', cp.level_no,
        'date', cp.payment_date,
        'created_at', cp.created_at,
        'status', 'paid',
        'amount', cp.amount,
        'transaction_id', cp.wallet_transaction_id
      ) order by cp.payment_date desc, cp.created_at desc
    ),
    '[]'::jsonb
  )
  into v_result
  from (
    select *
      from public.referral_commission_payments
     order by payment_date desc, created_at desc
     limit greatest(1, least(coalesce(p_limit, 100), 500))
  ) cp
  left join public.profiles lp on lp.id = cp.leader_id
  left join public.profiles sp on sp.id = cp.staker_id;

  return v_result;
end;
$function$;