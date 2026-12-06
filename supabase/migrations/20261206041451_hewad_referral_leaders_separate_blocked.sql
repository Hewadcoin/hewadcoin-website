CREATE OR REPLACE FUNCTION public.hwc_admin_referral_leaders(p_search_type text DEFAULT 'email'::text, p_search text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_result jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then raise exception 'Referral management permission required.'; end if;
  with recursive tree as (
    select p.id as member_id,p.referred_by as leader_id,1::integer as level_no,array[p.id]::uuid[] as path
      from public.profiles p where p.referred_by is not null
    union all
    select t.member_id,parent.referred_by,t.level_no+1,t.path||parent.id
      from tree t join public.profiles parent on parent.id=t.leader_id
     where t.level_no<coalesce((select max(level_no) from public.referral_levels),5)
       and parent.referred_by is not null and not(parent.id=any(t.path))
  ), counts as (
    select t.leader_id,count(distinct t.member_id)::integer total_referrals,
      count(distinct t.member_id) filter(where m.account_status='active' and exists(
        select 1 from public.staking_positions sp where sp.user_id=m.id and sp.asset='HDC'
          and sp.status='active' and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted
      ))::integer active_referrals
    from tree t join public.profiles m on m.id=t.member_id group by t.leader_id
  ), paid as (
    select leader_id,sum(amount) total_commission from public.referral_commission_payments group by leader_id
  )
  select coalesce(jsonb_agg(to_jsonb(x) order by x.active_referrals desc,x.total_commission desc,x.created_at desc),'[]'::jsonb)
    into v_result
    from (
      select p.id as user_id,trim(coalesce(p.first_name,'')||' '||coalesce(p.last_name,'')) as full_name,
        u.email,p.referral_code,c.total_referrals,c.active_referrals,coalesce(pa.total_commission,0) total_commission,
        coalesce(lc.earnings_blocked,false) earnings_blocked,p.created_at
      from counts c join public.profiles p on p.id=c.leader_id
      join auth.users u on u.id=p.id
      left join paid pa on pa.leader_id=p.id
      left join public.referral_leader_controls lc on lc.user_id=p.id
      where coalesce(lc.earnings_blocked,false)=false
        and (nullif(trim(coalesce(p_search,'')),'') is null
        or (lower(coalesce(p_search_type,'email'))='email' and lower(coalesce(u.email,'')) like '%'||lower(trim(p_search))||'%')
        or (lower(coalesce(p_search_type,'email')) in ('referral','referral_code') and lower(p.referral_code) like '%'||lower(trim(p_search))||'%'))
      order by c.active_referrals desc,coalesce(pa.total_commission,0) desc,p.created_at desc
      limit 50
    ) x;
  return v_result;
end;
$function$
;
