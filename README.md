# DueConti

Piattaforma statica italiana di calcolatori gratuiti e guide su lavoro, fisco e finanza personale.

## Architettura
- HTML, CSS e JavaScript vanilla; nessun framework o dipendenza runtime.
- `config/tax-config.js`: parametri fiscali centralizzati con anno, fonti e data di aggiornamento.
- `config/presets-data.js`: preset classificati per provenienza e modificabilità; nessun dato statistico inventato.
- `config/calc-engine.js`: funzioni pure e deterministiche per i calcoli.
- `app.js`: interfaccia, validazione e sincronizzazione dei parametri nell'URL.

## Calcolatori
- `stipendio-netto.html`: simulazione dipendente.
- `partita-iva.html`: simulazione regime forfettario.
- `confronto.html`: confronto e ricerca del pareggio.

## Avvertenze
I modelli sono semplificati e non sono consulenza fiscale. Mancano ancora detrazioni complete, trattamento integrativo, addizionali territoriali per scaglioni, specificità contrattuali, regole contributive complete per tutte le gestioni, TFR effettivo e calendario F24. Consultare `metodologia.html` prima dell'uso.

Le aliquote contributive del dipendente, le addizionali, il coefficiente ATECO e la gestione previdenziale P.IVA non vengono presunti: l'utente deve inserire i dati verificati. Il calcolo non deve essere presentato come preciso al centesimo.

## Deploy
Sito statico compatibile con GitHub Pages e Cloudflare Pages; build command vuoto e output directory root.
