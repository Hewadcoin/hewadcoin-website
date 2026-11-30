-- HEWAD COIN: activate accounts when their KYC application is approved.
-- Preserve every non-pending account state (for example suspended/blocked).
create or replace function public.hwc_sync_profile_kyc_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  update public.profiles
     set kyc_status = new.status,
         account_status = case
           when new.status = 'approved'
            and account_status in ('pending', 'under_review')
             then 'active'
           else account_status
         end,
         updated_at = now()
   where id = new.user_id;
  return new;
end;
$function$;

-- Repair legacy accounts that already have approved KYC but were left pending.
update public.profiles
   set account_status = 'active',
       updated_at = now()
 where kyc_status = 'approved'
   and account_status in ('pending', 'under_review');
