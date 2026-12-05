-- HEWAD COIN User Management final four-section implementation.
-- Additive/replace-only RPC updates; preserve existing accounts, wallet and staking records.
CREATE OR REPLACE FUNCTION public.hwc_um_search_users(p_search_type text DEFAULT 'all'::text, p_search_value text DEFAULT ''::text, p_limit integer DEFAULT 25, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare typ text:=lower(coalesce(p_search_type,'all')); term text:=nullif(btrim(coalesce(p_search_value,'')),''); result jsonb;
begin
 if not public.hwc_um_authorized() then raise exception 'User Management permission required.' using errcode='42501'; end if;
 if typ not in ('all','name','fullname','card','email','tazkira','blocked','user_id','admin') then raise exception 'Invalid search type.'; end if;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc),'[]'::jsonb) into result from (
  select p.id user_id,p.first_name,p.last_name,concat_ws(' ',p.first_name,p.last_name) full_name,u.email,p.country,p.mobile_number,p.card_number,k.national_id_number,p.kyc_status,p.account_status,p.created_at,
   coalesce(w.balance_usd,0) balance_usd,coalesce(w.balance_afn,0) balance_afn,coalesce(w.balance_hwc,0) balance_hdc,u.banned_until,
   (select al.created_at from public.admin_audit_logs al where al.target_user_id=p.id and al.action='user_blocked' order by al.created_at desc limit 1) block_date,
   (select al.details->>'reason' from public.admin_audit_logs al where al.target_user_id=p.id and al.action='user_blocked' order by al.created_at desc limit 1) block_reason,
   exists(select 1 from public.user_roles ur where ur.user_id=p.id and ur.role='admin') is_admin
  from public.profiles p join auth.users u on u.id=p.id left join public.wallets w on w.user_id=p.id
  left join lateral (select ka.national_id_number from public.kyc_applications ka where ka.user_id=p.id order by ka.updated_at desc,ka.created_at desc limit 1) k on true
  where
   (typ='blocked' and (p.account_status='suspended' or u.banned_until>now()) and
    (term is null or concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%' or coalesce(u.email,'') ilike '%'||term||'%' or coalesce(p.card_number,'') ilike '%'||term||'%' or coalesce(k.national_id_number,'') ilike '%'||term||'%' or p.id::text ilike '%'||term||'%'))
   or (typ='admin' and exists(select 1 from public.user_roles ur where ur.user_id=p.id and ur.role='admin') and
    (term is null or concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%' or coalesce(u.email,'') ilike '%'||term||'%' or p.id::text ilike '%'||term||'%'))
   or (typ='user_id' and term is not null and p.id::text ilike '%'||term||'%')
   or (typ in ('name','fullname') and term is not null and concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%')
   or (typ='card' and term is not null and coalesce(p.card_number,'') ilike '%'||term||'%')
   or (typ='email' and term is not null and coalesce(u.email,'') ilike '%'||term||'%')
   or (typ='tazkira' and term is not null and coalesce(k.national_id_number,'') ilike '%'||term||'%')
   or (typ='all' and term is not null and (concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%' or coalesce(u.email,'') ilike '%'||term||'%' or coalesce(p.card_number,'') ilike '%'||term||'%' or coalesce(k.national_id_number,'') ilike '%'||term||'%' or p.id::text ilike '%'||term||'%'))
  order by p.created_at desc limit greatest(1,least(coalesce(p_limit,25),100)) offset greatest(coalesce(p_offset,0),0)
 ) q;
 return result;
end; $function$


CREATE OR REPLACE FUNCTION public.hwc_um_user_profile(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare result jsonb;
begin
 if not public.hwc_um_authorized() then raise exception 'User Management permission required.' using errcode='42501'; end if;
 select jsonb_build_object(
  'profile',jsonb_build_object('id',p.id,'first_name',p.first_name,'last_name',p.last_name,'full_name',concat_ws(' ',p.first_name,p.last_name),'email',u.email,'country',p.country,'mobile_number',p.mobile_number,'card_number',p.card_number,'national_id_number',k.national_id_number,'registration_date',p.created_at,'kyc_status',p.kyc_status,'account_status',p.account_status,'email_verified',p.email_verified,'username',p.username,'province',p.province),
  'wallet',jsonb_build_object('usd',coalesce(w.balance_usd,0),'afn',coalesce(w.balance_afn,0),'hdc',coalesce(w.balance_hwc,0),'staked_hdc',coalesce(w.staked_hwc,0),'reserved_hdc',coalesce(w.reserved_hwc,0),
   'total_deposited_hdc',coalesce((select sum(dr.amount) from public.deposit_requests dr where dr.user_id=p.id and dr.asset='HDC' and dr.status='completed'),0),
   'total_deposited_usd',coalesce((select sum(dr.amount) from public.deposit_requests dr where dr.user_id=p.id and dr.asset in ('USD','USDT') and dr.status='completed'),0),
   'total_deposited_afn',coalesce((select sum(dr.amount) from public.deposit_requests dr where dr.user_id=p.id and dr.asset='AFN' and dr.status='completed'),0),
   'withdrawn_hdc',coalesce((select sum(wr.amount) from public.withdrawal_requests wr where wr.user_id=p.id and wr.asset='HDC' and wr.status='completed'),0),
   'withdrawn_usd',coalesce((select sum(wr.amount) from public.withdrawal_requests wr where wr.user_id=p.id and wr.asset in ('USD','USDT') and wr.status='completed'),0),
   'withdrawn_afn',coalesce((select sum(wr.amount) from public.withdrawal_requests wr where wr.user_id=p.id and wr.asset='AFN' and wr.status='completed'),0)),
  'staking',jsonb_build_object('total_staked',coalesce((select sum(coalesce(sp.original_principal,sp.principal)) from public.staking_positions sp where sp.user_id=p.id),0),
   'total_positions',(select count(*) from public.staking_positions sp where sp.user_id=p.id),
   'active_positions',(select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.status in ('active','unlock_pending','held')),
   'matured_positions',(select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.status in ('completed','unlock_pending')),
   'locked_positions',(select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.status in ('active','blocked','held')),
   'unlocked_positions',(select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.status in ('completed','reset')),
   'total_profit',coalesce((select sum(r.amount) from public.staking_daily_results r where r.user_id=p.id and lower(r.result_type)='profit'),0),
   'total_loss',coalesce((select sum(r.amount) from public.staking_daily_results r where r.user_id=p.id and lower(r.result_type)='loss'),0)),
  'transactions',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'asset',x.asset,'amount',x.amount,'type',x.transaction_type,'status',x.status,'description',x.description,'created_at',x.created_at) order by x.created_at desc) from (select * from public.wallet_transactions where user_id=p.id order by created_at desc limit 50) x),'[]'::jsonb),
  'deposits',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'asset',d.asset,'amount',d.amount,'method',d.payment_method,'status',d.status,'created_at',d.created_at) order by d.created_at desc) from (select * from public.deposit_requests where user_id=p.id order by created_at desc limit 30) d),'[]'::jsonb),
  'withdrawals',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'asset',d.asset,'amount',d.amount,'method',d.withdrawal_method,'status',d.status,'created_at',d.created_at) order by d.created_at desc) from (select * from public.withdrawal_requests where user_id=p.id order by created_at desc limit 30) d),'[]'::jsonb),
  'admin_actions',coalesce((select jsonb_agg(jsonb_build_object('action',a.action,'details',a.details,'created_at',a.created_at,'admin_id',a.actor_user_id) order by a.created_at desc) from (select * from public.admin_audit_logs where target_user_id=p.id order by created_at desc limit 50) a),'[]'::jsonb)
 ) into result from public.profiles p join auth.users u on u.id=p.id left join public.wallets w on w.user_id=p.id
 left join lateral (select ka.national_id_number from public.kyc_applications ka where ka.user_id=p.id order by ka.updated_at desc,ka.created_at desc limit 1) k on true
 where p.id=p_user_id;
 if result is null then raise exception 'User not found.'; end if; return result;
