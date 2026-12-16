# Fonti e copertura delle sei categorie Radar Italia

## Regole di pubblicazione
- Un servizio a catalogo non è un operatore verificato.
- Un operatore verificato non implica che esista un prezzo o una disponibilità.
- Prezzi pubblicati solo con stato di verifica valido, data di rilevazione, condizioni, fonte e riuso commerciale espressamente consentito.
- I feed attivi devono avere licenza, termini, modalità tecniche e riuso commerciale confermati. I feed non autorizzati restano disabilitati.
- Nessuno scraping di pagine HTML o acquisizione massiva di albi professionali quando i termini non lo consentono.
- Le fonti con dati scaduti o aggiornamento incerto non possono alimentare disponibilità correnti.

## Stato per categoria

| Categoria | Catalogo attuale | Operatori pubblicabili | Prezzi pubblicabili | Fonte di validazione / dati | Limite attuale |
|---|---:|---:|---|---|---|
| Sanità | 32 servizi | 0 | 0 | AGENAS — Piattaforma Nazionale Liste di Attesa; Ministero Salute — nomenclatori e tariffe SSN; elenchi ASL e strutture | Nel database esistono 5 operatori e 31 servizi associati, ma le fonti degli operatori risultano ancora `non_valutato` sul riuso commerciale: non sono esposti pubblicamente. La PNLA AGENAS pubblica indicatori aggregati su prenotazioni, classi di priorità, tempi medi e volumi, alimentati periodicamente da Regioni e Province autonome: non equivale a disponibilità CUP in tempo reale per singola struttura. Il Ministero pubblica nomenclatori e tariffe nazionali SSN (in vigore dal 21/09/2026), che non sono prezzi privati né ticket individuali. La pagina ministeriale delle strutture riporta il periodo ASL 2010–2026, ma il file scaricabile delle strutture di ricovero consultato è riferito alle strutture attive al 01/03/2023; non va presentato come elenco aggiornato al 2026. Per dati statistici ASL resta disponibile il dataset IODL 2.0 aggiornato al 21/05/2024 e riferito al 2022. |
| Dentisti | 9 servizi | 0 | 0 | FNOMCeO e OMCeO territoriali | FNOMCeO consente la consultazione per informazione/interesse pubblico ma vieta esplicitamente uso commerciale, copia e redistribuzione dell'Albo: usarlo solo come collegamento esterno per verifica puntuale dell'iscrizione, mai per importare o ripubblicare i record. OMCeO Torino pubblica CSV aggiornati al 22/09/2026, ma la licenza del singolo file va verificata e la copertura è solo provinciale. Nessun listino nazionale aperto. |
| Veterinari | 10 servizi | 0 | 0 | FNOVI — Anagrafe delle strutture veterinarie; FNOVI Albo; Open Data Ministero Salute | L'Anagrafe FNOVI dichiara di essere un servizio ufficiale georeferenziato, con strutture registrate e verifica dell'Ordine territoriale, aggiornato in tempo reale. È una fonte utile per la verifica e per indirizzare gli utenti alla ricerca originale; non è stata verificata una licenza che autorizzi l'estrazione e il riuso commerciale dei record in Radar Italia. I dataset ministeriali aperti su farmaci e distributori non sono un elenco di cliniche veterinarie né contengono listini o agende. |
| Auto | 5 servizi | 0 | 0 | MIT — Officine Autorizzate dalla Motorizzazione | Il MIT indica circa 79 € per la revisione presso officina autorizzata e 45 € per la tariffa N046 presso Motorizzazione (pagina modificata 28/11/2025; importo officina indicativo). Il riferimento è pubblicato nella pagina Auto con fonte e data, senza confonderlo con prezzi di manutenzione. Il dataset MIT delle officine è CC BY 4.0 ma ultimo aggiornamento 04/03/2022 e frequenza irregolare: non usarlo per dichiarare attività corrente senza ricontrollo. Riguarda solo centri autorizzati alle revisioni, non tutte le officine. |
| Casa | 4 servizi | 0 | 0 | Regione Piemonte — Prezzario opere pubbliche 2026; Camere di Commercio e requisiti DM 37/08 | La Regione Piemonte rende consultabile il prezzario 2026 (CSV/XLS/XML/PDF) per materiali, manodopera, noli e lavorazioni in edilizia e impiantistica. È un benchmark per opere e lavori pubblici, non un listino di artigiani né un prezzo medio per consumatori. La pagina ufficiale non chiarisce da sola i diritti di riuso commerciale dei singoli file: Radar Italia mostra quindi un collegamento alla fonte, senza importare o ripubblicare i valori come tariffe private. Restano 0 operatori e 0 prezzi privati verificati. Non esiste ancora un registro nazionale aperto e riutilizzabile di operatori/prezzi/slot; non importare imprese da directory commerciali senza accordo.
| Luce e gas | 6 servizi | n/a (feed venditori ARERA) | 3.208 | ARERA / Acquirente Unico — Open Data XML | Importazione reale del 09/12/2026: 6.140 offerte (3.406 luce, 2.695 gas, 39 dual). Vista pubblica: 1.744 luce, 1.445 gas, 19 dual per clienti domestici, sottoscrivibili, recenti e valide. Job automatico giornaliero; licenza CC-BY 4.0. Il calcolatore stima solo la parte vendita delle offerte fisse monorarie e non la bolletta completa. È attivo il monitoraggio anonimo delle variazioni, con aggiornamento eventi ogni 60 secondi a pagina aperta, senza email o push. |

