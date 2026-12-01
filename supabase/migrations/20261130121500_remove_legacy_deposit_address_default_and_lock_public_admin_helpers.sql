-- Prevent the legacy shared BSC deposit address from being used as a fallback.
-- Keep the column NOT NULL: every deposit request must carry the actual per-user
-- derived deposit address inserted by the confirmed treasury-sweep finalizer.
ALTER TABLE public.deposit_requests
  ALTER COLUMN deposit_address DROP DEFAULT;

-- Owner/admin identity helpers are only for authenticated RLS and privileged RPCs.
REVOKE ALL ON FUNCTION public.is_hewad_owner() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_hewad_owner() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_hewad_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_hewad_admin() TO authenticated, service_role;

-- This function is called by its table trigger, not through the Data API.
REVOKE ALL ON FUNCTION public.assign_member_card_number() FROM PUBLIC, anon, authenticated;
