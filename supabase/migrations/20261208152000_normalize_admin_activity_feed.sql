-- Normalize event outcomes independently from the state of the reviewed business record.
update public.admin_activity_logs
set status='completed', result=coalesce(nullif(result,''),'Successful')
where status in ('approved','active','restored','blocked','held','deleted','reset','unblock_pending','unlock_pending');

-- Global staking profit/loss batches apply to the eligible member population, not one target user.
update public.admin_activity_logs
set target_name='All Members'
where source_table='staking_daily_batches' and target_user_id is null
  and (target_name is null or target_name='Member');
