-- Allow administrator balance adjustments up to the wallet column's numeric precision.
-- Keep the existing positive-amount, admin authorization, reserved-funds, transaction and audit checks intact.
do $migration$
declare
  v_def text;
  v_old text := 'p_amount is null or p_amount<=0 or p_amount>1000000000';
  v_new text := 'p_amount is null or p_amount<=0';
begin
  v_def := pg_get_functiondef('private.admin_adjust_user_balance(uuid,text,text,numeric,text)'::regprocedure);
  if position(v_old in v_def)=0 then
    raise exception 'Could not locate the existing admin balance amount limit.';
  end if;
  v_def := replace(v_def,v_old,v_new);
  execute v_def;
end
$migration$;
