-- HEWAD COIN Position Management: four-section workflow, full audit details, atomic principal refund.
create or replace function private.hwc_admin_position_management_list(
 p_bucket text,p_search_type text default 'all',p_search_value text default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 a uuid := (select auth.uid());
 bucket text := lower(btrim(coalesce(p_bucket,'')));
 typ text := lower(btrim(coalesce(p_search_type,'all')));
 term text := nullif(btrim(coalesce(p_search_value,'')),'');
 result jsonb;
begin
 if a is null or not public.admin_mgmt_has_permission('position_management') then
  raise exception 'Administrator access required.' using errcode='42501';
 end if;
 if bucket not in ('requests','blocked','deleted','approved') then raise exception 'Invalid Position Management section.'; end if;
 if typ not in ('all','name','tazkira','email','referral','card') then raise exception 'Invalid search type.'; end if;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.started_at desc),'[]'::jsonb) into result
 from (
  select sp.id position_id,sp.user_id,sp.status,sp.plan_name,sp.principal,sp.original_principal,
   sp.started_at,sp.matures_at,sp.unlock_requested_at,sp.unblock_requested_at,sp.blocked_at,
   sp.held_at,sp.deleted_at,sp.paid_at,sp.reset_at,sp.reviewed_at,sp.review_action,
   sp.unlock_transaction_id,sp.review_note,sp.blocked_from_status,
   greatest(0,ceil(extract(epoch from (sp.matures_at-clock_timestamp()))/86400))::integer remaining_days,
   concat_ws(' ',p.first_name,p.last_name) full_name,u.email,p.username,p.mobile_number,p.country,
   p.province,p.account_status,p.kyc_status,p.card_number,p.referral_code,k.national_id_number,
   coalesce((select sum(r.amount) from public.staking_daily_results r where r.position_id=sp.id and r.result_type='profit'),0) total_profit,
   coalesce((select sum(r.amount) from public.staking_daily_results r where r.position_id=sp.id and r.result_type='loss'),0) total_loss,
   wt.amount returned_amount,wt.created_at returned_at
  from public.staking_positions sp
  join public.profiles p on p.id=sp.user_id
  left join auth.users u on u.id=sp.user_id
  left join lateral (select ka.national_id_number from public.kyc_applications ka where ka.user_id=sp.user_id order by ka.updated_at desc,ka.created_at desc limit 1) k on true
  left join public.wallet_transactions wt on wt.id=sp.unlock_transaction_id
  where ((bucket='requests' and sp.status='unlock_pending')
    or (bucket='blocked' and sp.status in ('blocked','unblock_pending'))
    or (bucket='deleted' and sp.status='deleted')
    or (bucket='approved' and sp.status='reset' and sp.unlock_transaction_id is not null))
   and (term is null
    or (typ in ('all','name') and concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%')
    or (typ in ('all','tazkira') and coalesce(k.national_id_number,'') ilike '%'||term||'%')
    or (typ in ('all','email') and coalesce(u.email,'') ilike '%'||term||'%')
    or (typ in ('all','referral') and coalesce(p.referral_code,'') ilike '%'||term||'%')
    or (typ in ('all','card') and coalesce(p.card_number,'') ilike '%'||term||'%'))
 ) q;
 return result;
end; $$;
create or replace function private.hwc_admin_position_management_details(p_position_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare a uuid := (select auth.uid()); result jsonb;
begin
 if a is null or not public.admin_mgmt_has_permission('position_management') then
  raise exception 'Administrator access required.' using errcode='42501';
 end if;
 select jsonb_build_object(
  'position',jsonb_build_object('id',sp.id,'position_id',sp.id,'user_id',sp.user_id,'plan_id',sp.plan_id,
   'plan_name',sp.plan_name,'asset',sp.asset,'principal',sp.principal,'original_principal',sp.original_principal,
   'apr_percent',sp.apr_percent,'expected_reward',sp.expected_reward,'duration_days',sp.duration_days,
   'status',sp.status,'started_at',sp.started_at,'matures_at',sp.matures_at,'paid_at',sp.paid_at,
   'unlock_requested_at',sp.unlock_requested_at,'unlock_notified_at',sp.unlock_notified_at,
   'blocked_at',sp.blocked_at,'blocked_from_status',sp.blocked_from_status,'unblock_requested_at',sp.unblock_requested_at,
   'held_at',sp.held_at,'deleted_at',sp.deleted_at,'deleted_by',sp.deleted_by,'deleted_from_status',sp.deleted_from_status,
   'reset_at',sp.reset_at,'reviewed_by',sp.reviewed_by,'reviewed_at',sp.reviewed_at,
   'review_action',sp.review_action,'review_note',sp.review_note,'unlock_transaction_id',sp.unlock_transaction_id,
   'admin_blocked',sp.admin_blocked,'admin_restricted',sp.admin_restricted,'admin_block_reason',sp.admin_block_reason,
   'admin_action_by',sp.admin_action_by,'admin_action_at',sp.admin_action_at),
  'member',jsonb_build_object('id',p.id,'full_name',concat_ws(' ',p.first_name,p.last_name),
   'first_name',p.first_name,'last_name',p.last_name,'username',p.username,'email',u.email,
   'mobile_number',p.mobile_number,'country',p.country,'province',p.province,'account_status',p.account_status,
   'kyc_status',p.kyc_status,'card_number',p.card_number,'referral_code',p.referral_code,
   'created_at',p.created_at,'balance_hwc',coalesce(w.balance_hwc,0),'staked_hwc',coalesce(w.staked_hwc,0),
   'national_id_number',k.national_id_number),
  'profit_loss_history',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'batch_id',r.batch_id,
    'result_type',r.result_type,'percent',r.percent,'amount',r.amount,'balance_deducted',r.balance_deducted,
    'principal_deducted',r.principal_deducted,'principal_after',r.principal_after,'created_at',r.created_at)
    order by r.created_at desc) from public.staking_daily_results r where r.position_id=sp.id),'[]'::jsonb),
  'admin_history',coalesce((select jsonb_agg(jsonb_build_object('id',a2.id,'actor_id',a2.actor_id,
    'actor_name',concat_ws(' ',ap.first_name,ap.last_name),'action',a2.action,'note',a2.note,
    'details',a2.details,'created_at',a2.created_at) order by a2.created_at desc)
    from private.staking_admin_audit a2 left join public.profiles ap on ap.id=a2.actor_id
    where a2.position_id=sp.id),'[]'::jsonb),
  'wallet_transaction',(select to_jsonb(t) from public.wallet_transactions t where t.id=sp.unlock_transaction_id)
 ) into result
 from public.staking_positions sp
 join public.profiles p on p.id=sp.user_id
 left join auth.users u on u.id=sp.user_id
 left join public.wallets w on w.user_id=sp.user_id
 left join lateral (select ka.national_id_number from public.kyc_applications ka where ka.user_id=sp.user_id order by ka.updated_at desc,ka.created_at desc limit 1) k on true
 where sp.id=p_position_id;
 if result is null then raise exception 'Position not found.'; end if;
 return result;
