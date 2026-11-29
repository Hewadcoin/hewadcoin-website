alter table public.withdrawal_requests
  add column if not exists approved_at timestamptz,
  add column if not exists rejected_at timestamptz;

update public.withdrawal_requests
set approved_at = coalesce(approved_at, reviewed_at, completed_at)
where asset='USD' and status in ('approved','completed');

update public.withdrawal_requests
set rejected_at = coalesce(rejected_at, reviewed_at)
where asset='USD' and status='rejected';

create or replace function private.hwc_review_financial_request(
 p_request_type text,
 p_request_id uuid,
 p_decision text,
 p_admin_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
 u uuid := (select auth.uid());
 d public.deposit_requests%rowtype;
 w public.withdrawal_requests%rowtype;
 wallet_found boolean := false;
begin
 if u is null then raise exception 'Authentication required.'; end if;
 if (p_request_type='deposit' and not public.admin_mgmt_has_permission('deposit_management'))
 or (p_request_type='withdrawal' and not public.admin_mgmt_has_permission('withdraw_management')) then
  raise exception 'Permission denied for this financial request type.' using errcode='42501';
 end if;
 if p_decision not in ('approved','rejected') then raise exception 'Invalid decision.'; end if;
 if p_admin_note is not null and length(p_admin_note)>1000 then raise exception 'Admin note is too long.'; end if;

 if p_request_type='deposit' then
  select * into d from public.deposit_requests where id=p_request_id for update;
  if not found then raise exception 'Deposit request not found.'; end if;
  if d.status<>'pending' then raise exception 'This request has already been reviewed.'; end if;
  if p_decision='approved' then
   insert into public.wallets(user_id) values(d.user_id) on conflict(user_id) do nothing;
   if d.asset='HDC' then
    update public.wallets set balance_hwc=balance_hwc+d.amount,updated_at=now() where user_id=d.user_id;
   elsif d.asset='USD' then
    update public.wallets set balance_usd=balance_usd+d.amount,updated_at=now() where user_id=d.user_id;
   else
    update public.wallets set balance_afn=balance_afn+d.amount,updated_at=now() where user_id=d.user_id;
   end if;
   insert into public.wallet_transactions(user_id,asset,amount,transaction_type,status,description,reference,created_by)
   values(d.user_id,d.asset,d.amount,'deposit','completed','Deposit approved',d.id::text,u);
  end if;
  update public.deposit_requests set status=p_decision,admin_note=nullif(trim(p_admin_note),''),reviewed_by=u,reviewed_at=now() where id=p_request_id;
  insert into public.notifications(user_id,title,body,notification_type)
  values(d.user_id,'Deposit request '||p_decision,
   case when p_decision='approved' then 'Your deposit was approved and your wallet was credited.'
   else coalesce(nullif(trim(p_admin_note),''),'Your deposit request was rejected.') end,'deposit');

 elsif p_request_type='withdrawal' then
  select * into w from public.withdrawal_requests where id=p_request_id for update;
  if not found then raise exception 'Withdrawal request not found.'; end if;

  if p_decision='approved' then
   if w.status='pending' then
    -- The original request already has its amount reserved.
    null;
   elsif w.status='rejected' then
    if w.approved_at is not null then
     raise exception 'This rejected request has already been re-approved once.';
    end if;
    perform 1 from public.wallets where user_id=w.user_id for update;
    if not found then raise exception 'Member wallet not found.'; end if;
    if w.asset='USD' then
     update public.wallets
       set reserved_usd=reserved_usd+w.amount,updated_at=now()
       where user_id=w.user_id and balance_usd-reserved_usd-staked_usd>=w.amount;
    elsif w.asset='HDC' then
     update public.wallets
       set reserved_hwc=reserved_hwc+w.amount,updated_at=now()
       where user_id=w.user_id and balance_hwc-reserved_hwc-staked_hwc>=w.amount;
    elsif w.asset='AFN' then
     update public.wallets
       set reserved_afn=reserved_afn+w.amount,updated_at=now()
       where user_id=w.user_id and balance_afn-reserved_afn-staked_afn>=w.amount;
    else
     raise exception 'Unsupported withdrawal asset.';
    end if;
    if not found then raise exception 'Insufficient available balance to re-approve this request.'; end if;
   else
    raise exception 'This request cannot be approved again.';
   end if;

   update public.withdrawal_requests
    set status='approved',admin_note=nullif(trim(p_admin_note),''),reviewed_by=u,reviewed_at=now(),
        approved_at=coalesce(approved_at,now())
    where id=p_request_id;

  else
   if w.status<>'pending' then
    raise exception 'Only pending withdrawal requests can be rejected.';
   end if;
   if w.asset='HDC' then
    update public.wallets set reserved_hwc=reserved_hwc-w.amount,updated_at=now()
     where user_id=w.user_id and reserved_hwc>=w.amount;
   elsif w.asset='USD' then
    update public.wallets set reserved_usd=reserved_usd-w.amount,updated_at=now()
     where user_id=w.user_id and reserved_usd>=w.amount;
   elsif w.asset='AFN' then
    update public.wallets set reserved_afn=reserved_afn-w.amount,updated_at=now()
     where user_id=w.user_id and reserved_afn>=w.amount;
   else
    raise exception 'Unsupported withdrawal asset.';
   end if;
   if not found then raise exception 'Reserved balance could not be released.'; end if;
   update public.withdrawal_requests
    set status='rejected',admin_note=nullif(trim(p_admin_note),''),reviewed_by=u,reviewed_at=now(),rejected_at=now()
    where id=p_request_id;
  end if;

  insert into public.notifications(user_id,title,body,notification_type)
  values(w.user_id,
   case when p_decision='approved' then 'Withdrawal request approved' else 'Withdrawal request rejected' end,
   case when p_decision='approved' then
    'Your withdrawal request was approved for manual payout. It is not complete until its transaction hash is recorded.'
   else coalesce(nullif(trim(p_admin_note),''),'Your withdrawal request was rejected and reserved funds were released.') end,
   'withdrawal');

  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values(u,w.user_id,
   case when p_decision='rejected' then 'withdrawal_rejected'
        when w.status='rejected' then 'withdrawal_reapproved'
        else 'withdrawal_accepted' end,
   jsonb_build_object('request_id',w.id,'asset',w.asset,'amount',w.amount,'network',w.network,
    'destination',w.destination,'admin_note',p_admin_note,'previous_status',w.status));

 else
  raise exception 'Unknown request type.';
 end if;
 return jsonb_build_object('success',true,'status',p_decision);
end
$function$;

revoke all on function private.hwc_review_financial_request(text,uuid,text,text) from public,anon;
grant execute on function private.hwc_review_financial_request(text,uuid,text,text) to authenticated;
