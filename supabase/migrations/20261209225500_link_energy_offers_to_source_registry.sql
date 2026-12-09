alter table public.energia_offerte_open_data add column if not exists fonte_id uuid references public.fonti(id);
update public.energia_offerte_open_data e set fonte_id=f.id from public.fonti f where f.ente='ARERA / Acquirente Unico' and f.titolo='Portale Offerte — offerte elettricità e gas' and e.fonte_id is null;
alter table public.energia_offerte_open_data alter column fonte_id set not null;
create index if not exists energia_offerte_fonte_id_idx on public.energia_offerte_open_data(fonte_id);
create or replace view public.v_energia_offerte_pubbliche with (security_invoker = true) as
select commodity,codice_offerta,partita_iva_venditore,nome_offerta,tipo_cliente,tipo_prezzo,data_inizio,data_fine,durata_mesi,sottoscrivibile_singolarmente,zone,componenti,indici,condizioni,sconti,contatti,data_fonte,fonte_url,checksum_file,importato_il,fonte_id
from public.energia_offerte_open_data where data_fonte >= current_date - 30 and (data_inizio is null or data_inizio <= now()) and (data_fine is null or data_fine >= now()) and sottoscrivibile_singolarmente is true;
grant select on public.v_energia_offerte_pubbliche to anon, authenticated;
