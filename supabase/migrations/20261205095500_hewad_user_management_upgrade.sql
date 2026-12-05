-- HEWAD COIN User Management extension.
-- Additive only: preserves existing user, wallet, staking, authentication and P/L data.
begin;
alter table public.staking_positions
  add column if not exists admin_blocked boolean not null default false,
  add column if not exists admin_restricted boolean not null default false,
  add column if not exists admin_block_reason text,
  add column if not exists admin_action_by uuid references auth.users(id),
  add column if not exists admin_action_at timestamptz;
create index if not exists staking_positions_admin_blocked_idx on public.staking_positions(admin_blocked,started_at desc);
create index if not exists staking_positions_admin_restricted_idx on public.staking_positions(admin_restricted,started_at desc);

create or replace function public.hwc_um_authorized()
returns boolean language sql stable security definer set search_path=''
as $$ select (select auth.uid()) is not null and (public.admin_mgmt_has_permission('user_management') or public.admin_mgmt_has_permission('all_users')); $$;

create or replace function public.hwc_um_stats()
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare out jsonb;
begin
 if not public.hwc_um_authorized() then raise exception 'User Management permission required.' using errcode='42501'; end if;
 select jsonb_build_object(
  'all_users',(select count(*) from public.profiles),
  'kyc_users',(select count(*) from public.profiles where lower(coalesce(kyc_status,''))='approved'),
  'investment_users',(select count(distinct user_id) from public.staking_positions where deleted_at is null),
  'nkyc_users',(select count(*) from public.profiles where lower(coalesce(kyc_status,''))<>'approved')
 ) into out;
 return out;
end; $$;

