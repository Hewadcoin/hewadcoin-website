-- The watcher reads assigned deposit addresses directly through the service-role client.
grant select on public.bsc_deposit_addresses to service_role;