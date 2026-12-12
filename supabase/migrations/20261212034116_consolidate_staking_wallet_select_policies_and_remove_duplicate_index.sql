-- These policies were permissive SELECT policies for the same role.
-- Consolidate their OR conditions without changing who can read each row.
DROP POLICY IF EXISTS "withdraw_management_read_staking_positions" ON public.staking_positions;
DROP POLICY IF EXISTS "staking_positions_select_owner_or_admin" ON public.staking_positions;
CREATE POLICY "staking_positions_select_owner_or_admin"
  ON public.staking_positions FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT public.admin_mgmt_has_permission('position_management'))
    OR (SELECT public.admin_mgmt_has_permission('withdraw_management'))
  );

DROP POLICY IF EXISTS "withdraw_management_read_wallets" ON public.wallets;
DROP POLICY IF EXISTS "wallets_select_owner_or_admin" ON public.wallets;
CREATE POLICY "wallets_select_owner_or_admin"
  ON public.wallets FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT public.admin_mgmt_has_permission('balance_management'))
    OR (SELECT public.admin_mgmt_has_permission('user_management'))
    OR (SELECT public.admin_mgmt_has_permission('withdraw_management'))
  );

-- Remove the identical lower-usage index; retain the matching higher-usage index.
DROP INDEX IF EXISTS public.staking_positions_maturity_idx;
