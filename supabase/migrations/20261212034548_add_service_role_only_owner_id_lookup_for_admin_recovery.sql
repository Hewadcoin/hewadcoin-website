-- Resolve the active owner account dynamically for the protected recovery endpoint.
-- Only the server-side service_role may execute this SECURITY DEFINER function.
CREATE OR REPLACE FUNCTION public.hwc_get_hewad_owner_user_id()
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT u.id
  FROM auth.users AS u
  WHERE lower(u.email) = 'hewadcoin@gmail.com'
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.hwc_get_hewad_owner_user_id() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hwc_get_hewad_owner_user_id() TO service_role;
