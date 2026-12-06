-- HEWAD COIN multi-level referral management.
-- Separate referral ledger; existing staking-profit and Ambassador systems remain independent.
create table if not exists public.referral_levels (
  level_no smallint primary key check (level_no > 0),
  commission_percent numeric(9,4) not null check (commission_percent >= 0 and commission_percent <= 100),
  enabled boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.referral_levels(level_no,commission_percent,enabled)
values (1,5,true),(2,4,true),(3,3,true),(4,2,true),(5,1,true)
on conflict(level_no) do nothing;

create table if not exists public.referral_settings (
  id smallint primary key default 1 check (id=1),
  system_enabled boolean not null default true,
  distribution_enabled boolean not null default true,
  distribution_days smallint not null default 360 check (distribution_days between 1 and 360),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.referral_settings(id) values(1) on conflict(id) do nothing;

create table if not exists public.referral_leader_controls (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  earnings_blocked boolean not null default false,
  block_reason text,
  blocked_by uuid references auth.users(id) on delete set null,
  blocked_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.referral_commission_schedules (
  id uuid primary key default gen_random_uuid(),
  staking_position_id uuid not null,
  staker_id uuid not null,
  leader_id uuid not null,
  level_no smallint not null,
  stake_amount numeric(30,8) not null check(stake_amount > 0),
  commission_percent numeric(9,4) not null check(commission_percent >= 0 and commission_percent <= 100),
  commission_amount numeric(30,8) not null check(commission_amount >= 0),
  duration_days smallint not null check(duration_days between 1 and 360),
  distribution_enabled boolean not null,
  daily_amount numeric(30,8) not null default 0,
  started_on date not null,
  ends_on date not null,
  paid_amount numeric(30,8) not null default 0,
  status text not null default 'active' check(status in ('active','completed','stopped','expired')),
  last_paid_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(staking_position_id,leader_id,level_no)
);
create index if not exists referral_commission_schedules_leader_idx on public.referral_commission_schedules(leader_id,status,created_at desc);
create index if not exists referral_commission_schedules_staker_idx on public.referral_commission_schedules(staker_id,staking_position_id);
create index if not exists referral_commission_schedules_due_idx on public.referral_commission_schedules(status,ends_on,started_on);

create table if not exists public.referral_commission_payments (
  id uuid primary key default gen_random_uuid(),
  schedule_id uuid not null references public.referral_commission_schedules(id) on delete restrict,
  leader_id uuid not null,
  staker_id uuid not null,
  staking_position_id uuid not null,
  level_no smallint not null,
  payment_date date not null,
  amount numeric(30,8) not null check(amount > 0),
  wallet_transaction_id uuid references public.wallet_transactions(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(schedule_id,payment_date)
);
create index if not exists referral_commission_payments_leader_date_idx on public.referral_commission_payments(leader_id,payment_date desc);
create index if not exists referral_commission_payments_position_idx on public.referral_commission_payments(staking_position_id);

create table if not exists public.referral_admin_audit (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_user_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.referral_levels enable row level security;
alter table public.referral_settings enable row level security;
alter table public.referral_leader_controls enable row level security;
alter table public.referral_commission_schedules enable row level security;
alter table public.referral_commission_payments enable row level security;
alter table public.referral_admin_audit enable row level security;
revoke all on public.referral_levels,public.referral_settings,public.referral_leader_controls,
  public.referral_commission_schedules,public.referral_commission_payments,public.referral_admin_audit
from anon,authenticated;

CREATE OR REPLACE FUNCTION private.hwc_award_multilevel_referral_commissions()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_settings public.referral_settings%rowtype;
  v_max_level integer;
  v_days smallint;
  v_principal numeric(30,8);
  v_start date;
begin
  if new.asset<>'HDC' or new.principal<=0 or new.status<>'active'
     or new.deleted_at is not null or new.admin_blocked or new.admin_restricted then
    return new;
  end if;

  select * into v_settings from public.referral_settings where id=1;
  if not found or not v_settings.system_enabled then return new; end if;
  select coalesce(max(level_no),0) into v_max_level from public.referral_levels where enabled;
  if v_max_level=0 then return new; end if;

  v_days:=case when v_settings.distribution_enabled then v_settings.distribution_days else 1 end;
  v_principal:=round(coalesce(new.original_principal,new.principal),8);
  v_start:=(new.started_at at time zone 'UTC')::date;

  with recursive ancestors as (
    select p.referred_by as leader_id,p.id as child_id,1::integer as level_no,
           array[p.id,p.referred_by]::uuid[] as path
      from public.profiles p
     where p.id=new.user_id and p.referred_by is not null
    union all
    select parent.referred_by,parent.id,a.level_no+1,a.path||parent.referred_by
      from ancestors a
      join public.profiles parent on parent.id=a.leader_id
     where a.level_no<v_max_level
       and parent.referred_by is not null
       and not (parent.referred_by=any(a.path))
  )
  insert into public.referral_commission_schedules(
    staking_position_id,staker_id,leader_id,level_no,stake_amount,commission_percent,
    commission_amount,duration_days,distribution_enabled,daily_amount,started_on,ends_on
  )
  select new.id,new.user_id,a.leader_id,a.level_no::smallint,v_principal,l.commission_percent,
         round(v_principal*l.commission_percent/100,8),v_days,v_settings.distribution_enabled,
         case when v_settings.distribution_enabled
              then round((v_principal*l.commission_percent/100)/v_days,8)
              else round(v_principal*l.commission_percent/100,8) end,
         v_start,v_start+(v_days-1)
    from ancestors a
    join public.referral_levels l on l.level_no=a.level_no and l.enabled
   where a.leader_id is not null
     and not exists(
       select 1 from public.profiles child
        where child.id=a.child_id and child.ambassador_referrer_id=a.leader_id
     )
  on conflict(staking_position_id,leader_id,level_no) do nothing;

  if not v_settings.distribution_enabled then
    perform private.hwc_process_referral_commissions(v_start,new.id);
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION private.hwc_process_referral_commissions(p_run_date date DEFAULT CURRENT_DATE, p_position_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_settings public.referral_settings%rowtype;
  v_schedule public.referral_commission_schedules%rowtype;
  v_position record;
  v_amount numeric(30,8);
  v_tx uuid;
  v_processed integer:=0;
  v_total numeric(30,8):=0;
begin
  perform pg_catalog.pg_advisory_xact_lock(77192026,5);
  select * into v_settings from public.referral_settings where id=1;
  if not found or not v_settings.system_enabled then
    return jsonb_build_object('processed',0,'total_paid',0,'reason','referral system disabled');
  end if;

  update public.referral_commission_schedules
     set status='expired',updated_at=now()
   where status='active' and ends_on<p_run_date;

  for v_schedule in
    select s.*
      from public.referral_commission_schedules s
     where s.status='active'
       and (p_position_id is null or s.staking_position_id=p_position_id)
       and (
         (s.distribution_enabled and p_run_date between s.started_on and s.ends_on)
         or (not s.distribution_enabled and s.paid_amount<s.commission_amount)
       )
     order by s.created_at,s.level_no
     for update of s skip locked
  loop
    select sp.status,sp.deleted_at,sp.admin_blocked,sp.admin_restricted,sp.matures_at
      into v_position
      from public.staking_positions sp
     where sp.id=v_schedule.staking_position_id;

    if not found then
      update public.referral_commission_schedules set status='stopped',updated_at=now() where id=v_schedule.id;
      continue;
    end if;
    if v_position.deleted_at is not null
       or v_position.admin_blocked
       or v_position.admin_restricted
       or v_position.matures_at::date<p_run_date
       or v_position.status in ('blocked','completed','reset','cancelled') then
      update public.referral_commission_schedules set status='stopped',updated_at=now() where id=v_schedule.id;
      continue;
    end if;
    if v_position.status is distinct from 'active' then
      continue;
    end if;

    if exists(select 1 from public.referral_leader_controls c where c.user_id=v_schedule.leader_id and c.earnings_blocked) then
      continue;
    end if;
    if not exists(
      select 1 from public.staking_positions lp
       where lp.user_id=v_schedule.leader_id
         and lp.asset='HDC' and lp.status='active'
         and lp.deleted_at is null and not lp.admin_blocked and not lp.admin_restricted
         and lp.matures_at::date>=p_run_date
    ) then
      continue;
    end if;
    if not exists(select 1 from public.referral_levels l where l.level_no=v_schedule.level_no and l.enabled) then
      continue;
    end if;

    if v_schedule.distribution_enabled then
      if exists(select 1 from public.referral_commission_payments p where p.schedule_id=v_schedule.id and p.payment_date=p_run_date) then
        continue;
      end if;
      if p_run_date=v_schedule.ends_on then
        v_amount:=round(v_schedule.commission_amount-v_schedule.paid_amount,8);
      else
        v_amount:=v_schedule.daily_amount;
      end if;
    else
      v_amount:=round(v_schedule.commission_amount-v_schedule.paid_amount,8);
    end if;

    if v_amount<=0 then
      update public.referral_commission_schedules
         set status='completed',updated_at=now()
       where id=v_schedule.id;
      continue;
    end if;

    insert into public.wallets(user_id) values(v_schedule.leader_id) on conflict(user_id) do nothing;
    perform 1 from public.wallets w where w.user_id=v_schedule.leader_id for update;
    update public.wallets
       set balance_hwc=balance_hwc+v_amount,updated_at=now()
     where user_id=v_schedule.leader_id;

    insert into public.wallet_transactions(
      user_id,asset,amount,transaction_type,status,description,reference,created_by
    ) values (
      v_schedule.leader_id,'HDC',v_amount,'referral_reward','completed',
      'Referral commission · Level '||v_schedule.level_no::text,
      'referral:'||v_schedule.id::text||':'||p_run_date::text,
      v_schedule.staker_id
    ) returning id into v_tx;

    insert into public.referral_commission_payments(
      schedule_id,leader_id,staker_id,staking_position_id,level_no,payment_date,amount,wallet_transaction_id
    ) values (
      v_schedule.id,v_schedule.leader_id,v_schedule.staker_id,v_schedule.staking_position_id,
      v_schedule.level_no,p_run_date,v_amount,v_tx
    );

    update public.referral_commission_schedules
       set paid_amount=round(paid_amount+v_amount,8),
           last_paid_date=p_run_date,
           status=case when paid_amount+v_amount>=commission_amount then 'completed' else status end,
           updated_at=now()
     where id=v_schedule.id;

    v_processed:=v_processed+1;
    v_total:=v_total+v_amount;
  end loop;

  return jsonb_build_object('processed',v_processed,'total_paid',round(v_total,8),'payment_date',p_run_date);
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_blocked_leaders()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_result jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then
    raise exception 'Referral management permission required.';
  end if;
  with recursive tree as (
    select p.id as member_id,p.referred_by as leader_id,1::integer as level_no,array[p.id]::uuid[] as path
      from public.profiles p where p.referred_by is not null
    union all
    select t.member_id,parent.referred_by,t.level_no+1,t.path||parent.id
      from tree t join public.profiles parent on parent.id=t.leader_id
     where t.level_no<coalesce((select max(level_no) from public.referral_levels),5)
       and parent.referred_by is not null and not(parent.id=any(t.path))
  ), counts as (
    select t.leader_id,count(distinct t.member_id)::integer total_referrals,
      count(distinct t.member_id) filter(where m.account_status='active' and exists(
        select 1 from public.staking_positions sp where sp.user_id=m.id and sp.asset='HDC'
          and sp.status='active' and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted
      ))::integer active_referrals
    from tree t join public.profiles m on m.id=t.member_id group by t.leader_id
  ), paid as (
    select leader_id,sum(amount) total_commission from public.referral_commission_payments group by leader_id
  )
  select coalesce(jsonb_agg(to_jsonb(x) order by x.active_referrals desc,x.total_commission desc,x.created_at desc),'[]'::jsonb)
    into v_result
    from (
      select p.id as user_id,trim(coalesce(p.first_name,'')||' '||coalesce(p.last_name,'')) as full_name,
        u.email,p.referral_code,c.total_referrals,c.active_referrals,coalesce(pa.total_commission,0) total_commission,
        true as earnings_blocked,p.created_at
      from counts c join public.profiles p on p.id=c.leader_id
      join auth.users u on u.id=p.id
      join public.referral_leader_controls lc on lc.user_id=p.id and lc.earnings_blocked
      left join paid pa on pa.leader_id=p.id
      order by c.active_referrals desc,coalesce(pa.total_commission,0) desc,p.created_at desc
      limit 500
    ) x;
  return v_result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_get_settings()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_settings public.referral_settings%rowtype; v_levels jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then raise exception 'Referral management permission required.'; end if;
  select * into v_settings from public.referral_settings where id=1;
  select coalesce(jsonb_agg(jsonb_build_object('level',level_no,'percent',commission_percent,'enabled',enabled) order by level_no),'[]'::jsonb)
    into v_levels from public.referral_levels;
  return jsonb_build_object('system_enabled',v_settings.system_enabled,
    'distribution_enabled',v_settings.distribution_enabled,'distribution_days',v_settings.distribution_days,'levels',v_levels);
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_history(p_limit integer DEFAULT 100)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_result jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then raise exception 'Referral management permission required.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',cp.id,'leader_id',cp.leader_id,'leader_name',trim(coalesce(lp.first_name,'')||' '||coalesce(lp.last_name,'')),
    'staker_id',cp.staker_id,'staker_name',trim(coalesce(sp.first_name,'')||' '||coalesce(sp.last_name,'')),
    'position_id',cp.staking_position_id,'level',cp.level_no,'date',cp.payment_date,
    'amount',cp.amount,'transaction_id',cp.wallet_transaction_id
  ) order by cp.payment_date desc,cp.created_at desc),'[]'::jsonb)
  into v_result
  from (
    select * from public.referral_commission_payments order by payment_date desc,created_at desc
    limit greatest(1,least(coalesce(p_limit,100),500))
  ) cp
  left join public.profiles lp on lp.id=cp.leader_id
  left join public.profiles sp on sp.id=cp.staker_id;
  return v_result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_leader_detail(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_result jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then raise exception 'Referral management permission required.'; end if;
  with recursive tree as (
    select p.id,p.first_name,p.last_name,p.referral_code,p.account_status,p.created_at,
      1::integer as level_no,array[p.id]::uuid[] as path
    from public.profiles p where p.referred_by=p_user_id
    union all
    select c.id,c.first_name,c.last_name,c.referral_code,c.account_status,c.created_at,
      t.level_no+1,t.path||c.id
    from tree t join public.profiles c on c.referred_by=t.id
    where t.level_no<coalesce((select max(level_no) from public.referral_levels),5)
      and not(c.id=any(t.path))
  )
  select jsonb_build_object(
    'user_id',p.id,'full_name',trim(coalesce(p.first_name,'')||' '||coalesce(p.last_name,'')),
    'email',u.email,'referral_code',p.referral_code,'account_status',p.account_status,
    'created_at',p.created_at,'earnings_blocked',coalesce(lc.earnings_blocked,false),
    'total_referrals',(select count(*) from tree),
    'active_positions',(select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.asset='HDC'
       and sp.status='active' and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted),
    'total_commission',(select coalesce(sum(cp.amount),0) from public.referral_commission_payments cp where cp.leader_id=p.id),
    'pending_commission',(select coalesce(sum(s.commission_amount-s.paid_amount),0) from public.referral_commission_schedules s where s.leader_id=p.id and s.status='active'),
    'members',(select coalesce(jsonb_agg(jsonb_build_object('user_id',m.id,'name',trim(coalesce(m.first_name,'')||' '||coalesce(m.last_name,'')),
       'referral_code',m.referral_code,'level',m.level_no,'account_status',m.account_status,
       'active_positions',(select count(*) from public.staking_positions sp where sp.user_id=m.id and sp.asset='HDC' and sp.status='active'
          and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted)
    ) order by m.level_no,m.created_at desc),'[]'::jsonb) from tree m)
  ) into v_result
  from public.profiles p join auth.users u on u.id=p.id
  left join public.referral_leader_controls lc on lc.user_id=p.id
  where p.id=p_user_id;
  return v_result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_leaders(p_search_type text DEFAULT 'email'::text, p_search text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_result jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then raise exception 'Referral management permission required.'; end if;
  with recursive tree as (
    select p.id as member_id,p.referred_by as leader_id,1::integer as level_no,array[p.id]::uuid[] as path
      from public.profiles p where p.referred_by is not null
    union all
    select t.member_id,parent.referred_by,t.level_no+1,t.path||parent.id
      from tree t join public.profiles parent on parent.id=t.leader_id
     where t.level_no<coalesce((select max(level_no) from public.referral_levels),5)
       and parent.referred_by is not null and not(parent.id=any(t.path))
  ), counts as (
    select t.leader_id,count(distinct t.member_id)::integer total_referrals,
      count(distinct t.member_id) filter(where m.account_status='active' and exists(
        select 1 from public.staking_positions sp where sp.user_id=m.id and sp.asset='HDC'
          and sp.status='active' and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted
      ))::integer active_referrals
    from tree t join public.profiles m on m.id=t.member_id group by t.leader_id
  ), paid as (
    select leader_id,sum(amount) total_commission from public.referral_commission_payments group by leader_id
  )
  select coalesce(jsonb_agg(to_jsonb(x) order by x.active_referrals desc,x.total_commission desc,x.created_at desc),'[]'::jsonb)
    into v_result
    from (
      select p.id as user_id,trim(coalesce(p.first_name,'')||' '||coalesce(p.last_name,'')) as full_name,
        u.email,p.referral_code,c.total_referrals,c.active_referrals,coalesce(pa.total_commission,0) total_commission,
        coalesce(lc.earnings_blocked,false) earnings_blocked,p.created_at
      from counts c join public.profiles p on p.id=c.leader_id
      join auth.users u on u.id=p.id
      left join paid pa on pa.leader_id=p.id
      left join public.referral_leader_controls lc on lc.user_id=p.id
      where nullif(trim(coalesce(p_search,'')),'') is null
        or (lower(coalesce(p_search_type,'email'))='email' and lower(coalesce(u.email,'')) like '%'||lower(trim(p_search))||'%')
        or (lower(coalesce(p_search_type,'email')) in ('referral','referral_code') and lower(p.referral_code) like '%'||lower(trim(p_search))||'%')
      order by c.active_referrals desc,coalesce(pa.total_commission,0) desc,p.created_at desc
      limit 50
    ) x;
  return v_result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_members(p_leader_id uuid DEFAULT NULL::uuid, p_search text DEFAULT NULL::text, p_level smallint DEFAULT NULL::smallint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_result jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then raise exception 'Referral management permission required.'; end if;
  with recursive tree as (
    select p.id as member_id,p.referred_by as leader_id,1::integer level_no,array[p.id]::uuid[] path
      from public.profiles p
     where p.referred_by is not null and (p_leader_id is null or p.referred_by=p_leader_id)
    union all
    select t.member_id,parent.referred_by,t.level_no+1,t.path||parent.id
      from tree t join public.profiles parent on parent.id=t.leader_id
     where t.level_no<coalesce((select max(level_no) from public.referral_levels),5)
       and parent.referred_by is not null and not(parent.id=any(t.path))
       and (p_leader_id is null or parent.id<>p_leader_id)
  )
  select coalesce(jsonb_agg(to_jsonb(x) order by x.level_no,x.created_at desc),'[]'::jsonb)
    into v_result
    from (
      select t.member_id as user_id,t.leader_id,t.level_no,p.first_name,p.last_name,p.referral_code,u.email,
        trim(coalesce(lp.first_name,'')||' '||coalesce(lp.last_name,'')) as leader_name,lu.email as leader_email,
        p.account_status,p.created_at,
        (select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.asset='HDC'
          and sp.status='active' and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted) active_positions,
        coalesce((select sum(s.principal) from public.staking_positions s where s.user_id=p.id and s.asset='HDC'
          and s.status='active' and s.deleted_at is null and not s.admin_blocked and not s.admin_restricted),0) active_staked_hdc,
        coalesce((select sum(cp.amount) from public.referral_commission_payments cp
          where cp.leader_id=t.leader_id and cp.staker_id=p.id),0) paid_commission
      from tree t join public.profiles p on p.id=t.member_id join auth.users u on u.id=p.id
      left join public.profiles lp on lp.id=t.leader_id left join auth.users lu on lu.id=t.leader_id
      where (p_level is null or t.level_no=p_level)
        and (nullif(trim(coalesce(p_search,'')),'') is null or lower(coalesce(u.email,'')) like '%'||lower(trim(p_search))||'%'
          or lower(p.referral_code) like '%'||lower(trim(p_search))||'%'
          or lower(coalesce(p.first_name,'')||' '||coalesce(p.last_name,'')) like '%'||lower(trim(p_search))||'%')
      order by t.level_no,p.created_at desc limit 500
    ) x;
  return v_result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_save_level(p_level smallint, p_percent numeric, p_enabled boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.admin_mgmt_has_permission('referral_management') then raise exception 'Referral management permission required.'; end if;
  if p_level<1 or p_percent<0 or p_percent>100 then raise exception 'Invalid level or commission percentage.'; end if;
  insert into public.referral_levels(level_no,commission_percent,enabled,updated_by,updated_at)
  values(p_level,round(p_percent,4),p_enabled,auth.uid(),now())
  on conflict(level_no) do update set commission_percent=excluded.commission_percent,
    enabled=excluded.enabled,updated_by=auth.uid(),updated_at=now();
  insert into public.referral_admin_audit(actor_id,action,details)
  values(auth.uid(),'level_saved',jsonb_build_object('level',p_level,'percent',p_percent,'enabled',p_enabled));
  return jsonb_build_object('success',true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_save_settings(p_system_enabled boolean, p_distribution_enabled boolean, p_days integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.admin_mgmt_has_permission('referral_management') then raise exception 'Referral management permission required.'; end if;
  if p_days<1 or p_days>360 then raise exception 'Distribution days must be between 1 and 360.'; end if;
  update public.referral_settings set system_enabled=p_system_enabled,
    distribution_enabled=p_distribution_enabled,distribution_days=p_days,
    updated_by=auth.uid(),updated_at=now() where id=1;
  insert into public.referral_admin_audit(actor_id,action,details)
  values(auth.uid(),'referral_settings_saved',jsonb_build_object('system_enabled',p_system_enabled,
    'distribution_enabled',p_distribution_enabled,'days',p_days));
  return jsonb_build_object('success',true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_send_message(p_user_id uuid, p_title text, p_message text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.admin_mgmt_has_permission('referral_management') then raise exception 'Referral management permission required.'; end if;
  if length(trim(coalesce(p_title,'')))<2 or length(trim(coalesce(p_message,'')))<2 then raise exception 'Enter a title and message.'; end if;
  insert into public.notifications(user_id,title,body,notification_type)
  values(p_user_id,left(trim(p_title),120),left(trim(p_message),3000),'referral_admin_message');
  insert into public.referral_admin_audit(actor_id,action,target_user_id,details)
  values(auth.uid(),'leader_message_sent',p_user_id,jsonb_build_object('title',left(trim(p_title),120)));
  return jsonb_build_object('success',true);
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_set_leader_block(p_user_id uuid, p_blocked boolean, p_reason text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.admin_mgmt_has_permission('referral_management') then raise exception 'Referral management permission required.'; end if;
  insert into public.referral_leader_controls(user_id,earnings_blocked,block_reason,blocked_by,blocked_at,updated_at)
  values(p_user_id,p_blocked,nullif(trim(coalesce(p_reason,'')),''),case when p_blocked then auth.uid() else null end,
         case when p_blocked then now() else null end,now())
  on conflict(user_id) do update set earnings_blocked=excluded.earnings_blocked,
    block_reason=case when excluded.earnings_blocked then excluded.block_reason else null end,
    blocked_by=case when excluded.earnings_blocked then auth.uid() else null end,
    blocked_at=case when excluded.earnings_blocked then now() else null end,updated_at=now();
  insert into public.referral_admin_audit(actor_id,action,target_user_id,details)
  values(auth.uid(),case when p_blocked then 'leader_earnings_blocked' else 'leader_earnings_unblocked' end,p_user_id,
    jsonb_build_object('reason',p_reason));
  return jsonb_build_object('success',true,'blocked',p_blocked);
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_stats(p_period text DEFAULT 'all'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_start date; v_paid numeric(30,8); v_pending numeric(30,8); v_leaders integer; v_members integer; v_active integer; v_result jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then raise exception 'Referral management permission required.'; end if;
  v_start:=case lower(coalesce(p_period,'all'))
    when 'day' then current_date when 'week' then current_date-6
    when 'month' then date_trunc('month',current_date)::date
    when 'year' then date_trunc('year',current_date)::date else null end;
  select coalesce(sum(amount),0) into v_paid from public.referral_commission_payments
    where v_start is null or payment_date>=v_start;
  select coalesce(sum(commission_amount-paid_amount),0) into v_pending from public.referral_commission_schedules
    where status='active' and (v_start is null or created_at::date>=v_start);
  select count(distinct leader_id) into v_leaders from public.referral_commission_schedules;
  select count(distinct staker_id) into v_members from public.referral_commission_schedules;
  select count(distinct s.staker_id) into v_active from public.referral_commission_schedules s
    join public.staking_positions p on p.id=s.staking_position_id
   where s.status='active' and p.status='active' and p.deleted_at is null and not p.admin_blocked and not p.admin_restricted;
  select jsonb_build_object('period',coalesce(p_period,'all'),'total_leaders',v_leaders,
    'referral_members',v_members,'active_referrals',v_active,'paid_commission',v_paid,
    'pending_commission',v_pending,'scheduled_commission',(select coalesce(sum(commission_amount),0) from public.referral_commission_schedules
      where v_start is null or created_at::date>=v_start),
    'daily_payments',(select count(*) from public.referral_commission_payments where payment_date=current_date),
    'year_payments',(select coalesce(sum(amount),0) from public.referral_commission_payments where payment_date>=date_trunc('year',current_date)::date)
  ) into v_result;
  return v_result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_referral_member_dashboard()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid:=auth.uid();
  v_code text;
  v_members jsonb;
  v_history jsonb;
  v_levels jsonb;
  v_paid numeric(30,8);
  v_pending numeric(30,8);
  v_count integer;
  v_active integer;
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;
  select p.referral_code into v_code from public.profiles p where p.id=v_uid;
  with recursive tree as (
    select p.id,p.first_name,p.last_name,p.referral_code,p.account_status,p.created_at,
           1::integer as level_no,array[p.id]::uuid[] as path
      from public.profiles p where p.referred_by=v_uid
    union all
    select c.id,c.first_name,c.last_name,c.referral_code,c.account_status,c.created_at,
           t.level_no+1,t.path||c.id
      from tree t join public.profiles c on c.referred_by=t.id
     where t.level_no<coalesce((select max(level_no) from public.referral_levels),5)
       and not(c.id=any(t.path))
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',x.id,'first_name',x.first_name,'last_name',x.last_name,'referral_code',x.referral_code,
    'account_status',x.account_status,'created_at',x.created_at,'level',x.level_no,
    'active_positions',x.active_positions,'stake_total',x.stake_total,
    'commission_paid',x.commission_paid
  ) order by x.level_no,x.created_at desc),'[]'::jsonb),
  count(*)::integer,
  count(*) filter(where x.account_status='active' and x.active_positions>0)::integer
  into v_members,v_count,v_active
  from (
    select t.*,
      (select count(*) from public.staking_positions sp where sp.user_id=t.id and sp.asset='HDC'
        and sp.status='active' and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted) as active_positions,
      coalesce((select sum(sp.principal) from public.staking_positions sp where sp.user_id=t.id and sp.asset='HDC'
        and sp.status='active' and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted),0) as stake_total,
      coalesce((select sum(cp.amount) from public.referral_commission_payments cp
        where cp.leader_id=v_uid and cp.staker_id=t.id),0) as commission_paid
    from tree t
  ) x;

  select coalesce(sum(p.amount),0) into v_paid
    from public.referral_commission_payments p where p.leader_id=v_uid;
  select coalesce(sum(s.commission_amount-s.paid_amount),0) into v_pending
    from public.referral_commission_schedules s
   where s.leader_id=v_uid and s.status='active';

  select coalesce(jsonb_agg(jsonb_build_object(
    'level',l.level_no,'percent',l.commission_percent,'enabled',l.enabled,
    'paid',coalesce(pa.paid,0),'pending',coalesce(pe.pending,0)
  ) order by l.level_no),'[]'::jsonb)
  into v_levels
  from public.referral_levels l
  left join (
    select p.level_no,sum(p.amount) paid
      from public.referral_commission_payments p
     where p.leader_id=v_uid group by p.level_no
  ) pa on pa.level_no=l.level_no
  left join (
    select s.level_no,sum(s.commission_amount-s.paid_amount) pending
      from public.referral_commission_schedules s
     where s.leader_id=v_uid and s.status='active' group by s.level_no
  ) pe on pe.level_no=l.level_no;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'staker_id',p.staker_id,'staker_name',trim(coalesce(pr.first_name,'')||' '||coalesce(pr.last_name,'')),
    'level',p.level_no,'amount',p.amount,'payment_date',p.payment_date,
    'position_id',p.staking_position_id
  ) order by p.payment_date desc,p.created_at desc),'[]'::jsonb)
  into v_history
  from (
    select * from public.referral_commission_payments
     where leader_id=v_uid order by payment_date desc,created_at desc limit 50
  ) p left join public.profiles pr on pr.id=p.staker_id;

  return jsonb_build_object(
    'referral_code',v_code,'total_referrals',coalesce(v_count,0),'active_referrals',coalesce(v_active,0),
    'commission_paid',v_paid,'commission_pending',v_pending,
    'members',v_members,'levels',v_levels,'history',v_history
  );
end;
$function$;


revoke all on function private.hwc_process_referral_commissions(date,uuid) from public,anon,authenticated;
revoke all on function private.hwc_award_multilevel_referral_commissions() from public,anon,authenticated;
revoke all on function public.hwc_referral_member_dashboard() from public,anon;
revoke all on function public.hwc_admin_referral_get_settings() from public,anon;
revoke all on function public.hwc_admin_referral_leaders(text,text) from public,anon;
revoke all on function public.hwc_admin_referral_blocked_leaders() from public,anon;
revoke all on function public.hwc_admin_referral_leader_detail(uuid) from public,anon;
revoke all on function public.hwc_admin_referral_set_leader_block(uuid,boolean,text) from public,anon;
revoke all on function public.hwc_admin_referral_send_message(uuid,text,text) from public,anon;
revoke all on function public.hwc_admin_referral_save_level(smallint,numeric,boolean) from public,anon;
revoke all on function public.hwc_admin_referral_save_settings(boolean,boolean,integer) from public,anon;
revoke all on function public.hwc_admin_referral_members(uuid,text,smallint) from public,anon;
revoke all on function public.hwc_admin_referral_history(integer) from public,anon;
revoke all on function public.hwc_admin_referral_stats(text) from public,anon;
grant execute on function public.hwc_referral_member_dashboard() to authenticated;
grant execute on function public.hwc_admin_referral_get_settings() to authenticated;
grant execute on function public.hwc_admin_referral_leaders(text,text) to authenticated;
grant execute on function public.hwc_admin_referral_blocked_leaders() to authenticated;
grant execute on function public.hwc_admin_referral_leader_detail(uuid) to authenticated;
grant execute on function public.hwc_admin_referral_set_leader_block(uuid,boolean,text) to authenticated;
grant execute on function public.hwc_admin_referral_send_message(uuid,text,text) to authenticated;
grant execute on function public.hwc_admin_referral_save_level(smallint,numeric,boolean) to authenticated;
grant execute on function public.hwc_admin_referral_save_settings(boolean,boolean,integer) to authenticated;
grant execute on function public.hwc_admin_referral_members(uuid,text,smallint) to authenticated;
grant execute on function public.hwc_admin_referral_history(integer) to authenticated;
grant execute on function public.hwc_admin_referral_stats(text) to authenticated;

drop trigger if exists trg_award_simple_referral_commissions on public.staking_positions;
drop trigger if exists trg_hwc_referral_multilevel_commissions on public.staking_positions;
create trigger trg_hwc_referral_multilevel_commissions
after insert on public.staking_positions
for each row execute function private.hwc_award_multilevel_referral_commissions();

select cron.unschedule(jobid) from cron.job where jobname='hewad-referral-daily-commissions';
select cron.schedule('hewad-referral-daily-commissions','59 23 * * *',
  'select private.hwc_process_referral_commissions(current_date,null);');
