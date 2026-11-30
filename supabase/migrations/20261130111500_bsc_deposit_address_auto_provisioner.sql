-- HEWAD COIN: background provisioning for every approved and active member.
-- The service-only candidate reader never exposes profile data to browser clients.
create or replace function public.hwc_list_bsc_deposit_address_candidates(p_limit integer default 50)
returns table(user_id uuid)
language sql
security definer
set search_path = ''
as $function$
  select p.id
    from public.profiles p
    left join public.bsc_deposit_addresses a on a.user_id = p.id
   where p.kyc_status = 'approved'
     and p.account_status = 'active'
     and (a.user_id is null or a.address is null or a.address !~ '^0x[a-fA-F0-9]{40}$')
   order by p.updated_at asc, p.id
   limit greatest(1, least(coalesce(p_limit, 50), 100));
$function$;

revoke all on function public.hwc_list_bsc_deposit_address_candidates(integer) from public, anon, authenticated;
grant execute on function public.hwc_list_bsc_deposit_address_candidates(integer) to service_role;

-- Run once per minute. The function authenticates with the existing Vault-backed
-- BSC watcher secret and uses only the server-side BSC_DEPOSIT_XPUB.
select cron.schedule(
  'hewad-bsc-deposit-address-provisioner',
  '* * * * *',
  $job$
    select net.http_post(
      url := 'https://qjclffmzkqfgqbbawhaz.supabase.co/functions/v1/hewad-bsc-deposit-provisioner',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name='bsc_deposit_watcher_secret')
      ),
      body := '{}'::jsonb
    );
  $job$
)
where not exists (
  select 1 from cron.job where jobname = 'hewad-bsc-deposit-address-provisioner'
);
