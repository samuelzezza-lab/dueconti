alter table public.prezzi_privati add column if not exists fonte_id uuid references public.fonti(id);
alter table public.tariffari_watch add column if not exists checksum_nuovo text;
alter table public.tariffari_watch add column if not exists revisione_stato text not null default 'attivo'
 check(revisione_stato in ('attivo','revisione_richiesta','sospeso'));
grant all on public.prestazioni_alias,public.tariffari_watch to service_role;
grant all on public.prestazioni,public.strutture,public.prezzi_privati,public.fonti,public.import_batch to service_role;
revoke all on public.prestazioni_alias,public.tariffari_watch from anon,authenticated;
