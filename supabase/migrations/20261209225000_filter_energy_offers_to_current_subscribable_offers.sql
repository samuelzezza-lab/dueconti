drop policy if exists energia_offerte_pubbliche_recenti on public.energia_offerte_open_data;
create policy energia_offerte_pubbliche_recenti on public.energia_offerte_open_data
for select to anon, authenticated
using (data_fonte >= current_date - 30 and (data_inizio is null or data_inizio <= now()) and (data_fine is null or data_fine >= now()) and sottoscrivibile_singolarmente is true);
create or replace view public.v_energia_offerte_pubbliche with (security_invoker = true) as
select commodity,codice_offerta,partita_iva_venditore,nome_offerta,tipo_cliente,tipo_prezzo,data_inizio,data_fine,durata_mesi,sottoscrivibile_singolarmente,zone,componenti,indici,condizioni,sconti,contatti,data_fonte,fonte_url,checksum_file,importato_il
from public.energia_offerte_open_data where data_fonte >= current_date - 30 and (data_inizio is null or data_inizio <= now()) and (data_fine is null or data_fine >= now()) and sottoscrivibile_singolarmente is true;
grant select on public.v_energia_offerte_pubbliche to anon, authenticated;