end; $function$


CREATE OR REPLACE FUNCTION public.hwc_um_stats()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare result jsonb; local_now timestamp without time zone := now() at time zone 'Asia/Kabul';
begin
 if not public.hwc_um_authorized() then raise exception 'User Management permission required.' using errcode='42501'; end if;
 select jsonb_build_object(
  'all_users',(select count(*) from public.profiles),
  'active_users',(select count(*) from public.profiles p join auth.users u on u.id=p.id where p.account_status='active' and (u.banned_until is null or u.banned_until<=now())),
  'blocked_users',(select count(*) from public.profiles p join auth.users u on u.id=p.id where p.account_status='suspended' or u.banned_until>now()),
  'inactive_users',(select count(*) from public.profiles where account_status='pending'),
  'kyc_verified',(select count(*) from public.profiles where lower(coalesce(kyc_status,''))='approved'),
  'kyc_pending',(select count(*) from public.profiles where lower(coalesce(kyc_status,''))='pending'),
  'kyc_rejected',(select count(*) from public.profiles where lower(coalesce(kyc_status,''))='rejected'),
  'kyc_not_verified',(select count(*) from public.profiles where lower(coalesce(kyc_status,''))='not_verified'),
  'period_totals',jsonb_build_object(
   'today',(select count(*) from public.profiles where (created_at at time zone 'Asia/Kabul')::date=local_now::date),
   'week',(select count(*) from public.profiles where date_trunc('week',created_at at time zone 'Asia/Kabul')=date_trunc('week',local_now)),
   'month',(select count(*) from public.profiles where date_trunc('month',created_at at time zone 'Asia/Kabul')=date_trunc('month',local_now)),
   'year',(select count(*) from public.profiles where date_trunc('year',created_at at time zone 'Asia/Kabul')=date_trunc('year',local_now))),
  'registrations',jsonb_build_object(
   'daily',(select coalesce(jsonb_agg(jsonb_build_object('period',to_char(s.bucket,'DD Mon'),'count',s.cnt) order by s.bucket),'[]'::jsonb) from
    (select gs.d::date bucket,(select count(*) from public.profiles p where (p.created_at at time zone 'Asia/Kabul')::date=gs.d::date) cnt
     from generate_series((local_now::date-29)::timestamp,local_now::date::timestamp,interval '1 day') gs(d)) s),
   'weekly',(select coalesce(jsonb_agg(jsonb_build_object('period',to_char(s.bucket,'DD Mon'),'count',s.cnt) order by s.bucket),'[]'::jsonb) from
    (select gs.w::date bucket,(select count(*) from public.profiles p where date_trunc('week',p.created_at at time zone 'Asia/Kabul')=gs.w) cnt
     from generate_series(date_trunc('week',local_now)-interval '11 weeks',date_trunc('week',local_now),interval '1 week') gs(w)) s),
   'monthly',(select coalesce(jsonb_agg(jsonb_build_object('period',to_char(s.bucket,'Mon YYYY'),'count',s.cnt) order by s.bucket),'[]'::jsonb) from
    (select gs.m::date bucket,(select count(*) from public.profiles p where date_trunc('month',p.created_at at time zone 'Asia/Kabul')=gs.m) cnt
     from generate_series(date_trunc('month',local_now)-interval '11 months',date_trunc('month',local_now),interval '1 month') gs(m)) s),
   'yearly',(select coalesce(jsonb_agg(jsonb_build_object('period',to_char(s.bucket,'YYYY'),'count',s.cnt) order by s.bucket),'[]'::jsonb) from
    (select gs.y::date bucket,(select count(*) from public.profiles p where date_trunc('year',p.created_at at time zone 'Asia/Kabul')=gs.y) cnt
     from generate_series(date_trunc('year',local_now)-interval '4 years',date_trunc('year',local_now),interval '1 year') gs(y)) s)
  )
 ) into result;
 return result;
