
begin;

alter table private.telegram_transaction_notification_outbox
  drop constraint if exists telegram_transaction_notification_outbox_event_type_check;

alter table private.telegram_transaction_notification_outbox
  add constraint telegram_transaction_notification_outbox_event_type_check
  check (event_type in (
    'deposit_pending','deposit_completed','deposit_rejected',
    'withdrawal_requested','withdrawal_completed','withdrawal_rejected',
    'transfer_sent','transfer_received','convert_completed',
    'staking_approved','staking_profit_distribution','staking_loss_distribution','staking_completed',
    'referral_member_kyc_approved','referral_commission_received',
    'account_password_changed','account_email_changed','system_announcement'
  ));

create or replace function private.hwc_telegram_position_number(p_position_id uuid,p_user_id uuid)
returns integer
language sql
stable
security definer
set search_path to ''
as $function$
  select count(*)::integer
    from public.staking_positions current_position
    join public.staking_positions target_position
      on target_position.id=p_position_id and target_position.user_id=p_user_id
   where current_position.user_id=p_user_id
     and (coalesce(current_position.started_at,current_position.created_at),
          current_position.created_at,current_position.id)
         <=
         (coalesce(target_position.started_at,target_position.created_at),
          target_position.created_at,target_position.id);
$function$;

revoke all on function private.hwc_telegram_position_number(uuid,uuid) from public,anon,authenticated;

create or replace function private.hwc_enqueue_telegram_staking_approved()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_balance numeric(30,8);
  v_amount numeric(30,8);
  v_number integer;
begin
  if new.asset<>'HDC' or new.status<>'active'
     or new.deleted_at is not null or coalesce(new.admin_blocked,false)
     or coalesce(new.admin_restricted,false) then
    return new;
  end if;

  v_amount:=round(coalesce(new.original_principal,new.principal),8);
  if v_amount<=0 then return new; end if;

  select coalesce(balance_hwc,0) into v_balance
    from public.wallets where user_id=new.user_id;
  v_balance:=coalesce(v_balance,0);
  v_number:=private.hwc_telegram_position_number(new.id,new.user_id);

  perform private.hwc_enqueue_telegram_transaction_notification(
    new.user_id,
    'staking-position:'||new.id::text||':approved',
    'staking_approved',
    jsonb_build_object(
      'position_number',v_number,
      'staked_amount',v_amount,
      'previous_balance',v_balance+v_amount,
      'new_balance',v_balance,
      'started_at',new.started_at,
      'matures_at',new.matures_at,
      'created_at',coalesce(new.started_at,new.created_at)
    )
  );
  return new;
end;
$function$;

drop trigger if exists hwc_telegram_staking_approved on public.staking_positions;
create trigger hwc_telegram_staking_approved
after insert on public.staking_positions
for each row execute function private.hwc_enqueue_telegram_staking_approved();

create or replace function private.hwc_enqueue_telegram_staking_daily_result()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  p public.staking_positions%rowtype;
  v_number integer;
  v_balance numeric(30,8);
  v_elapsed integer;
  v_remaining integer;
  v_event_type text;
begin
  if new.result_type not in ('profit','loss') or new.asset<>'HDC' then return new; end if;

  select * into p from public.staking_positions where id=new.position_id;
  if not found then return new; end if;

  v_number:=private.hwc_telegram_position_number(p.id,p.user_id);
  select coalesce(balance_hwc,0) into v_balance from public.wallets where user_id=new.user_id;
  v_balance:=coalesce(v_balance,0);
  v_elapsed:=greatest(0,floor(extract(epoch from (new.created_at-p.started_at))/86400)::integer);
  v_remaining:=greatest(0,ceil(extract(epoch from (p.matures_at-new.created_at))/86400)::integer);
  v_event_type:=case when new.result_type='profit' then 'staking_profit_distribution' else 'staking_loss_distribution' end;

  perform private.hwc_enqueue_telegram_transaction_notification(
    new.user_id,
    'staking-daily-result:'||new.id::text,
    v_event_type,
    jsonb_build_object(
      'position_number',v_number,
      'percent',new.percent,
      'amount',new.amount,
      'staked_coins',coalesce(p.original_principal,p.principal),
      'elapsed_days',v_elapsed,
      'remaining_days',v_remaining,
      'previous_balance',case when new.result_type='profit' then v_balance-new.amount else v_balance end,
      'new_balance',v_balance,
      'created_at',new.created_at
    )
  );
  return new;
end;
$function$;

drop trigger if exists hwc_telegram_staking_daily_result on public.staking_daily_results;
create trigger hwc_telegram_staking_daily_result
after insert on public.staking_daily_results
for each row execute function private.hwc_enqueue_telegram_staking_daily_result();

create or replace function private.hwc_enqueue_telegram_staking_profit_payout()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  p public.staking_positions%rowtype;
  b public.staking_profit_batches%rowtype;
  v_number integer;
  v_balance numeric(30,8);
  v_elapsed integer;
  v_remaining integer;
