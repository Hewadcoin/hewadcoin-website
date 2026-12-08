-- Allow every active web administrator, including admins with no delegated feature permissions,
-- to access the read-only activity feed. This grants no other Admin Management capabilities.
create or replace function public.admin_activity_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) is not null
    and (
      public.is_hewad_owner()
      or exists (
        select 1
        from public.admin_accounts aa
        where aa.user_id = (select auth.uid())
          and aa.status = 'active'
      )
    );
$function$;

revoke all on function public.admin_activity_is_admin() from public, anon;
grant execute on function public.admin_activity_is_admin() to authenticated;
