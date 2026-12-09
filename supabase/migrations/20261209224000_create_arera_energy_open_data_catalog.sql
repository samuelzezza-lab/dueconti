create table if not exists public.energia_offerte_open_data (
  id uuid primary key default gen_random_uuid(),
  commodity text not null check (commodity in ('E','G','D')),
  codice_offerta text not null,
  partita_iva_venditore text not null,
  nome_offerta text,
  tipo_cliente text,
  tipo_prezzo text,
  data_inizio timestamptz,
  data_fine timestamptz,
  durata_mesi integer,
  sottoscrivibile_singolarmente boolean,
  zone jsonb not null default '{}'::jsonb,
  componenti jsonb not null default '[]'::jsonb,
  indici jsonb not null default '[]'::jsonb,
  condizioni jsonb not null default '[]'::jsonb,
  sconti jsonb not null default '[]'::jsonb,
  contatti jsonb not null default '{}'::jsonb,
  data_fonte date not null,
  fonte_url text not null,
  checksum_file text not null,
  importato_il timestamptz not null default now(),
  unique (commodity,codice_offerta,partita_iva_venditore,data_fonte)
);
create index if not exists energia_offerte_data_fonte_idx on public.energia_offerte_open_data(data_fonte desc);
create index if not exists energia_offerte_validita_idx on public.energia_offerte_open_data(data_fine);
create index if not exists energia_offerte_commodity_idx on public.energia_offerte_open_data(commodity,data_fonte desc);
alter table public.energia_offerte_open_data enable row level security;
drop policy if exists energia_offerte_pubbliche_recenti on public.energia_offerte_open_data;
create policy energia_offerte_pubbliche_recenti on public.energia_offerte_open_data for select to anon, authenticated using (data_fonte >= current_date - 30 and (data_fine is null or data_fine >= now()));
create or replace view public.v_energia_offerte_pubbliche with (security_invoker = true) as
select commodity,codice_offerta,partita_iva_venditore,nome_offerta,tipo_cliente,tipo_prezzo,data_inizio,data_fine,durata_mesi,sottoscrivibile_singolarmente,zone,componenti,indici,condizioni,sconti,contatti,data_fonte,fonte_url,checksum_file,importato_il
from public.energia_offerte_open_data where data_fonte >= current_date - 30 and (data_fine is null or data_fine >= now());
grant select on public.v_energia_offerte_pubbliche to anon, authenticated;
