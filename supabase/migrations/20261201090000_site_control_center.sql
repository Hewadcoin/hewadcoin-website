-- HEWAD COIN Site Control: durable feature registry and audited admin controls.
create table if not exists public.site_feature_controls (
  feature_key text primary key,
  scope text not null check (scope in ('dashboard','site')),
  parent_key text references public.site_feature_controls(feature_key) on delete restrict,
  label text not null,
  description text not null default '',
  status text not null default 'on' check (status in ('on','off','coming_soon')),
  settings jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_feature_control_audit (
  id bigint generated always as identity primary key,
  feature_key text not null,
  old_status text,
  new_status text not null,
  old_settings jsonb not null default '{}'::jsonb,
  new_settings jsonb not null default '{}'::jsonb,
  changed_by uuid references auth.users(id) on delete set null,
  changed_at timestamptz not null default now()
);

alter table public.site_feature_controls enable row level security;
alter table public.site_feature_control_audit enable row level security;
revoke all on public.site_feature_controls from anon, authenticated;
revoke all on public.site_feature_control_audit from anon, authenticated;

insert into public.site_feature_controls
(feature_key,scope,parent_key,label,description,sort_order)
values
('dashboard','dashboard',null,'Dashboard','Main dashboard entry and navigation',10),
('dashboard.convert','dashboard','dashboard','Convert','Currency conversion dashboard entry',10),
('dashboard.send_hdc','dashboard','dashboard','Send Hewad','Internal HDC transfer dashboard entry',20),
('dashboard.deposit','dashboard','dashboard','Deposit','Deposit dashboard entry',30),
('dashboard.staking','dashboard','dashboard','Staking','Staking dashboard entry',40),
('dashboard.withdraw','dashboard','dashboard','Withdraw','Withdrawal dashboard entry',50),
('dashboard.gift','dashboard','dashboard','Gift','Gift dashboard entry',60),
('dashboard.mining','dashboard','dashboard','Mining','Mining dashboard entry',70),
('dashboard.ambassador','dashboard','dashboard','Ambassador','Ambassador dashboard entry',80),
('dashboard.leaderboard','dashboard','dashboard','Leaderboard','Leaderboard dashboard entry',90),
('dashboard.afn_wallet','dashboard','dashboard','AFN Wallet','AFN wallet dashboard entry',100),
('dashboard.withdrawal_stats','dashboard','dashboard','Withdrawal Stats','Withdrawal statistics dashboard entry',110),
('dashboard.wallet','dashboard','dashboard','Wallet','Wallet dashboard entry',120),
('dashboard.transactions','dashboard','dashboard','Transactions','Transaction history dashboard entry',130),
('dashboard.social_media','dashboard','dashboard','Social Media','Social media dashboard entry',140),
('dashboard.referral','dashboard','dashboard','Referral','Referral dashboard entry',150),
('dashboard.support','dashboard','dashboard','Support','Support dashboard section',160),
('dashboard.profile','dashboard','dashboard','Profile','Member profile section',170),
('site.home','site',null,'Home Page','Public website home page',10),
('site.registration','site',null,'Registration','New member registration',20),
('site.login','site',null,'Login','Member sign-in',30),
('site.wallet','site',null,'Wallet','Wallet module master control',40),
('site.wallet.usdt_balance','site','site.wallet','USDT Balance','USDT wallet balance display and use',10),
('site.wallet.hdc_balance','site','site.wallet','HDC Balance','HDC wallet balance display and use',20),
('site.wallet.afn_balance','site','site.wallet','AFN Balance','AFN wallet balance display and use',30),
('site.wallet.deposit','site','site.wallet','Deposit','Deposit entry point',40),
('site.wallet.withdraw','site','site.wallet','Withdraw','Withdrawal entry point',50),
('site.wallet.send_hdc','site','site.wallet','Send HDC','Internal HDC transfer',60),
('site.wallet.history','site','site.wallet','Transaction History','Wallet transaction history',70),
('site.wallet.deposit.usdt','site','site.wallet.deposit','USDT Deposit','USDT BEP20 deposit',10),
('site.wallet.deposit.afn','site','site.wallet.deposit','AFN Deposit','AFN deposit request and review',20),
('site.wallet.deposit.history','site','site.wallet.deposit','Deposit History','Deposit history',30),
('site.wallet.deposit.approval','site','site.wallet.deposit','Deposit Approval','Administrator deposit approval',40),
('site.wallet.withdraw.usdt','site','site.wallet.withdraw','USDT Withdraw','USDT withdrawal',10),
('site.wallet.withdraw.afn','site','site.wallet.withdraw','AFN Withdraw','AFN withdrawal',20),
('site.wallet.withdraw.hdc','site','site.wallet.withdraw','HDC Withdraw','HDC withdrawal',30),
('site.wallet.withdraw.requests','site','site.wallet.withdraw','Withdrawal Requests','Withdrawal request workflow',40),
('site.staking','site',null,'Staking','Staking module master control',70),
('site.staking.create','site','site.staking','Create Position','Create a staking position',10),
('site.staking.positions','site','site.staking','My Positions','Member staking positions',20),
('site.staking.profit','site','site.staking','Profit Distribution','Staking profit distribution',30),
('site.staking.loss','site','site.staking','Loss Distribution','Staking loss distribution',40),
('site.staking.unlock','site','site.staking','Maturity / Unlock','Matured staking position unlock',50),
('site.mining','site',null,'Mining','Mining module master control',80),
('site.mining.start','site','site.mining','Start Mining','Start or continue mining',10),
('site.mining.rewards','site','site.mining','Mining Rewards','Mining rewards',20),
('site.referral','site',null,'Referral','Referral module master control',90),
('site.referral.link','site','site.referral','Referral Link','Member referral link',10),
('site.referral.level1','site','site.referral','Level 1 Rewards','First-level referral rewards',20),
('site.referral.level2','site','site.referral','Level 2 Rewards','Second-level referral rewards',30),
('site.referral.level3','site','site.referral','Level 3 Rewards','Third-level referral rewards',40),
('site.gift','site',null,'Gift','Gift module master control',100),
('site.gift.daily','site','site.gift','Daily Gift','Daily gift claim',10),
('site.gift.code','site','site.gift','Gift Code','Gift code redemption',20),
('site.profile','site',null,'Profile','Profile module master control',110),
('site.profile.kyc','site','site.profile','KYC Verification','KYC submission and status',10),
('site.profile.telegram','site','site.profile','Telegram Bot','Telegram account linking',20),
('site.support','site',null,'Support','Support module master control',120),
('site.support.tickets','site','site.support','Support Tickets','Create and view support tickets',10),
('site.notifications','site',null,'Notifications','Member notification center',130),
('site.settings','site',null,'Settings','Website preferences and settings',140)
on conflict (feature_key) do nothing;

create or replace function public.hwc_site_control_list()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_hewad_owner() then
    raise exception 'Site Control permission required.' using errcode='42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'feature_key',f.feature_key,'scope',f.scope,'parent_key',f.parent_key,
      'label',f.label,'description',f.description,'status',f.status,
      'settings',f.settings,'sort_order',f.sort_order,'updated_at',f.updated_at
    ) order by f.scope,f.sort_order,f.feature_key)
    from public.site_feature_controls f
  ),'[]'::jsonb);