create or replace function public.hwc_um_search_users(p_search_type text default 'all',p_search_value text default '',p_limit integer default 25,p_offset integer default 0)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare typ text:=lower(coalesce(p_search_type,'all')); term text:=btrim(coalesce(p_search_value,'')); out jsonb;
begin
 if not public.hwc_um_authorized() then raise exception 'User Management permission required.' using errcode='42501'; end if;
 if typ not in ('all','name','card','email','country','blocked') then raise exception 'Invalid search type.'; end if;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc),'[]'::jsonb) into out from (
  select p.id user_id,p.first_name,p.last_name,concat_ws(' ',p.first_name,p.last_name) full_name,u.email,p.country,p.mobile_number,p.card_number,p.kyc_status,p.account_status,p.created_at,
   coalesce(w.balance_usd,0) balance_usd,coalesce(w.balance_afn,0) balance_afn,coalesce(w.balance_hwc,0) balance_hdc,au.banned_until,
   (select al.created_at from public.admin_audit_logs al where al.target_user_id=p.id and al.action='user_blocked' order by al.created_at desc limit 1) block_date,
   (select al.details->>'reason' from public.admin_audit_logs al where al.target_user_id=p.id and al.action='user_blocked' order by al.created_at desc limit 1) block_reason
  from public.profiles p join auth.users u on u.id=p.id left join public.wallets w on w.user_id=p.id left join auth.users au on au.id=p.id
  where (term='' and typ<>'blocked')
   or (typ='all' and (concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%' or u.email ilike '%'||term||'%' or coalesce(p.card_number,'') ilike '%'||term||'%' or coalesce(p.country,'') ilike '%'||term||'%'))
   or (typ='name' and concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%')
   or (typ='card' and coalesce(p.card_number,'') ilike '%'||term||'%')
   or (typ='email' and u.email ilike '%'||term||'%')
   or (typ='country' and coalesce(p.country,'') ilike '%'||term||'%')
   or (typ='blocked' and (p.account_status='suspended' or au.banned_until>now()) and (term='' or concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%' or u.email ilike '%'||term||'%' or coalesce(p.card_number,'') ilike '%'||term||'%' or coalesce(p.country,'') ilike '%'||term||'%'))
  order by p.created_at desc limit greatest(1,least(coalesce(p_limit,25),100)) offset greatest(coalesce(p_offset,0),0)
 ) q;
 return out;
end; $$;

create or replace function public.hwc_um_user_profile(p_user_id uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare out jsonb;
begin
 if not public.hwc_um_authorized() then raise exception 'User Management permission required.' using errcode='42501'; end if;
 select jsonb_build_object(
  'profile',jsonb_build_object('id',p.id,'first_name',p.first_name,'last_name',p.last_name,'full_name',concat_ws(' ',p.first_name,p.last_name),'email',u.email,'country',p.country,'mobile_number',p.mobile_number,'card_number',p.card_number,'registration_date',p.created_at,'kyc_status',p.kyc_status,'account_status',p.account_status,'email_verified',p.email_verified,'username',p.username,'province',p.province),
  'wallet',jsonb_build_object('usd',coalesce(w.balance_usd,0),'afn',coalesce(w.balance_afn,0),'hdc',coalesce(w.balance_hwc,0),'staked_hdc',coalesce(w.staked_hwc,0),'reserved_hdc',coalesce(w.reserved_hwc,0),
   'withdrawn_hdc',coalesce((select sum(wr.amount) from public.withdrawal_requests wr where wr.user_id=p.id and wr.asset='HDC' and wr.status='completed'),0),
   'withdrawn_usd',coalesce((select sum(wr.amount) from public.withdrawal_requests wr where wr.user_id=p.id and wr.asset in ('USD','USDT') and wr.status='completed'),0),
   'withdrawn_afn',coalesce((select sum(wr.amount) from public.withdrawal_requests wr where wr.user_id=p.id and wr.asset='AFN' and wr.status='completed'),0)),
  'staking',jsonb_build_object(
   'total_staked',coalesce((select sum(coalesce(sp.original_principal,sp.principal)) from public.staking_positions sp where sp.user_id=p.id and sp.deleted_at is null),0),
   'total_positions',(select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.deleted_at is null),
   'active_positions',(select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.deleted_at is null and sp.status in ('active','unlock_pending','held')),
   'matured_positions',(select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.status in ('completed','unlock_pending')),
   'locked_positions',(select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.deleted_at is null and sp.status in ('active','blocked','held')),
   'unlocked_positions',(select count(*) from public.staking_positions sp where sp.user_id=p.id and sp.status='completed'),
   'total_profit',coalesce((select sum(r.amount) from public.staking_daily_results r where r.user_id=p.id and lower(r.result_type)='profit'),0),
   'total_loss',coalesce((select sum(r.amount) from public.staking_daily_results r where r.user_id=p.id and lower(r.result_type)='loss'),0),
   'positions',coalesce((select jsonb_agg(jsonb_build_object('id',sp.id,'plan',sp.plan_name,'asset',sp.asset,'amount',sp.principal,'status',sp.status,'started_at',sp.started_at,'expires_at',sp.matures_at,'admin_blocked',sp.admin_blocked,'admin_restricted',sp.admin_restricted) order by sp.started_at desc) from public.staking_positions sp where sp.user_id=p.id),'[]'::jsonb)),
  'transactions',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'asset',x.asset,'amount',x.amount,'type',x.transaction_type,'status',x.status,'description',x.description,'created_at',x.created_at) order by x.created_at desc) from (select * from public.wallet_transactions where user_id=p.id order by created_at desc limit 50) x),'[]'::jsonb),
  'deposits',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'asset',d.asset,'amount',d.amount,'method',d.payment_method,'status',d.status,'created_at',d.created_at) order by d.created_at desc) from (select * from public.deposit_requests where user_id=p.id order by created_at desc limit 30) d),'[]'::jsonb),
  'withdrawals',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'asset',d.asset,'amount',d.amount,'method',d.withdrawal_method,'status',d.status,'created_at',d.created_at) order by d.created_at desc) from (select * from public.withdrawal_requests where user_id=p.id order by created_at desc limit 30) d),'[]'::jsonb),
  'admin_actions',coalesce((select jsonb_agg(jsonb_build_object('action',a.action,'details',a.details,'created_at',a.created_at,'admin_id',a.actor_user_id) order by a.created_at desc) from (select * from public.admin_audit_logs where target_user_id=p.id order by created_at desc limit 50) a),'[]'::jsonb)
 ) into out from public.profiles p join auth.users u on u.id=p.id left join public.wallets w on w.user_id=p.id where p.id=p_user_id;
 if out is null then raise exception 'User not found.'; end if; return out;
