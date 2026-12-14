-- A random secret is created in Supabase Vault only once; it is never committed to Git.
do $$
begin
 if not exists (select 1 from vault.secrets where name='pi_engine_worker_secret') then
  perform vault.create_secret(encode(gen_random_bytes(32),'hex'),'pi_engine_worker_secret');
 end if;
end $$;
create or replace function public.pi_engine_get_worker_secret()
returns text
language sql
security definer
set search_path = public, vault, pg_temp
as $$
 select decrypted_secret from vault.decrypted_secrets where name='pi_engine_worker_secret' limit 1
$$;
revoke all on function public.pi_engine_get_worker_secret() from public, anon, authenticated;
grant execute on function public.pi_engine_get_worker_secret() to service_role;