end;
$$;

create or replace function public.hwc_site_control_set(
  p_feature_key text,
  p_status text,
  p_settings jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.site_feature_controls%rowtype;
  v_new public.site_feature_controls%rowtype;
begin
  if auth.uid() is null or not public.is_hewad_owner() then
    raise exception 'Site Control permission required.' using errcode='42501';
  end if;
  if p_status not in ('on','off','coming_soon') then
    raise exception 'Invalid feature status.';
  end if;
  select * into v_old from public.site_feature_controls
    where feature_key=p_feature_key for update;
  if not found then raise exception 'Feature not found.'; end if;
  update public.site_feature_controls
    set status=p_status,
        settings=coalesce(p_settings,'{}'::jsonb),
        updated_by=auth.uid(),
        updated_at=now()
    where feature_key=p_feature_key
    returning * into v_new;
  insert into public.site_feature_control_audit
    (feature_key,old_status,new_status,old_settings,new_settings,changed_by)
  values
    (v_new.feature_key,v_old.status,v_new.status,v_old.settings,v_new.settings,auth.uid());
  return jsonb_build_object('success',true,'feature_key',v_new.feature_key,
    'status',v_new.status,'updated_at',v_new.updated_at);
end;
$$;

create or replace function public.hwc_site_feature_state(p_feature_key text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  with recursive ancestors as (
    select f.feature_key,f.parent_key,f.status,0 as depth
    from public.site_feature_controls f
    where f.feature_key=p_feature_key
    union all
    select p.feature_key,p.parent_key,p.status,a.depth+1
    from public.site_feature_controls p
    join ancestors a on a.parent_key=p.feature_key
  )
  select case
    when not exists (select 1 from ancestors) then 'off'
    else coalesce(
      (select status from ancestors where status in ('off','coming_soon') order by depth asc limit 1),
      'on'
    )
  end;
$$;

revoke all on function public.hwc_site_control_list() from public, anon;
revoke all on function public.hwc_site_control_set(text,text,jsonb) from public, anon;
revoke all on function public.hwc_site_feature_state(text) from public, anon;
grant execute on function public.hwc_site_control_list() to authenticated;
grant execute on function public.hwc_site_control_set(text,text,jsonb) to authenticated;
grant execute on function public.hwc_site_feature_state(text) to authenticated;
grant execute on function public.hwc_site_feature_state(text) to anon;




-- Append-only audit access and safe restore to a previous saved state.
create or replace function public.hwc_site_control_history(p_feature_key text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_hewad_owner() then
    raise exception 'Site Control permission required.' using errcode='42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id',a.id,'feature_key',a.feature_key,'old_status',a.old_status,
      'new_status',a.new_status,'old_settings',a.old_settings,
      'new_settings',a.new_settings,'changed_at',a.changed_at
    ) order by a.changed_at desc,a.id desc)
    from public.site_feature_control_audit a
    where p_feature_key is null or a.feature_key=p_feature_key
  ),'[]'::jsonb);
