create table if not exists public.pi_engine_push_subscriptions (
 id uuid primary key default gen_random_uuid(),
 monitor_id uuid not null references public.pi_engine_monitors(id) on delete cascade,
 endpoint text not null check (endpoint ~ '^https://' and char_length(endpoint) <= 2048),
 endpoint_hash text not null check (char_length(endpoint_hash)=64),
 p256dh text not null check (char_length(p256dh) between 80 and 100),
 auth text not null check (char_length(auth) between 20 and 30),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique (monitor_id, endpoint_hash)
);
create index if not exists pi_engine_push_subscriptions_monitor_idx on public.pi_engine_push_subscriptions(monitor_id);
alter table public.pi_engine_push_subscriptions enable row level security;
revoke all on public.pi_engine_push_subscriptions from public, anon, authenticated;
grant all on public.pi_engine_push_subscriptions to service_role;

create or replace function public.pi_engine_store_vapid_keys(p_public_key text,p_private_key text)
returns boolean language plpgsql security definer set search_path=public,vault,pg_temp as $$
begin
 if length(p_public_key) not between 80 and 100 or length(p_private_key) not between 40 and 50 then
  raise exception 'invalid_vapid_key_length';
 end if;
 if exists(select 1 from vault.secrets where name in ('pi_engine_vapid_public_key','pi_engine_vapid_private_key')) then
  return false;
 end if;
 perform vault.create_secret(p_public_key,'pi_engine_vapid_public_key');
 perform vault.create_secret(p_private_key,'pi_engine_vapid_private_key');
 return true;
end;
$$;
revoke all on function public.pi_engine_store_vapid_keys(text,text) from public,anon,authenticated;
grant execute on function public.pi_engine_store_vapid_keys(text,text) to service_role;

create or replace function public.pi_engine_get_vapid_keys()
returns table(public_key text,private_key text)
language sql security definer set search_path=public,vault,pg_temp as $$
 select
  (select decrypted_secret from vault.decrypted_secrets where name='pi_engine_vapid_public_key' limit 1),
  (select decrypted_secret from vault.decrypted_secrets where name='pi_engine_vapid_private_key' limit 1)
$$;
revoke all on function public.pi_engine_get_vapid_keys() from public,anon,authenticated;
grant execute on function public.pi_engine_get_vapid_keys() to service_role;