begin
  if old.status='paid' or new.status<>'paid' or new.wallet_transaction_id is null then return new; end if;

  select * into p from public.staking_positions where id=new.position_id;
  select * into b from public.staking_profit_batches where id=new.batch_id;
  if not found or p.id is null then return new; end if;

  v_number:=private.hwc_telegram_position_number(p.id,p.user_id);
  select coalesce(balance_hwc,0) into v_balance from public.wallets where user_id=new.user_id;
  v_balance:=coalesce(v_balance,0);
  v_elapsed:=greatest(0,floor(extract(epoch from (coalesce(new.paid_at,now())-p.started_at))/86400)::integer);
  v_remaining:=greatest(0,ceil(extract(epoch from (p.matures_at-coalesce(new.paid_at,now())))/86400)::integer);

  perform private.hwc_enqueue_telegram_transaction_notification(
    new.user_id,
    'staking-profit-payout:'||new.id::text,
    'staking_profit_distribution',
    jsonb_build_object(
      'position_number',v_number,
      'percent',coalesce(b.percent,case when new.principal_usd>0 then new.profit_usd/new.principal_usd*100 else 0 end),
      'amount',new.hdc_amount,
      'staked_coins',coalesce(p.original_principal,p.principal),
      'elapsed_days',v_elapsed,
      'remaining_days',v_remaining,
      'previous_balance',v_balance-new.hdc_amount,
      'new_balance',v_balance,
      'created_at',coalesce(new.paid_at,now())
    )
  );
  return new;
end;
$function$;

drop trigger if exists hwc_telegram_staking_profit_payout on public.staking_profit_payouts;
create trigger hwc_telegram_staking_profit_payout
after update of status on public.staking_profit_payouts
for each row execute function private.hwc_enqueue_telegram_staking_profit_payout();

create or replace function private.hwc_enqueue_telegram_staking_completed()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_number integer;
  v_profit numeric(30,8);
  v_loss numeric(30,8);
  v_received numeric(30,8);
begin
  if old.status='completed' or new.status<>'completed' then return new; end if;

  v_number:=private.hwc_telegram_position_number(new.id,new.user_id);
  select coalesce(sum(case when result_type='profit' then amount else 0 end),0),
         coalesce(sum(case when result_type='loss' then amount else 0 end),0)
    into v_profit,v_loss
    from public.staking_daily_results where position_id=new.id;

  select v_profit+coalesce(sum(hdc_amount),0)
    into v_profit
    from public.staking_profit_payouts
   where position_id=new.id and status='paid';

  v_received:=null;
  if new.unlock_transaction_id is not null then
    select greatest(amount,0) into v_received
      from public.wallet_transactions where id=new.unlock_transaction_id;
  end if;

  perform private.hwc_enqueue_telegram_transaction_notification(
    new.user_id,
    'staking-position:'||new.id::text||':completed',
    'staking_completed',
    jsonb_build_object(
      'position_number',v_number,
      'original_staked',coalesce(new.original_principal,new.principal),
      'total_profit',v_profit,
      'total_loss',v_loss,
      'total_received',v_received,
      'started_at',new.started_at,
      'matures_at',new.matures_at,
      'completed_at',coalesce(new.paid_at,new.matures_at,now())
    )
  );
  return new;
end;
$function$;

drop trigger if exists hwc_telegram_staking_completed on public.staking_positions;
create trigger hwc_telegram_staking_completed
after update of status on public.staking_positions
for each row execute function private.hwc_enqueue_telegram_staking_completed();

create or replace function private.hwc_enqueue_telegram_referral_member_kyc()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_name text;
  v_balance numeric(30,8);
  v_total_staked numeric(30,8);
begin
  if old.kyc_status='approved' or new.kyc_status<>'approved' or new.referred_by is null then return new; end if;

  v_name:=nullif(trim(concat_ws(' ',new.first_name,new.last_name)),'');
  select coalesce(balance_hwc,0) into v_balance from public.wallets where user_id=new.id;
  select coalesce(sum(coalesce(original_principal,principal)),0)
    into v_total_staked from public.staking_positions where user_id=new.id;

  perform private.hwc_enqueue_telegram_transaction_notification(
    new.referred_by,
    'referral-kyc:'||new.id::text||':'||coalesce(new.updated_at::text,clock_timestamp()::text),
    'referral_member_kyc_approved',
    jsonb_build_object(
      'account_name',coalesce(v_name,'—'),
      'current_balance',coalesce(v_balance,0),
      'total_staked',coalesce(v_total_staked,0),
      'kyc_status',new.kyc_status,
      'approval_date',coalesce(new.updated_at,clock_timestamp()),
      'account_status',new.account_status,
      'created_at',coalesce(new.updated_at,clock_timestamp())
    )
  );
  return new;
end;
$function$;

drop trigger if exists hwc_telegram_referral_member_kyc on public.profiles;
create trigger hwc_telegram_referral_member_kyc
after update of kyc_status on public.profiles
for each row execute function private.hwc_enqueue_telegram_referral_member_kyc();

