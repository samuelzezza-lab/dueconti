# Pipeline tariffe città

## Dati territoriali
`src/config/top100-comuni.ts` elenca 100 città/Comuni in ordine di popolazione di riferimento. Le ASL competenti e gli ospedali presenti non sono codificati per supposizione: `npm run sync:copertura-comuni` scarica l'anagrafe ministeriale ASL-Comuni (2024) e le strutture di ricovero pubbliche/equiparate, poi genera `data/reali/top100-copertura-sanitaria.json`. Roma e altri comuni multi-ASL possono restituire più ambiti; gli ospedali elencati sono sedi fisiche nel comune, non una dichiarazione di competenza territoriale.

## Catalogo
`src/config/catalogo-prestazioni.ts` contiene 27 voci canoniche, alias normalizzati e codici nomenclatore. Un codice è marcato `codiceVerificato=true` solo se controllato in fonte istituzionale; le voci composte o non risolte hanno codice null/non verificato e non devono essere pubblicate come codice ufficiale. La prima visita e il controllo sono prestazioni distinte.

## Import listini
Copia il template `data/reali/tariffe-citta.template.csv` in `data/reali/tariffe-citta.csv`. Una riga rappresenta un prezzo singolo di una struttura per una prestazione e deve indicare `regime=privato` oppure `regime=alpi`. I due regimi sono aggregati e visualizzati separatamente. Non inserire min/mediana/max a mano: sono statistiche derivate dai singoli prezzi verificati raggruppati per comune e prestazione. Compilare solo dopo controllo manuale del documento ufficiale e SHA-256.
```bash
npm run import:tariffe-citta -- --dry-run
npm run import:tariffe-citta
```
Richiede fonte già registrata in `fonti`, `stato='verificata'`, licenza documentata, URL documento uguale all'URL registrato. Il prezzo viene inserito solo se `verificato=true`.

## PDF e watchdog
Registrare ogni tariffario nella tabella `tariffari_watch` con URL HTTPS diretto al PDF/CSV/JSON, fonte verificata e checksum iniziale. Il controllo giornaliero scarica il documento e confronta SHA-256. Se cambia, imposta `revisione_stato='revisione_richiesta'` e conserva il nuovo checksum in `checksum_nuovo`: non modifica automaticamente prezzi già pubblicati, perché un PDF può cambiare per motivi editoriali o avere righe non mappabili. Dopo revisione umana si importano le nuove righe e si aggiorna checksum/stato.

## Prezzo città
Il prezzo medio/minimo/mediano/massimo va calcolato sulle righe `prezzi_privati` verificate e approvate, filtrate per codice ISTAT del comune e ID prestazione. Se il campione è vuoto mostrare “Prezzo non ancora rilevato in questo Comune”; la tariffa regionale può essere mostrata solo come dato regionale separato. Non mescolare ALPI e privato: esporre il regime come dimensione distinta.
