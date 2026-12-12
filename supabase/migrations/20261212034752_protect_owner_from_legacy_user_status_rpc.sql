CREATE OR REPLACE FUNCTION public.admin_set_account_status(p_user_id uuid, p_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF NOT public.admin_mgmt_has_permission('user_management') THEN
    RAISE EXCEPTION 'Administrator access required.' USING errcode='42501';
  END IF;

  IF p_user_id = public.hwc_get_hewad_owner_user_id() THEN
    RAISE EXCEPTION 'The owner account cannot be changed through User Management.' USING errcode='42501';
  END IF;

  IF p_status NOT IN ('pending','active','suspended','restricted') THEN
    RAISE EXCEPTION 'Invalid account status.';
  END IF;

  UPDATE public.profiles
  SET account_status = p_status, updated_at = now()
  WHERE id = p_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found.';
  END IF;
END;
$function$;
