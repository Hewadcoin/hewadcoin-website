CREATE OR REPLACE FUNCTION public.hwc_admin_referral_blocked_leaders()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_result jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then
    raise exception 'Referral management permission required.';
  end if;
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
        true as earnings_blocked,p.created_at
      from counts c join public.profiles p on p.id=c.leader_id
      join auth.users u on u.id=p.id
      join public.referral_leader_controls lc on lc.user_id=p.id and lc.earnings_blocked
      left join paid pa on pa.leader_id=p.id
      order by c.active_referrals desc,coalesce(pa.total_commission,0) desc,p.created_at desc
      limit 500
    ) x;
  return v_result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_leader_detail(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_result jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then raise exception 'Referral management permission required.'; end if;
  with recursive tree as (
    select p.id,p.first_name,p.last_name,p.referral_code,p.account_status,p.created_at,
      1::integer as level_no,array[p.id]::uuid[] as path
    from public.profiles p where p.referred_by=p_user_id
    union all
    select c.id,c.first_name,c.last_name,c.referral_code,c.account_status,c.created_at,
      t.level_no+1,t.path||c.id
    from tree t join public.profiles c on c.referred_by=t.id
    where t.level_no<coalesce((select max(level_no) from public.referral_levels),5)
      and not(c.id=any(t.path))
  )
  select jsonb_build_object(
    'user_id',p.id,'full_name',trim(coalesce(p.first_name,'')||' '||coalesce(p.last_name,'')),
    'email',u.email,'referral_code',p.referral_code,'account_status',p.account_status,
    'created_at',p.created_at,'earnings_blocked',coalesce(lc.earnings_blocked,false),
    'total_referrals',(select count(*) from tree),
    'active_positions',(select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.asset='HDC'
       and sp.status='active' and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted),
    'total_commission',(select coalesce(sum(cp.amount),0) from public.referral_commission_payments cp where cp.leader_id=p.id),
    'pending_commission',(select coalesce(sum(s.commission_amount-s.paid_amount),0) from public.referral_commission_schedules s where s.leader_id=p.id and s.status='active'),
    'members',(select coalesce(jsonb_agg(jsonb_build_object('user_id',m.id,'name',trim(coalesce(m.first_name,'')||' '||coalesce(m.last_name,'')),
       'referral_code',m.referral_code,'level',m.level_no,'account_status',m.account_status,
       'active_positions',(select count(*) from public.staking_positions sp where sp.user_id=m.id and sp.asset='HDC' and sp.status='active'
          and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted)
    ) order by m.level_no,m.created_at desc),'[]'::jsonb) from tree m)
  ) into v_result
  from public.profiles p join auth.users u on u.id=p.id
  left join public.referral_leader_controls lc on lc.user_id=p.id
  where p.id=p_user_id;
  return v_result;
end;
$function$;

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_members(p_leader_id uuid DEFAULT NULL::uuid, p_search text DEFAULT NULL::text, p_level smallint DEFAULT NULL::smallint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_result jsonb;
begin
  if not public.admin_mgmt_has_permission('referral_management') then raise exception 'Referral management permission required.'; end if;
  with recursive tree as (
    select p.id as member_id,p.referred_by as leader_id,1::integer level_no,array[p.id]::uuid[] path
      from public.profiles p
     where p.referred_by is not null and (p_leader_id is null or p.referred_by=p_leader_id)
    union all
    select t.member_id,parent.referred_by,t.level_no+1,t.path||parent.id
      from tree t join public.profiles parent on parent.id=t.leader_id
     where t.level_no<coalesce((select max(level_no) from public.referral_levels),5)
       and parent.referred_by is not null and not(parent.id=any(t.path))
       and (p_leader_id is null or parent.id<>p_leader_id)
  )
  select coalesce(jsonb_agg(to_jsonb(x) order by x.level_no,x.created_at desc),'[]'::jsonb)
    into v_result
    from (
      select t.member_id as user_id,t.leader_id,t.level_no,p.first_name,p.last_name,p.referral_code,u.email,
        trim(coalesce(lp.first_name,'')||' '||coalesce(lp.last_name,'')) as leader_name,lu.email as leader_email,
        p.account_status,p.created_at,
        (select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.asset='HDC'
          and sp.status='active' and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted) active_positions,
        coalesce((select sum(s.principal) from public.staking_positions s where s.user_id=p.id and s.asset='HDC'
          and s.status='active' and s.deleted_at is null and not s.admin_blocked and not s.admin_restricted),0) active_staked_hdc,
        coalesce((select sum(cp.amount) from public.referral_commission_payments cp
          where cp.leader_id=t.leader_id and cp.staker_id=p.id),0) paid_commission
      from tree t join public.profiles p on p.id=t.member_id join auth.users u on u.id=p.id
      left join public.profiles lp on lp.id=t.leader_id left join auth.users lu on lu.id=t.leader_id
      where (p_level is null or t.level_no=p_level)
        and (nullif(trim(coalesce(p_search,'')),'') is null or lower(coalesce(u.email,'')) like '%'||lower(trim(p_search))||'%'
          or lower(p.referral_code) like '%'||lower(trim(p_search))||'%'
          or lower(coalesce(p.first_name,'')||' '||coalesce(p.last_name,'')) like '%'||lower(trim(p_search))||'%')
      order by t.level_no,p.created_at desc limit 500
    ) x;
  return v_result;
end;
$function$;