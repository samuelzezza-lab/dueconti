-- Permanently remove only the product-price tracker cron schedules.
do $$
declare v_job_id bigint;
begin
 for v_job_id in select jobid from cron.job where jobname in ('portale-product-price-worker-every-five-minutes','portale-product-alert-worker-every-minute') loop
  perform cron.unschedule(v_job_id);
 end loop;
end $$;
