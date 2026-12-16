-- Requires pi_engine_project_url and pi_engine_worker_secret in Supabase Vault.
do $$
declare v_job record;
begin
 for v_job in select jobid from cron.job where jobname='portale-engine-every-five-minutes' loop
  perform cron.unschedule(v_job.jobid);
 end loop;
 perform cron.schedule('portale-engine-every-five-minutes','*/5 * * * *',$job$
  select net.http_post(
   url := (select decrypted_secret from vault.decrypted_secrets where name='pi_engine_project_url') || '/functions/v1/portale-engine-worker',
   headers := jsonb_build_object('Content-Type','application/json','x-engine-secret',(select decrypted_secret from vault.decrypted_secrets where name='pi_engine_worker_secret')),
   body := '{}'::jsonb,
   timeout_milliseconds := 15000
  );
 $job$);
end $$;
