-- Admin Balance Management: scoped member lookup, audit history and investment analytics.
-- Existing admin_adjust_user_balance remains the sole balance mutation RPC.

create or replace function public.hwc_balance_management_search(
  p_search_type text,
  p_search_value text,
  p_limit integer default 30
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_type text := lower(btrim(coalesce(p_search_type,'')));
  v_value text := btrim(coalesce(p_search_value,''));
  v_result jsonb;
begin
  if auth.uid() is null or not public.admin_mgmt_has_permission('balance_management') then
    raise exception 'Balance Management permission required.' using errcode='42501';
  end if;
  if v_type not in ('email','referral','full_name','user_id') then
    raise exception 'Invalid search type.';
  end if;
  if v_value = '' then raise exception 'Enter a search value.'; end if;

  select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc),'[]'::jsonb)
    into v_result
  from (
    select
      p.id as user_id,
      concat_ws(' ',p.first_name,p.last_name) as full_name,
      u.email,
      p.country,
      p.created_at,
      p.referral_code,
      coalesce(w.balance_afn,0) as balance_afn,
      coalesce(w.balance_usd,0) as balance_usd,
      coalesce(w.balance_hwc,0) as balance_hdc,
      coalesce(w.reserved_afn,0) as reserved_afn,
      coalesce(w.reserved_usd,0) as reserved_usd,
      coalesce(w.reserved_hwc,0) as reserved_hdc,
      (select count(*) from public.profiles child where child.referred_by=p.id) as referred_members,
      (select count(*) from public.profiles child where child.referred_by=p.id and child.account_status='active') as active_members,
      coalesce((select sum(sp.principal) from public.staking_positions sp
        where sp.user_id=p.id and sp.asset='HDC' and sp.deleted_at is null
          and sp.status in ('active','unlock_pending','blocked','unblock_pending','held')),0) as staked_hdc,
      (select count(*) from public.staking_positions sp where sp.user_id=p.id
        and sp.deleted_at is null and sp.status in ('active','unlock_pending','blocked','unblock_pending','held')) as active_positions,
      (select count(*) from public.staking_positions sp where sp.user_id=p.id
        and sp.deleted_at is null and sp.status in ('active','unlock_pending')) as open_active_positions
    from public.profiles p
    join auth.users u on u.id=p.id
    left join public.wallets w on w.user_id=p.id
    where
      (v_type='email' and u.email ilike '%'||v_value||'%')
      or (v_type='referral' and p.referral_code ilike '%'||v_value||'%')
      or (v_type='full_name' and concat_ws(' ',p.first_name,p.last_name) ilike '%'||v_value||'%')
      or (v_type='user_id' and p.id::text=v_value)
    order by p.created_at desc
    limit greatest(1,least(coalesce(p_limit,30),50))
  ) q;
  return v_result;
end;
$function$;

create or replace function public.hwc_balance_management_history(p_user_id uuid)
returns table(
  id uuid, asset text, direction text, amount numeric,
  balance_before numeric, balance_after numeric, note text,
  admin_id uuid, admin_name text, admin_email text, created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or not public.admin_mgmt_has_permission('balance_management') then
    raise exception 'Balance Management permission required.' using errcode='42501';
  end if;
  return query
    select a.id,
      case when a.asset='USDT' then 'USD' else a.asset end,
      a.direction,a.amount,a.balance_before,a.balance_after,a.note,
      a.admin_id,
      coalesce(nullif(concat_ws(' ',ap.first_name,ap.last_name),''),'Administrator'),
      au.email::text,a.created_at
    from private.admin_balance_adjustments a
    left join public.profiles ap on ap.id=a.admin_id
    left join auth.users au on au.id=a.admin_id
    where a.user_id=p_user_id
    order by a.created_at desc
    limit 100;
end;
$function$;

create or replace function public.hwc_balance_management_investment_stats(p_period text default 'day')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_period text := lower(coalesce(p_period,'day'));
  v_start date;
  v_step interval;
  v_rows jsonb;
  v_totals jsonb;
begin
  if auth.uid() is null or not public.admin_mgmt_has_permission('balance_management') then
    raise exception 'Balance Management permission required.' using errcode='42501';
  end if;
  if v_period not in ('day','week','month','year') then
    raise exception 'Invalid statistics period.';
  end if;
  v_start := case v_period
    when 'day' then current_date-29
    when 'week' then current_date-83
    when 'month' then (date_trunc('month',current_date)-interval '11 months')::date
    else (date_trunc('year',current_date)-interval '4 years')::date
  end;
  v_step := case v_period
    when 'day' then interval '1 day'
    when 'week' then interval '1 week'
    when 'month' then interval '1 month'
    else interval '1 year'
  end;

  with buckets as (
    select g::date as bucket_start
    from generate_series(
      date_trunc(case v_period when 'day' then 'day' when 'week' then 'week'
        when 'month' then 'month' else 'year' end,v_start::timestamp),
      date_trunc(case v_period when 'day' then 'day' when 'week' then 'week'
        when 'month' then 'month' else 'year' end,current_date::timestamp),
      v_step
    ) g
  ), sums as (
    select date_trunc(case v_period when 'day' then 'day' when 'week' then 'week'
        when 'month' then 'month' else 'year' end,sp.started_at)::date as bucket_start,
      coalesce(sum(coalesce(sp.original_principal,sp.principal)) filter(where sp.asset in ('USD','USDT')),0) as usd,
      coalesce(sum(coalesce(sp.original_principal,sp.principal)) filter(where sp.asset='AFN'),0) as afn,
      coalesce(sum(coalesce(sp.original_principal,sp.principal)) filter(where sp.asset='HDC'),0) as hdc
    from public.staking_positions sp
    where sp.started_at>=v_start::timestamptz and sp.deleted_at is null
    group by 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'date',b.bucket_start,'usd',coalesce(s.usd,0),'afn',coalesce(s.afn,0),'hdc',coalesce(s.hdc,0)
  ) order by b.bucket_start),'[]'::jsonb)
  into v_rows
  from buckets b left join sums s on s.bucket_start=b.bucket_start;

  select jsonb_build_object(
    'usd',coalesce(sum(sp.principal) filter(where sp.asset in ('USD','USDT')),0),
    'afn',coalesce(sum(sp.principal) filter(where sp.asset='AFN'),0),
    'hdc',coalesce(sum(sp.principal) filter(where sp.asset='HDC'),0)
  ) into v_totals
  from public.staking_positions sp
  where sp.deleted_at is null
    and sp.status in ('active','unlock_pending','blocked','unblock_pending','held');

  return jsonb_build_object('period',v_period,'totals',v_totals,'series',v_rows);
end;
$function$;

revoke all on function public.hwc_balance_management_search(text,text,integer) from public, anon;
revoke all on function public.hwc_balance_management_history(uuid) from public, anon;
revoke all on function public.hwc_balance_management_investment_stats(text) from public, anon;
grant execute on function public.hwc_balance_management_search(text,text,integer) to authenticated;
grant execute on function public.hwc_balance_management_history(uuid) to authenticated;
grant execute on function public.hwc_balance_management_investment_stats(text) to authenticated;
