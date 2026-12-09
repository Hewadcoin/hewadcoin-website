create or replace function private.hwc_personal_chat_participant_profiles_core(p_user_ids uuid[])
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare
  v_uid uuid:=auth.uid();
  v_result jsonb;
begin
  if v_uid is null then raise exception 'Authentication required.' using errcode='42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'first_name',p.first_name,'last_name',p.last_name,'avatar_url',p.avatar_url
  )),'[]'::jsonb)
  into v_result
  from public.profiles p
  where p.id=any(coalesce(p_user_ids,'{}'::uuid[]))
    and (
      p.id=v_uid
      or exists (
        select 1 from public.hwc_personal_conversations c
        where (
          (c.conversation_type='leader' and (
            (c.member_id=v_uid and c.leader_id=p.id)
            or (c.leader_id=v_uid and c.member_id=p.id)
          ))
          or (c.conversation_type='admin' and c.member_id=p.id
              and public.admin_mgmt_has_permission('user_management'))
        )
      )
    );
  return v_result;
end;
$$;
revoke all on function private.hwc_personal_chat_participant_profiles_core(uuid[]) from public, anon;
grant execute on function private.hwc_personal_chat_participant_profiles_core(uuid[]) to authenticated;
create or replace function public.hwc_personal_chat_participant_profiles(p_user_ids uuid[])
returns jsonb language sql stable security invoker set search_path=''
as $$ select private.hwc_personal_chat_participant_profiles_core(p_user_ids); $$;
revoke all on function public.hwc_personal_chat_participant_profiles(uuid[]) from public, anon;
grant execute on function public.hwc_personal_chat_participant_profiles(uuid[]) to authenticated;

create policy hwc_member_read_personal_chat_participant_avatar on storage.objects
for select to authenticated using (
  bucket_id='profile-photos'
  and exists (
    select 1 from public.profiles p
    where p.id::text=(storage.foldername(name))[1]
      and (
        exists (
          select 1 from public.hwc_personal_conversations c
          where c.conversation_type='leader'
            and (
              (c.member_id=(select auth.uid()) and c.leader_id=p.id)
              or (c.leader_id=(select auth.uid()) and c.member_id=p.id)
            )
        )
        or exists (
          select 1 from public.hwc_personal_conversations c
          where c.conversation_type='admin' and c.member_id=p.id
            and public.admin_mgmt_has_permission('user_management')
        )
      )
  )
);