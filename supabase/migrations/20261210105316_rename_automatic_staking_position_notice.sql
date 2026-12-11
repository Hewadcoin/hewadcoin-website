-- Rename the staking admin notice to reflect immediate member activation.
-- The function definition is read and patched dynamically so all existing
-- account, KYC, balance, ledger, and staking safeguards remain unchanged.
do $migration$
declare
  v_definition text;
begin
  v_definition := pg_get_functiondef('private.hwc_start_staking(uuid,numeric)'::regprocedure);
  if position('New HDC staking request' in v_definition) = 0 then
    raise exception 'Expected staking admin-notification title was not found; no change applied.';
  end if;
  v_definition := replace(v_definition, 'New HDC staking request', 'New HDC staking position');
  execute v_definition;
end;
$migration$;
