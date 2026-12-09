alter table public.prestazioni drop constraint if exists prestazioni_tipo_check;
alter table public.prestazioni add constraint prestazioni_tipo_check check(tipo in ('visita','esame','procedura'));
