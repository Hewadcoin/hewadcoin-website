create or replace function public.hwc_chat_search(p_type text, p_q text)
returns table(user_id uuid, name text, email text, referral_code text)
language plpgsql stable security definer set search_path to '' as $f$
begin
  if not public.hwc_chat_admin() then raise exception 'not allowed'; end if;
  if length(trim(p_q))<2 then return; end if;
  return query
  select x.id, x.nm, x.em, x.rc from (
    select u.id, u.email::text em,
      coalesce(nullif(to_jsonb(p)->>'full_name',''), u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', u.email::text) nm,
      p.referral_code::text rc
    from auth.users u
    left join public.profiles p on coalesce(to_jsonb(p)->>'user_id', to_jsonb(p)->>'id')=u.id::text
  ) x
  where strpos(lower(coalesce(case p_type when 'email' then x.em when 'name' then x.nm when 'code' then x.rc end,'')), lower(trim(p_q)))>0
  limit 20;
end $f$;
revoke all on function public.hwc_chat_search(text,text) from public, anon;
grant execute on function public.hwc_chat_search(text,text) to authenticated;