alter table public.strutture add column if not exists coordinate_fonte text;
alter table public.strutture add column if not exists coordinate_url text;
alter table public.strutture add column if not exists coordinate_verificato_il timestamptz;
