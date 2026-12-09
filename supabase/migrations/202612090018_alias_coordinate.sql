alter table public.prestazioni add column if not exists sinonimi text[] not null default '{}';
create extension if not exists pg_trgm;
create index if not exists prestazioni_sinonimi_gin_idx on public.prestazioni using gin(sinonimi);
create index if not exists prestazioni_alias_normalizzato_trgm_idx on public.prestazioni_alias using gin(alias_normalizzato gin_trgm_ops);
insert into public.prestazioni_alias(prestazione_id,alias_normalizzato)
select p.id,v.alias from (values
('rmn-encefalo-colonna','rmn'),('rmn-encefalo-colonna','risonanza'),('rmn-encefalo-colonna','rm'),
('tac-torace-addome','tac'),('tac-torace-addome','tc'),
('cardiologia-prima-visita-ecg','ecg'),('cardiologia-prima-visita-ecg','elettrocardiogramma'),
('gastroenterologia-gastroscopia','egds'),('gastroenterologia-gastroscopia','egd'),
('ecografia-addome-completo','eco addome'),('ecografia-addome-completo','ecografia addome'),
('psichiatria-prima-visita','psichiatra'),('psichiatria-prima-visita','visita psichiatrica')
) v(slug,alias) join public.prestazioni p on p.slug=v.slug
on conflict(alias_normalizzato) do nothing;
update public.prestazioni p set sinonimi=coalesce((select array_agg(distinct a.alias_normalizzato order by a.alias_normalizzato) from public.prestazioni_alias a where a.prestazione_id=p.id),'{}'::text[]);
alter table public.strutture add column if not exists lat double precision;
alter table public.strutture add column if not exists lng double precision;
do $$ begin
 if not exists(select 1 from pg_constraint where conname='strutture_lat_check') then alter table public.strutture add constraint strutture_lat_check check(lat is null or lat between -90 and 90); end if;
 if not exists(select 1 from pg_constraint where conname='strutture_lng_check') then alter table public.strutture add constraint strutture_lng_check check(lng is null or lng between -180 and 180); end if;
end $$;
create index if not exists strutture_coordinate_idx on public.strutture(lat,lng) where lat is not null and lng is not null;
