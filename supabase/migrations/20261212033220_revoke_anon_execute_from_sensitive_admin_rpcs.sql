-- Restrict sensitive SECURITY DEFINER RPCs to signed-in users.
-- Their function bodies retain their existing owner/admin permission checks.
REVOKE EXECUTE ON FUNCTION public.admin_mgmt_search_users(text,text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_search_users(text,text,integer,integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.hwc_find_duplicate_kyc_document(text,uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.admin_mgmt_search_users(text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_search_users(text,text,integer,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.hwc_find_duplicate_kyc_document(text,uuid) TO authenticated;
