drop policy if exists documenti_prova_public_read on public.documenti_prova;
revoke all on table public.documenti_prova from public, anon, authenticated;

revoke all on table public.operatori from public, anon, authenticated;
grant select (id,nome,tipo_operatore,sito_web,descrizione,stato,fonte_id,fonte_url,verificato,verificato_il) on public.operatori to anon, authenticated;

revoke all on table public.operatori_servizi from public, anon, authenticated;
grant select (id,operatore_id,sede_id,servizio_id,descrizione_offerta,condizioni_sintesi,url_dettaglio,stato,fonte_id,verificato) on public.operatori_servizi to anon, authenticated;

revoke all on table public.sedi_operatori from public, anon, authenticated;
grant select (id,operatore_id,nome_sede,indirizzo,comune,provincia,regione,telefono,url_prenotazione,stato,fonte_id,fonte_url,verificato,verificato_il) on public.sedi_operatori to anon, authenticated;

revoke all on table public.operatori_categorie from public, anon, authenticated;
grant select (operatore_id,categoria_id) on public.operatori_categorie to anon, authenticated;

revoke all on table public.servizi_catalogo from public, anon, authenticated;
grant select (id,categoria_id,codice,nome,descrizione,unita_comparazione,attributi_comparabilita,attivo,fonte_id) on public.servizi_catalogo to anon, authenticated;

revoke all on table public.categorie_servizi from public, anon, authenticated;
grant select (id,codice,nome,descrizione,attiva,ordine) on public.categorie_servizi to anon, authenticated;

revoke all on table public.osservazioni_prezzi from public, anon, authenticated;
grant select (id,operatore_servizio_id,importo,importo_min,importo_max,valuta,unita,tipo_prezzo,regime,frequenza,include,esclude,condizioni,rilevato_il,pubblicato_il,valido_da,valido_a,stato_verifica,fonte_id,fonte_url) on public.osservazioni_prezzi to anon, authenticated;

revoke all on table public.osservazioni_disponibilita from public, anon, authenticated;
grant select (id,operatore_servizio_id,tipo,valore_numero,unita,data_disponibilita,periodo_riferimento,metodologia,rilevato_il,valido_a,stato_verifica,fonte_id,fonte_url) on public.osservazioni_disponibilita to anon, authenticated;