## Riferimenti ufficiali verificati
- ARERA, Portale Offerte: https://www.arera.it/consumatori/il-portale-offerte
- ARERA / Acquirente Unico, Open Data ufficiali (XML/CSV, CC-BY 4.0): https://www.ilportaleofferte.it/portaleOfferte/it/open-data.page
- Regolamento ARERA, art. 13.2 (CC-BY 4.0 o equivalente): https://www.arera.it/fileadmin/allegati/docs/18/51-18_Allegato_A__valido_dall_1_aprile_2026.pdf
- ARERA, dati sulle offerte disponibili: https://www.arera.it/dati-e-statistiche/dettaglio/offerte-commerciali-disponibili
- MIT, revisione periodica veicoli (45 € tariffa N046 presso Motorizzazione; circa 79 € presso officine autorizzate; pagina modificata 28/11/2025): https://mit.gov.it/revisione-periodica-veicoli\n- MIT, Officine Autorizzate dalla Motorizzazione (CC BY 4.0; aggiornamento del dataset consultato 04/03/2022): https://dati.mit.gov.it/catalog/dataset/officine-autorizzate-dalla-motorizzazione
- FNOMCeO, Albo Unico Nazionale (consultazione pubblica per interesse pubblico; uso commerciale, copia e redistribuzione vietati): https://albounico.fnomceo.it/
- OMCeO Torino, Open Data Albi professionali (CSV odontoiatri, aggiornamento dichiarato 22/09/2026; verificare i termini del singolo file): https://omceo-to.it/albi-professionali/
- FNOVI, Anagrafe delle strutture veterinarie (consultazione pubblica; verifica territoriale dichiarata; nessun riuso massivo presunto): https://www.struttureveterinarie.it/
- FNOVI, ricerca Albo veterinari: https://fnovi.it/albi-e-iscritti/ricerca-iscritti-per-ambiti-professionali
- Ministero Salute, catalogo Open Data (Italian Open Data License v2.0; verificare ogni dataset): https://www.dati.salute.gov.it/?tag=Veterinari
- Ministero della Salute, elenco ASL e strutture di ricovero: periodo ASL 2010–2026, ma il file delle strutture di ricovero pubbliche e private consultato è esplicitamente riferito al 01/03/2023; non considerarlo un registro 2026: https://www.salute.gov.it/new/it/banche-dati/elenco-aziende-sanitarie-locali-e-strutture-di-ricovero/\n- Ministero della Salute, dataset nazionale «Strutture e attività ASL» (CSV/XML/JSON, Italian Open Data Licence v2.0; aggiornamento 21/05/2024, anno di riferimento 2022): https://www.dati.salute.gov.it/it/dataset/strutture-e-attivita-asl/ — il dataset contiene caratteristiche organizzative e indicatori aggregati delle ASL, non tariffe o disponibilità in tempo reale.
- AGENAS, Piattaforma Nazionale Liste di Attesa: indicatori periodici aggregati su prenotazioni, priorità, tempi e volumi; non è un'agenda CUP in tempo reale: https://www.portaletrasparenzaservizisanitari.it/consulta-i-tempi-di-attesa/
- Ministero della Salute, nomenclatori e tariffe nazionali delle prestazioni SSN (aggiornamento 19/09/2026; tariffe SSN, non prezzi privati): https://www.salute.gov.it/new/it/tema/programmazione-e-finanziamento-del-ssn/tariffari-nazionali-delle-prestazioni-del-ssn/
- Ministero della Salute, PNGLA 2026–2028 (integrazione agende CUP, privato accreditato e intramoenia): https://www.salute.gov.it/new/it/news-e-media/notizie/pubblicato-il-nuovo-piano-nazionale-governo-liste-di-attesa-2026-2028/
- Camera di Commercio di Trento, installatori impianti DM 37/08 (fonte territoriale, non nazionale): https://www.tn.camcom.it/imprenditore/attivita-regolamentate-ruoli/installatori-di-impianti
- Regione Piemonte, Prezzario opere e lavori pubblici 2026 (CSV/XLS/XML/PDF; rettifica 23/07/2026; prezzi di riferimento per appalti pubblici, non tariffe private): https://prezzario.regione.piemonte.it/2026
- Regione Piemonte, scheda servizio Prezzario regionale (consultazione libera; ambito opere pubbliche): https://servizi.regione.piemonte.it/catalogo/prezzario-regionale-per-opere-lavori-pubblici

