# Pipeline tariffe città

## Dati territoriali
La classifica configurata è riferita alle stime ISTAT al 1° gennaio 2026: il dato di popolazione è esplicitamente marcato come stima. Il centesimo Comune è Fano. Il file Ministero Salute ASL-Comuni 2024 è stato aggiornato al 28 maggio 2026 e può assegnare più ASL/ambiti allo stesso Comune. Il registro strutture di ricovero identifica le sedi presenti nel Comune, non l'azienda territorialmente competente né solo Aziende Ospedaliere.

```bash
npm run sync:copertura-comuni
npm run seed:prestazioni
```
Per il seed, registrare il nomenclatore ministeriale in `fonti` con `stato='verificata'` e licenza, quindi impostare `RADAR_NOMENCLATORE_SOURCE_ID`.

## Prima fase operativa: 100 Comuni più popolosi

La prima fase di acquisizione usa esattamente i 100 Comuni più popolosi, ordinati per residenti stimati al 1° gennaio 2026. La configurazione `src/config/top100-comuni.ts` è stata rigenerata dai 7.894 record del file `piccoli-comuni-2019-2026.csv` di comunidb, elaborazione su dati ISTAT POSAS, licenza CC BY 4.0. Il file fornisce codice ISTAT a sei cifre, provincia, regione e residenti 2026; il valore 2026 è una stima e va mostrato come tale. Attribuzione: comunidb.it, elaborazione su dati ISTAT. I Comuni con territorio variato dal 2019 sono marcati nel campo `territorioVariato`.

Fonte dati e licenza:
- https://github.com/comunidb/popolazione-comuni-italiani
- https://creativecommons.org/licenses/by/4.0/

La lista non è una lista di capoluoghi: include i Comuni più popolosi anche quando non sono capoluoghi. Il codice ISTAT è la chiave territoriale primaria; non usare il solo nome del Comune per unire dataset, perché esistono omonimie e variazioni amministrative.

### Fotografia iniziale del database — 10 dicembre 2026

Controllo in sola lettura del progetto Supabase attivo `eivmktaoxyynjhhwmeri`:
- 6 categorie core attive.
- 66 servizi attivi nelle sei categorie core; risultano inoltre 15 servizi attivi fuori perimetro, da non esporre nella piattaforma.
- 11 operatori e 38 osservazioni prezzo, tutti associati a Sanità e al Comune di Torino.
- 0 righe in `comuni_coordinate`: la geocodifica dei 100 Comuni è prevista dallo script ma non risulta ancora eseguita.
- 6.140 offerte energia nella tabella dedicata `energia_offerte_open_data`; sono dati di offerte del mercato, non 6.140 operatori locali.
- Le 11 fonti registrate nel motore `radar_fonti` risultano ancora disabilitate e connettore manuale; non vanno descritte come monitoraggio automatico già attivo.

Questa fotografia è una baseline e va aggiornata dopo ogni import. Non è una misura della copertura completa delle 100 città. Il prossimo ordine di lavoro è: (1) geocodifica e anagrafica ISTAT dei 100 Comuni; (2) importazione delle anagrafiche open data con licenza e ambito territoriale espliciti; (3) acquisizione di listini e tariffe comparabili; (4) verifica e pubblicazione soltanto dei record autorizzati.

### Regole di raccolta per le sei categorie

| Categoria | Dati acquisibili nella prima fase | Regola di pubblicazione |
|---|---|---|
| Sanità | Anagrafiche ministeriali di strutture di ricovero/ASL; nomenclatori e tariffe SSN nazionali e regionali; listini privati pubblicati direttamente dagli operatori | Distinguere struttura, prestazione, tariffa SSN, ticket, ALPI e privato. Un dato ospedaliero non equivale a un elenco completo di studi medici. |
| Dentisti | Strutture e studi da fonti locali/open data con licenza verificata; listini e prestazioni comunicati direttamente dagli studi | Non acquisire massivamente gli albi FNOMCeO se i termini escludono il riuso commerciale. Prezzi solo per prestazione specifica e sede specifica. |
| Veterinari | Strutture da dataset locali riutilizzabili e adesione diretta degli operatori; listini pubblicati con diritti verificati | Non presumere che un elenco di iscritti sia un elenco di cliniche; non riutilizzare massivamente dati FNOVI finché i termini non sono chiariti. |
| Auto | Officine da open data comunali/provinciali/regionali, registri con licenza verificata e adesione diretta; tariffe pubblicate per intervento | Un elenco di officine non contiene prezzi. Dataset locali (es. Bologna) non vanno estesi ad altri Comuni. |
| Casa | Prezzari regionali/camerali per lavorazioni e materiali; operatori da fonti locali riutilizzabili e adesione diretta | Il prezzario è un riferimento tecnico territoriale, non un preventivo né il prezzo effettivo di una singola impresa. |
| Energia | Offerte elettricità/gas da open data del Portale Offerte ARERA/Acquirente Unico | Mostrare condizioni, periodo di validità e area/ambito applicabile; non confondere un'offerta nazionale o zonale con una tariffa individuale. |

