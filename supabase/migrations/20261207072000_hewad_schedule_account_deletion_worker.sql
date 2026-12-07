-- Run the permanent-deletion worker every five minutes.
-- The request signature is HMACed in PostgreSQL; the Vault key is never sent in the HTTP request.
select cron.schedule(
  'hewad-account-deletion-worker',
  '*/5 * * * *',
  $job$
  do $worker$
  declare
    v_timestamp text := extract(epoch from now())::bigint::text;
    v_body text := '{"action":"process"}';
    v_secret text;
    v_signature text;
  begin
    select decrypted_secret into v_secret
      from vault.decrypted_secrets
      where name='hewad_account_deletion_worker_secret'
      limit 1;
    if v_secret is null then raise exception 'Deletion worker HMAC secret is unavailable.'; end if;
    v_signature := encode(extensions.hmac(convert_to(v_timestamp||'.'||v_body,'UTF8'),convert_to(v_secret,'UTF8'),'sha256'),'hex');
    perform net.http_post(
      url:='https://qjclffmzkqfgqbbawhaz.supabase.co/functions/v1/hewad-account-deletion-worker',
      headers:=jsonb_build_object('Content-Type','application/json','x-deletion-timestamp',v_timestamp,'x-deletion-signature',v_signature),
      body:=v_body::jsonb,
      timeout_milliseconds:=10000
    );
  end;
  $worker$;
  $job$
);
