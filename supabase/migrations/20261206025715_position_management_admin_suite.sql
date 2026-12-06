-- Extend Position Management with member search, audited principal edits, and safe undelete.
-- Existing 360-day maturity and daily profit/loss calculation functions are not changed.

alter table private.staking_admin_audit
  drop constraint if exists staking_admin_audit_action_check;

alter table private.staking_admin_audit
  add constraint staking_admin_audit_action_check
  check (action = any (array[
    'stake_created','block','reset','unlock','unblock','hold','resume','delete',
    'unblock_request','unblock_reject','edit','undelete'
  ]::text[]));

create or replace function private.hwc_admin_position_management_search(
  p_search_type text,
  p_search_value text
) returns jsonb
language plpgsql security definer set search_path=''
as $function$
declare
  a uuid := (select auth.uid());
  typ text := lower(btrim(coalesce(p_search_type,'name')));
  term text := btrim(coalesce(p_search_value,''));
  result jsonb;
begin
  if a is null or not public.admin_mgmt_has_permission('position_management') then
    raise exception 'Administrator access required.' using errcode='42501';
  end if;
  if typ not in ('name','id','tazkira','email','referral','card','country') then
    raise exception 'Invalid search type.';
  end if;
  if term='' then raise exception 'Enter a search value.'; end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id',m.id,'full_name',m.full_name,'first_name',m.first_name,'last_name',m.last_name,
    'username',m.username,'email',m.email,'email_verified',m.email_verified,
    'national_id_number',m.national_id_number,'referral_code',m.referral_code,
    'card_number',m.card_number,'mobile_number',m.mobile_number,'country',m.country,
    'kyc_country',m.kyc_country,'province',m.province,'kyc_status',m.kyc_status,
    'account_status',m.account_status,'avatar_url',m.avatar_url,'created_at',m.created_at,
    'balance_hwc',m.balance_hwc,'staked_hwc',m.staked_hwc,
    'total_positions',(select count(*) from public.staking_positions x where x.user_id=m.id),
    'active_positions',(select count(*) from public.staking_positions x where x.user_id=m.id and x.status='active'),
    'blocked_positions',(select count(*) from public.staking_positions x where x.user_id=m.id and x.status in ('blocked','unblock_pending')),
    'deleted_positions',(select count(*) from public.staking_positions x where x.user_id=m.id and x.status='deleted'),
    'approved_positions',(select count(*) from public.staking_positions x where x.user_id=m.id and x.status='reset' and x.unlock_transaction_id is not null),
    'total_profit',coalesce((select sum(r.amount) from public.staking_daily_results r where r.user_id=m.id and r.result_type='profit'),0),
    'total_loss',coalesce((select sum(r.amount) from public.staking_daily_results r where r.user_id=m.id and r.result_type='loss'),0),
    'positions',coalesce((
      select jsonb_agg(jsonb_build_object(
        'position_id',sp.id,'status',sp.status,'plan_name',sp.plan_name,'asset',sp.asset,
        'principal',sp.principal,'original_principal',sp.original_principal,
        'apr_percent',sp.apr_percent,'expected_reward',sp.expected_reward,'duration_days',sp.duration_days,
        'started_at',sp.started_at,'matures_at',sp.matures_at,
        'unlock_requested_at',sp.unlock_requested_at,'unblock_requested_at',sp.unblock_requested_at,
        'blocked_at',sp.blocked_at,'blocked_from_status',sp.blocked_from_status,'held_at',sp.held_at,
        'deleted_at',sp.deleted_at,'deleted_from_status',sp.deleted_from_status,
        'paid_at',sp.paid_at,'reset_at',sp.reset_at,'unlock_transaction_id',sp.unlock_transaction_id,
        'review_action',sp.review_action,'review_note',sp.review_note,
        'total_profit',coalesce((select sum(r.amount) from public.staking_daily_results r where r.position_id=sp.id and r.result_type='profit'),0),
        'total_loss',coalesce((select sum(r.amount) from public.staking_daily_results r where r.position_id=sp.id and r.result_type='loss'),0),
        'remaining_days',greatest(0,ceil(extract(epoch from (sp.matures_at-clock_timestamp()))/86400))::integer
      ) order by sp.started_at desc)
      from public.staking_positions sp where sp.user_id=m.id
    ),'[]'::jsonb)
  ) order by m.created_at desc),'[]'::jsonb)
  into result
  from (
    select p.id,concat_ws(' ',p.first_name,p.last_name) full_name,p.first_name,p.last_name,
      p.username,u.email,p.email_verified,k.national_id_number,p.referral_code,p.card_number,
      p.mobile_number,p.country,p.kyc_country,p.province,p.kyc_status,p.account_status,
      p.avatar_url,p.created_at,coalesce(w.balance_hwc,0) balance_hwc,
      coalesce(w.staked_hwc,0) staked_hwc
    from public.profiles p
    join auth.users u on u.id=p.id
    left join public.wallets w on w.user_id=p.id
    left join lateral (
      select ka.national_id_number from public.kyc_applications ka
      where ka.user_id=p.id order by ka.updated_at desc,ka.created_at desc limit 1
    ) k on true
    where
      (typ='name' and (
        concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%'
        or coalesce(p.username,'') ilike '%'||term||'%'
        or split_part(coalesce(u.email,''),'@',1) ilike '%'||term||'%'
      ))
      or (typ='id' and p.id::text ilike '%'||term||'%')
      or (typ='tazkira' and coalesce(k.national_id_number,'') ilike '%'||term||'%')
      or (typ='email' and coalesce(u.email,'') ilike '%'||term||'%')
      or (typ='referral' and coalesce(p.referral_code,'') ilike '%'||term||'%')
      or (typ='card' and coalesce(p.card_number,'') ilike '%'||term||'%')
      or (typ='country' and (coalesce(p.country,'') ilike '%'||term||'%' or coalesce(p.kyc_country,'') ilike '%'||term||'%'))
    order by p.created_at desc
    limit 20
  ) m;
  return result;
