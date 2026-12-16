-- Fonte obbligatoria anche per le prestazioni importate.
alter table public.prestazioni add column if not exists fonte_url text;
alter table public.prestazioni alter column fonte_url set not null;
alter table public.prestazioni add constraint prestazioni_fonte_url_check check (fonte_url ~ '^https?://');
alter table public.tempi_attesa add constraint tempi_attesa_rilevazione_unica unique (prestazione_id, regione, classe, periodo, tipo_rilevazione, fonte_url);
