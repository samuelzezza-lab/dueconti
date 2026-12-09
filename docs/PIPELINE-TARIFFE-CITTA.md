# Pipeline tariffe città

## Dati territoriali
La classifica configurata è riferita alle stime ISTAT al 1° gennaio 2026: il dato di popolazione è esplicitamente marcato come stima. Il centesimo Comune è Fano. Il file Ministero Salute ASL-Comuni 2024 è stato aggiornato al 28 maggio 2026 e può assegnare più ASL/ambiti allo stesso Comune. Il registro strutture di ricovero identifica le sedi presenti nel Comune, non l'azienda territorialmente competente né solo Aziende Ospedaliere.

```bash
npm run sync:copertura-comuni
npm run seed:prestazioni
```
Per il seed, registrare il nomenclatore ministeriale in `fonti` con `stato='verificata'` e licenza, quindi impostare `RADAR_NOMENCLATORE_SOURCE_ID`.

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
