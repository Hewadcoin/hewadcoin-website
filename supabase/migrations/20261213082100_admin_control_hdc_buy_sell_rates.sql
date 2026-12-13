alter table public.exchange_rates
  add column if not exists buy_rate numeric,
  add column if not exists sell_rate numeric;

alter table public.exchange_rate_history
  add column if not exists old_buy_rate numeric,
  add column if not exists new_buy_rate numeric,
  add column if not exists old_sell_rate numeric,
  add column if not exists new_sell_rate numeric;

do $$
begin
  if not exists (select 1 from pg_constraint where conname='exchange_rates_buy_rate_check') then
    alter table public.exchange_rates add constraint exchange_rates_buy_rate_check check (buy_rate is null or buy_rate > 0);
  end if;
  if not exists (select 1 from pg_constraint where conname='exchange_rates_sell_rate_check') then
    alter table public.exchange_rates add constraint exchange_rates_sell_rate_check check (sell_rate is null or sell_rate > 0);
  end if;
end
$$;

create or replace function private.record_exchange_rate_history()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.base_asset = 'HDC' and new.quote_asset in ('USD', 'AFN') then
    if tg_op = 'INSERT' then
      insert into public.exchange_rate_history
        (base_asset, quote_asset, old_rate, new_rate,
         old_buy_rate, new_buy_rate, old_sell_rate, new_sell_rate,
         changed_by, changed_by_email)
      values
        (new.base_asset, new.quote_asset, null, new.rate,
         null, new.buy_rate, null, new.sell_rate,
         (select auth.uid()), (select auth.jwt() ->> 'email'));
    elsif new.rate is distinct from old.rate
       or new.buy_rate is distinct from old.buy_rate
       or new.sell_rate is distinct from old.sell_rate then
      insert into public.exchange_rate_history
        (base_asset, quote_asset, old_rate, new_rate,
         old_buy_rate, new_buy_rate, old_sell_rate, new_sell_rate,
         changed_by, changed_by_email)
      values
        (new.base_asset, new.quote_asset,
         case when new.rate is distinct from old.rate then old.rate else null end,
         case when new.rate is distinct from old.rate then new.rate else null end,
         case when new.buy_rate is distinct from old.buy_rate then old.buy_rate else null end,
         case when new.buy_rate is distinct from old.buy_rate then new.buy_rate else null end,
         case when new.sell_rate is distinct from old.sell_rate then old.sell_rate else null end,
         case when new.sell_rate is distinct from old.sell_rate then new.sell_rate else null end,
         (select auth.uid()), (select auth.jwt() ->> 'email'));
    end if;
  end if;
  return new;
end;
$function$;

create or replace function public.hwc_admin_set_hdc_prices(
  p_afn_rate numeric,
  p_usd_rate numeric
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required.';
  end if;
  if not public.admin_mgmt_has_permission('settings') then
    raise exception 'Settings permission required.';
  end if;
  if p_afn_rate is null or p_afn_rate <= 0 or p_afn_rate > 1000000000000
     or p_usd_rate is null or p_usd_rate <= 0 or p_usd_rate > 1000000000000 then
    raise exception 'Enter valid positive HDC prices in AFN and USD.';
  end if;

  perform public.admin_set_exchange_rate('AFN', p_afn_rate);
  perform public.admin_set_exchange_rate('USD', p_usd_rate);

  return jsonb_build_object('success', true, 'afn_rate', p_afn_rate, 'usd_rate', p_usd_rate);
end;
$function$;

create or replace function public.hwc_admin_save_buy_sell_rates(
  p_afn_buy numeric,
  p_afn_sell numeric,
  p_usd_buy numeric,
  p_usd_sell numeric
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_rows integer;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;
  if not public.admin_mgmt_has_permission('settings') then
    raise exception 'Settings permission required.';
  end if;
  if p_afn_buy is null or p_afn_buy <= 0
     or p_afn_sell is null or p_afn_sell <= 0
     or p_usd_buy is null or p_usd_buy <= 0
     or p_usd_sell is null or p_usd_sell <= 0 then
    raise exception 'All Buy & Sell rates must be greater than zero.';
  end if;

  update public.exchange_rates
     set buy_rate = p_afn_buy, sell_rate = p_afn_sell,
         updated_by = v_uid, updated_at = now()
   where base_asset = 'HDC' and quote_asset = 'AFN';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'The HDC/AFN exchange-rate record is missing.';
  end if;

  update public.exchange_rates
     set buy_rate = p_usd_buy, sell_rate = p_usd_sell,
         updated_by = v_uid, updated_at = now()
   where base_asset = 'HDC' and quote_asset = 'USD';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'The HDC/USD exchange-rate record is missing.';
  end if;

  return jsonb_build_object('success', true);
end;
$function$;

revoke all on function public.hwc_admin_set_hdc_prices(numeric,numeric) from public, anon;
grant execute on function public.hwc_admin_set_hdc_prices(numeric,numeric) to authenticated;
revoke all on function public.hwc_admin_save_buy_sell_rates(numeric,numeric,numeric,numeric) from public, anon;
grant execute on function public.hwc_admin_save_buy_sell_rates(numeric,numeric,numeric,numeric) to authenticated;