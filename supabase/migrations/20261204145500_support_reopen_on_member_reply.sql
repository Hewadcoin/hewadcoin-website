create or replace function public.hwc_support_reopen_on_member_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.sender_role = 'member' then
    update public.support_tickets
       set status = 'open',
           admin_reply = null,
           replied_by = null,
           replied_at = null,
           updated_at = now()
     where id = new.ticket_id
       and user_id = new.sender_id
       and status <> 'closed';
  end if;
  return new;
end;
$$;
revoke all on function public.hwc_support_reopen_on_member_message() from public, anon, authenticated;
drop trigger if exists hwc_support_reopen_on_member_message on public.support_messages;
create trigger hwc_support_reopen_on_member_message
after insert on public.support_messages
for each row execute function public.hwc_support_reopen_on_member_message();
