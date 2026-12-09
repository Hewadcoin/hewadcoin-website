create or replace function private.hwc_member_leader_profile_core()
returns jsonb
language plpgsql
stable
security definer
set search_path=''
as $function$
declare
  v_uid uuid := auth.uid();
  v_leader_id uuid;
  v_member_kyc_approved boolean := false;
  v_leader_ambassador_active boolean := false;
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode='42501';
  end if;

  select p.referred_by, coalesce(p.kyc_status='approved',false)
    into v_leader_id, v_member_kyc_approved
  from public.profiles p
  where p.id=v_uid;

  if v_leader_id is null then
    return jsonb_build_object(
      'has_leader',false,
      'member_kyc_approved',v_member_kyc_approved,
      'leader_is_ambassador',false,
      'can_contact_leader',false
    );
  end if;

  select exists (
    select 1 from public.ambassador_accounts aa
    where aa.user_id=v_leader_id and aa.enabled=true and aa.blocked=false
  ) into v_leader_ambassador_active;

  select jsonb_build_object(
    'has_leader',true,
    'user_id',leader.id,
    'first_name',leader.first_name,
    'last_name',leader.last_name,
    'referral_code',leader.referral_code,
    'avatar_url',leader.avatar_url,
    'account_status',leader.account_status,
    'member_kyc_approved',v_member_kyc_approved,
    'leader_is_ambassador',v_leader_ambassador_active,
    'can_contact_leader',v_member_kyc_approved and v_leader_ambassador_active,
    'total_invited_members',(
      select count(*) from public.profiles child where child.referred_by=leader.id
    ),
    'active_members',(
      select count(*)
      from public.profiles child
      where child.referred_by=leader.id
        and child.account_status='active'
        and exists (
          select 1 from public.staking_positions sp
          where sp.user_id=child.id and sp.asset='HDC' and sp.status='active'
            and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted
        )
    )
  ) into v_result
  from public.profiles leader
  where leader.id=v_leader_id;

  return coalesce(v_result,jsonb_build_object(
    'has_leader',false,
    'member_kyc_approved',v_member_kyc_approved,
    'leader_is_ambassador',false,
    'can_contact_leader',false
  ));
end;
$function$;

drop policy if exists hwc_personal_conversation_insert on public.hwc_personal_conversations;
create policy hwc_personal_conversation_insert
on public.hwc_personal_conversations
for insert to authenticated
with check (
  member_id=(select auth.uid())
  and exists (
    select 1 from public.profiles member_profile
    where member_profile.id=(select auth.uid())
      and member_profile.kyc_status='approved'
  )
  and (
    (conversation_type='admin' and leader_id is null)
    or (
      conversation_type='leader'
      and leader_id is not null
      and exists (
        select 1 from public.profiles member_profile
        where member_profile.id=(select auth.uid())
          and member_profile.referred_by=leader_id
      )
      and exists (
        select 1 from public.ambassador_accounts aa
        where aa.user_id=leader_id and aa.enabled=true and aa.blocked=false
      )
    )
  )
);

drop policy if exists hwc_personal_message_insert on public.hwc_personal_messages;
create policy hwc_personal_message_insert
on public.hwc_personal_messages
for insert to authenticated
with check (
  sender_id=(select auth.uid())
  and exists (
    select 1 from public.profiles sender_profile
    where sender_profile.id=(select auth.uid())
      and sender_profile.kyc_status='approved'
  )
  and exists (
    select 1 from public.hwc_personal_conversations c
    where c.id=conversation_id
      and (
        (
          c.conversation_type='admin'
          and c.member_id=(select auth.uid())
          and public.admin_mgmt_has_permission('user_management')
        )
        or (
          c.conversation_type='leader'
          and exists (
            select 1 from public.ambassador_accounts aa
            where aa.user_id=c.leader_id and aa.enabled=true and aa.blocked=false
          )
          and exists (
            select 1 from public.profiles member_profile
            where member_profile.id=c.member_id
              and member_profile.referred_by=c.leader_id
          )
          and (
            c.member_id=(select auth.uid())
            or c.leader_id=(select auth.uid())
          )
        )
      )
  )
);
