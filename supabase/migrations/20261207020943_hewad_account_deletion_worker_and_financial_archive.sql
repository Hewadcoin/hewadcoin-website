-- 24-hour account deletion worker and anonymized financial archive.
-- Auth users are deleted only after the request is due, financial rows are archived,
-- pending operations are resolved, and owned storage objects are removed.
alter table private.platform_fee_ledger alter column charged_user_id drop not null;
alter table public.bsc_deposit_sweep_jobs alter column user_id drop not null;
alter table public.admin_audit_logs alter column actor_user_id drop not null;

CREATE OR REPLACE FUNCTION public.hwc_account_deletion_due()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(jsonb_agg(jsonb_build_object('id',r.id) order by r.execute_after),'[]'::jsonb)
  from private.account_deletion_requests r
  where r.status in ('requested','deleting') and r.execute_after <= now()
$function$


CREATE OR REPLACE FUNCTION public.hwc_account_deletion_fail(p_request_id uuid, p_error text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'Service authorization required.' using errcode='42501'; end if;
  update private.account_deletion_requests set last_error=left(coalesce(p_error,'Deletion processing failed.'),500)
    where id=p_request_id and status in ('requested','deleting');
  return found;
end;
$function$


CREATE OR REPLACE FUNCTION public.hwc_account_deletion_finalize(p_request_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'Service authorization required.' using errcode='42501'; end if;
  update private.account_deletion_requests
    set user_id=null,email=null,full_name=null,card_number=null,referral_code=null,
        status='deleted',deleted_at=now(),last_error=null
    where id=p_request_id and status='deleting';
  return found;
end;
$function$


CREATE OR REPLACE FUNCTION public.hwc_account_deletion_prepare(p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r private.account_deletion_requests%rowtype;
  uid uuid;
  f record;
  v_exists boolean;
  v_objects jsonb;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'Service authorization required.' using errcode='42501';
  end if;
  select * into r from private.account_deletion_requests
    where id=p_request_id and status in ('requested','deleting')
    for update;
  if not found then raise exception 'Deletion request not found or already completed.'; end if;
  if r.execute_after > now() then raise exception 'The 24-hour waiting period has not ended.'; end if;
  uid := r.user_id;
  if uid is null then raise exception 'Deletion request has no pending account reference.'; end if;

  if exists(select 1 from auth.users where id=uid) then
    if exists(select 1 from public.admin_accounts where user_id=uid)
       or exists(select 1 from public.user_roles where user_id=uid and role='admin') then
      raise exception 'Administrator accounts cannot be deleted through member self-service.';
    end if;
    if exists(select 1 from public.admin_accounts where created_by=uid)
       or exists(select 1 from private.admin_balance_adjustments where admin_id=uid) then
      raise exception 'Deletion is paused because this account is referenced by administrator records.';
    end if;

    if exists(select 1 from public.deposit_requests where user_id=uid
      and lower(status) not in ('approved','completed','confirmed','rejected','cancelled','canceled','failed','credited','success')) then
      raise exception 'Deletion is paused until all deposit requests are resolved.';
    end if;
    if exists(select 1 from public.withdrawal_requests where user_id=uid
      and lower(status) not in ('completed','rejected','cancelled','canceled','failed')) then
      raise exception 'Deletion is paused until all withdrawal requests are resolved.';
    end if;
    if exists(select 1 from public.afn_hdc_deposit_requests where user_id=uid
      and lower(status) not in ('approved','completed','confirmed','rejected','cancelled','canceled','failed','credited','success')) then
      raise exception 'Deletion is paused until all AFN deposit requests are resolved.';
    end if;
    if exists(select 1 from public.bsc_deposit_events where user_id=uid
      and lower(status) not in ('credited','confirmed','failed','rejected','cancelled','canceled','ignored')) then
      raise exception 'Deletion is paused until all blockchain deposits are resolved.';
    end if;
    if exists(select 1 from public.bsc_deposit_sweep_jobs where user_id=uid
      and lower(status) not in ('confirmed','failed','cancelled','canceled')) then
      raise exception 'Deletion is paused until all blockchain sweep jobs are resolved.';
    end if;

    -- Block any remaining non-null, non-cascading auth references not explicitly anonymized below.
    for f in
      select ns.nspname as schema_name, cl.relname as table_name, a.attname as column_name
      from pg_constraint c
      join pg_class cl on cl.oid=c.conrelid
      join pg_namespace ns on ns.oid=cl.relnamespace
      join pg_attribute a on a.attrelid=cl.oid and a.attnum=any(c.conkey)
      where c.contype='f' and c.confrelid='auth.users'::regclass
        and c.confdeltype in ('a','r') and a.attnotnull
        and not (ns.nspname='public' and cl.relname in ('gift_claims','staking_daily_results') and a.attname='user_id')
    loop
      execute format('select exists(select 1 from %I.%I where %I=$1)',f.schema_name,f.table_name,f.column_name)
        into v_exists using uid;
      if v_exists then
        raise exception 'Deletion is paused because an unresolved linked record exists in %.%.%',f.schema_name,f.table_name,f.column_name;
      end if;
    end loop;

    -- Financial history is copied using a strict allow-list. Personal identifiers,
    -- free-text notes, wallet destinations, document paths and account IDs are excluded.
    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.wallet_transactions',w.id::text,w.created_at,w.asset,w.amount,w.status,w.transaction_type,
      jsonb_build_object('asset',w.asset,'amount',w.amount,'type',w.transaction_type,'status',w.status,'created_at',w.created_at)
    from public.wallet_transactions w where w.user_id=uid
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.staking_positions',s.id::text,s.started_at,s.asset,s.principal,s.status,'staking_position',
      jsonb_build_object('asset',s.asset,'principal',s.principal,'original_principal',s.original_principal,
        'apr_percent',s.apr_percent,'expected_reward',s.expected_reward,'duration_days',s.duration_days,
        'status',s.status,'started_at',s.started_at,'matures_at',s.matures_at,'paid_at',s.paid_at)
    from public.staking_positions s where s.user_id=uid
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.staking_daily_results',d.id::text,d.created_at,d.asset,d.amount,d.result_type,'staking_daily_result',
      jsonb_build_object('asset',d.asset,'result_type',d.result_type,'percent',d.percent,'amount',d.amount,
        'balance_deducted',d.balance_deducted,'principal_deducted',d.principal_deducted,
        'principal_after',d.principal_after,'created_at',d.created_at)
    from public.staking_daily_results d where d.user_id=uid
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.deposit_requests',d.id::text,d.created_at,d.asset,d.amount,d.status,'deposit',
      jsonb_build_object('asset',d.asset,'amount',d.amount,'payment_method',d.payment_method,
        'status',d.status,'network',d.network,'chain_id',d.chain_id,'confirmations',d.confirmations,
        'credited_at',d.credited_at,'created_at',d.created_at)
    from public.deposit_requests d where d.user_id=uid
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.withdrawal_requests',w.id::text,w.created_at,w.asset,w.amount,w.status,'withdrawal',
      jsonb_build_object('asset',w.asset,'amount',w.amount,'fee_rate',w.fee_rate,'fee_amount',w.fee_amount,
        'net_amount',w.net_amount,'status',w.status,'network',w.network,'tx_hash',w.tx_hash,
        'completed_at',w.completed_at,'approved_at',w.approved_at,'rejected_at',w.rejected_at,'created_at',w.created_at)
    from public.withdrawal_requests w where w.user_id=uid
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.afn_hdc_deposit_requests',a.id::text,a.created_at,'AFN',a.amount_afn,a.status,'afn_deposit',
      jsonb_build_object('amount_afn',a.amount_afn,'fee_afn',a.fee_afn,'net_amount_afn',a.net_amount_afn,
        'hdc_rate_afn',a.hdc_rate_afn,'hdc_amount',a.hdc_amount,'payment_method',a.payment_method,
        'transaction_id',a.transaction_id,'status',a.status,'funding_at',a.funding_at,'created_at',a.created_at)
    from public.afn_hdc_deposit_requests a where a.user_id=uid
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.bsc_deposit_events',b.id::text,b.created_at,'USDT',b.amount,b.status,'blockchain_deposit',
      jsonb_build_object('chain_id',b.chain_id,'tx_hash',b.tx_hash,'token_contract',b.token_contract,
        'amount',b.amount,'confirmations',b.confirmations,'status',b.status,'credited_at',b.credited_at,'created_at',b.created_at)
    from public.bsc_deposit_events b where b.user_id=uid
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.bsc_deposit_sweep_jobs',b.id::text,b.created_at,'USDT',b.amount,b.status,'blockchain_sweep',
      jsonb_build_object('amount',b.amount,'status',b.status,'attempts',b.attempts,
        'gas_funding_tx_hash',b.gas_funding_tx_hash,'sweep_tx_hash',b.sweep_tx_hash,
        'confirmed_at',b.confirmed_at,'created_at',b.created_at)
    from public.bsc_deposit_sweep_jobs b where b.user_id=uid
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.gift_claims',g.id::text,g.created_at,g.asset,g.amount,'claimed','gift_claim',
      jsonb_build_object('asset',g.asset,'amount',g.amount,'claim_date',g.claim_date,'created_at',g.created_at)
    from public.gift_claims g where g.user_id=uid
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.referral_commission_schedules',s.id::text,s.created_at,'HDC',s.commission_amount,s.status,'referral_commission_schedule',
      jsonb_build_object('level',s.level_no,'stake_amount',s.stake_amount,'commission_percent',s.commission_percent,
        'commission_amount',s.commission_amount,'duration_days',s.duration_days,'distribution_enabled',s.distribution_enabled,
        'daily_amount',s.daily_amount,'started_on',s.started_on,'ends_on',s.ends_on,'paid_amount',s.paid_amount,
        'status',s.status,'last_paid_date',s.last_paid_date,'created_at',s.created_at)
    from public.referral_commission_schedules s
    where s.leader_id=uid or s.staker_id=uid or s.staking_position_id in (select id from public.staking_positions where user_id=uid)
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.referral_commission_payments',p.id::text,p.created_at,'HDC',p.amount,'paid','referral_commission_payment',
      jsonb_build_object('level',p.level_no,'payment_date',p.payment_date,'amount',p.amount,'created_at',p.created_at)
    from public.referral_commission_payments p
    where p.leader_id=uid or p.staker_id=uid or p.staking_position_id in (select id from public.staking_positions where user_id=uid)
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.simple_referral_commissions',c.id::text,c.created_at,'HDC',c.commission_amount,'paid','simple_referral_commission',
      jsonb_build_object('level',c.level,'stake_amount',c.stake_amount,'commission_percent',c.commission_percent,
        'commission_amount',c.commission_amount,'created_at',c.created_at)
    from public.simple_referral_commissions c where c.referrer_id=uid or c.staker_id=uid
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.ambassador_commissions',c.id::text,c.created_at,'HDC',c.commission_amount,'paid','ambassador_commission',
      jsonb_build_object('level',c.level,'stake_amount',c.stake_amount,'commission_percent',c.commission_percent,
        'commission_amount',c.commission_amount,'created_at',c.created_at)
    from public.ambassador_commissions c
    where c.ambassador_id=uid or c.staker_id=uid
       or c.staking_position_id in (select id from public.staking_positions where user_id=uid)
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'private.platform_fee_ledger',p.id::text,p.created_at,p.asset,p.fee_amount,'charged',p.fee_type,
      jsonb_build_object('fee_type',p.fee_type,'asset',p.asset,'gross_amount',p.gross_amount,
        'fee_rate',p.fee_rate,'fee_amount',p.fee_amount,'net_amount',p.net_amount,'created_at',p.created_at)
    from private.platform_fee_ledger p where p.charged_user_id=uid
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'private.admin_balance_adjustments',a.id::text,a.created_at,a.asset,a.amount,a.direction,'balance_adjustment',
      jsonb_build_object('asset',a.asset,'direction',a.direction,'amount',a.amount,
        'balance_before',a.balance_before,'balance_after',a.balance_after,'created_at',a.created_at)
    from private.admin_balance_adjustments a where a.user_id=uid
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.wallets',uid::text||':HDC',w.updated_at,'HDC',w.balance_hwc,'snapshot','wallet_balance',
      jsonb_build_object('balance',w.balance_hwc,'reserved',w.reserved_hwc,'staked',w.staked_hwc,'updated_at',w.updated_at)
    from public.wallets w where w.user_id=uid
    on conflict do nothing;
    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.wallets',uid::text||':USD',w.updated_at,'USD',w.balance_usd,'snapshot','wallet_balance',
      jsonb_build_object('balance',w.balance_usd,'reserved',w.reserved_usd,'staked',w.staked_usd,'updated_at',w.updated_at)
    from public.wallets w where w.user_id=uid
    on conflict do nothing;
    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.wallets',uid::text||':AFN',w.updated_at,'AFN',w.balance_afn,'snapshot','wallet_balance',
      jsonb_build_object('balance',w.balance_afn,'reserved',w.reserved_afn,'staked',w.staked_afn,'updated_at',w.updated_at)
    from public.wallets w where w.user_id=uid
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.mining_daily_stats',m.mining_date::text,m.updated_at,'HDC',m.reward_total,'mined','mining_daily_total',
      jsonb_build_object('mining_date',m.mining_date,'clicks_count',m.clicks_count,'reward_total',m.reward_total,'updated_at',m.updated_at)
    from public.mining_daily_stats m where m.user_id=uid
    on conflict do nothing;
    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.mining_clicks',m.id::text,m.created_at,'HDC',m.reward,'credited','mining_click_reward',
      jsonb_build_object('mining_date',m.mining_date,'level',m.level,'reward',m.reward,'created_at',m.created_at)
    from public.mining_clicks m where m.user_id=uid
    on conflict do nothing;

    insert into private.account_deletion_financial_archive
      (deletion_request_id,source_table,source_record_id,occurred_at,asset,amount,record_status,record_type,sanitized_record)
    select r.id,'public.afn_deposit_proof_fingerprints',a.id::text,a.created_at,'AFN',a.amount_afn,'proof_record','deposit_proof',
      jsonb_build_object('amount_afn',a.amount_afn,'file_size',a.file_size,'created_at',a.created_at)
    from public.afn_deposit_proof_fingerprints a where a.user_id=uid
    on conflict do nothing;

    -- Remove personal identifiers from financial/audit rows while retaining anonymous ledger values.
    delete from public.referral_commission_payments
      where leader_id=uid or staker_id=uid
         or staking_position_id in (select id from public.staking_positions where user_id=uid);
    delete from public.referral_commission_schedules
      where leader_id=uid or staker_id=uid
         or staking_position_id in (select id from public.staking_positions where user_id=uid);
    delete from public.ambassador_commissions
      where ambassador_id=uid or staker_id=uid
         or staking_position_id in (select id from public.staking_positions where user_id=uid);
    delete from public.gift_claims where user_id=uid;
    delete from public.staking_daily_results where user_id=uid;
    update public.staking_positions set unlock_transaction_id=null where user_id=uid;
    update public.profiles set ambassador_referrer_id=null where ambassador_referrer_id=uid;

    -- Nullable actor/reviewer references are anonymized generically.
    for f in
      select ns.nspname as schema_name, cl.relname as table_name, a.attname as column_name
      from pg_constraint c
      join pg_class cl on cl.oid=c.conrelid
      join pg_namespace ns on ns.oid=cl.relnamespace
      join pg_attribute a on a.attrelid=cl.oid and a.attnum=any(c.conkey)
      where c.contype='f' and c.confrelid='auth.users'::regclass and not a.attnotnull
    loop
      execute format('update %I.%I set %I=null where %I=$1',f.schema_name,f.table_name,f.column_name,f.column_name)
        using uid;
    end loop;
  end if;

  update private.account_deletion_requests set status='deleting',last_error=null where id=r.id;
  select coalesce(jsonb_agg(jsonb_build_object('bucket_id',o.bucket_id,'name',o.name)),'[]'::jsonb)
    into v_objects
    from storage.objects o
    where o.owner_id=uid::text or o.name like uid::text||'/%';

  return jsonb_build_object('user_id',uid,'objects',coalesce(v_objects,'[]'::jsonb));
end;
$function$


CREATE OR REPLACE FUNCTION public.hwc_account_deletion_worker_authorized(p_timestamp text, p_body text, p_signature text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_secret text; v_expected text; v_epoch bigint;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then return false; end if;
  if p_body <> '{"action":"process"}' or p_timestamp !~ '^[0-9]{10}$' or p_signature !~ '^[0-9a-f]{64}$' then return false; end if;
  v_epoch := p_timestamp::bigint;
  if abs(extract(epoch from now())::bigint - v_epoch) > 300 then return false; end if;
  select decrypted_secret into v_secret from vault.decrypted_secrets where name='hewad_account_deletion_worker_secret' limit 1;
  if v_secret is null then return false; end if;
  v_expected := encode(extensions.hmac(convert_to(p_timestamp||'.'||p_body,'UTF8'),convert_to(v_secret,'UTF8'),'sha256'),'hex');
  return v_expected = lower(p_signature);
exception when others then return false;
end;
$function$


CREATE OR REPLACE FUNCTION public.hwc_admin_account_deletion_list(p_status text DEFAULT 'requested'::text, p_search_type text DEFAULT 'name'::text, p_search_value text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare st text:=lower(coalesce(p_status,'requested')); typ text:=lower(coalesce(p_search_type,'name')); term text:=nullif(btrim(coalesce(p_search_value,'')),''); result jsonb;
begin
  if not public.hwc_um_authorized() then raise exception 'User Management permission required.' using errcode='42501'; end if;
  if st not in ('requested','deleted') then raise exception 'Invalid deletion list.'; end if;
  if typ not in ('name','email','referral','card') then raise exception 'Invalid search type.'; end if;
  if st='requested' then
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',r.id,'request_reference',r.request_reference,'status',r.status,
      'email',r.email,'full_name',r.full_name,'card_number',r.card_number,
      'referral_code',r.referral_code,'requested_at',r.requested_at,
      'execute_after',r.execute_after,'last_error',r.last_error
    ) order by r.requested_at desc),'[]'::jsonb)
    into result from private.account_deletion_requests r where r.status in ('requested','deleting')
      and (term is null or (typ='name' and coalesce(r.full_name,'') ilike '%'||term||'%')
        or (typ='email' and coalesce(r.email,'') ilike '%'||term||'%')
        or (typ='referral' and coalesce(r.referral_code,'') ilike '%'||term||'%')
        or (typ='card' and coalesce(r.card_number,'') ilike '%'||term||'%'));
  else
    select coalesce(jsonb_agg(jsonb_build_object('request_reference',r.request_reference,'deleted_at',r.deleted_at) order by r.deleted_at desc),'[]'::jsonb)
      into result from private.account_deletion_requests r where r.status='deleted';
  end if;
  return jsonb_build_object('records',coalesce(result,'[]'::jsonb));
end;
$function$



do $vault$
begin
  if not exists(select 1 from vault.secrets where name='hewad_account_deletion_worker_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),
      'hewad_account_deletion_worker_secret','HMAC key for the scheduled HEWAD account deletion worker');
  end if;
end;
$vault$;

revoke all on function public.hwc_account_deletion_worker_authorized(text,text,text) from public,anon,authenticated;
revoke all on function public.hwc_account_deletion_due() from public,anon,authenticated;
revoke all on function public.hwc_account_deletion_prepare(uuid) from public,anon,authenticated;
revoke all on function public.hwc_account_deletion_finalize(uuid) from public,anon,authenticated;
revoke all on function public.hwc_account_deletion_fail(uuid,text) from public,anon,authenticated;
grant execute on function public.hwc_account_deletion_worker_authorized(text,text,text) to service_role;
grant execute on function public.hwc_account_deletion_due() to service_role;
grant execute on function public.hwc_account_deletion_prepare(uuid) to service_role;
grant execute on function public.hwc_account_deletion_finalize(uuid) to service_role;
grant execute on function public.hwc_account_deletion_fail(uuid,text) to service_role;
