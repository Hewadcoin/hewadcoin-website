
alter table public.staking_positions
  drop constraint if exists staking_positions_status_check;
alter table public.staking_positions
  add constraint staking_positions_status_check
  check (status = any (array['active','unlock_pending','blocked','unblock_pending','held','completed','reset','cancelled','deleted','burned']::text[]));

alter table public.staking_positions
  add column if not exists burned_at timestamptz,
  add column if not exists burned_amount numeric(30,8);

create table if not exists private.hwc_burn_wallet_ledger (
  id uuid primary key default gen_random_uuid(),
  position_id uuid not null unique,
  member_id uuid not null,
  member_name text,
  plan_name text not null,
  asset text not null default 'HDC' check (asset='HDC'),
  amount numeric(30,8) not null check (amount>0),
  started_at timestamptz not null,
  matures_at timestamptz not null,
  burned_at timestamptz not null default clock_timestamp(),
  wallet_transaction_id uuid,
  details jsonb not null default '{}'::jsonb
);
create index if not exists hwc_burn_wallet_ledger_burned_at_idx
  on private.hwc_burn_wallet_ledger (burned_at desc);
alter table private.hwc_burn_wallet_ledger enable row level security;
revoke all on private.hwc_burn_wallet_ledger from public, anon, authenticated;

create or replace function private.hwc_burn_matured_staking_position(
  p_position_id uuid,
  p_actor_id uuid default null
) returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  p public.staking_positions%rowtype;
  v_amount numeric(30,8);
  v_tx uuid;
  v_member_name text;
begin
  select * into p
  from public.staking_positions
  where id=p_position_id
    and asset='HDC'
    and duration_days=360
    and matures_at<=clock_timestamp()
    and status in ('active','unlock_pending','blocked','unblock_pending','held','deleted')
  for update;

  if not found then return false; end if;
  if p.status='deleted' and coalesce(p.deleted_from_status,'') in ('completed','reset','cancelled') then
    return false;
  end if;
  if p.unlock_transaction_id is not null then
    raise exception 'Matured position has a prior wallet return transaction; manual reconciliation is required.';
  end if;
  if exists (select 1 from private.hwc_burn_wallet_ledger l where l.position_id=p.id) then
    return false;
  end if;

  v_amount := round(coalesce(p.original_principal,p.principal),8);
  if v_amount<=0 then raise exception 'Invalid staking principal for burn.'; end if;

  perform 1 from public.wallets where user_id=p.user_id for update;
  update public.wallets
     set staked_hwc=staked_hwc-v_amount,
         updated_at=clock_timestamp()
   where user_id=p.user_id and staked_hwc>=v_amount;
  if not found then
    raise exception 'Staked HDC wallet balance does not match the matured position. No burn was recorded.';
  end if;

  v_tx:=gen_random_uuid();
  insert into public.wallet_transactions(
    id,user_id,asset,amount,transaction_type,status,description,reference,created_by
  ) values (
    v_tx,p.user_id,'HDC',-v_amount,'debit','completed',
    'HDC burned after 360-day staking maturity',p.id::text,p_actor_id
  );

  select concat_ws(' ',pr.first_name,pr.last_name)
    into v_member_name
  from public.profiles pr where pr.id=p.user_id;

  insert into private.hwc_burn_wallet_ledger(
    position_id,member_id,member_name,plan_name,asset,amount,
    started_at,matures_at,burned_at,wallet_transaction_id,details
  ) values (
    p.id,p.user_id,nullif(v_member_name,''),p.plan_name,'HDC',v_amount,
    p.started_at,p.matures_at,clock_timestamp(),v_tx,
    jsonb_build_object('original_principal',p.original_principal,
                       'principal_at_burn',p.principal,
                       'previous_status',p.status,
                       'actor_id',p_actor_id,
                       'rule','360-day maturity burn; no member or admin credit')
  );

  update public.staking_positions
     set status='burned',
         burned_at=clock_timestamp(),
         burned_amount=v_amount,
         review_action='maturity_burn',
         review_note='Automatically burned at 360-day maturity'
   where id=p.id;

  insert into private.staking_admin_audit(position_id,member_id,actor_id,action,note,details)
  values (
    p.id,p.user_id,p_actor_id,'maturity_burn',
    'Entire HDC principal burned at 360-day maturity',
    jsonb_build_object('burned_amount',v_amount,'wallet_transaction_id',v_tx,
                       'previous_status',p.status,'burned_at',clock_timestamp())
  );

  insert into public.notifications(user_id,title,body,notification_type)
  values (
    p.user_id,
    'HDC staking position expired',
    v_amount::text||' HDC was burned at the end of the 360-day position. No HDC was returned to your available balance.',
    'staking_position_burned'
  );

  return true;