## Pipeline per completare la copertura
1. Ottenere feed/API o accordi scritti con operatori e reti per prezzi e disponibilità.
2. Per ogni feed conservare licenza, termini, prova del consenso, data, checksum e mapping esplicito.
3. Per energia il feed ARERA XML è già integrato e schedulato ogni giorno alle 06:35 UTC; l'interfaccia filtra offerte domestiche attive. Il calcolatore stima solo offerte fisse monorarie con componenti complete, escludendo rete, oneri, imposte, IVA e sconti condizionati.
4. Per auto acquisire il dataset MIT solo dopo controllo di aggiornamento; tenere separata l'autorizzazione alla revisione dai prezzi di manutenzione e riparazione.
5. Per sanità distinguere liste d'attesa aggregate, tariffe ALPI e slot individuali; gli ultimi richiedono canali di prenotazione autorizzati. Non pubblicare le osservazioni attuali finché il riuso commerciale delle relative fonti non è confermato.
   - Il dataset Ministero «Strutture e attività ASL» può alimentare soltanto indicatori aggregati con anno di riferimento esplicito (2022); non usarlo per creare schede di strutture, prezzi o disponibilità.
6. Per dentisti usare l'Albo FNOMCeO esclusivamente come collegamento esterno di verifica puntuale: i termini vietano uso commerciale, copia e redistribuzione. Chiedere direttamente ai professionisti l'autorizzazione per schede, listini e feed. Per veterinari usare l'Anagrafe FNOVI per consultazione puntuale secondo i termini; non copiare in blocco i record senza licenza/accordo scritto.
7. Per casa costruire la rete operatori attraverso adesione diretta e verifica documentale, non scraping di elenchi.
8. Per energia, ogni nuova fotografia giornaliera confronta le condizioni con lo snapshot precedente e crea un evento solo per offerte monitorate; i token sono conservati come hash e gli IP solo come fingerprint hash.

## Aggiornamento adesione operatori (09/12/2026)

- È disponibile il modulo pubblico `/operatori/adesione` per sanità, dentisti, veterinari, auto e casa.
- Le richieste sono salvate in una tabella privata con RLS attiva e non sono leggibili da `anon` o `authenticated`.
- L'area riservata `/admin/operatori/adesioni` consente di gestire la coda e lo stato delle candidature.
- È disponibile la vista `v_operatori_servizi_pubblici`, ma espone soltanto operatori, servizi e sedi con tutte le fonti verificate e con riuso commerciale consentito.
- Le policy RLS sulle tabelle di operatori, sedi, servizi, prezzi e disponibilità applicano lo stesso vincolo anche all'accesso diretto via Data API.
- Al controllo attuale la vista pubblica restituisce 0 righe: i record preesistenti non vengono cancellati, ma non vengono esposti finché il riuso commerciale delle relative fonti non è confermato.
- Prima di aprire il modulo al pubblico va completata l'informativa privacy con identità e recapiti del titolare del trattamento e tempi di conservazione approvati.
