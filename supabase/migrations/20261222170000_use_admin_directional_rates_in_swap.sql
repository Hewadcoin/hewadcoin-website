-- Keep full administrator-entered decimal precision and apply the configured
-- directional HDC Buy/Sell price to USDT <-> HDC swaps.
ALTER TABLE public.exchange_rates
  ALTER COLUMN rate TYPE numeric USING rate::numeric;

DO $migration$
DECLARE
  v_def text;
  v_old_direct text := 'select rate into v_rate from public.exchange_rates
   where base_asset=v_base and quote_asset=v_quote and active=true order by updated_at desc limit 1;';
  v_new_direct text := 'select case when v_base=''HDC'' then coalesce(buy_rate,rate) else rate end into v_rate from public.exchange_rates
   where base_asset=v_base and quote_asset=v_quote and active=true order by updated_at desc limit 1;';
  v_old_inverse text := 'select 1/rate into v_rate from public.exchange_rates
     where base_asset=v_quote and quote_asset=v_base and active=true and rate>0 order by updated_at desc limit 1;';
  v_new_inverse text := 'select 1/case when v_quote=''HDC'' then coalesce(sell_rate,rate) else rate end into v_rate from public.exchange_rates
     where base_asset=v_quote and quote_asset=v_base and active=true
       and coalesce(case when v_quote=''HDC'' then sell_rate else rate end,0)>0
     order by updated_at desc limit 1;';
BEGIN
  v_def := pg_get_functiondef('private.hwc_convert_assets(text,text,numeric)'::regprocedure);

  IF position(v_old_direct in v_def)=0 OR position(v_old_inverse in v_def)=0 THEN
    RAISE EXCEPTION 'Could not locate the expected rate lookups in private.hwc_convert_assets; refusing to alter swap behavior.';
  END IF;

  v_def := replace(v_def,v_old_direct,v_new_direct);
  v_def := replace(v_def,v_old_inverse,v_new_inverse);

  IF position('coalesce(buy_rate,rate)' in v_def)=0
     OR position('coalesce(sell_rate,rate)' in v_def)=0 THEN
    RAISE EXCEPTION 'Directional administrator rate logic was not installed.';
  END IF;

  EXECUTE v_def;
END;
$migration$;