end; $function$


CREATE OR REPLACE FUNCTION public.hwc_um_list_user_positions(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare result jsonb;
begin
 if not public.hwc_um_authorized() then raise exception 'User Management permission required.' using errcode='42501'; end if;
 if not exists(select 1 from public.profiles where id=p_user_id) then raise exception 'User not found.'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',sp.id,'user_id',sp.user_id,'plan_name',sp.plan_name,'asset',sp.asset,'principal',sp.principal,'original_principal',sp.original_principal,'duration_days',sp.duration_days,'status',sp.status,'started_at',sp.started_at,'matures_at',sp.matures_at,'blocked_from_status',sp.blocked_from_status,'unlock_requested_at',sp.unlock_requested_at,'admin_blocked',sp.admin_blocked,'admin_restricted',sp.admin_restricted,'admin_block_reason',sp.admin_block_reason,'remaining_days',greatest(0,ceil(extract(epoch from (sp.matures_at-now()))/86400))::integer,
  'total_profit',coalesce((select sum(r.amount) from public.staking_daily_results r where r.position_id=sp.id and lower(r.result_type)='profit'),0),
  'total_loss',coalesce((select sum(r.amount) from public.staking_daily_results r where r.position_id=sp.id and lower(r.result_type)='loss'),0)) order by sp.started_at desc),'[]'::jsonb)
 into result from public.staking_positions sp where sp.user_id=p_user_id;
 return result;