end; $$;

create or replace function public.hwc_um_set_user_status(p_user_id uuid,p_action text,p_reason text default null)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare a uuid:=(select auth.uid()); act text:=lower(btrim(coalesce(p_action,''))); why text:=nullif(left(btrim(coalesce(p_reason,'')),1000),''); previous text; restore_status text; email_value text;
begin
 if a is null or not public.hwc_um_authorized() then raise exception 'User Management permission required.' using errcode='42501'; end if;
 if act not in ('block','unblock') then raise exception 'Invalid account action.'; end if;
 if p_user_id=a or p_user_id='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid then raise exception 'This protected account cannot be modified.'; end if;
 select p.account_status,u.email into previous,email_value from public.profiles p join auth.users u on u.id=p.id where p.id=p_user_id for update of p;
 if not found then raise exception 'User not found.'; end if;
 if act='block' then
  if why is null then raise exception 'A blocking reason is required.'; end if;
  if previous not in ('active','pending') then raise exception 'This account is already suspended or otherwise restricted.'; end if;
  update public.profiles set account_status='suspended',updated_at=now() where id=p_user_id;
  update auth.users set banned_until='infinity'::timestamptz where id=p_user_id;
  delete from auth.sessions where user_id=p_user_id;
 else
  if not exists(select 1 from public.admin_audit_logs b where b.target_user_id=p_user_id and b.action='user_blocked'
   and not exists(select 1 from public.admin_audit_logs u where u.target_user_id=p_user_id and u.action='user_unblocked' and u.created_at>b.created_at))
  then raise exception 'No active administrator block exists for this user.'; end if;
  select coalesce(b.details->>'previous_status','active') into restore_status from public.admin_audit_logs b
   where b.target_user_id=p_user_id and b.action='user_blocked'
   and not exists(select 1 from public.admin_audit_logs u where u.target_user_id=p_user_id and u.action='user_unblocked' and u.created_at>b.created_at)
   order by b.created_at desc limit 1;
  if restore_status not in ('active','pending') then restore_status:='active'; end if;
  update public.profiles set account_status=restore_status,updated_at=now() where id=p_user_id and account_status='suspended';
  update auth.users set banned_until=null where id=p_user_id;
 end if;
 insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
 values(a,p_user_id,case when act='block' then 'user_blocked' else 'user_unblocked' end,
  jsonb_build_object('reason',why,'previous_status',previous,'new_status',case when act='block' then 'suspended' else coalesce(restore_status,'active') end,'email',email_value));
 insert into public.notifications(user_id,title,body,notification_type)
 values(p_user_id,case when act='block' then 'Account access suspended' else 'Account access restored' end,
  case when act='block' then 'Your account access has been suspended. Contact support for assistance.' else 'Your account access has been restored.' end,'account_status');
 return jsonb_build_object('status',case when act='block' then 'suspended' else coalesce(restore_status,'active') end);
end; $$;

create or replace function public.hwc_um_send_message(p_user_id uuid,p_subject text,p_message text)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare a uuid:=(select auth.uid()); subject_value text:=left(btrim(coalesce(p_subject,'')),120); body_value text:=left(btrim(coalesce(p_message,'')),4000);
begin
 if a is null or not public.hwc_um_authorized() then raise exception 'User Management permission required.' using errcode='42501'; end if;
 if not exists(select 1 from public.profiles where id=p_user_id) then raise exception 'User not found.'; end if;
 if subject_value='' or body_value='' then raise exception 'Subject and message are required.'; end if;
 insert into public.notifications(user_id,title,body,notification_type) values(p_user_id,subject_value,body_value,'admin_message');
 insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details) values(a,p_user_id,'admin_message_sent',jsonb_build_object('subject',subject_value,'message',body_value));
 return jsonb_build_object('sent',true);
