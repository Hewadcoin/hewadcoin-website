-- HEWAD COIN User Management UI support: statistics, safe account recovery and personal notifications.
-- Additive only. Financial ledgers and existing user records are never physically deleted.

create table if not exists public.hwc_user_admin_deletions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete restrict,
  deleted_by uuid not null references auth.users(id) on delete restrict,
  previous_account_status text not null,
  reason text not null,
  deleted_at timestamptz not null default now(),
  restored_by uuid references auth.users(id) on delete restrict,
  restored_at timestamptz
);

create unique index if not exists hwc_user_admin_deletions_one_active
  on public.hwc_user_admin_deletions(user_id) where restored_at is null;

alter table public.hwc_user_admin_deletions enable row level security;
revoke all on public.hwc_user_admin_deletions from public, anon, authenticated;

create or replace function public.hwc_um_search_users_v2(
  p_search_type text default 'all',
  p_search_value text default '',
  p_limit integer default 50,
  p_offset integer default 0
) returns jsonb
language plpgsql stable security definer set search_path=''
as $function$
declare
  typ text := lower(btrim(coalesce(p_search_type,'all')));
  term text := btrim(coalesce(p_search_value,''));
  result jsonb;
begin
  if not public.hwc_um_authorized() then
    raise exception 'User Management permission required.' using errcode='42501';
  end if;
  if typ not in ('all','name','email','country','referral','blocked','deleted') then
    raise exception 'Invalid search type.';
  end if;
  if typ in ('all','name','email','country','referral') and term='' then
    raise exception 'Enter a search value.';
  end if;

  select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc),'[]'::jsonb)
  into result
  from (
    select
      p.id as user_id,
      concat_ws(' ',p.first_name,p.last_name) as full_name,
      p.first_name,p.last_name,u.email,p.country,p.mobile_number,
      p.referral_code,p.kyc_status,p.account_status,p.created_at,
      (d.id is not null) as is_deleted,
      d.deleted_at as admin_deleted_at,
      coalesce(w.balance_usd,0) as balance_usd,
      coalesce(w.balance_afn,0) as balance_afn,
      coalesce(w.balance_hwc,0) as balance_hdc
    from public.profiles p
    join auth.users u on u.id=p.id
    left join public.wallets w on w.user_id=p.id
    left join lateral (
      select x.id,x.deleted_at
      from public.hwc_user_admin_deletions x
      where x.user_id=p.id and x.restored_at is null
      order by x.deleted_at desc limit 1
    ) d on true
    where
      (typ='deleted' and d.id is not null
        and (term='' or concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%'
          or u.email ilike '%'||term||'%' or coalesce(p.country,'') ilike '%'||term||'%'
          or coalesce(p.referral_code,'') ilike '%'||term||'%'))
      or (typ='blocked' and d.id is null
        and (p.account_status='suspended' or u.banned_until>now())
        and exists(select 1 from public.admin_audit_logs b
          where b.target_user_id=p.id and b.action='user_blocked'
            and not exists(select 1 from public.admin_audit_logs unb
              where unb.target_user_id=p.id and unb.action='user_unblocked' and unb.created_at>b.created_at))
        and (term='' or concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%'
          or u.email ilike '%'||term||'%' or coalesce(p.country,'') ilike '%'||term||'%'
          or coalesce(p.referral_code,'') ilike '%'||term||'%'))
      or (d.id is null and typ='all' and
        (concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%'
         or u.email ilike '%'||term||'%' or coalesce(p.country,'') ilike '%'||term||'%'
         or coalesce(p.referral_code,'') ilike '%'||term||'%'))
      or (d.id is null and typ='name' and concat_ws(' ',p.first_name,p.last_name) ilike '%'||term||'%')
      or (d.id is null and typ='email' and u.email ilike '%'||term||'%')
      or (d.id is null and typ='country' and coalesce(p.country,'') ilike '%'||term||'%')
      or (d.id is null and typ='referral' and coalesce(p.referral_code,'') ilike '%'||term||'%')
    order by p.created_at desc
    limit greatest(1,least(coalesce(p_limit,50),100))
    offset greatest(coalesce(p_offset,0),0)
  ) q;
  return result;
end;
$function$;