end; $$;
create or replace function private.hwc_admin_position_management_action(
  p_position_id uuid,
  p_action text,
  p_note text default null
) returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
  a uuid := (select auth.uid());
  p public.staking_positions%rowtype;
  act text := lower(btrim(coalesce(p_action,'')));
  note text := nullif(left(btrim(coalesce(p_note,'')),1000),'');
  restore_status text;
  tx uuid;
begin
  if a is null or not public.admin_mgmt_has_permission('position_management') then
    raise exception 'Administrator access required.' using errcode='42501';
  end if;
  if act not in ('block','unblock','hold','resume','delete','reset','approve','reject_unblock') then
    raise exception 'Invalid position action.';
  end if;

  select * into p from public.staking_positions where id=p_position_id for update;
  if not found then raise exception 'Position not found.'; end if;

  if act='approve' then act:='reset'; end if;

  if act='block' then
    if p.status not in ('active','unlock_pending','held') then
      raise exception 'Only active, pending or held positions can be blocked.';
    end if;
    update public.staking_positions
      set blocked_from_status=p.status,status='blocked',blocked_at=clock_timestamp(),
          reviewed_by=a,reviewed_at=clock_timestamp(),review_action='block',review_note=note
      where id=p_position_id;
    insert into public.notifications(user_id,title,body,notification_type)
      values(p.user_id,'Staking position blocked','Your HDC position has been blocked. Daily profit distribution is paused; your principal remains recorded.','staking_position_status');
    insert into private.staking_admin_audit(position_id,member_id,actor_id,action,note,details)
      values(p.id,p.user_id,a,'block',note,jsonb_build_object('from_status',p.status,'principal',p.original_principal,'blocked_at',clock_timestamp()));
    return jsonb_build_object('status','blocked');
  end if;

  if act='unblock' then
    if p.status not in ('blocked','unblock_pending') then
      raise exception 'Only blocked positions or unblock requests can be approved.';
    end if;
    restore_status:=coalesce(nullif(p.blocked_from_status,'blocked'),'active');
    if restore_status not in ('active','unlock_pending','held') then restore_status:='active'; end if;
    update public.staking_positions
      set status=restore_status,blocked_from_status=null,unblock_requested_at=null,
          reviewed_by=a,reviewed_at=clock_timestamp(),review_action='unblock',review_note=note
      where id=p_position_id;
    insert into public.notifications(user_id,title,body,notification_type)
      values(p.user_id,'Staking position unblocked','Your staking position was approved for reactivation. Profit eligibility resumes from the next eligible distribution.','staking_position_status');
    insert into private.staking_admin_audit(position_id,member_id,actor_id,action,note,details)
      values(p.id,p.user_id,a,'unblock',note,jsonb_build_object('restored_status',restore_status,'unblocked_at',clock_timestamp()));
    return jsonb_build_object('status',restore_status);
  end if;

  if act='reject_unblock' then
    if p.status<>'unblock_pending' then raise exception 'No pending unblock request exists for this position.'; end if;
    update public.staking_positions
      set status='blocked',unblock_requested_at=null,reviewed_by=a,reviewed_at=clock_timestamp(),
          review_action='reject_unblock',review_note=note
      where id=p_position_id;
    insert into public.notifications(user_id,title,body,notification_type)
      values(p.user_id,'Unblock request declined','Your request to reactivate this staking position was not approved.','staking_position_status');
    insert into private.staking_admin_audit(position_id,member_id,actor_id,action,note,details)
      values(p.id,p.user_id,a,'unblock_reject',note,jsonb_build_object('status','blocked','rejected_at',clock_timestamp()));
    return jsonb_build_object('status','blocked');
  end if;

  if act='hold' then
    if p.status<>'active' then raise exception 'Only active positions can be put on hold.'; end if;
    update public.staking_positions
      set status='held',held_at=clock_timestamp(),reviewed_by=a,reviewed_at=clock_timestamp(),
          review_action='hold',review_note=note
      where id=p_position_id;
    insert into public.notifications(user_id,title,body,notification_type)
      values(p.user_id,'Staking position on hold','Daily profit distribution for this position is paused. Your principal remains recorded.','staking_position_status');
    insert into private.staking_admin_audit(position_id,member_id,actor_id,action,note,details)
      values(p.id,p.user_id,a,'hold',note,jsonb_build_object('status','held','held_at',clock_timestamp()));
    return jsonb_build_object('status','held');
  end if;

  if act='resume' then
    if p.status<>'held' then raise exception 'Only held positions can be resumed.'; end if;
    update public.staking_positions
      set status='active',held_at=null,reviewed_by=a,reviewed_at=clock_timestamp(),
          review_action='resume',review_note=note
      where id=p_position_id;
    insert into public.notifications(user_id,title,body,notification_type)
      values(p.user_id,'Staking position resumed','Your staking position is active again. Profit eligibility resumes from the next eligible distribution.','staking_position_status');
    insert into private.staking_admin_audit(position_id,member_id,actor_id,action,note,details)
      values(p.id,p.user_id,a,'resume',note,jsonb_build_object('status','active','resumed_at',clock_timestamp()));
    return jsonb_build_object('status','active');
  end if;

  if act='delete' then
    if p.status='deleted' then raise exception 'This position is already deleted.'; end if;
    update public.staking_positions
      set deleted_from_status=p.status,status='deleted',deleted_at=clock_timestamp(),deleted_by=a,
          reviewed_by=a,reviewed_at=clock_timestamp(),review_action='delete',review_note=note
      where id=p_position_id;
    insert into public.notifications(user_id,title,body,notification_type)
      values(p.user_id,'Staking position removed from dashboard','This position was removed from your dashboard. Any locked principal remains recorded and can be reviewed by the administrator.','staking_position_status');
    insert into private.staking_admin_audit(position_id,member_id,actor_id,action,note,details)
      values(p.id,p.user_id,a,'delete',note,jsonb_build_object('from_status',p.status,'principal_still_locked',p.status not in ('completed','reset','cancelled'),'deleted_at',clock_timestamp()));
    return jsonb_build_object('status','deleted','principal_still_locked',p.status not in ('completed','reset','cancelled'));
  end if;

  if act='reset' then
    if p.status<>'unlock_pending' then
      raise exception 'Reset is available only for matured pending or deleted positions.';
    end if;
    if p.matures_at>clock_timestamp() then
      raise exception 'The 360-day lock has not matured. The original HDC cannot be returned yet.';
    end if;
    if p.unlock_transaction_id is not null then raise exception 'This position has already been refunded.'; end if;
    perform 1 from public.wallets where user_id=p.user_id for update;
    update public.wallets
      set balance_hwc=balance_hwc+p.original_principal,
          staked_hwc=staked_hwc-p.original_principal,updated_at=now()
      where user_id=p.user_id and staked_hwc>=p.original_principal;
    if not found then raise exception 'Staked balance reconciliation failed. No funds were transferred.'; end if;
    tx:=gen_random_uuid();
    insert into public.wallet_transactions(id,user_id,asset,amount,transaction_type,status,description,reference,created_by)
      values(tx,p.user_id,'HDC',p.original_principal,'credit','completed',
        'Staking principal returned after administrator reset',p_position_id::text,a);
    update public.staking_positions
      set status='reset',reset_at=clock_timestamp(),paid_at=clock_timestamp(),
          reviewed_by=a,reviewed_at=clock_timestamp(),review_action='reset',
          review_note=note,unlock_transaction_id=tx
      where id=p_position_id and status='unlock_pending' and unlock_transaction_id is null;
    if not found then raise exception 'Position state changed; refresh and retry.'; end if;
    insert into public.notifications(user_id,title,body,notification_type)
      values(p.user_id,'Staking principal returned',p.original_principal::text||' HDC was returned to your available balance.','staking_position_status');
    insert into private.staking_admin_audit(position_id,member_id,actor_id,action,note,details)
      values(p.id,p.user_id,a,'reset',note,jsonb_build_object('status','reset','returned_amount',p.original_principal,'transaction_id',tx));
    return jsonb_build_object('status','reset','returned_amount',p.original_principal,'transaction_id',tx);
  end if;

  raise exception 'Unsupported position action.';