end; $$;

create or replace function public.hwc_um_list_positions(p_bucket text default 'all',p_search text default '')
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare bucket text:=lower(coalesce(p_bucket,'all')); term text:=btrim(coalesce(p_search,'')); out jsonb;
begin
 if not (public.hwc_um_authorized() or public.admin_mgmt_has_permission('position_management')) then raise exception 'Position Management permission required.' using errcode='42501'; end if;
 if bucket not in ('all','blocked','unblocked','restricted','cancelled') then raise exception 'Invalid position category.'; end if;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.started_at desc),'[]'::jsonb) into out from (
  select sp.id position_id,sp.user_id,concat_ws(' ',p.first_name,p.last_name) user_name,u.email user_email,sp.plan_name,sp.asset,sp.principal staked_coins,sp.started_at,sp.matures_at expiry_date,sp.status position_status,sp.admin_blocked,sp.admin_restricted,sp.admin_block_reason,sp.admin_action_at last_action_date,
   coalesce((select sum(r.amount) from public.staking_daily_results r where r.position_id=sp.id and lower(r.result_type)='profit'),0) total_profit,
   coalesce((select sum(r.amount) from public.staking_daily_results r where r.position_id=sp.id and lower(r.result_type)='loss'),0) total_loss
  from public.staking_positions sp join public.profiles p on p.id=sp.user_id join auth.users u on u.id=sp.user_id
  where sp.deleted_at is null and (term='' or concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%' or u.email ilike '%'||term||'%' or sp.id::text ilike '%'||term||'%' or sp.user_id::text ilike '%'||term||'%')
   and (bucket='all' or (bucket='blocked' and sp.admin_blocked) or (bucket='unblocked' and not sp.admin_blocked) or (bucket='restricted' and sp.admin_restricted) or (bucket='cancelled' and sp.status='cancelled'))
  order by sp.started_at desc limit 200
 ) q;
 return out;
end; $$;

create or replace function public.hwc_um_position_action(p_position_id uuid,p_action text,p_reason text default null)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare a uuid:=(select auth.uid()); p public.staking_positions%rowtype; act text:=lower(btrim(coalesce(p_action,''))); why text:=nullif(left(btrim(coalesce(p_reason,'')),1000),'');
begin
 if a is null or not (public.hwc_um_authorized() or public.admin_mgmt_has_permission('position_management')) then raise exception 'Position Management permission required.' using errcode='42501'; end if;
 if act not in ('block','unblock','restrict','unrestrict') then raise exception 'Unsupported position action. Cancellation is not available through this workflow.'; end if;
 select * into p from public.staking_positions where id=p_position_id and deleted_at is null for update;
 if not found then raise exception 'Position not found.'; end if;
 if act in ('block','restrict') and why is null then raise exception 'An action reason is required.'; end if;
 update public.staking_positions set admin_blocked=case when act='block' then true when act='unblock' then false else admin_blocked end,
  admin_restricted=case when act='restrict' then true when act='unrestrict' then false else admin_restricted end,
  admin_block_reason=case when act in ('block','restrict') then why when act in ('unblock','unrestrict') then null else admin_block_reason end,
  admin_action_by=a,admin_action_at=now() where id=p_position_id;
 insert into private.staking_admin_audit(position_id,member_id,actor_id,action,note,details) values(p.id,p.user_id,a,'admin_'||act,why,
  jsonb_build_object('previous_status',p.status,'new_status',p.status,'admin_blocked_before',p.admin_blocked,'admin_blocked_after',case when act='block' then true when act='unblock' then false else p.admin_blocked end,'admin_restricted_before',p.admin_restricted,'admin_restricted_after',case when act='restrict' then true when act='unrestrict' then false else p.admin_restricted end,'started_at',p.started_at,'matures_at',p.matures_at,'principal',p.principal));
 insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details) values(a,p.user_id,'position_'||act,jsonb_build_object('position_id',p.id,'reason',why,'previous_status',p.status,'new_status',p.status));
 insert into public.notifications(user_id,title,body,notification_type) values(p.user_id,'Staking position administration update','An administrator updated a temporary management flag on your staking position. Original staking dates, principal and profit/loss calculations are unchanged.','staking_position_status');
 return jsonb_build_object('success',true,'admin_blocked',case when act='block' then true when act='unblock' then false else p.admin_blocked end,'admin_restricted',case when act='restrict' then true when act='unrestrict' then false else p.admin_restricted end);
