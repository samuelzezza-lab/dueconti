-- Sei categorie MVP Radar Italia. Migrazione additiva: nessuna categoria o riga esistente viene eliminata.
insert into public.categorie_servizi (codice,nome,descrizione,attiva,ordine)
values ('veterinari','Veterinari','Visite, prevenzione, esami e prestazioni veterinarie.',true,30)
on conflict (codice) do update set nome=excluded.nome, descrizione=excluded.descrizione, attiva=true, ordine=excluded.ordine;

update public.categorie_servizi set ordine = case codice
  when 'sanita' then 10 when 'dentisti' then 20 when 'veterinari' then 30
  when 'auto' then 40 when 'casa' then 50 when 'energia' then 60 else ordine end
where codice in ('sanita','dentisti','veterinari','auto','casa','energia');

insert into public.servizi_catalogo (categoria_id,codice,nome,descrizione,unita_comparazione,attributi_comparabilita,attivo)
select c.id, v.codice, v.nome, v.descrizione, 'prestazione', v.attributi, true
from public.categorie_servizi c
cross join (values
 ('visita-veterinaria-generale','Visita veterinaria generale','Visita clinica di base; confrontare specie, durata e inclusioni.','{"specie":true,"durata":true,"inclusioni":true}'::jsonb),
 ('vaccinazione-animale','Vaccinazione','Confrontare vaccino, specie, dose e visita inclusa.','{"vaccino":true,"specie":true,"visita_inclusa":true}'::jsonb),
 ('esami-sangue-veterinari','Esami del sangue','Confrontare pannello, numero di parametri e modalità di prelievo.','{"pannello":true,"parametri":true,"prelievo":true}'::jsonb),
 ('radiografia-veterinaria','Radiografia veterinaria','Confrontare distretto, numero di proiezioni e sedazione inclusa.','{"distretto":true,"proiezioni":true,"sedazione":true}'::jsonb),
 ('ecografia-veterinaria','Ecografia veterinaria','Confrontare distretto anatomico e referto incluso.','{"distretto":true,"referto":true}'::jsonb),
 ('sterilizzazione-cane-gatto','Sterilizzazione cane/gatto','Confrontare specie, peso, sesso, anestesia e controlli inclusi.','{"specie":true,"peso":true,"sesso":true,"anestesia":true,"controlli":true}'::jsonb),
 ('microchip-animali','Microchip e registrazione','Confrontare dispositivo, applicazione e registrazione anagrafica.','{"microchip":true,"registrazione":true}'::jsonb),
 ('visita-veterinaria-domicilio','Visita veterinaria a domicilio','Confrontare zona, uscita, durata e prestazioni incluse.','{"zona":true,"uscita":true,"durata":true}'::jsonb),
 ('pronto-soccorso-veterinario','Pronto soccorso veterinario','Confrontare fascia oraria, triage e costi di accesso separatamente.','{"fascia_oraria":true,"triage":true,"accesso":true}'::jsonb),
 ('detartrasi-veterinaria','Detartrasi veterinaria','Confrontare anestesia, esami preoperatori e controlli inclusi.','{"anestesia":true,"esami_preoperatori":true,"controlli":true}'::jsonb)
) as v(codice,nome,descrizione,attributi) on true
where c.codice='veterinari'
and not exists (select 1 from public.servizi_catalogo s where s.categoria_id=c.id and s.codice=v.codice);