create or replace function private.hwc_enqueue_telegram_referral_commission()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  s public.referral_commission_schedules%rowtype;
  p public.staking_positions%rowtype;
  v_number integer;
  v_balance numeric(30,8);
  v_member text;
begin
  select * into s from public.referral_commission_schedules where id=new.schedule_id;
  select * into p from public.staking_positions where id=new.staking_position_id;
  if s.id is null or p.id is null then return new; end if;

  v_number:=private.hwc_telegram_position_number(p.id,p.user_id);
  select coalesce(balance_hwc,0) into v_balance from public.wallets where user_id=new.leader_id;
  select nullif(trim(concat_ws(' ',first_name,last_name)),'')
    into v_member from public.profiles where id=new.staker_id;

  perform private.hwc_enqueue_telegram_transaction_notification(
    new.leader_id,
    'referral-commission:'||new.id::text,
    'referral_commission_received',
    jsonb_build_object(
      'referral_member',coalesce(v_member,'—'),
      'position_number',v_number,
      'level_no',new.level_no,
      'commission_percent',s.commission_percent,
      'stake_amount',s.stake_amount,
      'amount',new.amount,
      'new_wallet_balance',v_balance,
      'created_at',new.created_at
    )
  );
  return new;
end;
$function$;

drop trigger if exists hwc_telegram_referral_commission on public.referral_commission_payments;
create trigger hwc_telegram_referral_commission
after insert on public.referral_commission_payments
for each row execute function private.hwc_enqueue_telegram_referral_commission();

create or replace function private.hwc_enqueue_telegram_auth_security()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if old.encrypted_password is distinct from new.encrypted_password then
    perform private.hwc_enqueue_telegram_transaction_notification(
      new.id,
      'account-password:'||new.id::text||':'||coalesce(new.updated_at::text,clock_timestamp()::text),
      'account_password_changed',
      jsonb_build_object('changed_at',coalesce(new.updated_at,clock_timestamp()))
    );
  end if;

  if old.email is distinct from new.email and new.email_confirmed_at is not null then
    perform private.hwc_enqueue_telegram_transaction_notification(
      new.id,
      'account-email:'||new.id::text||':'||coalesce(new.updated_at::text,clock_timestamp()::text),
      'account_email_changed',
      jsonb_build_object(
        'previous_email',old.email,
        'new_email',new.email,
        'changed_at',coalesce(new.updated_at,clock_timestamp())
      )
    );
  end if;
  return new;
end;
$function$;

drop trigger if exists hwc_telegram_auth_security on auth.users;
create trigger hwc_telegram_auth_security
after update of encrypted_password,email on auth.users
for each row execute function private.hwc_enqueue_telegram_auth_security();

create or replace function private.hwc_enqueue_telegram_system_announcement()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_secret text;
begin
  if new.user_id is not null or new.notification_type not in ('system_announcement','system_update','announcement') then
    return new;
  end if;

  insert into private.telegram_transaction_notification_outbox(user_id,event_key,event_type,payload)
  select l.user_id,
         'system-announcement:'||new.id::text||':'||l.user_id::text,
         'system_announcement',
         jsonb_build_object('title',new.title,'body',new.body,'created_at',new.created_at)
    from public.telegram_account_links l
  on conflict(event_key) do nothing;

  begin
    select decrypted_secret into v_secret
      from vault.decrypted_secrets
     where name='admin_bot_notification_secret'
     limit 1;
    if v_secret is not null then
      perform net.http_post(
        url := 'https://qjclffmzkqfgqbbawhaz.supabase.co/functions/v1/hewad-user-transaction-notify',
        headers := jsonb_build_object('Content-Type','application/json','x-admin-notify-secret',v_secret),
        body := jsonb_build_object('mode','drain'),
        timeout_milliseconds := 10000
      );
    end if;
  exception when others then
    raise warning 'Telegram system announcement dispatch failed; events remain queued: %',sqlerrm;
  end;
  return new;
end;
$function$;

drop trigger if exists hwc_telegram_system_announcement on public.notifications;
create trigger hwc_telegram_system_announcement
after insert on public.notifications
for each row execute function private.hwc_enqueue_telegram_system_announcement();

create or replace function public.hwc_admin_publish_system_announcement(p_title text,p_body text)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_id uuid;
begin
  if auth.uid() is null or not public.admin_mgmt_has_permission('dashboard') then
    raise exception 'Dashboard permission required.' using errcode='42501';
  end if;
  if nullif(trim(p_title),'') is null or nullif(trim(p_body),'') is null then
    raise exception 'Announcement title and message are required.';
  end if;
  if length(p_title)>180 or length(p_body)>4000 then
    raise exception 'Announcement title or message is too long.';
  end if;

  insert into public.notifications(user_id,title,body,notification_type)
  values(null,trim(p_title),trim(p_body),'system_announcement')
  returning id into v_id;
  return v_id;
end;
$function$;

revoke all on function public.hwc_admin_publish_system_announcement(text,text) from public,anon;
grant execute on function public.hwc_admin_publish_system_announcement(text,text) to authenticated;

commit;
