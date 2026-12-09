drop policy if exists hwc_member_read_personal_chat_participant_avatar on storage.objects;
create policy hwc_member_read_personal_chat_participant_avatar on storage.objects
for select to authenticated
using (
  bucket_id='profile-photos'
  and exists (
    select 1 from public.hwc_personal_conversations c
    where (
      c.conversation_type='leader'
      and (
        (c.member_id=(select auth.uid()) and c.leader_id::text=(storage.foldername(name))[1])
        or (c.leader_id=(select auth.uid()) and c.member_id::text=(storage.foldername(name))[1])
      )
    )
    or (
      c.conversation_type='admin'
      and c.member_id::text=(storage.foldername(name))[1]
      and public.admin_mgmt_has_permission('user_management')
    )
  )
);