end;
$$;
create or replace function public.hwc_admin_position_management_list(p_bucket text,p_search_type text default 'all',p_search_value text default null)
returns jsonb language sql security definer set search_path='' as $$ select private.hwc_admin_position_management_list(p_bucket,p_search_type,p_search_value); $$;
create or replace function public.hwc_admin_position_management_details(p_position_id uuid)
returns jsonb language sql security definer set search_path='' as $$ select private.hwc_admin_position_management_details(p_position_id); $$;
create or replace function public.hwc_admin_position_management_action(p_position_id uuid,p_action text,p_note text default null)
returns jsonb language sql security definer set search_path='' as $$ select private.hwc_admin_position_management_action(p_position_id,p_action,p_note); $$;
revoke execute on function private.hwc_admin_position_management_list(text,text,text),private.hwc_admin_position_management_details(uuid),private.hwc_admin_position_management_action(uuid,text,text) from public,anon,authenticated;
revoke execute on function public.hwc_admin_position_management_list(text,text,text),public.hwc_admin_position_management_details(uuid),public.hwc_admin_position_management_action(uuid,text,text) from public,anon;
grant execute on function public.hwc_admin_position_management_list(text,text,text),public.hwc_admin_position_management_details(uuid),public.hwc_admin_position_management_action(uuid,text,text) to authenticated;
