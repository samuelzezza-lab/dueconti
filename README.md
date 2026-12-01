# DueConti

Piattaforma statica italiana di calcolatori e simulatori gratuiti su lavoro, fisco, mobilità, università, casa e finanza personale.

## Architettura runtime
- HTML, CSS e JavaScript vanilla; nessun framework obbligatorio.
- `data/tax-2026.js`: parametri fiscali e contributivi 2026 con fonte, periodo e limiti dichiarati.
- `data/regions-2026.js`: addizionali regionali progressive dove disponibili; addizionali comunali sempre da verificare sul MEF e inserire.
- `data/mobility-energy-2026.js`: riferimenti energetici e carburanti con parametri modificabili.
- `data/scenarios-presets.js`: esempi esplicitamente classificati come modificabili, non statistiche nazionali.
- `engine/calc-engine.js`: funzioni pure per calcoli e proiezioni.
- `data/national-data-loader.js`: loader dei cataloghi e accesso ai dati OMI/MIMIT per singolo comune.
- `data/bivio-vita.js`: logica del simulatore università, affitto e casa.
- `data/local-tax-helper.js`: selezione del comune e guida alla verifica MEF delle addizionali.
- `app.js`: interfaccia dei calcolatori fiscali, validazione e link condivisibili.

## Cataloghi nazionali e provenienza
- `data/municipalities-2026.json`: elenco ISTAT di tutti i comuni, con codice ISTAT, provincia e regione. La generazione automatica ha verificato 7.894 comuni e 7.894 codici univoci (estrazione 1 dicembre 2026 da XLSX ISTAT).
- `data/universities-2026.json`: righe dell'elenco USTAT/MUR di tutti gli atenei e istituti riportati dalla tabella nazionale (100 record nell'estrazione del 1 dicembre 2026). Il MUR descrive separatamente università statali, non statali in presenza, telematiche e istituti superiori a ordinamento speciale: non confondere il numero di righe USTAT con il conteggio sintetico delle sole università.
- I campi di retta, soglia no-tax area, fasce ISEE, tassa regionale DSU, borse e link al regolamento sono vuoti se non è stato verificato un dato puntuale per ateneo, corso e anno accademico.
- Le città degli atenei sono indicazioni orientative ricavate da sede/nome e non sostituiscono la verifica del campus del corso.
- Per ogni comune, il loader interroga su richiesta l'API pubblica Cruscotto Italia/AgID: `/omi/{codiceISTAT}.json` (titolare originario Agenzia delle Entrate) e `/carburanti/{codiceISTAT}.json` (titolare MIMIT). Non vengono scaricati in blocco migliaia di record; vengono mostrati i metadati e la risposta originale.
- L'archivio MEF 2026 è il riferimento per le aliquote comunali e le delibere locali. Il dato comunale non viene simulato: il campo resta editabile dall'utente.

## Aggiornamento dataset
Workflow GitHub Actions: `.github/workflows/refresh-national-data.yml`.
- Frequenza: ogni lunedì alle 04:20 UTC.
- Esecuzione manuale: Actions → Refresh national open data → Run workflow.
- Scarica il file XLSX ufficiale ISTAT e legge la tabella nazionale USTAT/MUR.
- Rigenera `data/municipalities-2026.json` e `data/universities-2026.json`, controlla quantità, unicità dei codici e categorie MUR, poi commit automatico.
- OMI e MIMIT vengono richiesti per singolo comune quando l'utente seleziona il territorio, rispettando i limiti di frequenza dell'API. Per MEF, tariffe universitarie e tariffe di fornitura si aggiorna il riferimento ufficiale e si lascia manuale ogni valore non verificato.

## Stati dei dati
- `ufficiale_verificato`: provenienza ufficiale identificata e periodo/data conservati quando presenti.
- `dataset_locale_da_aggiornare`: catalogo presente ma valore economico puntuale non ancora verificato.
- `inserito_dall_utente`: input manuale che prevale sul riferimento.
- I campi senza dato restano null/vuoti: nessuna tariffa o retta viene inventata.

## Calcolatori
- `stipendio-netto.html`: simulazione dipendente.
- `partita-iva.html`: simulazione regime forfettario.
- `confronto.html`: confronto e ricerca del pareggio.
- `mobilita.html`: costi auto e lookup MIMIT per comune.
- `proiezioni.html`: proiezioni deterministiche 1–20 anni.
- `bivio-vita.html`: confronto nazionale università, affitto e casa.

## Test e deploy
- `.github/workflows/validate.yml`: controllo sintassi JavaScript, compilazione dello script Python e test del motore di calcolo.
- Sito statico compatibile con GitHub Pages e Cloudflare Pages; build command vuoto e output directory root.
- Il workflow GitHub Pages verifica la pubblicazione su GitHub Pages; Cloudflare Pages va verificato separatamente nella dashboard Cloudflare.

## Avvertenze
I modelli fiscali sono stime informative, non consulenza fiscale, legale o finanziaria. La simulazione dipendente non applica ancora tutte le detrazioni, crediti e conguagli. Il forfettario non sostituisce un calcolo contributivo specifico. Le proiezioni non includono automaticamente inflazione, imposte, commissioni o volatilità. Quotazioni OMI, prezzi carburanti, rette e agevolazioni devono essere interpretati secondo il periodo, la zona e il caso specifico. Consultare `metodologia.html` prima dell'uso.