end;
$$;

create or replace function public.hwc_site_control_restore(p_audit_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_audit public.site_feature_control_audit%rowtype;
  v_current public.site_feature_controls%rowtype;
  v_restored public.site_feature_controls%rowtype;
begin
  if auth.uid() is null or not public.is_hewad_owner() then
    raise exception 'Site Control permission required.' using errcode='42501';
  end if;
  select * into v_audit
  from public.site_feature_control_audit
  where id=p_audit_id;
  if not found then raise exception 'History record not found.'; end if;
  select * into v_current
  from public.site_feature_controls
  where feature_key=v_audit.feature_key
  for update;
  if not found then raise exception 'Feature no longer exists.'; end if;
  update public.site_feature_controls
    set status=coalesce(v_audit.old_status,'on'),
        settings=coalesce(v_audit.old_settings,'{}'::jsonb),
        updated_by=auth.uid(),
        updated_at=now()
    where feature_key=v_audit.feature_key
    returning * into v_restored;
  insert into public.site_feature_control_audit
    (feature_key,old_status,new_status,old_settings,new_settings,changed_by)
  values
    (v_restored.feature_key,v_current.status,v_restored.status,
     v_current.settings,v_restored.settings,auth.uid());
  return jsonb_build_object('success',true,'feature_key',v_restored.feature_key,
    'status',v_restored.status,'updated_at',v_restored.updated_at);
end;
$$;

revoke all on function public.hwc_site_control_history(text) from public, anon;
revoke all on function public.hwc_site_control_restore(bigint) from public, anon;
grant execute on function public.hwc_site_control_history(text) to authenticated;
grant execute on function public.hwc_site_control_restore(bigint) to authenticated;
