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
        (new.base_asset, new.quote_asset, old.rate, new.rate,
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