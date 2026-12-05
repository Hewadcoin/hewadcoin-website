-- Include the exact HDC wallet transaction identifiers in the approved-position list.
create or replace function private.hwc_admin_position_management_list(
 p_bucket text,p_search_type text default 'all',p_search_value text default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 a uuid := (select auth.uid());
 bucket text := lower(btrim(coalesce(p_bucket,'')));
 typ text := lower(btrim(coalesce(p_search_type,'all')));
 term text := nullif(btrim(coalesce(p_search_value,'')),'');
 result jsonb;
begin
 if a is null or not public.admin_mgmt_has_permission('position_management') then
  raise exception 'Administrator access required.' using errcode='42501';
 end if;
 if bucket not in ('requests','blocked','deleted','approved') then raise exception 'Invalid Position Management section.'; end if;
 if typ not in ('all','name','tazkira','email','referral','card') then raise exception 'Invalid search type.'; end if;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.started_at desc),'[]'::jsonb) into result
 from (
  select sp.id position_id,sp.user_id,sp.status,sp.plan_name,sp.principal,sp.original_principal,
   sp.started_at,sp.matures_at,sp.unlock_requested_at,sp.unblock_requested_at,sp.blocked_at,
   sp.held_at,sp.deleted_at,sp.paid_at,sp.reset_at,sp.reviewed_at,sp.review_action,
   sp.unlock_transaction_id,sp.review_note,sp.blocked_from_status,
   greatest(0,ceil(extract(epoch from (sp.matures_at-clock_timestamp()))/86400))::integer remaining_days,
   concat_ws(' ',p.first_name,p.last_name) full_name,u.email,p.username,p.mobile_number,p.country,
   p.province,p.account_status,p.kyc_status,p.card_number,p.referral_code,k.national_id_number,
   coalesce((select sum(r.amount) from public.staking_daily_results r where r.position_id=sp.id and r.result_type='profit'),0) total_profit,
   coalesce((select sum(r.amount) from public.staking_daily_results r where r.position_id=sp.id and r.result_type='loss'),0) total_loss,
   wt.amount returned_amount,wt.created_at returned_at,wt.id returned_transaction_id,wt.reference returned_reference,wt.description returned_description
  from public.staking_positions sp
  join public.profiles p on p.id=sp.user_id
  left join auth.users u on u.id=sp.user_id
  left join lateral (select ka.national_id_number from public.kyc_applications ka where ka.user_id=sp.user_id order by ka.updated_at desc,ka.created_at desc limit 1) k on true
  left join public.wallet_transactions wt on wt.id=sp.unlock_transaction_id
  where ((bucket='requests' and sp.status='unlock_pending')
    or (bucket='blocked' and sp.status in ('blocked','unblock_pending'))
    or (bucket='deleted' and sp.status='deleted')
    or (bucket='approved' and sp.status='reset' and sp.unlock_transaction_id is not null))
   and (term is null
    or (typ in ('all','name') and concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%')
    or (typ in ('all','tazkira') and coalesce(k.national_id_number,'') ilike '%'||term||'%')
    or (typ in ('all','email') and coalesce(u.email,'') ilike '%'||term||'%')
    or (typ in ('all','referral') and coalesce(p.referral_code,'') ilike '%'||term||'%')
    or (typ in ('all','card') and coalesce(p.card_number,'') ilike '%'||term||'%'))
 ) q;
 return result;
end; $$;
