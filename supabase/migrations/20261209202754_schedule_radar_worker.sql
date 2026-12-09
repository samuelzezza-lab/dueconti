do $$
declare v_job record;
begin
 for v_job in select jobid from cron.job where jobname='radar-worker-every-five-minutes' loop
  perform cron.unschedule(v_job.jobid);
 end loop;
 perform cron.schedule('radar-worker-every-five-minutes','*/5 * * * *',$job$
  select net.http_post(
   url := (select decrypted_secret from vault.decrypted_secrets where name='radar_project_url') || '/functions/v1/radar-worker',
   headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='radar_anon_jwt'),'apikey',(select decrypted_secret from vault.decrypted_secrets where name='radar_anon_jwt')),
   body := '{}'::jsonb, timeout_milliseconds := 10000
  );
 $job$);
end $$;
