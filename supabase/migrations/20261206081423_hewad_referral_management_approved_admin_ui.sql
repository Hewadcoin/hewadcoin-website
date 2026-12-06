-- Approved Referral Management admin experience: expanded leader search and two-tab leader details.
-- This migration changes only admin read functions; referral calculations and payout rules are untouched.

CREATE OR REPLACE FUNCTION public.hwc_admin_referral_leaders(p_search_type text DEFAULT 'email'::text, p_search text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_result jsonb; v_type text:=lower(coalesce(p_search_type,'email')); v_term text:=nullif(trim(coalesce(p_search,'')),'');
begin
  if not public.admin_mgmt_has_permission('referral_management') then
    raise exception 'Referral management permission required.';
  end if;
  if v_type not in ('name','email','card','referral','referral_code') then
    raise exception 'Invalid referral leader search type.';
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
  ), pending as (
    select leader_id,sum(commission_amount-paid_amount) pending_commission
      from public.referral_commission_schedules where status='active' group by leader_id
  )
  select coalesce(jsonb_agg(to_jsonb(x) order by x.active_referrals desc,x.total_commission desc,x.created_at desc),'[]'::jsonb)
    into v_result
    from (
      select p.id as user_id,trim(coalesce(p.first_name,'')||' '||coalesce(p.last_name,'')) as full_name,
        u.email,p.referral_code,p.card_number,c.total_referrals,c.active_referrals,
        coalesce(pa.total_commission,0) total_commission,coalesce(pe.pending_commission,0) pending_commission,
        coalesce(lc.earnings_blocked,false) earnings_blocked,p.created_at
      from counts c join public.profiles p on p.id=c.leader_id
      join auth.users u on u.id=p.id
      left join paid pa on pa.leader_id=p.id
      left join pending pe on pe.leader_id=p.id
      left join public.referral_leader_controls lc on lc.user_id=p.id
      where v_term is null
        or (v_type='name' and concat_ws(' ',p.first_name,p.last_name) ilike '%'||v_term||'%')
        or (v_type='email' and coalesce(u.email,'') ilike '%'||v_term||'%')
        or (v_type='card' and coalesce(p.card_number,'') ilike '%'||v_term||'%')
        or (v_type in ('referral','referral_code') and coalesce(p.referral_code,'') ilike '%'||v_term||'%')
      order by c.active_referrals desc,coalesce(pa.total_commission,0) desc,p.created_at desc
      limit 100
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
  if not public.admin_mgmt_has_permission('referral_management') then
    raise exception 'Referral management permission required.';
  end if;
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
    'user_id',p.id,
    'full_name',trim(coalesce(p.first_name,'')||' '||coalesce(p.last_name,'')),
    'email',u.email,'mobile_number',p.mobile_number,'country',coalesce(p.country,p.kyc_country),
    'province',p.province,'card_number',p.card_number,'referral_code',p.referral_code,
    'kyc_status',p.kyc_status,'national_id_number',ka.national_id_number,
    'account_status',p.account_status,'created_at',p.created_at,'card_created_at',p.card_created_at,
    'balance_hwc',coalesce(w.balance_hwc,0),'balance_usd',coalesce(w.balance_usd,0),'balance_afn',coalesce(w.balance_afn,0),
    'earnings_blocked',coalesce(lc.earnings_blocked,false),
    'total_referrals',(select count(*) from tree),
    'direct_referrals',(select count(*) from public.profiles m where m.referred_by=p.id),
    'active_referrals',(select count(*) from tree m where m.account_status='active' and exists(
      select 1 from public.staking_positions sp where sp.user_id=m.id and sp.asset='HDC' and sp.status='active'
       and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted)),
    'inactive_referrals',(select count(*) from tree m where m.account_status<>'active' or not exists(
      select 1 from public.staking_positions sp where sp.user_id=m.id and sp.asset='HDC' and sp.status='active'
       and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted)),
    'level_counts',(select coalesce(jsonb_object_agg(z.level_no,z.member_count),'{}'::jsonb)
      from (select level_no,count(*)::integer member_count from tree group by level_no) z),
    'team_staked_hdc',(select coalesce(sum(sp.principal),0) from public.staking_positions sp
      where sp.user_id in (select id from tree) and sp.asset='HDC' and sp.status='active'
       and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted),
    'team_total_profit',(select coalesce(sum(r.amount),0) from public.staking_daily_results r
      where r.user_id in (select id from tree) and r.result_type='profit'),
    'team_total_loss',(select coalesce(sum(r.amount),0) from public.staking_daily_results r
      where r.user_id in (select id from tree) and r.result_type='loss'),
    'total_commission',(select coalesce(sum(cp.amount),0) from public.referral_commission_payments cp where cp.leader_id=p.id),
    'pending_commission',(select coalesce(sum(s.commission_amount-s.paid_amount),0)
      from public.referral_commission_schedules s where s.leader_id=p.id and s.status='active'),
    'commission_by_level',(select coalesce(jsonb_agg(jsonb_build_object(
       'level',l.level_no,'percent',l.commission_percent,'enabled',l.enabled,
       'paid',coalesce(pa.paid,0),'pending',coalesce(pe.pending,0)
      ) order by l.level_no),'[]'::jsonb)
      from public.referral_levels l
      left join (select level_no,sum(amount) paid from public.referral_commission_payments
        where leader_id=p.id group by level_no) pa on pa.level_no=l.level_no
      left join (select level_no,sum(commission_amount-paid_amount) pending from public.referral_commission_schedules
        where leader_id=p.id and status='active' group by level_no) pe on pe.level_no=l.level_no),
    'members',(select coalesce(jsonb_agg(jsonb_build_object(
       'user_id',m.id,'name',trim(coalesce(mp.first_name,'')||' '||coalesce(mp.last_name,'')),
       'email',mu.email,'referral_code',mp.referral_code,'level',m.level_no,'account_status',mp.account_status,
       'active_positions',(select count(*) from public.staking_positions sp where sp.user_id=m.id and sp.asset='HDC'
          and sp.status='active' and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted),
       'staked_hdc',(select coalesce(sum(sp.principal),0) from public.staking_positions sp where sp.user_id=m.id
          and sp.asset='HDC' and sp.status='active' and sp.deleted_at is null and not sp.admin_blocked and not sp.admin_restricted),
       'total_profit',(select coalesce(sum(r.amount),0) from public.staking_daily_results r where r.user_id=m.id and r.result_type='profit'),
       'total_loss',(select coalesce(sum(r.amount),0) from public.staking_daily_results r where r.user_id=m.id and r.result_type='loss'),
       'paid_commission',(select coalesce(sum(cp.amount),0) from public.referral_commission_payments cp
          where cp.leader_id=p.id and cp.staker_id=m.id),
       'pending_commission',(select coalesce(sum(s.commission_amount-s.paid_amount),0) from public.referral_commission_schedules s
          where s.leader_id=p.id and s.staker_id=m.id and s.status='active')
      ) order by m.level_no,m.created_at desc),'[]'::jsonb)
      from tree m join public.profiles mp on mp.id=m.id join auth.users mu on mu.id=m.id),
    'direct_members',(select coalesce(jsonb_agg(jsonb_build_object('user_id',m.id,
       'name',trim(coalesce(m.first_name,'')||' '||coalesce(m.last_name,'')),
       'referral_code',m.referral_code,'level',1,'account_status',m.account_status)
       order by m.created_at desc),'[]'::jsonb) from public.profiles m where m.referred_by=p.id)
  ) into v_result
  from public.profiles p
  join auth.users u on u.id=p.id
  left join public.wallets w on w.user_id=p.id
  left join public.referral_leader_controls lc on lc.user_id=p.id
  left join lateral (select k.national_id_number from public.kyc_applications k
    where k.user_id=p.id order by k.updated_at desc,k.created_at desc limit 1) ka on true
  where p.id=p_user_id;
  return v_result;
end;
$function$;

revoke all on function public.hwc_admin_referral_leaders(text,text) from public,anon;
revoke all on function public.hwc_admin_referral_leader_detail(uuid) from public,anon;
grant execute on function public.hwc_admin_referral_leaders(text,text) to authenticated;
grant execute on function public.hwc_admin_referral_leader_detail(uuid) to authenticated;