create or replace function public.hwc_um_user_profile_v2(p_user_id uuid)
returns jsonb
language plpgsql stable security definer set search_path=''
as $function$
declare result jsonb;
begin
  if not public.hwc_um_authorized() then
    raise exception 'User Management permission required.' using errcode='42501';
  end if;

  select jsonb_build_object(
    'profile',jsonb_build_object(
      'id',p.id,'first_name',p.first_name,'last_name',p.last_name,
      'full_name',concat_ws(' ',p.first_name,p.last_name),'email',u.email,
      'country',p.country,'mobile_number',p.mobile_number,
      'referral_code',p.referral_code,'registration_date',p.created_at,
      'kyc_status',p.kyc_status,'account_status',p.account_status
    ),
    'wallet',jsonb_build_object(
      'usd',coalesce(w.balance_usd,0),'afn',coalesce(w.balance_afn,0),
      'hdc',coalesce(w.balance_hwc,0),'staked_hdc',coalesce(w.staked_hwc,0),
      'withdrawn_usdt',coalesce((select sum(x.amount) from public.withdrawal_requests x
        where x.user_id=p.id and x.asset='USDT' and x.status='completed'),0),
      'withdrawn_usd',coalesce((select sum(x.amount) from public.withdrawal_requests x
        where x.user_id=p.id and x.asset='USD' and x.status='completed'),0),
      'withdrawal_requests',(select count(*) from public.withdrawal_requests x where x.user_id=p.id),
      'withdrawn_afn',coalesce((select sum(x.amount) from public.withdrawal_requests x
        where x.user_id=p.id and x.asset='AFN' and x.status='completed'),0),
      'withdrawn_hdc',coalesce((select sum(x.amount) from public.withdrawal_requests x
        where x.user_id=p.id and x.asset='HDC' and x.status='completed'),0)
    ),
    'staking',jsonb_build_object(
      'total_staked',coalesce((select sum(coalesce(sp.original_principal,sp.principal))
        from public.staking_positions sp where sp.user_id=p.id and sp.deleted_at is null),0),
      'total_positions',(select count(*) from public.staking_positions sp
        where sp.user_id=p.id and sp.deleted_at is null),
      'active_positions',(select count(*) from public.staking_positions sp
        where sp.user_id=p.id and sp.deleted_at is null and sp.status in ('active','unlock_pending','held')),
      'total_profit',coalesce((select sum(r.amount) from public.staking_daily_results r
        where r.user_id=p.id and lower(r.result_type)='profit'),0),
      'total_loss',coalesce((select sum(r.amount) from public.staking_daily_results r
        where r.user_id=p.id and lower(r.result_type)='loss'),0)
    ),
    'referrals',jsonb_build_object(
      'invited_members',(select count(*) from public.profiles child where child.referred_by=p.id),
      'active_members',(select count(*) from public.profiles child
        where child.referred_by=p.id and child.account_status='active'),
      'inactive_members',(select count(*) from public.profiles child
        where child.referred_by=p.id and child.account_status<>'active')
    ),
    'is_deleted',exists(select 1 from public.hwc_user_admin_deletions d
      where d.user_id=p.id and d.restored_at is null),
    'admin_blocked',exists(select 1 from public.admin_audit_logs b
      where b.target_user_id=p.id and b.action='user_blocked'
        and not exists(select 1 from public.admin_audit_logs unb
          where unb.target_user_id=p.id and unb.action='user_unblocked' and unb.created_at>b.created_at))
  )
  into result
  from public.profiles p
  join auth.users u on u.id=p.id
  left join public.wallets w on w.user_id=p.id
  where p.id=p_user_id;

  if result is null then raise exception 'User not found.'; end if;
  return result;
end;
$function$;

create or replace function public.hwc_um_stats_v2(p_period text default 'week')
returns jsonb
language plpgsql stable security definer set search_path=''
as $function$
declare
  period_value text := lower(coalesce(p_period,'week'));
  bucket_start timestamptz;
  bucket_end timestamptz;
  bucket_step interval;
  date_format text;
  chart jsonb;
  result jsonb;
