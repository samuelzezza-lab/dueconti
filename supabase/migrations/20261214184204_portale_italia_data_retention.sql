create index if not exists pi_engine_monitors_expiry_idx on public.pi_engine_monitors(expires_at) where expires_at is not null;
create index if not exists pi_engine_observations_created_idx on public.pi_engine_observations(created_at);
do $$
declare v_job record;
begin
 for v_job in select jobid from cron.job where jobname='portale-engine-daily-cleanup' loop
  perform cron.unschedule(v_job.jobid);
 end loop;
 perform cron.schedule('portale-engine-daily-cleanup','30 3 * * *',$job$
  delete from public.pi_engine_monitors where expires_at is not null and expires_at <= now();
  delete from public.pi_engine_runs where started_at < now() - interval '90 days';
  delete from public.pi_engine_observations o
   where o.created_at < now() - interval '90 days'
     and not exists (select 1 from public.pi_engine_events e where e.observation_id=o.id);
 $job$);
end $$;
