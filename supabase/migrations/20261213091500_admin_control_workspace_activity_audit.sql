-- Add audit coverage for Admin Control staking-plan and support-setting changes.
-- Existing financial, admin, KYC, gift, referral and staking-position audit triggers remain unchanged.

create or replace function private.hwc_capture_admin_control_workspace_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid := (select auth.uid());
  v_target uuid;
  v_actor_name text;
  v_actor_email text;
  v_actor_country text;
  v_target_name text;
  v_target_email text;
  v_is_owner boolean := false;
  v_section text;
  v_subsection text;
  v_operation text;
  v_summary text;
  v_status text := 'completed';
  v_result text := 'Successful';
  v_before jsonb := '{}'::jsonb;
  v_after jsonb := '{}'::jsonb;
  v_details jsonb := '{}'::jsonb;
  v_source_id text;
begin
  if v_actor is null then
    v_actor := nullif(coalesce(to_jsonb(new)->>'updated_by',
                               to_jsonb(new)->>'created_by',
                               to_jsonb(new)->>'replied_by'), '')::uuid;
  end if;
  if v_actor is null then
    return new;
  end if;

  v_is_owner := public.is_hewad_owner();
  if not v_is_owner and not exists (
    select 1 from public.admin_accounts aa
    where aa.user_id = v_actor and aa.status = 'active'
  ) then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if tg_table_name = 'staking_plans'
       and old.name is not distinct from new.name
       and old.asset is not distinct from new.asset
       and old.min_amount is not distinct from new.min_amount
       and old.max_amount is not distinct from new.max_amount
       and old.duration_days is not distinct from new.duration_days
       and old.apr_percent is not distinct from new.apr_percent
       and old.active is not distinct from new.active then
      return new;
    end if;
    if tg_table_name = 'support_tickets'
       and old.status is not distinct from new.status
       and old.admin_reply is not distinct from new.admin_reply
       and old.replied_by is not distinct from new.replied_by
       and old.replied_at is not distinct from new.replied_at then
      return new;
    end if;
    if tg_table_name = 'support_settings'
       and old.support_email is not distinct from new.support_email
       and old.telegram_contact_type is not distinct from new.telegram_contact_type
       and old.telegram_contact_value is not distinct from new.telegram_contact_value then
      return new;
    end if;
  end if;

  select nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''),
         u.email::text,
         p.country
    into v_actor_name, v_actor_email, v_actor_country
  from auth.users u
  left join public.profiles p on p.id = u.id
  where u.id = v_actor;
  v_actor_name := coalesce(v_actor_name, v_actor_email, 'Administrator');

  case tg_table_name
    when 'staking_plans' then
      v_section := 'Staking Management';
      v_subsection := 'Staking Plans';
      v_operation := case when tg_op = 'INSERT' then 'Staking Plan Created' else 'Staking Plan Updated' end;
      v_summary := v_operation || ': ' || coalesce(new.name, 'HDC Plan');
      v_source_id := new.id::text;
      if tg_op = 'UPDATE' then
        v_before := jsonb_build_object(
          'name', old.name, 'asset', old.asset, 'min_amount', old.min_amount,
          'max_amount', old.max_amount, 'duration_days', old.duration_days,
          'apr_percent', old.apr_percent, 'active', old.active
        );
      end if;
      v_after := jsonb_build_object(
        'name', new.name, 'asset', new.asset, 'min_amount', new.min_amount,
        'max_amount', new.max_amount, 'duration_days', new.duration_days,
        'apr_percent', new.apr_percent, 'active', new.active
      );
      v_details := jsonb_build_object('plan_id', new.id, 'plan_name', new.name);

    when 'support_tickets' then
      v_target := new.user_id;
      v_section := 'Support Management';
      v_subsection := 'Support Tickets';
      v_operation := case
        when tg_op = 'INSERT' then 'Support Ticket Created'
        when old.status is distinct from new.status then 'Support Ticket Status Updated'
        else 'Support Ticket Updated'
      end;
      v_summary := v_operation || ': ' || coalesce(new.subject, 'Support request');
      v_status := coalesce(new.status, 'open');
      v_result := 'Ticket ' || coalesce(new.status, 'updated');
      v_source_id := new.id::text;
      if tg_op = 'UPDATE' then
        v_before := jsonb_build_object('status', old.status);
      end if;
      v_after := jsonb_build_object('status', new.status);
      v_details := jsonb_build_object('ticket_id', new.id, 'subject', new.subject);

    when 'support_settings' then
      v_section := 'Support Management';
      v_subsection := 'Support Settings';
      v_operation := 'Support Contact Settings Updated';
      v_summary := 'Support contact settings updated';
      v_source_id := coalesce(to_jsonb(new)->>'id', 'settings');
      if tg_op = 'UPDATE' then
        v_before := jsonb_build_object(
          'support_email', old.support_email,
          'telegram_contact_type', old.telegram_contact_type
        );
      end if;
      v_after := jsonb_build_object(
        'support_email', new.support_email,
        'telegram_contact_type', new.telegram_contact_type
      );
      v_details := jsonb_build_object('updated_fields', jsonb_build_array('support_email','telegram_contact_type','telegram_contact_value'));

    else
      return new;
  end case;

  if v_target is not null then
    select nullif(trim(concat_ws(' ', p.first_name, p.last_name)), ''),
           u.email::text
      into v_target_name, v_target_email
    from auth.users u
    left join public.profiles p on p.id = u.id
    where u.id = v_target;
  end if;

  insert into public.admin_activity_logs(
    actor_user_id, actor_name, actor_email, actor_role, actor_country,
    section, subsection, operation, summary,
    target_user_id, target_name, target_email,
    before_value, after_value, status, result, details,
    source_table, source_record_id
  ) values (
    v_actor, v_actor_name, v_actor_email,
    case when v_is_owner then 'Super Admin' else 'Sub Admin' end,
    v_actor_country,
    v_section, v_subsection, v_operation, v_summary,
    v_target, v_target_name, v_target_email,
    v_before, v_after, v_status, v_result, v_details,
    tg_table_name, v_source_id
  );

  return new;
end;
$function$;

revoke all on function private.hwc_capture_admin_control_workspace_activity() from public, anon, authenticated;

drop trigger if exists hwc_capture_admin_control_workspace_activity on public.staking_plans;
create trigger hwc_capture_admin_control_workspace_activity
after insert or update on public.staking_plans
for each row execute function private.hwc_capture_admin_control_workspace_activity();

drop trigger if exists hwc_capture_admin_control_workspace_activity on public.support_tickets;
create trigger hwc_capture_admin_control_workspace_activity
after update on public.support_tickets
for each row execute function private.hwc_capture_admin_control_workspace_activity();

drop trigger if exists hwc_capture_admin_control_workspace_activity on public.support_settings;
create trigger hwc_capture_admin_control_workspace_activity
after insert or update on public.support_settings
for each row execute function private.hwc_capture_admin_control_workspace_activity();
