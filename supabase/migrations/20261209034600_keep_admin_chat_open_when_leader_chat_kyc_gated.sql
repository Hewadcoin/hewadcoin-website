drop policy if exists hwc_personal_conversation_insert on public.hwc_personal_conversations;
create policy hwc_personal_conversation_insert
on public.hwc_personal_conversations
for insert to authenticated
with check (
  member_id=(select auth.uid())
  and (
    (conversation_type='admin' and leader_id is null)
    or (
      conversation_type='leader'
      and leader_id is not null
      and exists (
        select 1 from public.profiles member_profile
        where member_profile.id=(select auth.uid())
          and member_profile.referred_by=leader_id
          and member_profile.kyc_status='approved'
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
            select 1 from public.profiles sender_profile
            where sender_profile.id=(select auth.uid())
              and sender_profile.kyc_status='approved'
          )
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
