-- HEWAD COIN: Admin Control Activity Notifications
-- Audit-only extension. It does not change wallet, staking, deposit, withdrawal, or admin business rules.

create table if not exists public.admin_activity_logs (
  id bigint generated always as identity primary key,
  actor_user_id uuid,
  actor_name text not null default 'Unknown Admin',
  actor_email text,
  actor_role text not null default 'Sub Admin',
  actor_country text,
  section text not null,
  subsection text,
  operation text not null,
  summary text,
  target_user_id uuid,
  target_name text,
  target_email text,
  amount numeric,
  asset text,
  before_value jsonb not null default '{}'::jsonb,
  after_value jsonb not null default '{}'::jsonb,
  status text not null default 'completed',
  result text,
  details jsonb not null default '{}'::jsonb,
  source_table text,
  source_record_id text,
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  archived_by uuid
);

create index if not exists admin_activity_logs_created_idx
  on public.admin_activity_logs (created_at desc, id desc);
create index if not exists admin_activity_logs_actor_idx
  on public.admin_activity_logs (actor_user_id, created_at desc);
create index if not exists admin_activity_logs_target_idx
  on public.admin_activity_logs (target_user_id, created_at desc);
create index if not exists admin_activity_logs_archived_idx
  on public.admin_activity_logs (archived_at, created_at desc);

alter table public.admin_activity_logs enable row level security;
revoke all on table public.admin_activity_logs from anon, authenticated;

create or replace function private.hwc_capture_admin_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_new jsonb := '{}'::jsonb;
  v_old jsonb := '{}'::jsonb;
  v_actor uuid;
  v_target uuid;
  v_target_text text;
  v_actor_name text;
  v_actor_email text;
  v_actor_country text;
  v_target_name text;
  v_target_email text;
  v_role text;
  v_section text := 'Administration';
  v_subsection text := 'Control Panel';
  v_operation text := 'Administrative Update';
  v_summary text;
  v_status text := 'completed';
  v_result text := 'Successful';
  v_amount numeric;
  v_asset text;
  v_before jsonb := '{}'::jsonb;
  v_after jsonb := '{}'::jsonb;
  v_details jsonb := '{}'::jsonb;
  v_source_id text;
  v_current_balance numeric;
