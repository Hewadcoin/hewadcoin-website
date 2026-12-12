-- Restrict member writes to AFN proof fingerprint fields that they are meant to supply.
-- Proof identity, ownership, amount, request linkage, and timestamps cannot be edited.
REVOKE INSERT, UPDATE ON TABLE public.afn_deposit_proof_fingerprints FROM authenticated;
GRANT INSERT (user_id, request_id, amount_afn, proof_sha256, file_size)
  ON TABLE public.afn_deposit_proof_fingerprints TO authenticated;
GRANT UPDATE (analysis_summary)
  ON TABLE public.afn_deposit_proof_fingerprints TO authenticated;

-- Cache auth.uid() once per statement instead of evaluating it for each row.
DROP POLICY IF EXISTS "Members can add own AFN deposit proof fingerprints"
  ON public.afn_deposit_proof_fingerprints;
CREATE POLICY "Members can add own AFN deposit proof fingerprints"
  ON public.afn_deposit_proof_fingerprints FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Members can read own AFN deposit proof fingerprints"
  ON public.afn_deposit_proof_fingerprints;
CREATE POLICY "Members can read own AFN deposit proof fingerprints"
  ON public.afn_deposit_proof_fingerprints FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Members can update own AFN deposit proof analysis"
  ON public.afn_deposit_proof_fingerprints;
CREATE POLICY "Members can update own AFN deposit proof analysis"
  ON public.afn_deposit_proof_fingerprints FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
