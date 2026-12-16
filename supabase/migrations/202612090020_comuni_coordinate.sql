create table if not exists public.comuni_coordinate (
 slug text primary key,
 nome text not null,
 provincia text not null,
 regione text not null,
 codice_istat_comune text,
 lat double precision not null check(lat between -90 and 90),
 lng double precision not null check(lng between -180 and 180),
 fonte text not null default 'OpenStreetMap Nominatim',
 fonte_url text not null,
 verificato_il timestamptz not null default now()
);
create index if not exists comuni_coordinate_istat_idx on public.comuni_coordinate(codice_istat_comune);
alter table public.comuni_coordinate enable row level security;
grant select on public.comuni_coordinate to anon;
create policy "read municipality coordinates" on public.comuni_coordinate for select to anon using(true);
grant insert,update on public.comuni_coordinate to service_role;