begin
  v_new := to_jsonb(new);
  if tg_op = 'UPDATE' then v_old := to_jsonb(old); end if;

  v_actor := coalesce(
    (select auth.uid()),
    nullif(coalesce(v_new->>'reviewed_by', v_new->>'changed_by', v_new->>'actor_user_id',
      v_new->>'actor_id', v_new->>'created_by', v_new->>'sender_id', v_new->>'replied_by',
      v_new->>'published_by', v_new->>'updated_by', v_new->>'admin_action_by',
      v_new->>'blocked_by', v_new->>'completed_by'), '')::uuid
  );

  if v_actor is null then
    return new;
  end if;

  if v_actor <> '2d92f1b7-5134-4026-837f-fb3056923a04'::uuid
     and not exists (
       select 1 from public.admin_accounts aa
       where aa.user_id = v_actor and aa.status = 'active'
     ) then
    return new;
  end if;

  v_role := case when v_actor = '2d92f1b7-5134-4026-837f-fb3056923a04'::uuid
                 then 'Super Admin' else 'Sub Admin' end;

  select nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''),
         u.email::text, p.country
    into v_actor_name, v_actor_email, v_actor_country
  from auth.users u
  left join public.profiles p on p.id = u.id
  where u.id = v_actor;
  v_actor_name := coalesce(v_actor_name, v_actor_email, 'Administrator');

  v_target_text := coalesce(v_new->>'user_id', v_new->>'target_user_id');
  if tg_table_name = 'profiles' then v_target_text := v_new->>'id'; end if;
  if tg_table_name = 'admin_audit_logs' then v_target_text := v_new->>'target_user_id'; end if;
  if tg_table_name = 'referral_admin_audit' then v_target_text := v_new->>'target_user_id'; end if;
  if v_target_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    v_target := v_target_text::uuid;
  end if;

  if tg_table_name = 'support_messages' and v_target is null then
    select t.user_id into v_target
    from public.support_tickets t
    where t.id = nullif(v_new->>'ticket_id','')::uuid;
  end if;

  if v_target is not null then
    select nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''),
           u.email::text
      into v_target_name, v_target_email
    from auth.users u
    left join public.profiles p on p.id = u.id
    where u.id = v_target;
  end if;

  v_amount := coalesce(
    nullif(v_new->>'amount','')::numeric,
    nullif(v_new->>'amount_afn','')::numeric,
    nullif(v_new->>'hdc_amount','')::numeric,
    nullif(v_new->>'reward_amount','')::numeric,
    nullif(v_new->>'total_amount','')::numeric,
    nullif(v_new->>'commission_amount','')::numeric
  );
  v_asset := coalesce(v_new->>'asset', v_new->>'quote_asset', v_new->>'base_asset');

  v_status := lower(coalesce(v_new->>'status','completed'));
  if v_status in ('rejected','failed','cancelled','error') then
    v_result := 'Failed / Rejected';
  elsif v_status in ('pending','in_progress','processing') then
    v_result := 'Pending';
  else
    v_status := 'completed';
    v_result := 'Successful';
  end if;

  case tg_table_name
    when 'wallet_transactions' then
      if coalesce(v_new->>'transaction_type','') <> 'adjustment' then
        return new;
      end if;
      v_section := 'User Management';
      v_subsection := 'Balance Management';
      v_operation := case when coalesce(nullif(v_new->>'amount','')::numeric,0) >= 0
                          then 'Balance Load' else 'Balance Deduct' end;
      v_amount := nullif(v_new->>'amount','')::numeric;
      v_asset := v_new->>'asset';
      v_summary := v_operation || ' for ' || coalesce(v_target_name, v_target_email, 'Member');
      if v_target is not null then
        select case v_asset when 'AFN' then w.balance_afn
                            when 'USD' then w.balance_usd
                            else w.balance_hwc end
          into v_current_balance
        from public.wallets w where w.user_id = v_target;
        if v_current_balance is not null then
          v_before := jsonb_build_object('balance', v_current_balance - coalesce(v_amount,0), 'asset', v_asset);
          v_after := jsonb_build_object('balance', v_current_balance, 'asset', v_asset);
        end if;
      end if;

    when 'deposit_requests' then
      if tg_op = 'UPDATE' and v_old->>'status' is not distinct from v_new->>'status' then
        return new;
      end if;
      v_section := 'Deposit Management'; v_subsection := 'Deposit Requests';
      v_operation := case v_new->>'status' when 'approved' then 'Deposit Approved'
                     when 'rejected' then 'Deposit Rejected' else 'Deposit Request Updated' end;
      v_amount := nullif(v_new->>'amount','')::numeric; v_asset := v_new->>'asset';

    when 'afn_hdc_deposit_requests' then
      if tg_op = 'UPDATE' and v_old->>'status' is not distinct from v_new->>'status' then return new; end if;
      v_section := 'Deposit Management'; v_subsection := 'AFN Deposit';
      v_operation := case v_new->>'status' when 'approved' then 'AFN Deposit Approved'
                     when 'rejected' then 'AFN Deposit Rejected' else 'AFN Deposit Updated' end;
      v_amount := nullif(v_new->>'hdc_amount','')::numeric; v_asset := 'HDC';

    when 'withdrawal_requests' then
      if tg_op = 'UPDATE' and v_old->>'status' is not distinct from v_new->>'status'
         and v_old->>'tx_hash' is not distinct from v_new->>'tx_hash' then return new; end if;
      v_section := 'Withdrawal Management'; v_subsection := 'Withdrawal Requests';
      v_operation := case v_new->>'status' when 'approved' then 'Withdrawal Approved'
                     when 'rejected' then 'Withdrawal Rejected'
                     when 'completed' then 'Withdrawal Completed'
                     else 'Withdrawal Request Updated' end;
      v_amount := nullif(v_new->>'amount','')::numeric; v_asset := v_new->>'asset';

    when 'profiles' then
      if tg_op <> 'UPDATE' or (
        v_old->>'account_status' is not distinct from v_new->>'account_status'
        and v_old->>'kyc_status' is not distinct from v_new->>'kyc_status'
      ) then return new; end if;
      v_section := 'User Management'; v_subsection := 'Account Control';
      v_operation := 'User Account Status Updated';
      v_target := (v_new->>'id')::uuid;

    when 'kyc_applications' then
      if tg_op = 'UPDATE' and v_old->>'status' is not distinct from v_new->>'status' then return new; end if;
      v_section := 'KYC Management'; v_subsection := 'KYC Review';
      v_operation := case v_new->>'status' when 'approved' then 'KYC Approved'
                     when 'rejected' then 'KYC Rejected' else 'KYC Status Updated' end;

    when 'exchange_rate_history' then
      v_section := 'Rate Control'; v_subsection := 'Exchange Rates';
      v_operation := 'Exchange Rate Updated';
      v_before := jsonb_build_object('rate', v_new->>'old_rate');
      v_after := jsonb_build_object('rate', v_new->>'new_rate');
      v_asset := coalesce(v_new->>'quote_asset',v_new->>'base_asset');
      v_amount := nullif(v_new->>'new_rate','')::numeric;

    when 'afn_wallet_settings' then
      v_section := 'Rate Control'; v_subsection := 'AFN Wallet Rates';
      v_operation := 'AFN Wallet Rates Updated';
      v_before := jsonb_build_object('usd_to_afn',v_old->>'usd_to_afn','hdc_to_usdt',v_old->>'hdc_to_usdt');
      v_after := jsonb_build_object('usd_to_afn',v_new->>'usd_to_afn','hdc_to_usdt',v_new->>'hdc_to_usdt');

    when 'support_messages' then
      if coalesce(v_new->>'sender_role','') <> 'admin' then return new; end if;
      v_section := 'Support Management'; v_subsection := 'Support Messages';
      v_operation := case when tg_op='INSERT' then 'Support Message Sent' else 'Support Message Updated' end;
      v_details := jsonb_build_object('ticket_id',v_new->>'ticket_id','attachment_name',v_new->>'attachment_name');

    when 'notifications' then
      if tg_op <> 'INSERT' or coalesce(v_new->>'notification_type','') in ('referral_admin_message','balance_adjustment','deposit','withdrawal','staking_position_status','staking_profit','staking_loss') then return new; end if;
      v_section := 'User Management'; v_subsection := 'Notifications';
      v_operation := 'User Notification Sent';
      v_details := jsonb_build_object('title',v_new->>'title','notification_type',v_new->>'notification_type');

    when 'staking_positions' then
      if tg_op <> 'UPDATE' then return new; end if;
      if v_old->>'admin_blocked' is not distinct from v_new->>'admin_blocked'
         and v_old->>'admin_restricted' is not distinct from v_new->>'admin_restricted'
         and v_old->>'principal' is not distinct from v_new->>'principal'
         and v_old->>'review_action' is not distinct from v_new->>'review_action'
         and v_old->>'status' is not distinct from v_new->>'status' then return new; end if;
      v_section := 'Staking Management'; v_subsection := 'Position Management';
      v_operation := case
        when v_old->>'admin_blocked' is distinct from v_new->>'admin_blocked'
          then case v_new->>'admin_blocked' when 'true' then 'Staking Position Blocked' else 'Staking Position Unblocked' end
        when v_old->>'admin_restricted' is distinct from v_new->>'admin_restricted'
          then case v_new->>'admin_restricted' when 'true' then 'Staking Position Restricted' else 'Staking Position Restriction Removed' end
        when v_old->>'principal' is distinct from v_new->>'principal' then 'Staking Amount Updated'
        when v_new->>'review_action'='block' then 'Staking Position Blocked'
        when v_new->>'review_action'='unblock' then 'Staking Position Unblocked'
        when v_new->>'review_action'='hold' then 'Staking Position Put On Hold'
        when v_new->>'review_action'='resume' then 'Staking Position Resumed'
        when v_new->>'review_action'='delete' then 'Staking Position Deleted'
        when v_new->>'review_action'='reset' then 'Staking Position Reset'
        else 'Staking Position Reviewed' end;
      v_before := jsonb_build_object('principal',v_old->>'principal','status',v_old->>'status');
      v_after := jsonb_build_object('principal',v_new->>'principal','status',v_new->>'status');

    when 'staking_daily_batches' then
      v_section := 'Staking Management'; v_subsection := 'Profit & Loss Management';
      v_operation := case v_new->>'result_type' when 'profit' then 'Staking Profit Published'
                     when 'loss' then 'Staking Loss Published' else 'Staking Result Published' end;
      v_amount := nullif(v_new->>'total_amount','')::numeric; v_asset := 'HDC';
      v_status := 'completed'; v_result := 'Published Successfully';

    when 'gift_codes' then
      v_section := 'Gift Management'; v_subsection := 'Gift Codes';
      v_operation := case when tg_op='INSERT' then 'Gift Code Created'
                     when v_old->>'active' is distinct from v_new->>'active'
                       then case v_new->>'active' when 'true' then 'Gift Code Activated' else 'Gift Code Deactivated' end
                     else 'Gift Code Updated' end;
      v_amount := nullif(v_new->>'reward_amount','')::numeric; v_asset := v_new->>'asset';

    when 'daily_gift_settings' then
      v_section := 'Gift Management'; v_subsection := 'Daily Gift Settings';
      v_operation := 'Daily Gift Reward Updated';
      v_amount := nullif(v_new->>'reward_amount','')::numeric; v_asset := 'HDC';
      v_before := jsonb_build_object('reward_amount',v_old->>'reward_amount');
      v_after := jsonb_build_object('reward_amount',v_new->>'reward_amount');

    when 'ambassador_applications' then
      if tg_op <> 'UPDATE' or v_old->>'status' is not distinct from v_new->>'status' then return new; end if;
      v_section := 'Ambassador Management'; v_subsection := 'Applications';
      v_operation := case v_new->>'status' when 'approved' then 'Ambassador Application Approved'
                     when 'rejected' then 'Ambassador Application Rejected' else 'Ambassador Application Updated' end;

    when 'ambassador_proofs' then
      if tg_op <> 'UPDATE' or (
        v_old->>'status' is not distinct from v_new->>'status'
        and v_old->>'reward_amount' is not distinct from v_new->>'reward_amount'
      ) then return new; end if;
      v_section := 'Ambassador Management'; v_subsection := 'Proof Review';
      v_operation := case v_new->>'status' when 'approved' then 'Ambassador Proof Approved'
                     when 'rejected' then 'Ambassador Proof Rejected' else 'Ambassador Reward Updated' end;
      v_amount := nullif(v_new->>'reward_amount','')::numeric; v_asset := 'HDC';

    when 'ambassador_accounts' then
      if tg_op <> 'UPDATE' then return new; end if;
      if v_old->>'enabled' is not distinct from v_new->>'enabled'
         and v_old->>'blocked' is not distinct from v_new->>'blocked' then return new; end if;
      v_section := 'Ambassador Management'; v_subsection := 'Account Control';
      v_operation := 'Ambassador Account Status Updated';

    when 'referral_admin_audit' then
      v_section := 'Referral Management'; v_subsection := 'Referral Controls';
      v_operation := replace(initcap(replace(coalesce(v_new->>'action','Referral Action'),'_',' ')),'  ',' ');
      v_details := coalesce(nullif(v_new->'details','null'::jsonb),'{}'::jsonb);

    when 'site_feature_control_audit' then
      v_section := 'Site Control'; v_subsection := 'Feature Settings';
      v_operation := 'Site Feature Updated';
      v_details := jsonb_build_object('feature',v_new->>'feature_key','old_status',v_new->>'old_status','new_status',v_new->>'new_status');

    when 'admin_audit_logs' then
      v_section := 'Admin Management'; v_subsection := 'Administrator Control';
      v_operation := replace(initcap(replace(coalesce(v_new->>'action','Admin Action'),'_',' ')),'  ',' ');
      v_details := coalesce(nullif(v_new->'details','null'::jsonb),'{}'::jsonb);

    else
      return new;
  end case;

  if v_target is null and tg_table_name in ('admin_audit_logs','referral_admin_audit') then
    v_target_text := coalesce(v_new->>'target_user_id','');
    if v_target_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then v_target := v_target_text::uuid; end if;
  end if;

  if v_summary is null then
    v_summary := v_operation || case when v_target_name is not null then ' · '||v_target_name else '' end;
  end if;

  v_details := v_details || jsonb_strip_nulls(jsonb_build_object(
    'reference',v_new->>'reference',
    'transaction_id',v_new->>'transaction_id',
    'request_id',v_new->>'id',
    'admin_note',left(coalesce(v_new->>'admin_note',v_new->>'admin_note_text'),300),
    'reason',left(coalesce(v_new->>'reason',v_new->>'block_reason'),300)
  ));

  if v_before = '{}'::jsonb then
    v_before := jsonb_strip_nulls(jsonb_build_object(
      'status',v_old->>'status','amount',v_old->>'amount','rate',v_old->>'rate',
      'principal',v_old->>'principal','active',v_old->>'active'
    ));
  end if;
  if v_after = '{}'::jsonb then
    v_after := jsonb_strip_nulls(jsonb_build_object(
      'status',v_new->>'status','amount',v_new->>'amount','rate',v_new->>'rate',
      'principal',v_new->>'principal','active',v_new->>'active'
    ));
  end if;

  v_source_id := coalesce(v_new->>'id',v_old->>'id',v_target::text);
  insert into public.admin_activity_logs(
    actor_user_id,actor_name,actor_email,actor_role,actor_country,
    section,subsection,operation,summary,target_user_id,target_name,target_email,
    amount,asset,before_value,after_value,status,result,details,source_table,source_record_id
  ) values (
    v_actor,v_actor_name,v_actor_email,v_role,v_actor_country,
    v_section,v_subsection,v_operation,v_summary,v_target,v_target_name,v_target_email,
    v_amount,v_asset,v_before,v_after,v_status,v_result,v_details,tg_table_name,v_source_id
  );

  return new;
