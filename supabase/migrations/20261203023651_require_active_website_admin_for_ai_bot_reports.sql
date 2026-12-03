create or replace function private.hewad_is_active_website_admin(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select p_user_id is not null and (
    (
      p_user_id = '2d92f1b7-5134-4026-837f-fb3056923a04'::uuid
      and exists (
        select 1 from auth.users u
        where u.id = p_user_id and lower(u.email) = 'hewadcoin@gmail.com'
      )
    )
    or exists (
      select 1
      from public.admin_accounts aa
      join public.user_roles ur on ur.user_id = aa.user_id and ur.role = 'admin'
      where aa.user_id = p_user_id and aa.status = 'active'
    )
  );
$function$;

revoke all on function private.hewad_is_active_website_admin(uuid) from public, anon, authenticated;
grant execute on function private.hewad_is_active_website_admin(uuid) to service_role;

create or replace function public.hewad_bot_check_access(p_bot_key text, p_telegram_user_id bigint)
returns jsonb
language sql
stable
security definer
set search_path to ''
as $function$
  select case
    when l.user_id is null then jsonb_build_object('active', false)
    else jsonb_build_object(
      'active', true,
      'user_id', l.user_id,
      'bot_key', l.bot_key,
      'permissions',
      coalesce((
        select jsonb_agg(bp.permission_key order by bp.permission_key)
        from public.hewad_bot_permissions bp
        where bp.user_id = l.user_id and bp.bot_key = l.bot_key
      ), '[]'::jsonb)
    )
  end
  from (select 1) seed
  left join public.hewad_bot_telegram_links l
    on l.telegram_user_id = p_telegram_user_id
   and l.bot_key = p_bot_key
   and l.status = 'active'
   and private.hewad_is_active_website_admin(l.user_id);
$function$;

create or replace function public.hewad_bot_admin_report(
  p_telegram_user_id bigint,
  p_bot_key text,
  p_action text,
  p_from timestamptz default date_trunc('day', now()),
  p_to timestamptz default now()
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user_id uuid;
  v_permission text;
  v_result jsonb;
  v_from timestamptz := coalesce(p_from, date_trunc('day', now()));
  v_to timestamptz := coalesce(p_to, now());
begin
  select l.user_id into v_user_id
  from public.hewad_bot_telegram_links l
  where l.telegram_user_id = p_telegram_user_id
    and l.bot_key = p_bot_key
    and l.status = 'active';

  if v_user_id is null or not private.hewad_is_active_website_admin(v_user_id) then
    raise exception 'Active website administrator connection required.' using errcode = '42501';
  end if;

  v_permission := case p_action
    when 'deposits' then 'deposit_management'
    when 'withdrawals' then 'withdraw_management'
    when 'registrations' then 'user_management'
    when 'staking' then 'staking_management'
    when 'mining' then 'mining_management'
    when 'referrals' then 'referral_management'
    when 'gifts' then 'gift_management'
    when 'kyc' then 'kyc_management'
    when 'dashboard' then 'dashboard'
    else null
  end;

  if v_permission is null or not exists (
    select 1 from public.hewad_bot_permissions bp
    where bp.user_id = v_user_id
      and bp.bot_key = p_bot_key
      and (
        bp.permission_key = v_permission
        or (bp.permission_key = 'all_users' and v_permission = 'user_management')
      )
  ) then
    raise exception 'Required bot permission is missing.' using errcode = '42501';
  end if;

  if v_to <= v_from or v_to - v_from > interval '366 days' then
    raise exception 'Invalid report date range.';
  end if;

  if p_action = 'deposits' then
    select jsonb_build_object(
      'count', (select count(*) from public.deposit_requests where created_at >= v_from and created_at < v_to),
      'credited_amount', coalesce((
        select sum(amount) from public.deposit_requests
        where created_at >= v_from and created_at < v_to
          and (status in ('approved','completed','confirmed','credited') or credited_at is not null)
      ), 0),
      'by_status', coalesce((
        select jsonb_object_agg(status, n)
        from (select status, count(*) n from public.deposit_requests
              where created_at >= v_from and created_at < v_to group by status) q
      ), '{}'::jsonb)
    ) into v_result;
  elsif p_action = 'withdrawals' then
    select jsonb_build_object(
      'count', (select count(*) from public.withdrawal_requests where created_at >= v_from and created_at < v_to),
      'requested_amount', coalesce((select sum(amount) from public.withdrawal_requests where created_at >= v_from and created_at < v_to), 0),
      'net_amount', coalesce((select sum(net_amount) from public.withdrawal_requests where created_at >= v_from and created_at < v_to), 0),
      'by_status', coalesce((
        select jsonb_object_agg(status, n)
        from (select status, count(*) n from public.withdrawal_requests
              where created_at >= v_from and created_at < v_to group by status) q
      ), '{}'::jsonb)
    ) into v_result;
  elsif p_action = 'registrations' then
    select jsonb_build_object('new_users', count(*)) into v_result
    from public.profiles where created_at >= v_from and created_at < v_to;
  elsif p_action = 'staking' then
    select jsonb_build_object(
      'positions', (select count(*) from public.staking_positions where started_at >= v_from and started_at < v_to and deleted_at is null),
      'active_positions', (select count(*) from public.staking_positions where status = 'active' and deleted_at is null),
      'total_active_principal', coalesce((
        select sum(principal) from public.staking_positions
        where status in ('active','pending','unlock_requested','blocked') and deleted_at is null
      ), 0),
      'by_status', coalesce((
        select jsonb_object_agg(status, n)
        from (select status, count(*) n from public.staking_positions
              where started_at >= v_from and started_at < v_to and deleted_at is null group by status) q
      ), '{}'::jsonb)
    ) into v_result;
  elsif p_action = 'mining' then
    select jsonb_build_object(
      'users', count(distinct user_id),
      'clicks', coalesce(sum(clicks_count), 0),
      'reward_HDC', coalesce(sum(reward_total), 0)
    ) into v_result
    from public.mining_daily_stats
    where mining_date >= v_from::date and mining_date <= v_to::date;
  elsif p_action = 'referrals' then
    select jsonb_build_object(
      'commissions', (select count(*) from public.simple_referral_commissions where created_at >= v_from and created_at < v_to),
      'total_commission', coalesce((select sum(commission_amount) from public.simple_referral_commissions where created_at >= v_from and created_at < v_to), 0),
      'by_level', coalesce((
        select jsonb_object_agg(level, n)
        from (select level, count(*) n from public.simple_referral_commissions
              where created_at >= v_from and created_at < v_to group by level) q
      ), '{}'::jsonb)
    ) into v_result;
  elsif p_action = 'gifts' then
    select jsonb_build_object(
      'claims', (select count(*) from public.gift_claims where created_at >= v_from and created_at < v_to),
      'total_reward', coalesce((select sum(amount) from public.gift_claims where created_at >= v_from and created_at < v_to), 0),
      'by_asset', coalesce((
        select jsonb_object_agg(asset, n)
        from (select asset, count(*) n from public.gift_claims
              where created_at >= v_from and created_at < v_to group by asset) q
      ), '{}'::jsonb)
    ) into v_result;
  elsif p_action = 'kyc' then
    select jsonb_build_object(
      'applications', count(*),
      'pending', count(*) filter (where status = 'pending'),
      'approved', count(*) filter (where status = 'approved'),
      'rejected', count(*) filter (where status = 'rejected')
    ) into v_result
    from public.kyc_applications
    where created_at >= v_from and created_at < v_to;
  elsif p_action = 'dashboard' then
    select jsonb_build_object(
      'new_users', (select count(*) from public.profiles where created_at >= v_from and created_at < v_to),
      'deposits', (select count(*) from public.deposit_requests where created_at >= v_from and created_at < v_to),
      'withdrawals', (select count(*) from public.withdrawal_requests where created_at >= v_from and created_at < v_to),
      'pending_deposits', (select count(*) from public.deposit_requests where status = 'pending'),
      'pending_withdrawals', (select count(*) from public.withdrawal_requests where status in ('pending','approved')),
      'active_staking_positions', (select count(*) from public.staking_positions where status = 'active' and deleted_at is null),
      'active_staked_HDC', (select coalesce(sum(principal),0) from public.staking_positions where status = 'active' and asset in ('HDC','HWC') and deleted_at is null)
    ) into v_result;
  end if;

  return jsonb_build_object('action', p_action, 'from', v_from, 'to', v_to, 'data', coalesce(v_result, '{}'::jsonb));
end;
$function$;

create or replace function public.hewad_bot_admin_query(
  p_telegram_user_id bigint,
  p_bot_key text,
  p_action text,
  p_search text default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user_id uuid;
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
  v_result jsonb;
begin
  select l.user_id into v_user_id
  from public.hewad_bot_telegram_links l
  where l.telegram_user_id = p_telegram_user_id
    and l.bot_key = p_bot_key
    and l.status = 'active';

  if v_user_id is null or not private.hewad_is_active_website_admin(v_user_id) then
    raise exception 'Active website administrator connection required.' using errcode = '42501';
  end if;

  if p_action = 'users' then
    if not exists (
      select 1 from public.hewad_bot_permissions bp
      where bp.user_id = v_user_id and bp.bot_key = p_bot_key
        and bp.permission_key in ('user_management','all_users')
    ) then
      raise exception 'User Management permission required.' using errcode = '42501';
    end if;

    select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb) into v_result
    from (
      select p.id,p.first_name,p.last_name,p.username,u.email,p.mobile_number,p.referral_code,p.card_number,
             p.account_status,p.kyc_status,p.created_at,
             coalesce(w.balance_hwc,0) hdc_balance,coalesce(w.staked_hwc,0) staked_hdc
      from public.profiles p
      join auth.users u on u.id = p.id
      left join public.wallets w on w.user_id = p.id
      where v_search is null
         or concat_ws(' ',p.first_name,p.last_name) ilike '%'||v_search||'%'
         or coalesce(p.username,'') ilike '%'||v_search||'%'
         or coalesce(u.email,'') ilike '%'||v_search||'%'
         or coalesce(p.referral_code,'') ilike '%'||v_search||'%'
         or p.id::text = v_search
      order by p.created_at desc
      limit 10
    ) x;
    return jsonb_build_object('action','users','items',v_result);

  elsif p_action = 'kyc' then
    if not exists (
      select 1 from public.hewad_bot_permissions bp
      where bp.user_id = v_user_id and bp.bot_key = p_bot_key and bp.permission_key = 'kyc_management'
    ) then
      raise exception 'KYC Management permission required.' using errcode = '42501';
    end if;

    select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]'::jsonb) into v_result
    from (
      select k.id,k.user_id,k.first_name,k.last_name,k.country,k.province,k.district,k.document_type,k.status,k.created_at,u.email
      from public.kyc_applications k
      join auth.users u on u.id = k.user_id
      where k.status = 'pending'
      order by k.created_at asc
      limit 10
    ) x;
    return jsonb_build_object('action','kyc','items',v_result);

  elsif p_action = 'withdrawals' then
    if not exists (
      select 1 from public.hewad_bot_permissions bp
      where bp.user_id = v_user_id and bp.bot_key = p_bot_key and bp.permission_key = 'withdraw_management'
    ) then
      raise exception 'Withdraw Management permission required.' using errcode = '42501';
    end if;

    select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]'::jsonb) into v_result
    from (
      select wr.id,wr.user_id,wr.asset,wr.amount,wr.status,wr.network,wr.created_at,p.first_name,p.last_name,u.email
      from public.withdrawal_requests wr
      join public.profiles p on p.id = wr.user_id
      join auth.users u on u.id = wr.user_id
      where wr.status in ('pending','approved')
      order by wr.created_at asc
      limit 20
    ) x;
    return jsonb_build_object('action','withdrawals','items',v_result);

  else
    raise exception 'Unknown bot query.';
  end if;
end;
$function$;
