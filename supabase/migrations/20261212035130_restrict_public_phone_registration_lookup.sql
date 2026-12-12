-- This RPC reveals whether an arbitrary phone number belongs to an account.
-- The current website has no caller and production PostgREST logs show no use in 7 days.
-- Keep server-side access only; clients must not be able to enumerate phone numbers.
REVOKE ALL ON FUNCTION public.is_registration_mobile_registered(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_registration_mobile_registered(text) TO service_role;
