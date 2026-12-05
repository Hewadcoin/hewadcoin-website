-- Allow a blocked matured unlock request to be approved without changing the original principal.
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
    if p.status<>'unlock_pending' and not (p.status='blocked' and p.blocked_from_status='unlock_pending') then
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
      where id=p_position_id and status in ('unlock_pending','blocked') and unlock_transaction_id is null and (status='unlock_pending' or blocked_from_status='unlock_pending');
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