end; $function$


CREATE OR REPLACE FUNCTION public.hwc_um_user_position_action(p_position_id uuid, p_action text, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a uuid:=(select auth.uid()); p public.staking_positions%rowtype; act text:=lower(btrim(coalesce(p_action,''))); note_value text:=nullif(left(btrim(coalesce(p_note,'')),1000),''); restore_status text;
begin
 if a is null or not public.hwc_um_authorized() then raise exception 'User Management permission required.' using errcode='42501'; end if;
 if act not in ('block','unblock') then raise exception 'Only block and unblock are available in User Control.'; end if;
 select * into p from public.staking_positions where id=p_position_id for update;
 if not found then raise exception 'Position not found.'; end if;
 if act='block' then
  if p.status not in ('active','unlock_pending','held') then raise exception 'Only active, pending or held positions can be blocked.'; end if;
  if note_value is null then raise exception 'A reason is required to block this position.'; end if;
  update public.staking_positions set blocked_from_status=p.status,status='blocked',blocked_at=clock_timestamp(),reviewed_by=a,reviewed_at=clock_timestamp(),review_action='block',review_note=note_value where id=p_position_id;
  insert into public.notifications(user_id,title,body,notification_type) values(p.user_id,'Staking position blocked','Your HDC position has been blocked. Daily profit distribution is paused; your principal remains recorded.','staking_position_status');
  insert into private.staking_admin_audit(position_id,member_id,actor_id,action,note,details) values(p.id,p.user_id,a,'block',note_value,jsonb_build_object('from_status',p.status,'principal',p.original_principal,'blocked_at',clock_timestamp()));
  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details) values(a,p.user_id,'position_blocked',jsonb_build_object('position_id',p.id,'reason',note_value,'previous_status',p.status,'new_status','blocked'));
  return jsonb_build_object('status','blocked');
 end if;
 if p.status not in ('blocked','unblock_pending') then raise exception 'Only blocked positions or unblock requests can be unblocked.'; end if;
 restore_status:=coalesce(nullif(p.blocked_from_status,'blocked'),'active');
 if restore_status not in ('active','unlock_pending','held') then restore_status:='active'; end if;
 update public.staking_positions set status=restore_status,blocked_from_status=null,unblock_requested_at=null,reviewed_by=a,reviewed_at=clock_timestamp(),review_action='unblock',review_note=note_value where id=p_position_id;
 insert into public.notifications(user_id,title,body,notification_type) values(p.user_id,'Staking position unblocked','Your staking position was approved for reactivation. Profit eligibility resumes from the next eligible distribution.','staking_position_status');
 insert into private.staking_admin_audit(position_id,member_id,actor_id,action,note,details) values(p.id,p.user_id,a,'unblock',note_value,jsonb_build_object('restored_status',restore_status,'unblocked_at',clock_timestamp()));
 insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details) values(a,p.user_id,'position_unblocked',jsonb_build_object('position_id',p.id,'reason',note_value,'previous_status',p.status,'new_status',restore_status));
 return jsonb_build_object('status',restore_status);
end; $function$


revoke all on function public.hwc_um_search_users(text,text,integer,integer),public.hwc_um_user_profile(uuid),public.hwc_um_stats(),public.hwc_um_list_user_positions(uuid),public.hwc_um_user_position_action(uuid,text,text) from public,anon;
grant execute on function public.hwc_um_search_users(text,text,integer,integer),public.hwc_um_user_profile(uuid),public.hwc_um_stats(),public.hwc_um_list_user_positions(uuid),public.hwc_um_user_position_action(uuid,text,text) to authenticated;
