create schema if not exists private;

create table if not exists private.samuel_auth_usernames (
  username text primary key check (username ~ '^[a-z0-9][a-z0-9._-]{2,23}$'),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  login_email text not null unique,
  display_name text not null check (char_length(trim(display_name)) between 3 and 24),
  recovery_code_hash text not null check (length(recovery_code_hash) = 64),
  created_at timestamptz not null default now()
);
alter table private.samuel_auth_usernames enable row level security;
revoke all on table private.samuel_auth_usernames from public, anon, authenticated;

create table if not exists private.samuel_auth_rate_limits (
  bucket text primary key,
  window_started_at timestamptz not null default now(),
  attempts integer not null default 0 check (attempts >= 0)
);
alter table private.samuel_auth_rate_limits enable row level security;
revoke all on table private.samuel_auth_rate_limits from public, anon, authenticated;

create or replace function public.samuel_auth_rate_limit(p_bucket text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = ''
as $function$
declare v_attempts integer;
begin
  if p_bucket is null or length(p_bucket) > 160 or p_limit < 1 or p_window_seconds < 1 then
    raise exception 'Invalid rate limit parameters.';
  end if;
  insert into private.samuel_auth_rate_limits as current_bucket(bucket, window_started_at, attempts)
  values (p_bucket, pg_catalog.now(), 1)
  on conflict (bucket) do update
    set attempts = case when current_bucket.window_started_at <= pg_catalog.now() - pg_catalog.make_interval(secs => p_window_seconds) then 1 else current_bucket.attempts + 1 end,
        window_started_at = case when current_bucket.window_started_at <= pg_catalog.now() - pg_catalog.make_interval(secs => p_window_seconds) then pg_catalog.now() else current_bucket.window_started_at end
  returning attempts into v_attempts;
  delete from private.samuel_auth_rate_limits where window_started_at < pg_catalog.now() - interval '2 days';
  return v_attempts <= p_limit;
end
$function$;

create or replace function public.samuel_auth_register_username(p_username text, p_auth_user_id uuid, p_login_email text, p_display_name text, p_recovery_code_hash text)
returns void language plpgsql security definer set search_path = ''
as $function$
begin
  insert into private.samuel_auth_usernames(username, auth_user_id, login_email, display_name, recovery_code_hash)
  values (pg_catalog.lower(pg_catalog.btrim(p_username)), p_auth_user_id, p_login_email, pg_catalog.btrim(p_display_name), p_recovery_code_hash);
end
$function$;

create or replace function public.samuel_auth_lookup_username(p_username text)
returns table(login_email text, auth_user_id uuid, recovery_code_hash text)
language sql stable security definer set search_path = ''
as $function$
  select u.login_email, u.auth_user_id, u.recovery_code_hash
  from private.samuel_auth_usernames u
  where u.username = pg_catalog.lower(pg_catalog.btrim(p_username))
  limit 1;
$function$;

create or replace function public.samuel_auth_delete_username(p_username text, p_auth_user_id uuid)
returns void language sql security definer set search_path = ''
as $function$
  delete from private.samuel_auth_usernames
  where username = pg_catalog.lower(pg_catalog.btrim(p_username)) and auth_user_id = p_auth_user_id;
$function$;

create or replace function public.samuel_auth_rotate_recovery_code(p_username text, p_expected_hash text, p_new_hash text)
returns boolean language plpgsql security definer set search_path = ''
as $function$
begin
  update private.samuel_auth_usernames set recovery_code_hash = p_new_hash
  where username = pg_catalog.lower(pg_catalog.btrim(p_username)) and recovery_code_hash = p_expected_hash;
  return found;
end
$function$;

revoke all on function public.samuel_auth_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.samuel_auth_register_username(text, uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.samuel_auth_lookup_username(text) from public, anon, authenticated;
revoke all on function public.samuel_auth_delete_username(text, uuid) from public, anon, authenticated;
revoke all on function public.samuel_auth_rotate_recovery_code(text, text, text) from public, anon, authenticated;

grant execute on function public.samuel_auth_rate_limit(text, integer, integer) to service_role;
grant execute on function public.samuel_auth_register_username(text, uuid, text, text, text) to service_role;
grant execute on function public.samuel_auth_lookup_username(text) to service_role;
grant execute on function public.samuel_auth_delete_username(text, uuid) to service_role;
grant execute on function public.samuel_auth_rotate_recovery_code(text, text, text) to service_role;
