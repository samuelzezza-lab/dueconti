do $$
begin
  if exists (select 1 from cron.job where jobname='energia-open-data-daily') then
    perform cron.unschedule((select jobid from cron.job where jobname='energia-open-data-daily' limit 1));
  end if;
end $$;

select cron.schedule(
  'energia-open-data-daily',
  '35 6 * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name='radar_project_url') || '/functions/v1/energia-open-data-import',
      headers := jsonb_build_object(
        'Content-Type','application/json',
        'Authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='radar_anon_jwt'),
        'apikey',(select decrypted_secret from vault.decrypted_secrets where name='radar_anon_jwt')
      ),
      body := '{}'::jsonb,
      timeout_milliseconds := 120000
    );
  $job$
);
