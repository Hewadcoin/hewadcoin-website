-- Supabase service-role API requests are authorized by EXECUTE grants.
-- Avoid relying on request.jwt.claim.role, which may be absent in Edge runtime RPC contexts.
create or replace function public.hwc_reserve_bsc_deposit_index(p_user_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_index bigint; v_address text; v_status text; v_account text;
begin
 if p_user_id is null then raise exception 'User id required.'; end if;
 select kyc_status,account_status into v_status,v_account from public.profiles where id=p_user_id;
 if v_status is distinct from 'approved' or v_account is distinct from 'active' then raise exception 'Approved KYC and an active account are required.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user_id::text,0));
 select derivation_index,address into v_index,v_address from public.bsc_deposit_addresses where user_id=p_user_id;
 if not found then
  v_index:=nextval('private.bsc_deposit_derivation_index_seq'::regclass);
  insert into public.bsc_deposit_addresses(user_id,derivation_index) values(p_user_id,v_index);
  v_address:=null;
 end if;
 return jsonb_build_object('derivation_index',v_index,'deposit_address',v_address);
end; $$;
create or replace function public.hwc_save_bsc_deposit_address(p_user_id uuid,p_derivation_index bigint,p_address text)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_rows integer;
begin
 if p_address !~ '^0x[a-fA-F0-9]{40}$' then raise exception 'Invalid EVM address.'; end if;
 update public.bsc_deposit_addresses set address=lower(p_address),updated_at=now()
 where user_id=p_user_id and derivation_index=p_derivation_index and (address is null or address=lower(p_address));
 get diagnostics v_rows=row_count;
 if v_rows=0 and not exists(select 1 from public.bsc_deposit_addresses where user_id=p_user_id and derivation_index=p_derivation_index and address=lower(p_address))
 then raise exception 'Deposit address reservation mismatch.'; end if;
 return true;
end; $$;
create or replace function public.hwc_get_bsc_scan_cursor()
returns bigint language sql security definer set search_path='' as $$
 select coalesce((select last_scanned_block from public.bsc_deposit_scanner_state where id=true),0);
$$;
create or replace function public.hwc_set_bsc_scan_cursor(p_block bigint)
returns bigint language plpgsql security definer set search_path='' as $$
declare v_block bigint;
begin
 update public.bsc_deposit_scanner_state set last_scanned_block=greatest(last_scanned_block,p_block),updated_at=now()
 where id=true returning last_scanned_block into v_block;
 return v_block;
end; $$;
create or replace function public.hwc_credit_bsc_usdt_deposit(
 p_tx_hash text,p_log_index bigint,p_block_number bigint,p_from_address text,p_to_address text,
 p_amount numeric,p_confirmations integer,p_token_contract text
)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_user uuid; v_event uuid; v_request uuid; v_amount numeric(28,8);
begin
 if lower(coalesce(p_token_contract,''))<>'0x55d398326f99059ff775485246999027b3197955'
  or p_confirmations<15 or p_amount is null or p_amount<=0 or p_tx_hash !~ '^0x[a-fA-F0-9]{64}$'
  or p_to_address !~ '^0x[a-fA-F0-9]{40}$' then raise exception 'Invalid or unconfirmed BSC USDT transfer.'; end if;
 select user_id into v_user from public.bsc_deposit_addresses where address=lower(p_to_address);
 if v_user is null then raise exception 'Deposit address is not assigned.'; end if;
 v_amount:=round(p_amount,8);
 insert into public.bsc_deposit_events(chain_id,tx_hash,log_index,block_number,from_address,to_address,token_contract,amount,confirmations,user_id,status,credited_at)
 values(56,lower(p_tx_hash),p_log_index,p_block_number,lower(p_from_address),lower(p_to_address),lower(p_token_contract),v_amount,p_confirmations,v_user,
  case when v_amount<1 then 'below_minimum' else 'credited' end,case when v_amount<1 then null else now() end)
 on conflict(chain_id,tx_hash,log_index) do nothing returning id into v_event;
 if v_event is null then return jsonb_build_object('credited',false,'duplicate',true); end if;
 if v_amount<1 then return jsonb_build_object('credited',false,'below_minimum',true,'amount',v_amount); end if;
 insert into public.deposit_requests(user_id,asset,amount,payment_method,reference,status,network,deposit_address,chain_id,token_contract,log_index,block_number,confirmations,credited_at,reviewed_at)
 values(v_user,'USD',v_amount,'USDT_BEP20',lower(p_tx_hash),'approved','BSC',lower(p_to_address),56,lower(p_token_contract),p_log_index,p_block_number,p_confirmations,now(),now())
 returning id into v_request;
 insert into public.wallets(user_id) values(v_user) on conflict(user_id) do nothing;
 update public.wallets set balance_usd=balance_usd+v_amount,updated_at=now() where user_id=v_user;
 insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
 values(v_user,'USD',v_amount,'deposit','completed','Automatic BSC USDT deposit; 15+ block confirmations.',lower(p_tx_hash)||':'||p_log_index::text,null);
 update public.bsc_deposit_events set deposit_request_id=v_request where id=v_event;
 insert into public.notifications(user_id,title,body,notification_type)
 values(v_user,'USDT deposit confirmed','Your BSC USDT deposit of '||v_amount::text||' USDT has been confirmed and credited to your HEWAD wallet.','deposit');
 return jsonb_build_object('credited',true,'deposit_request_id',v_request,'amount',v_amount);
end; $$;
create or replace function public.hwc_validate_bsc_watcher_secret(p_candidate text)
returns boolean language sql security definer set search_path='' as $$
 select p_candidate is not null and exists(
  select 1 from vault.decrypted_secrets where name='bsc_deposit_watcher_secret' and decrypted_secret=p_candidate
 );
$$;
revoke all on function public.hwc_reserve_bsc_deposit_index(uuid) from public,anon,authenticated;
revoke all on function public.hwc_save_bsc_deposit_address(uuid,bigint,text) from public,anon,authenticated;
revoke all on function public.hwc_get_bsc_scan_cursor() from public,anon,authenticated;
revoke all on function public.hwc_set_bsc_scan_cursor(bigint) from public,anon,authenticated;
revoke all on function public.hwc_credit_bsc_usdt_deposit(text,bigint,bigint,text,text,numeric,integer,text) from public,anon,authenticated;
revoke all on function public.hwc_validate_bsc_watcher_secret(text) from public,anon,authenticated;
grant execute on function public.hwc_reserve_bsc_deposit_index(uuid) to service_role;
grant execute on function public.hwc_save_bsc_deposit_address(uuid,bigint,text) to service_role;
grant execute on function public.hwc_get_bsc_scan_cursor() to service_role;
grant execute on function public.hwc_set_bsc_scan_cursor(bigint) to service_role;
grant execute on function public.hwc_credit_bsc_usdt_deposit(text,bigint,bigint,text,text,numeric,integer,text) to service_role;
grant execute on function public.hwc_validate_bsc_watcher_secret(text) to service_role;