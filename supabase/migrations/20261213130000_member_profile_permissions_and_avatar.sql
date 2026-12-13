insert into storage.buckets (id, name, public)
values ('profile-photos', 'profile-photos', false)
on conflict (id) do nothing;

drop policy if exists hwc_member_read_own_profile_photo on storage.objects;
create policy hwc_member_read_own_profile_photo on storage.objects
for select to authenticated
using (bucket_id='profile-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);

drop policy if exists hwc_member_upload_own_profile_photo on storage.objects;
create policy hwc_member_upload_own_profile_photo on storage.objects
for insert to authenticated
with check (bucket_id='profile-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);

drop policy if exists hwc_member_update_own_profile_photo on storage.objects;
create policy hwc_member_update_own_profile_photo on storage.objects
for update to authenticated
using (bucket_id='profile-photos' and (storage.foldername(name))[1]=(select auth.uid())::text)
with check (bucket_id='profile-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);

drop policy if exists hwc_member_delete_own_profile_photo on storage.objects;
create policy hwc_member_delete_own_profile_photo on storage.objects
for delete to authenticated
using (bucket_id='profile-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);

create or replace function private.hwc_member_inviting_admin_profile_core()
returns jsonb
language plpgsql
stable
security definer
set search_path=''
as $$
declare
  v_uid uuid := auth.uid();
  v_leader_id uuid;
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required.' using errcode='42501';
  end if;

  select p.referred_by into v_leader_id
  from public.profiles p
  where p.id = v_uid;

  if v_leader_id is null then
    return jsonb_build_object('has_leader', false, 'total_invited_members', 0);
  end if;

  select jsonb_build_object(
    'has_leader', true,
    'first_name', leader.first_name,
    'last_name', leader.last_name,
    'avatar_url', leader.avatar_url,
    'total_invited_members', (
      select count(*) from public.profiles child where child.referred_by = leader.id
    )
  )
  into v_result
  from public.profiles leader
  where leader.id = v_leader_id;

  return coalesce(v_result, jsonb_build_object('has_leader', false, 'total_invited_members', 0));
end;
$$;

revoke all on function private.hwc_member_inviting_admin_profile_core() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.hwc_member_inviting_admin_profile_core() to authenticated;

create or replace function public.hwc_member_inviting_admin_profile()
returns jsonb
language sql
stable
security invoker
set search_path=''
as $$
  select private.hwc_member_inviting_admin_profile_core();
$$;

revoke all on function public.hwc_member_inviting_admin_profile() from public, anon;
grant execute on function public.hwc_member_inviting_admin_profile() to authenticated;
