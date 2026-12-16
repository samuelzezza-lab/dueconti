-- Allinea il modulo di adesione alle sei categorie pubbliche della piattaforma.
-- Migrazione additiva: nessuna candidatura esistente viene modificata o eliminata.
alter table public.richieste_adesione_operatori
  drop constraint if exists richieste_adesione_operatori_categoria_check;

alter table public.richieste_adesione_operatori
  add constraint richieste_adesione_operatori_categoria_check
  check (categoria in ('sanita','dentisti','veterinari','auto','casa','energia'));
