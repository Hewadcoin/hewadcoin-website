create or replace function public.admin_bot_notification_targets(p_permission text,p_owner_only boolean default false)
returns table(user_id uuid,telegram_user_id bigint) language sql stable security definer set search_path=''
as $$
 select l.user_id,l.telegram_user_id from public.hewad_bot_telegram_links l
 where l.bot_key='control' and l.status='active' and
 ((p_owner_only and l.user_id='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid) or
  (not p_owner_only and exists(select 1 from public.hewad_bot_permissions bp where bp.bot_key='control' and bp.user_id=l.user_id and bp.permission_key=p_permission)));
$$;
