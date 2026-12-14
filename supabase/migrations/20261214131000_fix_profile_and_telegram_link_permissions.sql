-- Restore the member's own Telegram-link status and unlink actions.
-- The Edge Function remains responsible for creating links with service-role access.
BEGIN;

ALTER TABLE public.telegram_account_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.telegram_account_links FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON TABLE public.telegram_account_links TO authenticated;

DROP POLICY IF EXISTS telegram_account_links_select_own ON public.telegram_account_links;
CREATE POLICY telegram_account_links_select_own
  ON public.telegram_account_links
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS telegram_account_links_delete_own ON public.telegram_account_links;
CREATE POLICY telegram_account_links_delete_own
  ON public.telegram_account_links
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

COMMIT;
