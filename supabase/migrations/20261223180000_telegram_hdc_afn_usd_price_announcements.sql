create or replace function private.hwc_enqueue_telegram_hdc_price_announcement()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_direction text;
  v_title text;
  v_body text;
  v_quote text;
begin
  if new.base_asset <> 'HDC'
     or new.quote_asset not in ('USD','AFN')
     or new.old_rate is null
     or new.new_rate is null
     or new.old_rate is not distinct from new.new_rate then
    return new;
  end if;

  v_quote := upper(new.quote_asset);
  v_direction := case when new.new_rate > new.old_rate then 'up' else 'down' end;
  v_title := case
    when v_direction = 'up' then '📈 HDC/'||v_quote||' Price Increased'
    else '📉 HDC/'||v_quote||' Price Decreased'
  end;
  v_body :=
    trim(to_char(new.old_rate, 'FM999999999999990.00000000')) ||
    ' '||v_quote||' → '||
    trim(to_char(new.new_rate, 'FM999999999999990.00000000')) ||
    ' '||v_quote||' per HDC';

  insert into public.notifications(user_id,title,body,notification_type,is_read)
  values(null,v_title,v_body,'system_announcement',false);

  return new;
end;
$function$;
