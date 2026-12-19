grant select, update on public.hwc_chat to authenticated;
grant select, insert on public.hwc_chat_msg to authenticated;
revoke truncate on public.hwc_chat, public.hwc_chat_msg from anon, authenticated;