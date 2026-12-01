-- HEWAD COIN: admin Deposit Management queues, funding timeout and reporting.
-- Additive only: preserves the existing USDT/BSC deposit and wallet-credit flows.

alter table public.afn_hdc_deposit_requests
  add column if not exists admin_viewed_at timestamptz,
  add column if not exists funding_at timestamptz;

create index if not exists afn_hdc_deposit_requests_funding_queue_idx
  on public.afn_hdc_deposit_requests(status, funding_at, created_at desc);

create or replace function public.hwc_admin_mark_afn_deposit_viewed(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_admin uuid := (select auth.uid());
  v_request public.afn_hdc_deposit_requests%rowtype;
begin
  if v_admin is null or not public.admin_mgmt_has_permission('deposit_management') then
    raise exception 'Deposit management permission required.' using errcode = '42501';
  end if;
  if p_request_id is null then
    raise exception 'Invalid AFN deposit request.';
  end if;

  update public.afn_hdc_deposit_requests
    set admin_viewed_at = coalesce(admin_viewed_at, now()),
        updated_at = now()
    where id = p_request_id and status = 'pending'
    returning * into v_request;

  if not found then
    select * into v_request
      from public.afn_hdc_deposit_requests
      where id = p_request_id;
    if not found then raise exception 'AFN deposit request not found.'; end if;
    if v_request.status <> 'pending' then
      raise exception 'This AFN deposit request has already been reviewed.';
    end if;
  end if;

  return jsonb_build_object(
    'success', true,
    'request_id', v_request.id,
    'admin_viewed_at', v_request.admin_viewed_at,
    'funding_at', v_request.funding_at,
    'status', v_request.status
  );
end
$function$;

revoke all on function public.hwc_admin_mark_afn_deposit_viewed(uuid) from public, anon;
grant execute on function public.hwc_admin_mark_afn_deposit_viewed(uuid) to authenticated;

create or replace function public.hwc_admin_deposit_user_details(
  p_user_ids uuid[],
  p_asset text
)
returns table (
  user_id uuid,
  full_name text,
  email text,
  country text,
  phone text,
  current_balance numeric,
  current_hdc_balance numeric,
  withdrawals_count bigint,
  withdrawn_amount numeric,
  staked_hdc numeric
)
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null or not public.admin_mgmt_has_permission('deposit_management') then
    raise exception 'Deposit management permission required.' using errcode = '42501';
  end if;
  if p_asset not in ('USD', 'AFN') then
    raise exception 'Unsupported deposit asset.';
  end if;

  return query
  select
    p.id,
    coalesce(
      nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''),
      nullif(btrim(p.username), ''),
      'Member'
    )::text,
    u.email::text,
    p.country::text,
    p.mobile_number::text,
    case when p_asset = 'USD'
      then coalesce(w.balance_usd, 0)
      else coalesce(w.balance_afn, 0)
    end,
    coalesce(w.balance_hwc, 0),
    (
      select count(*)::bigint
      from public.withdrawal_requests wr
      where wr.user_id = p.id
        and wr.asset = p_asset
        and wr.status = 'completed'
    ),
    coalesce((
      select sum(coalesce(wr.net_amount, wr.amount))
      from public.withdrawal_requests wr
      where wr.user_id = p.id
        and wr.asset = p_asset
        and wr.status = 'completed'
    ), 0),
    coalesce(w.staked_hwc, 0)
  from unnest(coalesce(p_user_ids, array[]::uuid[])) as requested(id)
  join public.profiles p on p.id = requested.id
  left join auth.users u on u.id = p.id
  left join public.wallets w on w.user_id = p.id;
end
$function$;

revoke all on function public.hwc_admin_deposit_user_details(uuid[], text) from public, anon;
grant execute on function public.hwc_admin_deposit_user_details(uuid[], text) to authenticated;

