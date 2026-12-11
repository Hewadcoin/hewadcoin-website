begin;
do $migration$
declare d text; wrapper_def text;
begin
  d := pg_get_functiondef('hewad_api.hdc_lookup_hewad_recipient(text)'::regprocedure);
  d := replace(d,$old$  elsif v_identifier ~ '^[0-9]{6,20}$' then
    select p.id,
           nullif(btrim(concat_ws(' ', p.first_name, p.last_name)), ''),
           p.email_verified,
           (u.email_confirmed_at is not null),
           p.account_status,
           p.kyc_status
      into v_recipient, v_name, v_email_verified, v_email_confirmed, v_account_status, v_kyc_status
      from public.profiles p
      join auth.users u on u.id = p.id
     where p.card_number = v_identifier
     limit 1;
  else
    return query select false, null::text, 'NOT_FOUND'::text;
    return;
  end if;$old$,$new$  else
    return query select false, null::text, 'NOT_FOUND'::text;
    return;
  end if;$new$);
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in recipient lookup'; end if; execute d;

  d := pg_get_functiondef('hewad_api.hdc_send_hewad(text,numeric,text)'::regprocedure);
  d := replace(d,$old$if v_identifier is null or length(v_identifier) < 3 or length(v_identifier) > 254 then
    raise exception 'Enter the recipient email or card number.';
  end if;$old$,$new$if v_identifier is null or position('@' in v_identifier)=0 or length(v_identifier)<6 or length(v_identifier)>254 then
    raise exception 'Enter a valid recipient email address.';
  end if;$new$);
  d := replace(d,$old$where (position('@' in v_identifier) > 0 and lower(coalesce(u.email, '')) = lower(v_identifier))
      or (v_identifier ~ '^[0-9]{6,20}$' and p.card_number = v_identifier)$old$,$new$where lower(coalesce(u.email,''))=lower(v_identifier)$new$);
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in hdc_send_hewad'; end if; execute d;

  d := pg_get_functiondef('hewad_api.hdc_send_hewad_v2(text,numeric,uuid,text)'::regprocedure);
  d := replace(d,$old$if v_identifier is null or length(v_identifier) < 6 or length(v_identifier) > 254 then
    raise exception 'Enter the recipient email or card number.';
  end if;$old$,$new$if v_identifier is null or position('@' in v_identifier)=0 or length(v_identifier)<6 or length(v_identifier)>254 then
    raise exception 'Enter a valid recipient email address.';
  end if;$new$);
  d := replace(d,$old$where (position('@' in v_identifier) > 0 and lower(coalesce(u.email, '')) = lower(v_identifier))
      or (v_identifier ~ '^[0-9]{6,20}$' and p.card_number = v_identifier)$old$,$new$where lower(coalesce(u.email,''))=lower(v_identifier)$new$);
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in hdc_send_hewad_v2'; end if; execute d;

  d := pg_get_functiondef('public.sync_kyc_status()'::regprocedure);
  d := replace(d,E'             card_number = coalesce(nullif(card_number, ''''), private.generate_unique_member_card_number()),\n','');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in sync_kyc_status'; end if; execute d;

  d := pg_get_functiondef('private.protect_profile_kyc_fields()'::regprocedure);
  d := replace(d,$old$    if pg_trigger_depth() <= 1 and new.card_number is distinct from old.card_number then
      raise exception 'Member card numbers cannot be changed manually.';
    end if;
$old$,$new$$new$);
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in KYC profile guard'; end if; execute d;

  d := pg_get_functiondef('private.hwc_admin_get_staking_position(uuid)'::regprocedure);
  d := replace(d,E'''referral_code'',pr.referral_code,''card_number'',pr.card_number,',E'''referral_code'',pr.referral_code,');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in admin staking detail'; end if; execute d;

  d := pg_get_functiondef('private.hwc_admin_list_staking_positions(text,text,text)'::regprocedure);
  d := replace(d,E'''referral'',''card''',E'''referral''');
  d := replace(d,E'pr.country,pr.referral_code,pr.card_number,',E'pr.country,pr.referral_code,');
  d := replace(d,E'   or (typ in (''all'',''card'') and coalesce(pr.card_number,'''') ilike ''%''||term||''%'')','');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in admin staking list'; end if; execute d;

  d := pg_get_functiondef('private.hwc_admin_position_management_details(uuid)'::regprocedure);
  d := replace(d,E'''kyc_status'',p.kyc_status,''card_number'',p.card_number,''referral_code'',p.referral_code,',E'''kyc_status'',p.kyc_status,''referral_code'',p.referral_code,');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in position detail'; end if; execute d;

  d := pg_get_functiondef('private.hwc_admin_position_management_list(text,text,text)'::regprocedure);
  d := replace(d,E'''referral'',''card''',E'''referral''');
  d := replace(d,E'p.province,p.account_status,p.kyc_status,p.card_number,p.referral_code,k.national_id_number,',E'p.province,p.account_status,p.kyc_status,p.referral_code,k.national_id_number,');
  d := replace(d,E'    or (typ in (''all'',''card'') and coalesce(p.card_number,'''') ilike ''%''||term||''%'')','');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in position list'; end if; execute d;

  d := pg_get_functiondef('private.hwc_admin_position_management_search(text,text)'::regprocedure);
  d := replace(d,E'''referral'',''card'',''country''',E'''referral'',''country''');
  d := replace(d,E'    ''card_number'',m.card_number,\n','');
  d := replace(d,E'      k.national_id_number,p.referral_code,p.card_number,p.mobile_number,',E'      k.national_id_number,p.referral_code,p.mobile_number,');
  d := replace(d,E'      or (typ=''card'' and coalesce(p.card_number,'''') ilike ''%''||term||''%'')\n','');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in position search'; end if; execute d;

  d := pg_get_functiondef('public.admin_bot_query(bigint,text,text)'::regprocedure);
  d := replace(d,E'p.mobile_number,p.referral_code,p.card_number,',E'p.mobile_number,p.referral_code,');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in admin bot query'; end if; execute d;

  d := pg_get_functiondef('public.hewad_bot_admin_query(bigint,text,text,text)'::regprocedure);
  d := replace(d,E'p.mobile_number,p.referral_code,p.card_number,',E'p.mobile_number,p.referral_code,');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in Hewad bot query'; end if; execute d;

  d := pg_get_functiondef('public.hwc_admin_referral_leader_detail(uuid)'::regprocedure);
  d := replace(d,E'''province'',p.province,''card_number'',p.card_number,''referral_code'',p.referral_code,',E'''province'',p.province,''referral_code'',p.referral_code,');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in referral leader detail'; end if; execute d;

  d := pg_get_functiondef('public.hwc_admin_referral_leaders(text,text)'::regprocedure);
  d := replace(d,E'           p.card_number::text AS card_number,\n','');
  d := replace(d,E'       OR (v_type IN (''card'',''card_number'') AND lower(coalesce(p.card_number::text,'''')) LIKE ''%'' || v_term || ''%'')\n','');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in referral leaders'; end if; execute d;

  d := pg_get_functiondef('public.hwc_um_search_users(text,text,integer,integer)'::regprocedure);
  d := replace(d,E'''all'',''name'',''fullname'',''card'',''email''',E'''all'',''name'',''fullname'',''email''');
  d := replace(d,E'p.country,p.mobile_number,p.card_number,k.national_id_number,',E'p.country,p.mobile_number,k.national_id_number,');
  d := replace(d,E' or coalesce(p.card_number,'''') ilike ''%''||term||''%''','');
  d := replace(d,E'   or (typ=''card'' and term is not null and coalesce(p.card_number,'''') ilike ''%''||term||''%'')\n','');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in User Management search'; end if; execute d;

  d := pg_get_functiondef('public.hwc_um_user_profile(uuid)'::regprocedure);
  d := replace(d,E',''card_number'',p.card_number','');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in User Management profile'; end if; execute d;

  d := pg_get_functiondef('public.hwc_account_deletion_create_request(uuid)'::regprocedure);
  d := replace(d,E'insert into private.account_deletion_requests(user_id,email,full_name,card_number,referral_code)\n  values(p_user_id,lower(u.email),nullif(btrim(concat_ws('' '',p.first_name,p.last_name)),''''),p.card_number,p.referral_code)',E'insert into private.account_deletion_requests(user_id,email,full_name,referral_code)\n  values(p_user_id,lower(u.email),nullif(btrim(concat_ws('' '',p.first_name,p.last_name)),''''),p.referral_code)');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in deletion request'; end if; execute d;

  d := pg_get_functiondef('public.hwc_account_deletion_finalize(uuid)'::regprocedure);
  d := replace(d,E'email=null,full_name=null,card_number=null,referral_code=null,',E'email=null,full_name=null,referral_code=null,');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in deletion finalize'; end if; execute d;

  d := pg_get_functiondef('public.hwc_admin_account_deletion_list(text,text,text)'::regprocedure);
  d := replace(d,E'''name'',''email'',''referral'',''card''',E'''name'',''email'',''referral''');
  d := replace(d,E'''email'',r.email,''full_name'',r.full_name,''card_number'',r.card_number,',E'''email'',r.email,''full_name'',r.full_name,');
  d := replace(d,E'        or (typ=''card'' and coalesce(r.card_number,'''') ilike ''%''||term||''%'')','');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in deletion list'; end if; execute d;

  d := pg_get_functiondef('public.admin_mgmt_search_users(text,text)'::regprocedure);
  d := replace(d,'referral_code text, card_number text, identity_verification','referral_code text, identity_verification');
  d := replace(d,'p.referral_code,p.card_number,','p.referral_code,');
  d := replace(d,E'''name'',''email'',''referral'',''card''',E'''name'',''email'',''referral''');
  d := replace(d,E' or (v_type=''card'' and p.card_number ilike ''%''||v_value||''%'')','');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in admin management search'; end if;
  drop function public.admin_mgmt_search_users(text,text);
  execute d;
  grant execute on function public.admin_mgmt_search_users(text,text) to authenticated;

  d := pg_get_functiondef('public.admin_search_users(text,text,integer,integer)'::regprocedure);
  d := replace(d,'kyc_status text, card_number text, created_at','kyc_status text, created_at');
  d := replace(d,'p.kyc_status::text,p.card_number::text,p.created_at','p.kyc_status::text,p.created_at');
  d := replace(d,'''all'',''name'',''referral'',''card'',''email''','''all'',''name'',''referral'',''email''');
  d := replace(d,E' or (v_type=''card'' and coalesce(p.card_number,'''') ilike ''%''||v_value||''%'')','');
  d := replace(d,E' or coalesce(p.card_number,'''') ilike ''%''||v_value||''%''','');
  d := replace(d,E' or coalesce(p.card_number,'''') ilike ''%''||t.token||''%''','');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in admin search'; end if;
  drop function public.admin_search_users(text,text,integer,integer);
  execute d;
  grant execute on function public.admin_search_users(text,text,integer,integer) to authenticated;

  d := pg_get_functiondef('public.hwc_find_duplicate_kyc_document(text,uuid)'::regprocedure);
  d := replace(d,', card_number text)',')');
  d := replace(d,', p.card_number'||E'\n',E'\n');
  d := replace(d,E'  left join public.profiles p on p.id = k.user_id\n','');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in duplicate KYC lookup'; end if;
  drop function public.hwc_find_duplicate_kyc_document(text,uuid);
  execute d;
  grant execute on function public.hwc_find_duplicate_kyc_document(text,uuid) to authenticated;

  d := pg_get_functiondef('private.hwc_ambassador_referral_tree()'::regprocedure);
  wrapper_def := pg_get_functiondef('public.hwc_ambassador_referral_tree()'::regprocedure);
  d := replace(d,'referral_code text, card_number text, country text','referral_code text, country text');
  d := replace(d,'p.referral_code,p.card_number,p.country','p.referral_code,p.country');
  d := replace(d,'t.referral_code,t.card_number,t.country','t.referral_code,t.country');
  if position('card_number' in d)>0 then raise exception 'Unremoved card ref in ambassador tree'; end if;
  wrapper_def := replace(wrapper_def,'referral_code text, card_number text, country text','referral_code text, country text');
  if position('card_number' in wrapper_def)>0 then raise exception 'Unremoved card ref in ambassador wrapper'; end if;
  drop function public.hwc_ambassador_referral_tree();
  drop function private.hwc_ambassador_referral_tree();
  execute d;
  execute wrapper_def;
  grant execute on function private.hwc_ambassador_referral_tree() to authenticated;
  grant execute on function public.hwc_ambassador_referral_tree() to authenticated;

  drop trigger if exists profiles_assign_member_card_number on public.profiles;
  drop function if exists public.assign_member_card_number();
  drop function if exists private.generate_unique_member_card_number();
  drop sequence if exists public.member_card_number_seq;
  alter table public.profiles drop column if exists card_number;
  alter table private.account_deletion_requests drop column if exists card_number;

  if exists (select 1 from pg_proc p where p.prokind in ('f','p') and pg_get_functiondef(p.oid) ilike '%card_number%')
  then raise exception 'One or more database functions still reference card_number; migration cancelled.'; end if;
end
$migration$;
commit;