end;
$function$;

create or replace function private.hwc_admin_position_management_edit_principal(
  p_position_id uuid,p_new_principal numeric,p_note text default null
) returns jsonb
language plpgsql security definer set search_path=''
as $function$
declare
  a uuid := (select auth.uid());
  p public.staking_positions%rowtype;
  w public.wallets%rowtype;
  target numeric(30,8);
  delta numeric(30,8);
  new_current numeric(30,8);
  tx uuid;
  note text := nullif(left(btrim(coalesce(p_note,'')),1000),'');
begin
  if a is null or not public.admin_mgmt_has_permission('position_management') then
    raise exception 'Administrator access required.' using errcode='42501';
  end if;
  select * into p from public.staking_positions where id=p_position_id for update;
  if not found then raise exception 'Position not found.'; end if;
  if p.status not in ('active','unlock_pending','blocked','unblock_pending','held','deleted') then
    raise exception 'Settled positions cannot be financially edited.';
  end if;
  if p.unlock_transaction_id is not null then
    raise exception 'This position already has a wallet return transaction and cannot be edited.';
  end if;
  if p_new_principal is null or p_new_principal<=0 then raise exception 'New principal must be greater than zero.'; end if;
  target:=round(p_new_principal,8);
  delta:=round(target-p.original_principal,8);
  new_current:=round(p.principal+delta,8);
  if delta=0 then raise exception 'The new principal is unchanged.'; end if;
  if new_current<=0 then raise exception 'The adjustment would make the current principal zero or negative.'; end if;

  select * into w from public.wallets where user_id=p.user_id for update;
  if not found then raise exception 'Member wallet not found. No changes were made.'; end if;

  if delta>0 then
    update public.wallets set balance_hwc=balance_hwc-delta,staked_hwc=staked_hwc+delta,updated_at=now()
    where user_id=p.user_id and balance_hwc>=delta;
    if not found then raise exception 'Insufficient available HDC balance. No changes were made.'; end if;
  else
    update public.wallets set balance_hwc=balance_hwc+abs(delta),staked_hwc=staked_hwc-abs(delta),updated_at=now()
    where user_id=p.user_id and staked_hwc>=abs(delta);
    if not found then raise exception 'Wallet staked balance is insufficient for this reduction. No changes were made.'; end if;
  end if;

  update public.staking_positions set original_principal=target,principal=new_current,
    reviewed_by=a,reviewed_at=clock_timestamp(),review_action='edit',review_note=note
  where id=p_position_id;

  tx:=gen_random_uuid();
  insert into public.wallet_transactions(id,user_id,asset,amount,transaction_type,status,description,reference,created_by)
  values(tx,p.user_id,'HDC',abs(delta),case when delta>0 then 'debit' else 'credit' end,'completed',
    case when delta>0 then 'Administrator increased staking principal for position '||p_position_id::text
      else 'Administrator decreased staking principal for position '||p_position_id::text end,
    p_position_id::text,a);

  insert into private.staking_admin_audit(position_id,member_id,actor_id,action,note,details)
  values(p.id,p.user_id,a,'edit',note,jsonb_build_object(
    'old_original_principal',p.original_principal,'new_original_principal',target,
    'old_current_principal',p.principal,'new_current_principal',new_current,
    'wallet_delta',delta,'wallet_transaction_id',tx
  ));

  insert into public.notifications(user_id,title,body,notification_type)
  values(p.user_id,'Staking principal adjusted by administrator',
    'Your staking principal was adjusted by '||abs(delta)::text||' HDC. The wallet transaction and position history have been recorded.',
    'staking_position_status');

  return jsonb_build_object('position_id',p_position_id,'old_principal',p.original_principal,
    'new_principal',target,'delta',delta,'wallet_transaction_id',tx);
