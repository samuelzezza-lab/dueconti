create or replace function public.pi_engine_claim_due_monitors(p_limit integer default 25)
returns setof public.pi_engine_monitors
language plpgsql security definer set search_path = public, pg_temp
as $$
begin
 return query
 with due as (
  select id from public.pi_engine_monitors
  where status='active' and next_check_at <= now()
    and (expires_at is null or expires_at > now())
  order by next_check_at asc
  for update skip locked
  limit greatest(1,least(coalesce(p_limit,25),100))
 )
 update public.pi_engine_monitors m
 set next_check_at=now()+make_interval(mins=>greatest(5,least(m.interval_minutes,1440))),
     updated_at=now()
 from due where m.id=due.id returning m.*;
end;
$$;
revoke all on function public.pi_engine_claim_due_monitors(integer) from public, anon, authenticated;
grant execute on function public.pi_engine_claim_due_monitors(integer) to service_role;