end;
$function$;
revoke all on function private.hwc_burn_matured_staking_position(uuid,uuid) from public,anon,authenticated;

create or replace function private.hwc_process_matured_stakes()
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
declare
  p record;
  v_count integer:=0;
begin
  for p in
    select sp.id
    from public.staking_positions sp
    where sp.asset='HDC'
      and sp.duration_days=360
      and sp.matures_at<=clock_timestamp()
      and sp.status in ('active','unlock_pending','blocked','unblock_pending','held','deleted')
      and not exists (
        select 1 from private.hwc_burn_wallet_ledger l where l.position_id=sp.id
      )
    order by sp.matures_at
    for update skip locked
  loop
    if private.hwc_burn_matured_staking_position(p.id,null) then
      v_count:=v_count+1;
    end if;
  end loop;
  return v_count;
end;
$function$;
revoke all on function private.hwc_process_matured_stakes() from public,anon,authenticated;

create or replace function private.hwc_settle_matured_stakes()
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid:=(select auth.uid());
  p record;
  v_count integer:=0;
begin
  if v_uid is null then raise exception 'Authentication required.' using errcode='42501'; end if;
  for p in
    select id from public.staking_positions
    where user_id=v_uid and asset='HDC' and duration_days=360
      and matures_at<=clock_timestamp()
      and status in ('active','unlock_pending','blocked','unblock_pending','held','deleted')
    order by matures_at
    for update skip locked
  loop
    if private.hwc_burn_matured_staking_position(p.id,v_uid) then
      v_count:=v_count+1;
    end if;
  end loop;
  return v_count;
end;
$function$;
revoke all on function private.hwc_settle_matured_stakes() from public,anon;
grant execute on function private.hwc_settle_matured_stakes() to authenticated;

create or replace function private.hwc_notify_all_matured_staking_positions()
returns integer
language sql
security definer
set search_path to ''
as $function$
  select private.hwc_process_matured_stakes();
$function$;
revoke all on function private.hwc_notify_all_matured_staking_positions() from public,anon,authenticated;

