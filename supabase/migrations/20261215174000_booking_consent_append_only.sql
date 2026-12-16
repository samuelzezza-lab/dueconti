create or replace function public.prevent_booking_consent_log_mutation()
returns trigger language plpgsql set search_path=pg_catalog
as $$ begin raise exception 'consent_log_is_append_only'; end $$;
drop trigger if exists consent_logs_append_only on public.consent_logs;
create trigger consent_logs_append_only before update or delete on public.consent_logs
for each row execute function public.prevent_booking_consent_log_mutation();
revoke update,delete,truncate on public.consent_logs from public,anon,authenticated,service_role;
grant insert,select on public.consent_logs to service_role;