end;
$function$;

-- Audit hooks only observe completed database writes; they do not alter business rows.
do $block$
declare
  v_table text;
  v_tables text[] := array[
    'wallet_transactions','deposit_requests','afn_hdc_deposit_requests','withdrawal_requests',
    'profiles','kyc_applications','exchange_rate_history','afn_wallet_settings',
    'support_messages','notifications','staking_positions','staking_daily_batches',
    'gift_codes','daily_gift_settings','ambassador_applications','ambassador_proofs',
    'ambassador_accounts','referral_admin_audit','site_feature_control_audit','admin_audit_logs'
  ];
begin
  foreach v_table in array v_tables loop
    execute format('drop trigger if exists hwc_capture_admin_activity on public.%I',v_table);
    execute format(
      'create trigger hwc_capture_admin_activity after insert or update on public.%I for each row execute function private.hwc_capture_admin_activity()',
      v_table
    );
  end loop;
end;
$block$;

create or replace function public.admin_activity_list(
  p_search text default null,
  p_admin_user_id uuid default null,
  p_operation text default null,
  p_status text default null,
  p_limit integer default 100,
  p_offset integer default 0
)
returns table (
  id bigint,
  actor_user_id uuid,
  actor_name text,
  actor_email text,
  actor_role text,
  actor_country text,
  section text,
  subsection text,
  operation text,
  summary text,
  target_user_id uuid,
  target_name text,
  target_email text,
  amount numeric,
  asset text,
  before_value jsonb,
  after_value jsonb,
  status text,
  result text,
  details jsonb,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare v_q text := nullif(trim(coalesce(p_search,'')),'');
begin
  if auth.uid() is null or not (
    public.is_hewad_owner()
    or exists(select 1 from public.admin_accounts aa where aa.user_id=(select auth.uid()) and aa.status='active')
  ) then
    raise exception 'Administrator access required.' using errcode='42501';
  end if;

  return query
  select l.id,l.actor_user_id,l.actor_name,l.actor_email,l.actor_role,l.actor_country,
         l.section,l.subsection,l.operation,l.summary,l.target_user_id,l.target_name,l.target_email,
         l.amount,l.asset,l.before_value,l.after_value,l.status,l.result,l.details,l.created_at
  from public.admin_activity_logs l
  where l.archived_at is null
    and (p_admin_user_id is null or l.actor_user_id=p_admin_user_id)
    and (p_operation is null or l.operation ilike '%'||p_operation||'%')
    and (p_status is null or l.status=p_status)
    and (v_q is null or concat_ws(' ',l.actor_name,l.actor_email,l.target_name,l.target_email,
          l.operation,l.section,l.subsection,l.summary,l.actor_user_id::text,l.target_user_id::text)
          ilike '%'||v_q||'%')
  order by l.created_at desc,l.id desc
  limit greatest(1,least(coalesce(p_limit,100),200))
  offset greatest(coalesce(p_offset,0),0);
end;
$function$;

create or replace function public.admin_activity_archive(
  p_ids bigint[] default null,
  p_all boolean default false
)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare v_count integer;
begin
  if auth.uid() is null or not public.is_hewad_owner() then
    raise exception 'Only the Super Admin can delete activity notifications.' using errcode='42501';
  end if;
  if coalesce(p_all,false) = false and coalesce(array_length(p_ids,1),0)=0 then
    raise exception 'Select at least one activity to delete.';
  end if;

  update public.admin_activity_logs
     set archived_at=now(), archived_by=(select auth.uid())
   where archived_at is null
     and (coalesce(p_all,false) or id=any(coalesce(p_ids,array[]::bigint[])));
  get diagnostics v_count = row_count;
  insert into public.admin_audit_logs(actor_user_id,action,details)
  values((select auth.uid()),
    case when coalesce(p_all,false) then 'activity_notifications_archived_all' else 'activity_notifications_archived_selected' end,
    jsonb_build_object('archived_count',v_count,'activity_ids',case when coalesce(p_all,false) then null else to_jsonb(coalesce(p_ids,array[]::bigint[])) end));
  return v_count;
end;
$function$;

revoke all on function public.admin_activity_list(text,uuid,text,text,integer,integer) from public, anon;
revoke all on function public.admin_activity_archive(bigint[],boolean) from public, anon;
grant execute on function public.admin_activity_list(text,uuid,text,text,integer,integer) to authenticated;
grant execute on function public.admin_activity_archive(bigint[],boolean) to authenticated;

-- Preserve previously recorded admin/referral/site-control/rate events in the unified activity feed.
insert into public.admin_activity_logs(
  actor_user_id,actor_name,actor_email,actor_role,actor_country,section,subsection,
  operation,summary,target_user_id,amount,asset,before_value,after_value,status,result,details,
  source_table,source_record_id,created_at
)
select x.actor_id,coalesce(nullif(trim(concat_ws(' ',ap.first_name,ap.last_name)),''),au.email::text,'Administrator'),
       au.email::text,case when x.actor_id='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid then 'Super Admin' else 'Sub Admin' end,
       ap.country,x.section,x.subsection,x.operation,x.operation,x.target_id,x.amount,x.asset,
       x.before_value,x.after_value,'completed','Historical record',x.details,x.source_table,x.source_id,x.event_at
from (
  select l.actor_user_id actor_id,'Admin Management'::text section,'Administrator Control'::text subsection,
         replace(initcap(replace(l.action,'_',' ')),'  ',' ') operation,l.target_user_id target_id,
         null::numeric amount,null::text asset,'{}'::jsonb before_value,'{}'::jsonb after_value,
         coalesce(l.details,'{}'::jsonb) details,'admin_audit_logs'::text source_table,l.id::text source_id,l.created_at event_at
  from public.admin_audit_logs l
  union all
  select l.actor_id,'Referral Management','Referral Controls',
         replace(initcap(replace(l.action,'_',' ')),'  ',' '),l.target_user_id,
         null::numeric,null::text,'{}'::jsonb,'{}'::jsonb,coalesce(l.details,'{}'::jsonb),
         'referral_admin_audit',l.id::text,l.created_at
  from public.referral_admin_audit l
  union all
  select l.changed_by,'Site Control','Feature Settings','Site Feature Updated',null::uuid,
         null::numeric,null::text,
         jsonb_build_object('status',l.old_status),jsonb_build_object('status',l.new_status),
         jsonb_build_object('feature',l.feature_key,'old_label',l.old_label,'new_label',l.new_label),
         'site_feature_control_audit',l.id::text,l.changed_at
  from public.site_feature_control_audit l
  union all
  select l.changed_by,'Rate Control','Exchange Rates','Exchange Rate Updated',null::uuid,
         l.new_rate,l.quote_asset,jsonb_build_object('rate',l.old_rate),jsonb_build_object('rate',l.new_rate),
         '{}'::jsonb,'exchange_rate_history',l.id::text,l.changed_at
  from public.exchange_rate_history l
) x
join auth.users au on au.id=x.actor_id
left join public.profiles ap on ap.id=x.actor_id
where (x.actor_id='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid
       or exists(select 1 from public.admin_accounts aa where aa.user_id=x.actor_id))
  and not exists (
    select 1 from public.admin_activity_logs existing
    where existing.source_table=x.source_table and existing.source_record_id=x.source_id
  );

-- Recover historical manual balance adjustments where the actor was explicitly recorded.
insert into public.admin_activity_logs(
 actor_user_id,actor_name,actor_email,actor_role,actor_country,section,subsection,operation,summary,
 target_user_id,target_name,target_email,amount,asset,status,result,details,source_table,source_record_id,created_at
)
select wt.created_by,coalesce(nullif(trim(concat_ws(' ',ap.first_name,ap.last_name)),''),au.email::text,'Administrator'),
 au.email::text,case when wt.created_by='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid then 'Super Admin' else 'Sub Admin' end,
 ap.country,'User Management','Balance Management',
 case when wt.amount>=0 then 'Balance Load' else 'Balance Deduct' end,
 case when wt.amount>=0 then 'Balance Load' else 'Balance Deduct' end,
 wt.user_id,coalesce(nullif(trim(concat_ws(' ',tp.first_name,tp.last_name)),''),'Member'),tu.email::text,
 wt.amount,wt.asset,wt.status,'Historical transaction',
 jsonb_build_object('description',wt.description,'reference',wt.reference),
 'wallet_transactions',wt.id::text,wt.created_at
from public.wallet_transactions wt
join auth.users au on au.id=wt.created_by
left join public.profiles ap on ap.id=wt.created_by
left join auth.users tu on tu.id=wt.user_id
left join public.profiles tp on tp.id=wt.user_id
where wt.transaction_type='adjustment'
  and (wt.created_by='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid
       or exists(select 1 from public.admin_accounts aa where aa.user_id=wt.created_by))
  and not exists(select 1 from public.admin_activity_logs l where l.source_table='wallet_transactions' and l.source_record_id=wt.id::text);


-- Backfill current review/action records that already preserve an administrator identity.
insert into public.admin_activity_logs(
 actor_user_id,actor_name,actor_email,actor_role,actor_country,section,subsection,operation,summary,
 target_user_id,target_name,target_email,amount,asset,status,result,details,source_table,source_record_id,created_at
)
select x.actor_id,
       coalesce(nullif(trim(concat_ws(' ',ap.first_name,ap.last_name)),''),au.email::text,'Administrator'),
       au.email::text,
       case when x.actor_id='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid then 'Super Admin' else 'Sub Admin' end,
       ap.country,x.section,x.subsection,x.operation,x.operation,
       x.target_id,coalesce(nullif(trim(concat_ws(' ',tp.first_name,tp.last_name)),''),'Member'),tu.email::text,
       x.amount,x.asset,x.status,
       case when x.status in ('rejected','failed','cancelled') then 'Failed / Rejected'
            when x.status in ('pending','processing','in_progress') then 'Pending'
            else 'Successful' end,
       x.details,x.source_table,x.source_id,x.event_at
from (
  select d.reviewed_by actor_id,d.user_id target_id,
         'Deposit Management'::text section,'Deposit Requests'::text subsection,
         case d.status when 'approved' then 'Deposit Approved' when 'rejected' then 'Deposit Rejected' else 'Deposit Reviewed' end operation,
         d.amount,d.asset,d.status,jsonb_build_object('admin_note',d.admin_note,'reference',d.reference) details,
         'deposit_requests'::text source_table,d.id::text source_id,coalesce(d.reviewed_at,d.created_at) event_at
  from public.deposit_requests d where d.reviewed_by is not null
  union all
  select d.reviewed_by,d.user_id,'Deposit Management','AFN Deposit',
         case d.status when 'approved' then 'AFN Deposit Approved' when 'rejected' then 'AFN Deposit Rejected' else 'AFN Deposit Reviewed' end,
         d.hdc_amount,'HDC',d.status,jsonb_build_object('admin_note',d.admin_note,'amount_afn',d.amount_afn),
         'afn_hdc_deposit_requests',d.id::text,coalesce(d.reviewed_at,d.created_at)
  from public.afn_hdc_deposit_requests d where d.reviewed_by is not null
  union all
  select coalesce(w.completed_by,w.reviewed_by),w.user_id,'Withdrawal Management','Withdrawal Requests',
         case w.status when 'approved' then 'Withdrawal Approved' when 'rejected' then 'Withdrawal Rejected' when 'completed' then 'Withdrawal Completed' else 'Withdrawal Reviewed' end,
         w.amount,w.asset,w.status,jsonb_build_object('admin_note',w.admin_note,'tx_hash',w.tx_hash),
         'withdrawal_requests',w.id::text,coalesce(w.completed_at,w.reviewed_at,w.created_at)
  from public.withdrawal_requests w where coalesce(w.completed_by,w.reviewed_by) is not null
  union all
  select k.reviewed_by,k.user_id,'KYC Management','KYC Review',
         case k.status when 'approved' then 'KYC Approved' when 'rejected' then 'KYC Rejected' else 'KYC Reviewed' end,
         null::numeric,null::text,k.status,jsonb_build_object('rejection_reason',k.rejection_reason),
         'kyc_applications',k.id::text,coalesce(k.reviewed_at,k.updated_at)
  from public.kyc_applications k where k.reviewed_by is not null
  union all
  select m.sender_id,t.user_id,'Support Management','Support Messages','Support Message Sent',
         null::numeric,null::text,'completed',jsonb_build_object('ticket_id',m.ticket_id,'attachment_name',m.attachment_name),
         'support_messages',m.id::text,m.created_at
  from public.support_messages m join public.support_tickets t on t.id=m.ticket_id
  where m.sender_role='admin'
  union all
  select coalesce(s.admin_action_by,s.reviewed_by),s.user_id,'Staking Management','Position Management',
         'Staking Position Reviewed',s.principal,s.asset,s.status,
         jsonb_build_object('review_action',s.review_action,'review_note',s.review_note,'admin_blocked',s.admin_blocked,'admin_restricted',s.admin_restricted),
         'staking_positions',s.id::text,coalesce(s.admin_action_at,s.reviewed_at,s.matures_at,s.started_at)
  from public.staking_positions s where coalesce(s.admin_action_by,s.reviewed_by) is not null
  union all
  select b.published_by,null::uuid,'Staking Management','Profit & Loss Management',
         case b.result_type when 'profit' then 'Staking Profit Published' when 'loss' then 'Staking Loss Published' else 'Staking Result Published' end,
         b.total_amount,'HDC','completed',jsonb_build_object('result_type',b.result_type,'percent',b.percent,'positions_processed',b.positions_processed),
         'staking_daily_batches',b.id::text,b.published_at
  from public.staking_daily_batches b where b.published_by is not null
) x
join auth.users au on au.id=x.actor_id
left join public.profiles ap on ap.id=x.actor_id
left join auth.users tu on tu.id=x.target_id
left join public.profiles tp on tp.id=x.target_id
where (x.actor_id='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid
       or exists(select 1 from public.admin_accounts aa where aa.user_id=x.actor_id))
  and not exists (
    select 1 from public.admin_activity_logs l
    where l.source_table=x.source_table and l.source_record_id=x.source_id
  );

comment on table public.admin_activity_logs is
'Unified, append-only admin activity feed. Super Admin can archive visible notifications; source financial and audit records remain intact.';
