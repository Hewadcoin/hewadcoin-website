-- KYC documents contain highly sensitive identity information.
-- Limit admin access to accounts with the dedicated KYC-management permission.
-- Users can still read/upload their own documents; Super Admin is included by
-- public.admin_mgmt_has_permission().
DROP POLICY IF EXISTS "KYC owners read own files or admin" ON storage.objects;
CREATE POLICY "KYC owners read own files or KYC admin"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'kyc-documents'
  AND (
    (storage.foldername(name))[1] = (SELECT auth.uid())::text
    OR public.admin_mgmt_has_permission('kyc_management')
  )
);

DROP POLICY IF EXISTS "KYC owners delete own files or admin" ON storage.objects;
CREATE POLICY "KYC owners delete own files or KYC admin"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'kyc-documents'
  AND (
    (storage.foldername(name))[1] = (SELECT auth.uid())::text
    OR public.admin_mgmt_has_permission('kyc_management')
  )
);
