-- Avoid deprecated auth.role(); the function is callable only by service_role.
create or replace function public.hwc_account_deletion_create_request(p_user_id uuid)
returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare u auth.users%rowtype; p public.profiles%rowtype; existing private.account_deletion_requests%rowtype; created private.account_deletion_requests%rowtype;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'Service authorization required.' using errcode='42501'; end if;
  if p_user_id is null then raise exception 'User ID is required.'; end if;
  select * into u from auth.users where id=p_user_id;
  if not found then raise exception 'Account not found.'; end if;
  if u.email_confirmed_at is null or nullif(btrim(u.email),'') is null then raise exception 'A verified email address is required.'; end if;
  if exists(select 1 from public.admin_accounts aa where aa.user_id=p_user_id) or exists(select 1 from public.user_roles ur where ur.user_id=p_user_id and ur.role='admin') then raise exception 'Administrator accounts cannot request self-deletion.'; end if;
  select * into existing from private.account_deletion_requests where user_id=p_user_id and status in ('requested','deleting') order by requested_at desc limit 1;
  if found then return jsonb_build_object('id',existing.id,'request_reference',existing.request_reference,'status',existing.status,'requested_at',existing.requested_at,'execute_after',existing.execute_after); end if;
  select * into p from public.profiles where id=p_user_id;
  insert into private.account_deletion_requests(user_id,email,full_name,card_number,referral_code)
  values(p_user_id,lower(u.email),nullif(btrim(concat_ws(' ',p.first_name,p.last_name)),''),p.card_number,p.referral_code)
  returning * into created;
  return jsonb_build_object('id',created.id,'request_reference',created.request_reference,'status',created.status,'requested_at',created.requested_at,'execute_after',created.execute_after);
end;
$function$;
