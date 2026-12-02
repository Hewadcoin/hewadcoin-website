-- Allow administrators to distribute staking profit or loss at any time.
-- Keep the advisory transaction lock only to serialize simultaneous submissions.
create or replace function private.hwc_publish_staking_daily_result(p_result_type text,p_percent numeric,p_distribution_date date default current_date)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare a uuid:=(select auth.uid()); bid uuid; p record; now_at timestamptz:=clock_timestamp(); amount numeric(30,8); n integer:=0; total numeric(30,8):=0;
begin
 if a is null or not public.is_hewad_admin() then raise exception 'Administrator access required.' using errcode='42501'; end if;
 if p_result_type not in ('profit','loss') then raise exception 'Choose profit or loss.'; end if;
 if p_percent is null or p_percent<0.10 or p_percent>100 then raise exception 'Percentage must be between 0.10 and 100.'; end if;
 if p_distribution_date is distinct from current_date then raise exception 'Distribution date must be today.'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('hewad_staking_daily_distribution'));
 insert into public.staking_daily_batches(distribution_date,result_type,percent,published_by,published_at) values(p_distribution_date,p_result_type,round(p_percent,8),a,now_at) returning id into bid;
 for p in select id,user_id,original_principal from public.staking_positions where status='active' and asset='HDC' and started_at<now_at and matures_at>now_at order by user_id,started_at,id for update
 loop
  amount:=round(p.original_principal*p_percent/100,8);
  if p_result_type='profit' and amount>0 then
   insert into public.wallets(user_id) values(p.user_id) on conflict(user_id) do nothing;
   update public.wallets set balance_hwc=balance_hwc+amount,updated_at=now() where user_id=p.user_id;
   insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
   values(p.user_id,'HDC',amount,'credit','completed','Daily staking profit for position '||p.id::text,p.id::text,a);
  end if;
  insert into public.staking_daily_results(batch_id,position_id,user_id,asset,result_type,percent,amount,balance_deducted,principal_deducted,principal_after)
  values(bid,p.id,p.user_id,'HDC',p_result_type,round(p_percent,8),amount,0,0,p.original_principal);
  n:=n+1; total:=total+amount;
 end loop;
 update public.staking_daily_batches set positions_processed=n,total_amount=round(total,8) where id=bid;
 return jsonb_build_object('batch_id',bid,'positions_processed',n,'total_amount',round(total,8),'result_type',p_result_type,'percent',round(p_percent,8),'published_at',now_at);
end; $$;

