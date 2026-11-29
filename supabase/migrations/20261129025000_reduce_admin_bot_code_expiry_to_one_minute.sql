create or replace function public.admin_bot_generate_code(p_user_id uuid)
returns table(access_code text, expires_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
declare v_code text; v_expiry timestamptz := now() + interval '1 minute'; v_user_exists boolean;
begin
 if not public.is_hewad_owner() then raise exception 'Only the Super Admin can generate Bot Access Codes.' using errcode='42501'; end if;
 if p_user_id is null or p_user_id = auth.uid() then raise exception 'Choose a valid staff account.'; end if;
 select exists(select 1 from auth.users where id=p_user_id) into v_user_exists;
 if not v_user_exists then raise exception 'Website user not found.'; end if;
 update public.admin_bot_access_codes set used_at=coalesce(used_at,now()) where user_id=p_user_id and used_at is null;
 loop
  v_code := ((mod(('x'||substr(encode(extensions.gen_random_bytes(16),'hex'),1,15))::bit(60)::bigint,9000000000)+1000000000)::bigint)::text;
  exit when not exists(select 1 from public.admin_bot_access_codes where code_hash=encode(extensions.digest(v_code,'sha256'),'hex'));
 end loop;
 insert into public.admin_bot_access_codes(user_id,code_hash,expires_at,created_by)
 values(p_user_id,encode(extensions.digest(v_code,'sha256'),'hex'),v_expiry,auth.uid());
 insert into public.admin_audit_logs(actor_user_id,target_user_id,action,details)
 values(auth.uid(),p_user_id,'admin_bot_access_code_generated',jsonb_build_object('expires_at',v_expiry,'code_last_four',right(v_code,4)));
 return query select v_code,v_expiry;
end;
$$;