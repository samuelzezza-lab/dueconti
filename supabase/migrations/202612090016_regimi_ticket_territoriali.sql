create table if not exists public.regimi_ticket_territoriali (
 codice_territorio text primary key,
 territorio text not null,
 data_vigenza_da date,
 data_vigenza_a date,
 tetto_massimo_ricetta numeric(8,2),
 quota_fissa numeric(8,2),
 regole_esenzione jsonb not null default '{}'::jsonb,
 delibera_riferimento text not null default 'Delibera regionale in fase di verifica',
 fonte_url text,
 stato_verifica text not null default 'in_verifica' check (stato_verifica in ('in_verifica','verificata','da_aggiornare')),
 verificato_il timestamptz,
 note text
);
alter table public.regimi_ticket_territoriali enable row level security;
revoke all on public.regimi_ticket_territoriali from anon, authenticated;
grant select,insert,update on public.regimi_ticket_territoriali to service_role;
insert into public.regimi_ticket_territoriali(codice_territorio,territorio,delibera_riferimento,stato_verifica,note) values
('ABR','Abruzzo','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('BAS','Basilicata','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('CAL','Calabria','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('CAM','Campania','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('EMR','Emilia-Romagna','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('FVG','Friuli-Venezia Giulia','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('LAZ','Lazio','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('LIG','Liguria','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('LOM','Lombardia','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('MAR','Marche','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('MOL','Molise','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('PIE','Piemonte','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('PUG','Puglia','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('SAR','Sardegna','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('SIC','Sicilia','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('TOS','Toscana','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('PAB','Provincia Autonoma di Bolzano','Delibera regionale in fase di verifica','in_verifica','Disciplina provinciale autonoma: verificare la specifica deliberazione.'),
('PAT','Provincia Autonoma di Trento','Delibera regionale in fase di verifica','in_verifica','Disciplina provinciale autonoma: verificare la specifica deliberazione.'),
('UMB','Umbria','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('VDA','Valle d''Aosta','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.'),
('VEN','Veneto','Delibera regionale in fase di verifica','in_verifica','Non pubblicare importi finché non è acquisito e validato l''atto vigente.')
on conflict (codice_territorio) do nothing;
create table if not exists public.regimi_nazionali (
 id uuid primary key default gen_random_uuid(),
 codice_atto text not null unique,
 titolo text not null,
 fonte_url text not null,
 data_pubblicazione date,
 data_vigenza_da date,
 data_vigenza_a date,
 regole jsonb not null default '{}'::jsonb,
 stato_verifica text not null default 'verificata' check (stato_verifica in ('verificata','ufficiale_da_aggiornare','in_revisione')),
 created_at timestamptz not null default now()
);
alter table public.regimi_nazionali enable row level security;
revoke all on public.regimi_nazionali from anon, authenticated;
grant select,insert,update on public.regimi_nazionali to service_role;
insert into public.regimi_nazionali(codice_atto,titolo,fonte_url,data_pubblicazione,data_vigenza_da,regole,stato_verifica) values
('DM-SALUTE-2026-08-07','Decreto 7 agosto 2026 — tariffe assistenza specialistica ambulatoriale e protesica','https://www.gazzettaufficiale.it/atto/serie_generale/caricaDettaglioAtto/originario?atto.codiceRedazionale=26A04955&atto.dataPubblicazioneGazzetta=2026-09-19','2026-09-19','2026-09-21','{"decorrenza":"data_prescrizione","nota":"Nuove tariffe per prescrizioni emesse dal 21 settembre 2026; distinguere tariffa massima di riferimento dal ticket effettivo."}'::jsonb,'verificata'),
('DM-SALUTE-2026-06-26-PNGLA','Decreto 26 giugno 2026 — PNGLA 2026-2028','https://www.gazzettaufficiale.it/atto/serie_generale/caricaDettaglioAtto/originario?atto.codiceRedazionale=26A04113&atto.dataPubblicazioneGazzetta=2026-08-24','2026-08-24','2026-08-24','{"classi_priorita":["U","B","D","P"],"nota":"Percorso di tutela secondo PNGLA e attuazione regionale; verificare procedure aziendali e regionali prima di quantificare oneri."}'::jsonb,'verificata')
on conflict (codice_atto) do nothing;
