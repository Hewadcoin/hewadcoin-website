create or replace function public.hwc_bot_get_daily_gift()
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $function$
declare
  v_code public.gift_codes%rowtype;
  v_amount numeric;
  v_code_text text;
  v_enabled boolean;
  v_last_sequence bigint;
begin
  if public.hwc_site_feature_state('dashboard.gift') is distinct from 'on'
     or public.hwc_site_feature_state('site.gift.daily') is distinct from 'on' then
    raise exception 'Daily Gift is temporarily unavailable.' using errcode='55000';
  end if;

  perform pg_advisory_xact_lock(hashtext('hewad-daily-gift-global'));

  select reward_amount,enabled into v_amount,v_enabled
  from public.daily_gift_settings where id=true;

  if v_enabled is false then
    raise exception 'Telegram Bot Gift Code is OFF.' using errcode='55000';
  end if;
  if v_amount is null then v_amount:=8; end if;

  select * into v_code
  from public.gift_codes
  where gift_type='daily' and active=true
    and starts_at <= now() and expires_at > now()
  order by created_at desc
  limit 1
  for update;

  if not found then
    select coalesce(max((regexp_match(upper(code), '^HDC-COIN-K([0-9]+)$'))[1]::bigint),0)
      into v_last_sequence
    from public.gift_codes
    where gift_type='daily';

    v_code_text := 'HDC-Coin-K' || (coalesce(v_last_sequence,0)+1)::text;
    while exists(select 1 from public.gift_codes where code=v_code_text) loop
      v_last_sequence := coalesce(v_last_sequence,0)+1;
      v_code_text := 'HDC-Coin-K' || (v_last_sequence+1)::text;
    end loop;

    insert into public.gift_codes(code,asset,reward_amount,starts_at,expires_at,max_claims,active,created_by,gift_type)
    values(v_code_text,'HDC',v_amount,now(),now()+interval '24 hours',null,true,null,'daily')
    returning * into v_code;
  end if;

  return jsonb_build_object(
    'code',v_code.code,
    'date',(now() at time zone 'Asia/Kabul')::date,
    'expires_at',v_code.expires_at
  );
end
$function$;