begin
  if not public.hwc_um_authorized() then
    raise exception 'User Management permission required.' using errcode='42501';
  end if;

  if period_value='day' then
    bucket_start:=date_trunc('hour',now())-interval '23 hours';
    bucket_end:=date_trunc('hour',now());
    bucket_step:=interval '1 hour';
    date_format:='HH24:00';
  elsif period_value='15days' then
    bucket_start:=date_trunc('day',now())-interval '14 days';
    bucket_end:=date_trunc('day',now());
    bucket_step:=interval '1 day';
    date_format:='DD Mon';
  elsif period_value='month' then
    bucket_start:=date_trunc('day',now())-interval '29 days';
    bucket_end:=date_trunc('day',now());
    bucket_step:=interval '1 day';
    date_format:='DD Mon';
  elsif period_value='year' then
    bucket_start:=date_trunc('month',now())-interval '11 months';
    bucket_end:=date_trunc('month',now());
    bucket_step:=interval '1 month';
    date_format:='Mon YY';
  else
    period_value:='week';
    bucket_start:=date_trunc('day',now())-interval '6 days';
    bucket_end:=date_trunc('day',now());
    bucket_step:=interval '1 day';
    date_format:='Dy';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'label',to_char(z.bucket,date_format),
    'created',z.created,
    'verified',z.verified
  ) order by z.bucket),'[]'::jsonb)
  into chart
  from (
    select g.bucket,count(p.id) as created,
      count(p.id) filter(where lower(coalesce(p.kyc_status,''))='approved') as verified
    from generate_series(bucket_start,bucket_end,bucket_step) as g(bucket)
    left join public.profiles p
      on p.created_at>=g.bucket and p.created_at<g.bucket+bucket_step
    group by g.bucket
  ) z;

  select jsonb_build_object(
    'total_accounts',(select count(*) from public.profiles),
    'kyc_approved',(select count(*) from public.profiles where lower(coalesce(kyc_status,''))='approved'),
    'kyc_pending',(select count(*) from public.profiles where lower(coalesce(kyc_status,'')) in ('pending','under_review')),
    'kyc_unverified',(select count(*) from public.profiles where lower(coalesce(kyc_status,'')) not in ('approved','pending','under_review')),
    'active_accounts',(select count(*) from public.profiles where account_status='active'),
    'invested_users',(select count(distinct sp.user_id) from public.staking_positions sp
      where sp.deleted_at is null and sp.status not in ('deleted','cancelled','reset')),
    'period',period_value,
    'chart',coalesce(chart,'[]'::jsonb)
  ) into result;
  return result;
end;
$function$;

create or replace function public.hwc_um_admin_set_user_status(
  p_user_id uuid,p_action text,p_reason text default null
) returns jsonb
language plpgsql security definer set search_path=''
as $function$
begin
  if auth.uid() is null or not public.admin_mgmt_has_permission('user_management') then
    raise exception 'User Management permission required.' using errcode='42501';
  end if;
  return public.hwc_um_set_user_status(p_user_id,p_action,p_reason);
end;
$function$;

create or replace function public.hwc_um_soft_delete_user(
  p_user_id uuid,p_reason text
) returns jsonb
language plpgsql security definer set search_path=''
as $function$
declare
  actor uuid := auth.uid();
  previous_status text;
  why text := nullif(left(btrim(coalesce(p_reason,'')),1000),'');
  email_value text;
begin
  if actor is null or not public.admin_mgmt_has_permission('user_management') then
    raise exception 'User Management permission required.' using errcode='42501';
  end if;
  if p_user_id is null or p_user_id=actor
     or p_user_id='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid then
    raise exception 'This protected account cannot be deleted.';
  end if;
  if why is null then raise exception 'A deletion reason is required.'; end if;

  select p.account_status,u.email into previous_status,email_value
  from public.profiles p join auth.users u on u.id=p.id
  where p.id=p_user_id for update of p;
  if not found then raise exception 'User not found.'; end if;
  if previous_status='suspended' then
    raise exception 'Unblock the account before marking it as deleted.';
  end if;
  if exists(select 1 from public.hwc_user_admin_deletions d
    where d.user_id=p_user_id and d.restored_at is null) then
    raise exception 'This account is already in Delete User.';
  end if;

  insert into public.hwc_user_admin_deletions(user_id,deleted_by,previous_account_status,reason)
  values(p_user_id,actor,previous_status,why);

  update public.profiles set account_status='suspended',updated_at=now()
  where id=p_user_id;
  update auth.users set banned_until='infinity'::timestamptz where id=p_user_id;
  delete from auth.sessions where user_id=p_user_id;

  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values(actor,p_user_id,'user_soft_deleted',jsonb_build_object(
    'reason',why,'previous_status',previous_status,'email',email_value));
  insert into public.notifications(user_id,title,body,notification_type)
  values(p_user_id,'Account temporarily deleted',
    'Your account has been temporarily deactivated by an administrator. Contact support if you need assistance.',
    'account_status');
  return jsonb_build_object('status','deleted');
