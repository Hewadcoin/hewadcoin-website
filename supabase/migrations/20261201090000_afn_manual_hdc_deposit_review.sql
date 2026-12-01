-- HEWAD COIN: manual AFN-to-HDC deposits with receipt upload and administrator approval.
-- This flow is isolated from the existing USDT/BSC deposit tables and functions.

create table if not exists public.afn_hdc_deposit_requests (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount_afn numeric(18,2) not null check (amount_afn > 0),
  fee_afn numeric(18,2) not null default 0 check (fee_afn >= 0),
  net_amount_afn numeric(18,2) not null check (net_amount_afn > 0),
  hdc_rate_afn numeric(20,8) not null check (hdc_rate_afn > 0),
  hdc_amount numeric(28,8) not null check (hdc_amount > 0),
  payment_method text not null default 'HesabPay' check (payment_method = 'HesabPay'),
  recipient_number text not null default '0766484932' check (recipient_number = '0766484932'),
  transaction_id text,
  receipt_path text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint afn_hdc_deposit_receipt_path_check check (length(trim(receipt_path)) between 8 and 500)
);

create index if not exists afn_hdc_deposit_requests_user_created_idx
  on public.afn_hdc_deposit_requests(user_id, created_at desc);
create index if not exists afn_hdc_deposit_requests_status_created_idx
  on public.afn_hdc_deposit_requests(status, created_at desc);
create unique index if not exists afn_hdc_deposit_requests_transaction_id_uidx
  on public.afn_hdc_deposit_requests(lower(transaction_id))
  where transaction_id is not null and length(trim(transaction_id)) > 0;

alter table public.afn_hdc_deposit_requests enable row level security;
drop policy if exists afn_hdc_deposit_requests_select_owner_or_admin on public.afn_hdc_deposit_requests;
create policy afn_hdc_deposit_requests_select_owner_or_admin
  on public.afn_hdc_deposit_requests for select to authenticated
  using (user_id = (select auth.uid()) or public.admin_mgmt_has_permission('deposit_management'));

