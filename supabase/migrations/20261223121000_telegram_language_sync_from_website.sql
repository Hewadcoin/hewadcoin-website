-- Keep the Telegram notification language synchronized with the authenticated website language.
grant update(language) on table public.telegram_account_links to authenticated;

drop policy if exists telegram_account_links_update_own_language on public.telegram_account_links;
create policy telegram_account_links_update_own_language
on public.telegram_account_links
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
