-- =============================================================================
-- RMPlatform · 0005 payment-reminder cron
-- Schedules the payment-reminders Edge Function to run on the 1st and 5th of
-- each month at 09:00 America/Managua (UTC-6 → 15:00 UTC).
--
-- Prereqs (set once per environment via the Supabase dashboard or CLI):
--   select vault.create_secret('<project-ref>.supabase.co', 'rm_supabase_host');
--   select vault.create_secret('<service-role-key>',        'rm_service_role_key');
--
-- To redeploy the schedule after editing, run:
--   select cron.unschedule('rm-payment-reminders-1st');
--   select cron.unschedule('rm-payment-reminders-5th');
-- then re-apply this migration.
-- =============================================================================

create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net  with schema extensions;

do $$
declare
  v_host         text;
  v_service_key  text;
  v_url          text;
  v_has_secrets  boolean;
begin
  select decrypted_secret into v_host
    from vault.decrypted_secrets where name = 'rm_supabase_host';
  select decrypted_secret into v_service_key
    from vault.decrypted_secrets where name = 'rm_service_role_key';

  v_has_secrets := v_host is not null and v_service_key is not null;

  if not v_has_secrets then
    raise notice 'Skipping reminder cron setup — vault secrets rm_supabase_host / rm_service_role_key are not set.';
    return;
  end if;

  v_url := 'https://' || v_host || '/functions/v1/payment-reminders';

  -- Remove any prior entries with the same name.
  perform cron.unschedule(jobname) from cron.job
    where jobname in ('rm-payment-reminders-1st', 'rm-payment-reminders-5th');

  perform cron.schedule(
    'rm-payment-reminders-1st',
    '0 15 1 * *',
    format($f$
      select net.http_post(
        url := %L,
        headers := jsonb_build_object(
          'Authorization', 'Bearer ' || %L,
          'Content-Type',  'application/json'
        ),
        body := jsonb_build_object('trigger', 'cron:1st')
      );
    $f$, v_url, v_service_key)
  );

  perform cron.schedule(
    'rm-payment-reminders-5th',
    '0 15 5 * *',
    format($f$
      select net.http_post(
        url := %L,
        headers := jsonb_build_object(
          'Authorization', 'Bearer ' || %L,
          'Content-Type',  'application/json'
        ),
        body := jsonb_build_object('trigger', 'cron:5th')
      );
    $f$, v_url, v_service_key)
  );
end $$;
