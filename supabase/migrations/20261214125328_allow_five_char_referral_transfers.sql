-- Keep short existing referral codes valid in the secure HDC recipient lookup and transfer RPC.
DO $migration$
DECLARE
  v_lookup text;
  v_send text;
BEGIN
  v_lookup := pg_get_functiondef('hewad_api.hdc_lookup_hewad_recipient(text)'::regprocedure);
  v_lookup := replace(v_lookup, 'length(v_identifier) < 6', 'length(v_identifier) < 5');
  v_lookup := replace(v_lookup, 'length(v_identifier)<6', 'length(v_identifier)<5');
  IF position('length(v_identifier) < 5' in v_lookup) = 0
     AND position('length(v_identifier)<5' in v_lookup) = 0 THEN
    RAISE EXCEPTION 'Recipient lookup minimum-length update was not applied.';
  END IF;
  EXECUTE v_lookup;

  v_send := pg_get_functiondef('hewad_api.hdc_send_hewad_v2(text,numeric,uuid,text)'::regprocedure);
  v_send := replace(v_send, 'length(v_identifier) < 6', 'length(v_identifier) < 5');
  v_send := replace(v_send, 'length(v_identifier)<6', 'length(v_identifier)<5');
  IF position('length(v_identifier) < 5' in v_send) = 0
     AND position('length(v_identifier)<5' in v_send) = 0 THEN
    RAISE EXCEPTION 'HDC transfer minimum-length update was not applied.';
  END IF;
  EXECUTE v_send;
END
$migration$;