revoke all on public.afn_hdc_deposit_requests from anon, authenticated;
grant select on public.afn_hdc_deposit_requests to authenticated;
grant all on public.afn_hdc_deposit_requests to service_role;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('afn-hdc-deposit-proofs','afn-hdc-deposit-proofs',false,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists afn_hdc_deposit_proofs_upload_owner on storage.objects;
create policy afn_hdc_deposit_proofs_upload_owner
  on storage.objects for insert to authenticated
  with check (
    bucket_id='afn-hdc-deposit-proofs'
    and (storage.foldername(name))[1]=(select auth.uid())::text
  );

drop policy if exists afn_hdc_deposit_proofs_read_owner_or_admin on storage.objects;
create policy afn_hdc_deposit_proofs_read_owner_or_admin
  on storage.objects for select to authenticated
  using (
    bucket_id='afn-hdc-deposit-proofs'
    and (
      (storage.foldername(name))[1]=(select auth.uid())::text
      or public.admin_mgmt_has_permission('deposit_management')
    )
  );

create or replace function public.hwc_afn_hdc_deposit_submit(
  p_request_id uuid,
  p_amount_afn numeric,
  p_transaction_id text,
  p_receipt_path text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user uuid := (select auth.uid());
  v_profile public.profiles%rowtype;
  v_settings public.afn_wallet_settings%rowtype;
  v_rate numeric(20,8);
  v_amount numeric(18,2);
  v_fee numeric(18,2) := 0;
  v_net numeric(18,2);
  v_hdc numeric(28,8);
  v_tx text;
begin
  if v_user is null then raise exception 'Please sign in first.'; end if;
  if p_request_id is null then raise exception 'Invalid deposit request.'; end if;
  if p_amount_afn is null or p_amount_afn <= 0 or p_amount_afn > 1000000000 then
    raise exception 'Enter a valid AFN amount.';
  end if;
  v_amount := round(p_amount_afn,2);
  if v_amount <= 0 then raise exception 'Enter a valid AFN amount.'; end if;
  v_tx := nullif(left(trim(coalesce(p_transaction_id,'')),120),'');
  if p_transaction_id is not null and length(trim(p_transaction_id)) > 120 then
    raise exception 'Transaction ID is too long.';
  end if;
  if p_receipt_path is null
    or p_receipt_path !~ ('^' || v_user::text || '/' || p_request_id::text || '\.(jpg|jpeg|png|webp)$') then
    raise exception 'Upload a valid payment screenshot first.';
  end if;
  if not exists (
    select 1 from storage.objects o
    where o.bucket_id='afn-hdc-deposit-proofs' and o.name=p_receipt_path
  ) then
    raise exception 'Payment screenshot was not uploaded.';
  end if;

  select * into v_profile from public.profiles where id=v_user;
  if not found or v_profile.kyc_status <> 'approved' or v_profile.account_status <> 'active' then
    raise exception 'An active account with approved KYC is required for AFN deposits.';
  end if;

  select * into v_settings from public.afn_wallet_settings where id=true;
  if not found or v_settings.usd_to_afn <= 0 or v_settings.hdc_to_usdt <= 0 then
    raise exception 'The HDC/AFN exchange rate is not configured.';
  end if;
  v_rate := round(v_settings.usd_to_afn * v_settings.hdc_to_usdt,8);
  v_net := round(v_amount - v_fee,2);
  v_hdc := round(v_net / v_rate,8);
  if v_hdc <= 0 then raise exception 'The calculated HDC amount is too small.'; end if;

  insert into public.afn_hdc_deposit_requests(
    id,user_id,amount_afn,fee_afn,net_amount_afn,hdc_rate_afn,hdc_amount,
    payment_method,recipient_number,transaction_id,receipt_path,status
  ) values (
    p_request_id,v_user,v_amount,v_fee,v_net,v_rate,v_hdc,
    'HesabPay','0766484932',v_tx,p_receipt_path,'pending'
  );

  insert into public.notifications(user_id,title,body,notification_type)
  values (
    v_user,
    'AFN deposit request submitted',
    'Your HesabPay payment receipt was submitted. Your HDC will be credited after administrator approval.',
    'deposit'
  );
  return jsonb_build_object(
    'success',true,
    'request_id',p_request_id,
    'amount_afn',v_amount,
    'fee_afn',v_fee,
    'net_amount_afn',v_net,
    'hdc_rate_afn',v_rate,
    'hdc_amount',v_hdc,
    'status','pending'
  );
end
$function$;

revoke all on function public.hwc_afn_hdc_deposit_submit(uuid,numeric,text,text) from public,anon;
grant execute on function public.hwc_afn_hdc_deposit_submit(uuid,numeric,text,text) to authenticated;

create or replace function public.hwc_admin_review_afn_hdc_deposit(
  p_request_id uuid,
  p_decision text,
  p_admin_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_admin uuid := (select auth.uid());
  v_request public.afn_hdc_deposit_requests%rowtype;
begin
  if v_admin is null or not public.admin_mgmt_has_permission('deposit_management') then
    raise exception 'Deposit management permission required.' using errcode='42501';
  end if;
  if p_request_id is null or p_decision is null or p_decision not in ('approve','reject') then
    raise exception 'Invalid AFN deposit review action.';
  end if;

  select * into v_request
  from public.afn_hdc_deposit_requests
  where id=p_request_id
  for update;
  if not found then raise exception 'AFN deposit request not found.'; end if;
  if v_request.status <> 'pending' then
    raise exception 'This AFN deposit request has already been reviewed.';
  end if;

  if p_decision='approve' then
    insert into public.wallets(user_id) values(v_request.user_id)
    on conflict(user_id) do nothing;
    update public.wallets
      set balance_hwc=coalesce(balance_hwc,0)+v_request.hdc_amount,updated_at=now()
      where user_id=v_request.user_id;
    insert into public.wallet_transactions(
      user_id,asset,amount,transaction_type,status,description,reference,created_by
    ) values (
      v_request.user_id,'HDC',v_request.hdc_amount,'deposit','completed',
      'AFN HesabPay deposit approved',v_request.id::text,v_admin
    );
    update public.afn_hdc_deposit_requests
      set status='approved',admin_note=nullif(left(trim(coalesce(p_admin_note,'')),1000),''),
          reviewed_by=v_admin,reviewed_at=now(),updated_at=now()
      where id=v_request.id;
    insert into public.notifications(user_id,title,body,notification_type)
    values (
      v_request.user_id,
      'AFN deposit approved',
      'Your AFN payment was approved. ' || v_request.hdc_amount::text || ' HDC has been credited to your wallet.',
      'deposit'
    );
  else
    update public.afn_hdc_deposit_requests
      set status='rejected',admin_note=nullif(left(trim(coalesce(p_admin_note,'')),1000),''),
          reviewed_by=v_admin,reviewed_at=now(),updated_at=now()
      where id=v_request.id;
    insert into public.notifications(user_id,title,body,notification_type)
    values (
      v_request.user_id,
      'AFN deposit rejected',
      'Your AFN deposit request was rejected. Please review the administrator note or contact support.',
      'deposit'
    );
  end if;

  return jsonb_build_object(
    'success',true,'request_id',v_request.id,'status',
    case when p_decision='approve' then 'approved' else 'rejected' end,
    'credited_hdc',case when p_decision='approve' then v_request.hdc_amount else 0 end
  );
end
$function$;

revoke all on function public.hwc_admin_review_afn_hdc_deposit(uuid,text,text) from public,anon;
grant execute on function public.hwc_admin_review_afn_hdc_deposit(uuid,text,text) to authenticated;