create or replace function private.hwc_request_staking_unlock(p_position_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  u uuid:=(select auth.uid());
  p public.staking_positions%rowtype;
  n text;
begin
  if u is null then raise exception 'Authentication required.'; end if;
  select * into p from public.staking_positions where id=p_position_id and user_id=u for update;
  if not found then raise exception 'Staking position not found.'; end if;
  if p.status<>'active' then raise exception 'This position is not available for an unlock request.'; end if;
  if p.matures_at<=clock_timestamp() then
    perform private.hwc_burn_matured_staking_position(p.id,u);
    return jsonb_build_object('position_id',p.id,'status','burned','burned_amount',p.original_principal);
  end if;
  update public.staking_positions set status='unlock_pending',unlock_requested_at=clock_timestamp()
  where id=p.id and status='active';
  select concat_ws(' ',first_name,last_name) into n from public.profiles where id=u;
  insert into public.notifications(user_id,title,body,notification_type)
  values(u,'Staking unlock request submitted','Your unlock request is pending administrator approval. Your HDC remains locked.','staking_unlock_request');
  insert into public.notifications(user_id,title,body,notification_type)
  values(null,'New staking unlock request',coalesce(n,'A member')||' submitted an unlock request for '||p.original_principal::text||' HDC.','staking_unlock_request');
  return jsonb_build_object('position_id',p.id,'status','unlock_pending','requested_at',clock_timestamp());
end;
$function$;

create or replace function private.hwc_admin_burn_wallet_report()
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user uuid:=(select auth.uid());
  v_result jsonb;
begin
  if v_user is null or not (
    public.admin_mgmt_has_permission('position_management')
    or public.admin_mgmt_has_permission('staking_management')
  ) then
    raise exception 'Authorized staking administrator access required.' using errcode='42501';
  end if;

  select jsonb_build_object(
    'total_staked_hdc',coalesce((
      select sum(abs(wt.amount)) from public.wallet_transactions wt
      where wt.asset='HDC' and wt.transaction_type='debit'
        and wt.description='HDC Digital Staking principal locked'
        and wt.status='completed'
    ),0),
    'total_purchased_hdc',coalesce((
      select sum(wt.amount) from public.wallet_transactions wt
      where wt.asset='HDC' and wt.transaction_type='credit'
        and wt.description='Asset conversion received (fee deducted)'
        and wt.status='completed'
    ),0),
    'total_sold_hdc',coalesce((
      select sum(abs(wt.amount)) from public.wallet_transactions wt
      where wt.asset='HDC' and wt.transaction_type='debit'
        and wt.description='Asset conversion amount (after fee)'
        and wt.status='completed'
    ),0),
    'total_swapped_hdc',coalesce((
      select sum(abs(wt.amount)) from public.wallet_transactions wt
      where wt.asset='HDC' and wt.transaction_type='debit'
        and wt.description='AFN Wallet swap · gross input'
        and wt.status='completed'
    ),0),
    'deposited_by_asset',coalesce((
      select jsonb_object_agg(d.asset,d.total_amount)
      from (
        select wt.asset,sum(abs(wt.amount)) total_amount
        from public.wallet_transactions wt
        where wt.transaction_type='deposit' and wt.status='completed'
        group by wt.asset
      ) d
    ),'{}'::jsonb),
    'withdrawn_by_asset',coalesce((
      select jsonb_object_agg(w.asset,w.total_amount)
      from (
        select wr.asset,sum(wr.amount) total_amount
        from public.withdrawal_requests wr
        where wr.completed_at is not null
        group by wr.asset
      ) w
    ),'{}'::jsonb),
    'expired_positions',(select count(*) from private.hwc_burn_wallet_ledger),
    'burned_hdc',coalesce((select sum(amount) from private.hwc_burn_wallet_ledger),0),
    'burn_records',coalesce((
      select jsonb_agg(jsonb_build_object(
        'position_id',l.position_id,'member_id',l.member_id,
        'member_name',l.member_name,'plan_name',l.plan_name,
        'amount',l.amount,'started_at',l.started_at,
        'matures_at',l.matures_at,'burned_at',l.burned_at,
        'wallet_transaction_id',l.wallet_transaction_id
      ) order by l.burned_at desc)
      from (
        select * from private.hwc_burn_wallet_ledger
        order by burned_at desc limit 100
      ) l
    ),'[]'::jsonb),
    'recent_activity',coalesce((
      select jsonb_agg(jsonb_build_object(
        'member_name',coalesce(nullif(concat_ws(' ',pr.first_name,pr.last_name),''),'Member'),
        'asset',wt.asset,'amount',wt.amount,'transaction_type',wt.transaction_type,
        'description',wt.description,'created_at',wt.created_at
      ) order by wt.created_at desc)
      from (
        select * from public.wallet_transactions
        order by created_at desc limit 100
      ) wt
      left join public.profiles pr on pr.id=wt.user_id
    ),'[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$function$;

create or replace function public.hwc_admin_burn_wallet_report()
returns jsonb
language sql
security definer
set search_path to ''
as $function$
  select private.hwc_admin_burn_wallet_report();
$function$;
revoke all on function private.hwc_admin_burn_wallet_report() from public,anon,authenticated;
revoke all on function public.hwc_admin_burn_wallet_report() from public,anon;
grant execute on function public.hwc_admin_burn_wallet_report() to authenticated;

create or replace function private.hwc_guard_matured_staking_credit()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_position public.staking_positions%rowtype;
begin
  if new.asset='HDC' and new.transaction_type='credit' and new.amount>0 and new.reference is not null then
    select * into v_position
    from public.staking_positions
    where id::text=new.reference
      and matures_at<=clock_timestamp()
      and status not in ('burned','completed','reset','cancelled');
    if found then
      raise exception 'Matured HDC staking principal cannot be credited. The position must be burned.';
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists hwc_guard_matured_staking_credit on public.wallet_transactions;
create trigger hwc_guard_matured_staking_credit
before insert on public.wallet_transactions
for each row execute function private.hwc_guard_matured_staking_credit();

create or replace function private.hwc_guard_matured_staking_position_update()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if old.matures_at<=clock_timestamp()
     and old.status not in ('burned','completed','reset','cancelled')
     and not exists (
       select 1 from private.hwc_burn_wallet_ledger l where l.position_id=old.id
     )
     and (
       new.principal is distinct from old.principal
       or new.original_principal is distinct from old.original_principal
       or new.status in ('completed','reset')
     ) then
    raise exception 'Matured staking position must be burned before financial edits or closure.';
  end if;
  return new;
end;
$function$;

drop trigger if exists hwc_guard_matured_staking_position_update on public.staking_positions;
create trigger hwc_guard_matured_staking_position_update
before update on public.staking_positions
for each row execute function private.hwc_guard_matured_staking_position_update();