end;
$function$;

create or replace function public.hwc_um_restore_deleted_user(
  p_user_id uuid,p_reason text default null
) returns jsonb
language plpgsql security definer set search_path=''
as $function$
declare
  actor uuid := auth.uid();
  deletion public.hwc_user_admin_deletions%rowtype;
  why text := nullif(left(btrim(coalesce(p_reason,'')),1000),'');
begin
  if actor is null or not public.admin_mgmt_has_permission('user_management') then
    raise exception 'User Management permission required.' using errcode='42501';
  end if;
  if p_user_id is null or p_user_id='2d92f1b7-5134-4026-837f-fb3056923a04'::uuid then
    raise exception 'Invalid account.';
  end if;

  select * into deletion from public.hwc_user_admin_deletions
  where user_id=p_user_id and restored_at is null
  order by deleted_at desc limit 1 for update;
  if not found then raise exception 'No recoverable deleted account was found.'; end if;

  update public.profiles set account_status=deletion.previous_account_status,updated_at=now()
  where id=p_user_id and account_status='suspended';
  if not found then raise exception 'Account status changed. Refresh and try again.'; end if;
  update auth.users set banned_until=null where id=p_user_id;

  update public.hwc_user_admin_deletions set restored_by=actor,restored_at=now()
  where id=deletion.id;

  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values(actor,p_user_id,'user_soft_delete_restored',jsonb_build_object(
    'reason',why,'restored_status',deletion.previous_account_status));
  insert into public.notifications(user_id,title,body,notification_type)
  values(p_user_id,'Account restored',
    'Your account has been restored by an administrator.','account_status');
  return jsonb_build_object('status',deletion.previous_account_status);
end;
$function$;

create or replace function public.hwc_um_send_personal_message(
  p_user_id uuid,p_title text,p_body text
) returns jsonb
language plpgsql security definer set search_path=''
as $function$
declare
  actor uuid := auth.uid();
  title_value text := btrim(coalesce(p_title,''));
  body_value text := btrim(coalesce(p_body,''));
  member_name text;
begin
  if actor is null or not public.admin_mgmt_has_permission('user_management') then
    raise exception 'User Management permission required.' using errcode='42501';
  end if;
  if p_user_id is null then raise exception 'Choose a member.'; end if;
  if length(title_value) not between 2 and 100 then raise exception 'Title must contain 2 to 100 characters.'; end if;
  if length(body_value) not between 2 and 2000 then raise exception 'Message must contain 2 to 2000 characters.'; end if;
  select concat_ws(' ',first_name,last_name) into member_name
  from public.profiles where id=p_user_id;
  if not found then raise exception 'User not found.'; end if;

  insert into public.notifications(user_id,title,body,notification_type)
  values(p_user_id,title_value,body_value,'personal_admin_message');

  insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
  values(actor,p_user_id,'personal_message_sent',jsonb_build_object(
    'member_name',member_name,'title',title_value,'message_length',length(body_value)));
  return jsonb_build_object('status','sent');
end;
$function$;

revoke all on function public.hwc_um_search_users_v2(text,text,integer,integer),
  public.hwc_um_user_profile_v2(uuid),public.hwc_um_stats_v2(text),
  public.hwc_um_admin_set_user_status(uuid,text,text),
  public.hwc_um_soft_delete_user(uuid,text),public.hwc_um_restore_deleted_user(uuid,text),
  public.hwc_um_send_personal_message(uuid,text,text)
from public,anon;
grant execute on function public.hwc_um_search_users_v2(text,text,integer,integer),
  public.hwc_um_user_profile_v2(uuid),public.hwc_um_stats_v2(text),
  public.hwc_um_admin_set_user_status(uuid,text,text),
  public.hwc_um_soft_delete_user(uuid,text),public.hwc_um_restore_deleted_user(uuid,text),
  public.hwc_um_send_personal_message(uuid,text,text)
to authenticated;
