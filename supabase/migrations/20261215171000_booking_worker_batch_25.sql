create or replace function public.booking_dequeue_job() returns table(message_id bigint,job_id uuid)
language plpgsql security definer set search_path=pg_catalog,public,pgmq
as $$
begin
 return query
 select q.msg_id,(q.message->>'job_id')::uuid
 from pgmq.read('booking_jobs',30,25) q;
end;
$$;
revoke all on function public.booking_dequeue_job() from public,anon,authenticated;
grant execute on function public.booking_dequeue_job() to service_role;
