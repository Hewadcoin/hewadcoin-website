-- Enforce the HDC transfer minimum using the live administrator-controlled HDC/USD rate.
-- Apply to both the current idempotent RPC and the legacy transfer RPC.
DO $migration$
DECLARE
  v_send text;
  v_legacy text;
  v_check text := E'  select er.rate into v_usd_rate\n    from public.exchange_rates er\n   where er.base_asset = ''HDC'' and er.quote_asset = ''USD'' and er.active\n   order by er.updated_at desc\n   limit 1;\n  if v_usd_rate is null or v_usd_rate <= 0 then\n    raise exception ''HDC/USD rate is unavailable. Please try again later.'';\n  end if;\n  if v_gross * v_usd_rate < 2 then\n    raise exception ''Minimum HDC transfer is the amount equivalent to 2 USD.'';\n  end if;\n';
BEGIN
  v_send := pg_get_functiondef('hewad_api.hdc_send_hewad_v2(text,numeric,uuid,text)'::regprocedure);
  v_send := replace(v_send, '  v_net numeric(30,8);', '  v_net numeric(30,8);' || chr(10) || '  v_usd_rate numeric(30,8);');
  v_send := replace(v_send, '  v_gross := round(p_amount, 8);', '  v_gross := round(p_amount, 8);' || chr(10) || v_check);
  IF position('v_usd_rate numeric(30,8)' in v_send) = 0
     OR position('v_gross * v_usd_rate < 2' in v_send) = 0 THEN
    RAISE EXCEPTION 'HDC v2 minimum-transfer guard was not applied.';
  END IF;
  EXECUTE v_send;

  v_legacy := pg_get_functiondef('hewad_api.hdc_send_hewad(text,numeric,text)'::regprocedure);
  v_legacy := replace(v_legacy, '  v_net numeric(30,8);', '  v_net numeric(30,8);\n  v_usd_rate numeric(30,8);');
  v_legacy := replace(v_legacy, '  v_gross := round(p_amount, 8);', '  v_gross := round(p_amount, 8);\n' || v_check);
  IF position('v_usd_rate numeric(30,8)' in v_legacy) = 0
     OR position('v_gross * v_usd_rate < 2' in v_legacy) = 0 THEN
    RAISE EXCEPTION 'Legacy HDC minimum-transfer guard was not applied.';
  END IF;
  EXECUTE v_legacy;
END
$migration$;
