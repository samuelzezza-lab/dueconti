alter table public.prezzi_privati add column if not exists regime text not null default 'privato';
alter table public.prezzi_privati add constraint prezzi_privati_regime_check check(regime in ('privato','alpi'));
alter table public.tariffe_ssn add column if not exists tipo_tariffa text not null default 'tariffa_massima_ssn';
alter table public.tariffe_ssn add constraint tariffe_ssn_tipo_check check(tipo_tariffa in ('tariffa_massima_ssn','ticket_regionale'));
