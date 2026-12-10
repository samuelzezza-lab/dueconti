# FUORISEDE

Piattaforma per studenti universitari e giovani fuorisede: spesa, cucina, gestione della casa, università e community.

## Funzioni collegate

- **Spesa:** offerte e volantini in tempo reale tramite API REST di Prezzi in Vista. La ricerca può essere nazionale o filtrata per comune; prezzi e link rimandano alla fonte.
- **Città:** ricerca di comuni, paesi e località italiane tramite Photon / OpenStreetMap.
- **Sedi universitarie:** ricerca delle sedi mappate su OpenStreetMap entro 100 km dal comune scelto, ordinate per distanza. La copertura OSM non è un censimento ministeriale esaustivo: corso e sede vanno verificati sul sito ufficiale dell'ateneo.
- **Cucina:** ricerca di ricette, ingredienti e istruzioni tramite TheMealDB.
- **Casa:** registro spese e calcolo delle quote tra coinquilini. Per ora i dati sono salvati nel browser del dispositivo e non sincronizzati tra utenti.

## Da completare prima del lancio pubblico

- Autenticazione e profili.
- Database e sincronizzazione per spese, coinquilini, discussioni e risposte della community.
- Miglioramento del catalogo sedi universitarie con riconciliazione sui dataset ufficiali MUR/USTAT.
- Collegamento dei costi ricetta alle offerte Prezzi in Vista con normalizzazione delle quantità.
- Privacy, retention, moderazione e test di sicurezza.
- Integrazione SMLQUIZ: pianificata per ultima, senza modificare il progetto SMLQUIZ durante le fasi precedenti.

## Fonti dati

- Prezzi e volantini: Prezzi in Vista (prezzinvista.it).
- Località e sedi mappate: OpenStreetMap; geocodifica tramite Photon.
- Ricette: TheMealDB.
- Elenco istituzionale di atenei per la fase di riconciliazione: MUR / USTAT.

## Sviluppo e verifica

Richiede Node.js 22.

- `npm install`
- `npm run dev`
- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run cf:build`

## Hosting

Il nome del Cloudflare Worker rimane `fudget`. Il deploy pubblico viene considerato completato solo dopo il controllo della build e della pubblicazione Cloudflare.