La disponibilità di appuntamenti, posti o slot non si deduce dalla presenza di un operatore né da un listino: viene pubblicata solo se fornita da un feed/API autorizzato o confermata dall'operatore con data e ora di rilevazione.

### Stato e copertura

La copertura si misura per `Comune ISTAT × categoria × servizio × tipo dato` (operatore, prezzo, tariffa pubblica, disponibilità), non con un unico contatore di città. Per ogni combinazione si registra: fonte, URL originario, licenza/diritto di riuso, data di acquisizione, validità, checksum quando applicabile, stato di verifica e motivazione di eventuale esclusione. Una città senza un dato verificato resta esplicitamente senza dato; non si riempiono i vuoti con stime presentate come prezzi reali.

## Copertura geografica nazionale

L'importatore `scripts/import/tariffe-citta.ts` non applica più il filtro dei soli 100 Comuni più popolosi: accetta righe per qualsiasi Comune italiano, identificato dal codice ISTAT comunale a sei cifre. Il codice deve essere ricavato dall'elenco ISTAT vigente e conservato come testo, senza perdere eventuali zeri iniziali. La rimozione del limite geografico abilita l'import nazionale, ma non crea prezzi dove non esiste un listino verificato: ogni riga continua a richiedere fonte registrata, licenza documentata, URL coerente, documento con SHA-256 e verifica manuale.

La copertura territoriale va misurata per combinazione Comune × prestazione × regime, non soltanto contando i Comuni presenti. I Comuni senza un listino valido restano esplicitamente senza prezzo rilevato. Il riferimento territoriale ufficiale da mantenere aggiornato è l'elenco ISTAT delle unità amministrative (7.894 Comuni al 21 febbraio 2026): https://www.istat.it/classificazione/codici-dei-comuni-delle-province-e-delle-regioni/.

## Catalogo
`src/config/catalogo-prestazioni.ts` contiene 27 voci canoniche, alias normalizzati e codici nomenclatore. Un codice è marcato `codiceVerificato=true` solo se controllato in fonte istituzionale; le voci composte o non risolte hanno codice null/non verificato e non devono essere pubblicate come codice ufficiale. La prima visita e il controllo sono prestazioni distinte.

## Import listini
Copia il template `data/reali/tariffe-citta.template.csv` in `data/reali/tariffe-citta.csv`. Una riga rappresenta un prezzo singolo di una struttura per una prestazione e deve indicare `regime=privato` oppure `regime=alpi`. I due regimi sono aggregati e visualizzati separatamente. Una riga deve essere trascritta e verificata contro il listino originale, non dedotta da un range pubblicato per il medico se non corrisponde alla prestazione.

```bash
npm run import:tariffe-citta -- --dry-run
npm run import:tariffe-citta
```
Richiede fonte già registrata in `fonti`, `stato='verificata'`, licenza documentata, URL documento uguale all'URL registrato. Il prezzo viene inserito solo se `verificato=true`.

Per calcolare il checksum di un PDF ufficiale (robots.txt rispettato):
```bash
npm run checksum:tariffari -- "https://ente.example.it/listino.pdf"
```
Copia lo SHA-256 nel CSV. La fonte deve essere autorizzata per il riuso prima di marcarla verificata.

## PDF e watchdog
Applicare anche le nuove migrazioni 008–014 prima di usare questa pipeline. Registrare ogni tariffario nella tabella `tariffari_watch` con URL HTTPS diretto al PDF/CSV/JSON, fonte verificata e checksum iniziale. Il controllo giornaliero scarica il documento e confronta SHA-256. Se cambia, imposta `revisione_stato='revisione_richiesta'` e conserva il nuovo checksum in `checksum_nuovo`: non modifica automaticamente prezzi già pubblicati, perché un PDF può cambiare per motivi editoriali o avere righe non mappabili. La modifica del checksum e lo stato di revisione sono registrati in `storico_variazioni`. Dopo revisione umana si importano le nuove righe e si aggiorna checksum/stato.

## Prezzo città
Il prezzo medio/minimo/mediano/massimo va calcolato sulle righe `prezzi_privati` verificate e approvate, filtrate per codice ISTAT del comune, ID prestazione e regime. Se il campione è vuoto mostrare “Prezzo non ancora rilevato in questo Comune”; la tariffa regionale può essere mostrata solo come dato regionale separato. Non mescolare ALPI e privato.

## Ticket SSN
La tabella `tariffe_ssn` deve distinguere `tipo_tariffa='tariffa_massima_ssn'` da `tipo_tariffa='ticket_regionale'`: la tariffa nazionale massima di remunerazione non equivale automaticamente al ticket pagato dal cittadino, che dipende anche da regole regionali ed esenzioni.