create or replace function public.hwc_admin_deposit_statistics(
  p_asset text,
  p_period text
)
returns table (
  stat_date date,
  deposits_count bigint,
  deposits_amount numeric,
  withdrawals_count bigint,
  withdrawals_amount numeric
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_today date := (now() at time zone 'Asia/Kabul')::date;
  v_start date;
  v_end date;
begin
  if auth.uid() is null or not public.admin_mgmt_has_permission('deposit_management') then
    raise exception 'Deposit management permission required.' using errcode = '42501';
  end if;
  if p_asset not in ('USD', 'AFN') then
    raise exception 'Unsupported deposit asset.';
  end if;

  case p_period
    when 'today' then
      v_start := v_today;
      v_end := v_today + 1;
    when 'week' then
      v_start := v_today - 6;
      v_end := v_today + 1;
    when 'month' then
      v_start := (date_trunc('month', v_today::timestamp) - interval '1 month')::date;
      v_end := date_trunc('month', v_today::timestamp)::date;
    when 'year' then
      v_start := (date_trunc('year', v_today::timestamp) - interval '1 year')::date;
      v_end := date_trunc('year', v_today::timestamp)::date;
    else
      raise exception 'Unsupported statistics period.';
  end case;

  return query
  with day_list as (
    select generate_series(v_start::timestamp, (v_end - 1)::timestamp, interval '1 day')::date as d
  ),
  deposit_rows as (
    select
      (coalesce(dr.credited_at, dr.created_at) at time zone 'Asia/Kabul')::date as d,
      count(*)::bigint as n,
      sum(dr.amount)::numeric as total
    from public.deposit_requests dr
    where p_asset = 'USD'
      and dr.asset = 'USD'
      and dr.payment_method = 'USDT_BEP20'
      and dr.status = 'approved'
      and coalesce(dr.credited_at, dr.created_at) >= (v_start::timestamp at time zone 'Asia/Kabul')
      and coalesce(dr.credited_at, dr.created_at) < (v_end::timestamp at time zone 'Asia/Kabul')
    group by 1

    union all

    select
      (coalesce(ar.reviewed_at, ar.created_at) at time zone 'Asia/Kabul')::date as d,
      count(*)::bigint as n,
      sum(ar.amount_afn)::numeric as total
    from public.afn_hdc_deposit_requests ar
    where p_asset = 'AFN'
      and ar.status = 'approved'
      and coalesce(ar.reviewed_at, ar.created_at) >= (v_start::timestamp at time zone 'Asia/Kabul')
      and coalesce(ar.reviewed_at, ar.created_at) < (v_end::timestamp at time zone 'Asia/Kabul')
    group by 1
  ),
  deposit_totals as (
    select d, sum(n)::bigint as n, sum(total)::numeric as total
    from deposit_rows group by d
  ),
  withdrawal_totals as (
    select
      (coalesce(wr.completed_at, wr.created_at) at time zone 'Asia/Kabul')::date as d,
      count(*)::bigint as n,
      sum(coalesce(wr.net_amount, wr.amount))::numeric as total
    from public.withdrawal_requests wr
    where wr.asset = p_asset
      and wr.status = 'completed'
      and coalesce(wr.completed_at, wr.created_at) >= (v_start::timestamp at time zone 'Asia/Kabul')
      and coalesce(wr.completed_at, wr.created_at) < (v_end::timestamp at time zone 'Asia/Kabul')
    group by 1
  )
  select
    dl.d,
    coalesce(dt.n, 0)::bigint,
    coalesce(dt.total, 0)::numeric,
    coalesce(wt.n, 0)::bigint,
    coalesce(wt.total, 0)::numeric
  from day_list dl
  left join deposit_totals dt on dt.d = dl.d
  left join withdrawal_totals wt on wt.d = dl.d
  order by dl.d;
end
$function$;

revoke all on function public.hwc_admin_deposit_statistics(text, text) from public, anon;
grant execute on function public.hwc_admin_deposit_statistics(text, text) to authenticated;

create or replace function public.hwc_afn_deposit_move_unseen_to_funding()
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_count integer;
begin
  update public.afn_hdc_deposit_requests
    set funding_at = now(),
        updated_at = now()
    where status = 'pending'
      and admin_viewed_at is null
      and funding_at is null
      and created_at <= now() - interval '24 hours';
  get diagnostics v_count = row_count;
  return v_count;
end
$function$;

revoke all on function public.hwc_afn_deposit_move_unseen_to_funding() from public, anon, authenticated;
grant execute on function public.hwc_afn_deposit_move_unseen_to_funding() to postgres;

do $schedule$
declare
  v_job_id bigint;
begin
  select jobid into v_job_id
  from cron.job
  where jobname = 'hewad-afn-deposit-funding-queue';

  if v_job_id is not null then
    perform cron.unschedule(v_job_id);
  end if;

  perform cron.schedule(
    'hewad-afn-deposit-funding-queue',
    '* * * * *',
    'select public.hwc_afn_deposit_move_unseen_to_funding();'
  );
end
$schedule$;