end;
$function$;

create or replace function private.hwc_admin_position_management_restore(
  p_position_id uuid,p_note text default null
) returns jsonb
language plpgsql security definer set search_path=''
as $function$
declare
  a uuid := (select auth.uid());
  p public.staking_positions%rowtype;
  restore_status text;
  note text := nullif(left(btrim(coalesce(p_note,'')),1000),'');
begin
  if a is null or not public.admin_mgmt_has_permission('position_management') then
    raise exception 'Administrator access required.' using errcode='42501';
  end if;
  select * into p from public.staking_positions where id=p_position_id for update;
  if not found then raise exception 'Position not found.'; end if;
  if p.status<>'deleted' then raise exception 'Only deleted positions can be restored.'; end if;

  restore_status:=coalesce(nullif(p.deleted_from_status,''),'active');
  if restore_status not in ('active','unlock_pending','blocked','unblock_pending','held','completed','reset','cancelled') then
    restore_status:='active';
  end if;
  if p.unlock_transaction_id is not null then restore_status:='reset'; end if;

  update public.staking_positions set status=restore_status,deleted_at=null,deleted_by=null,
    deleted_from_status=null,reviewed_by=a,reviewed_at=clock_timestamp(),
    review_action='undelete',review_note=note
  where id=p_position_id and status='deleted';
  if not found then raise exception 'Position state changed. Refresh and try again.'; end if;

  insert into public.notifications(user_id,title,body,notification_type)
  values(p.user_id,'Staking position restored',
    'A previously deleted staking position has been restored by an administrator. No wallet credit was created by this restore.',
    'staking_position_status');
  insert into private.staking_admin_audit(position_id,member_id,actor_id,action,note,details)
  values(p.id,p.user_id,a,'undelete',note,jsonb_build_object('restored_status',restore_status,'restored_at',clock_timestamp()));
  return jsonb_build_object('position_id',p_position_id,'status',restore_status);
end;
$function$;

create or replace function public.hwc_admin_position_management_search(p_search_type text,p_search_value text)
returns jsonb language sql security definer set search_path=''
as $function$ select private.hwc_admin_position_management_search(p_search_type,p_search_value); $function$;

create or replace function public.hwc_admin_position_management_edit_principal(p_position_id uuid,p_new_principal numeric,p_note text default null)
returns jsonb language sql security definer set search_path=''
as $function$ select private.hwc_admin_position_management_edit_principal(p_position_id,p_new_principal,p_note); $function$;

create or replace function public.hwc_admin_position_management_restore(p_position_id uuid,p_note text default null)
returns jsonb language sql security definer set search_path=''
as $function$ select private.hwc_admin_position_management_restore(p_position_id,p_note); $function$;

revoke execute on function private.hwc_admin_position_management_search(text,text) from public,anon,authenticated;
revoke execute on function private.hwc_admin_position_management_edit_principal(uuid,numeric,text) from public,anon,authenticated;
revoke execute on function private.hwc_admin_position_management_restore(uuid,text) from public,anon,authenticated;
revoke execute on function public.hwc_admin_position_management_search(text,text) from public,anon;
revoke execute on function public.hwc_admin_position_management_edit_principal(uuid,numeric,text) from public,anon;
revoke execute on function public.hwc_admin_position_management_restore(uuid,text) from public,anon;
grant execute on function public.hwc_admin_position_management_search(text,text) to authenticated;
grant execute on function public.hwc_admin_position_management_edit_principal(uuid,numeric,text) to authenticated;
grant execute on function public.hwc_admin_position_management_restore(uuid,text) to authenticated;