end; $$;

create or replace function public.hwc_um_position_detail(p_position_id uuid)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
declare out jsonb;
begin
 if not (public.hwc_um_authorized() or public.admin_mgmt_has_permission('position_management')) then raise exception 'Position Management permission required.' using errcode='42501'; end if;
 select jsonb_build_object('position',jsonb_build_object('id',sp.id,'user_id',sp.user_id,'user_name',concat_ws(' ',p.first_name,p.last_name),'email',u.email,'plan_name',sp.plan_name,'asset',sp.asset,'principal',sp.principal,'original_principal',sp.original_principal,'duration_days',sp.duration_days,'status',sp.status,'started_at',sp.started_at,'matures_at',sp.matures_at,'admin_blocked',sp.admin_blocked,'admin_restricted',sp.admin_restricted,'admin_block_reason',sp.admin_block_reason,'admin_action_at',sp.admin_action_at,'total_profit',coalesce((select sum(r.amount) from public.staking_daily_results r where r.position_id=sp.id and lower(r.result_type)='profit'),0),'total_loss',coalesce((select sum(r.amount) from public.staking_daily_results r where r.position_id=sp.id and lower(r.result_type)='loss'),0)),
  'history',coalesce((select jsonb_agg(jsonb_build_object('action',a.action,'reason',a.note,'admin_id',a.actor_id,'details',a.details,'created_at',a.created_at) order by a.created_at desc) from private.staking_admin_audit a where a.position_id=sp.id),'[]'::jsonb))
 into out from public.staking_positions sp join public.profiles p on p.id=sp.user_id join auth.users u on u.id=sp.user_id where sp.id=p_position_id;
 if out is null then raise exception 'Position not found.'; end if; return out;
end; $$;

create or replace function public.hwc_um_enforce_position_admin_flags()
returns trigger language plpgsql security invoker set search_path=''
as $$
begin
 if auth.uid() is not null and auth.uid()=old.user_id and (old.admin_blocked or old.admin_restricted) then
  raise exception 'This staking position is temporarily restricted by an administrator.' using errcode='42501';
 end if;
 return new;
end; $$;
drop trigger if exists hwc_um_position_admin_guard on public.staking_positions;
create trigger hwc_um_position_admin_guard before update on public.staking_positions for each row execute function public.hwc_um_enforce_position_admin_flags();

revoke all on function public.hwc_um_authorized(),public.hwc_um_stats(),public.hwc_um_search_users(text,text,integer,integer),public.hwc_um_user_profile(uuid),public.hwc_um_set_user_status(uuid,text,text),public.hwc_um_send_message(uuid,text,text),public.hwc_um_list_positions(text,text),public.hwc_um_position_action(uuid,text,text),public.hwc_um_position_detail(uuid) from public,anon;
grant execute on function public.hwc_um_authorized(),public.hwc_um_stats(),public.hwc_um_search_users(text,text,integer,integer),public.hwc_um_user_profile(uuid),public.hwc_um_set_user_status(uuid,text,text),public.hwc_um_send_message(uuid,text,text),public.hwc_um_list_positions(text,text),public.hwc_um_position_action(uuid,text,text),public.hwc_um_position_detail(uuid) to authenticated;
commit;
