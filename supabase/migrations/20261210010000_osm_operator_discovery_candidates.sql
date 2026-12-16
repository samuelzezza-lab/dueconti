-- Candidate discovery from OpenStreetMap. Candidates are NOT public listings until verified.
create table if not exists public.radar_candidati_operatori (
 id uuid primary key default gen_random_uuid(),
 osm_type text not null check (osm_type in ('node','way','relation')),
 osm_id bigint not null,
 categoria text not null check (categoria in ('sanita','dentisti','veterinari','auto','casa','energia')),
 comune text not null,
 codice_istat_comune text not null check (codice_istat_comune ~ '^[0-9]{6}$'),
 nome text,
 indirizzo text,
 cap text,
 sito_web text,
 telefono text,
 lat double precision,
 lng double precision,
 osm_tags jsonb not null default '{}'::jsonb,
 fonte_url text not null,
 fonte_licenza text not null default 'ODbL-1.0',
 attribuzione text not null default '© OpenStreetMap contributors',
 stato text not null default 'da_verificare' check (stato in ('da_verificare','verificato','scartato')),
 prima_rilevazione_il timestamptz not null default now(),
 ultima_rilevazione_il timestamptz not null default now(),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(osm_type,osm_id,categoria)
);
create index if not exists radar_candidati_comune_categoria_idx
 on public.radar_candidati_operatori(codice_istat_comune,categoria,stato);
create index if not exists radar_candidati_stato_idx
 on public.radar_candidati_operatori(stato,ultima_rilevazione_il desc);
alter table public.radar_candidati_operatori enable row level security;
revoke all on public.radar_candidati_operatori from anon,authenticated;
grant all on public.radar_candidati_operatori to service_role;

create table if not exists public.radar_discovery_cursore (
 id integer primary key check(id=1),
 prossimo_rank integer not null default 1 check(prossimo_rank between 1 and 100),
 ultimo_batch_il timestamptz,
 ultimo_risultato jsonb not null default '{}'::jsonb
);
insert into public.radar_discovery_cursore(id,prossimo_rank)
values(1,1) on conflict(id) do nothing;
alter table public.radar_discovery_cursore enable row level security;
revoke all on public.radar_discovery_cursore from anon,authenticated;
grant all on public.radar_discovery_cursore to service_role;

-- Cache the one-off municipality geocoding result; recurring discovery must not geocode again.
alter table public.comuni_coordinate add column if not exists osm_relation_id bigint;
