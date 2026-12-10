# SAMUEL

Samuel è una piattaforma italiana con strumenti pratici per la vita quotidiana: offerte e risparmio sulla spesa, cucina, gestione della casa e delle spese condivise, quiz universitari.

## Sezioni del sito

- **Spesa:** offerte e volantini tramite API REST di Prezzi in Vista.
- **Città:** ricerca di comuni, paesi e località italiane tramite Photon / OpenStreetMap.
- **Cucina:** ricerca di ricette, ingredienti e istruzioni tramite TheMealDB.
- **Casa:** gestione di scontrini e spese condivise tra coinquilini tramite il backend dedicato.
- **Quiz universitari:** sezione predisposta per il futuro collegamento al catalogo SMLQUIZ, che resta un progetto separato e non viene modificato.

## Hosting

Il dominio pubblico è https://prezzospesa.it. Il nome del Cloudflare Worker rimane `fudget`.

## Sviluppo e verifica

Richiede Node.js 22.

- `npm install`
- `npm run dev`
- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run cf:build`

La pubblicazione è completata solo dopo il controllo della build e della distribuzione Cloudflare. Ogni aggiornamento su `main` deve essere verificato anche nella dashboard Cloudflare e sul dominio pubblico.
