-- Anonymize personal blockchain wallet addresses when the owning member is unlinked.
alter table public.bsc_deposit_events alter column from_address drop not null;
alter table public.bsc_deposit_events alter column to_address drop not null;
alter table public.bsc_deposit_sweep_jobs alter column from_address drop not null;
create or replace function private.hwc_anonymize_bsc_event_address_on_user_unlink()
returns trigger language plpgsql set search_path to ''
as $function$
begin
  if old.user_id is not null and new.user_id is null then
    new.from_address := null;
    new.to_address := null;
  end if;
  return new;
end;
$function$;
drop trigger if exists hwc_anonymize_bsc_event_address_on_user_unlink on public.bsc_deposit_events;
create trigger hwc_anonymize_bsc_event_address_on_user_unlink
before update of user_id on public.bsc_deposit_events
for each row execute function private.hwc_anonymize_bsc_event_address_on_user_unlink();
create or replace function private.hwc_anonymize_bsc_sweep_address_on_user_unlink()
returns trigger language plpgsql set search_path to ''
as $function$
begin
  if old.user_id is not null and new.user_id is null then
    new.from_address := null;
  end if;
  return new;
end;
$function$;
drop trigger if exists hwc_anonymize_bsc_sweep_address_on_user_unlink on public.bsc_deposit_sweep_jobs;
create trigger hwc_anonymize_bsc_sweep_address_on_user_unlink
before update of user_id on public.bsc_deposit_sweep_jobs
for each row execute function private.hwc_anonymize_bsc_sweep_address_on_user_unlink();
