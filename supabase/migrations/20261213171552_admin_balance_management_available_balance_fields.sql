-- Include reserved balances in member lookup so the deduction MAX control
-- cannot suggest funds that are reserved for an existing operation.

create or replace function public.hwc_balance_management_search(
  p_search_type text,
  p_search_value text,
  p_limit integer default 30
) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_type text := lower(btrim(coalesce(p_search_type,'')));
  v_value text := btrim(coalesce(p_search_value,''));
  v_result jsonb;
begin
  if auth.uid() is null or not public.admin_mgmt_has_permission('balance_management') then
    raise exception 'Balance Management permission required.' using errcode='42501';
  end if;
  if v_type not in ('email','referral','full_name','user_id') then raise exception 'Invalid search type.'; end if;
  if v_value = '' then raise exception 'Enter a search value.'; end if;

  select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc),'[]'::jsonb) into v_result
  from (
    select p.id as user_id,concat_ws(' ',p.first_name,p.last_name) as full_name,
      u.email,p.country,p.created_at,p.referral_code,
      coalesce(w.balance_afn,0) as balance_afn,
      coalesce(w.balance_usd,0) as balance_usd,
      coalesce(w.balance_hwc,0) as balance_hdc,
      coalesce(w.reserved_afn,0) as reserved_afn,
      coalesce(w.reserved_usd,0) as reserved_usd,
      coalesce(w.reserved_hwc,0) as reserved_hdc,
      (select count(*) from public.profiles child where child.referred_by=p.id) as referred_members,
      (select count(*) from public.profiles child where child.referred_by=p.id and child.account_status='active') as active_members,
      coalesce((select sum(sp.principal) from public.staking_positions sp where sp.user_id=p.id and sp.asset='HDC'
        and sp.deleted_at is null and sp.status in ('active','unlock_pending','blocked','unblock_pending','held')),0) as staked_hdc,
      (select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.deleted_at is null
        and sp.status in ('active','unlock_pending','blocked','unblock_pending','held')) as active_positions,
      (select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.deleted_at is null
        and sp.status in ('active','unlock_pending')) as open_active_positions
    from public.profiles p join auth.users u on u.id=p.id
    left join public.wallets w on w.user_id=p.id
    where (v_type='email' and u.email ilike '%'||v_value||'%')
      or (v_type='referral' and p.referral_code ilike '%'||v_value||'%')
      or (v_type='full_name' and concat_ws(' ',p.first_name,p.last_name) ilike '%'||v_value||'%')
      or (v_type='user_id' and p.id::text=v_value)
    order by p.created_at desc
    limit greatest(1,least(coalesce(p_limit,30),50))
  ) q;
  return v_result;
end;
$function$;
