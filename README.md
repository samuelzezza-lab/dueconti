# SpesaMeno

Comparatore gratuito per offerte e prezzi della spesa in Italia. Nome provvisorio: verificare disponibilità del marchio e del dominio prima del lancio.

## Stato attuale

Prima versione del sito:
- homepage responsive, mobile-first;
- ricerca offerte per prodotto e comune tramite API pubblica di Prezzi in Vista;
- proxy server-side Cloudflare Pages Function con validazione parametri e cache;
- lista della spesa locale, senza account;
- pagine preliminari Privacy e Termini.

**Importante:** questa versione interroga offerte da volantini. Non dichiara di avere un confronto completo dei prezzi ordinari di tutti i supermercati, né un totale completo del carrello. I risultati dipendono dalla copertura della fonte per prodotto e comune.

## Stack e pubblicazione

- Frontend statico: HTML, CSS, JavaScript senza framework.
- Hosting previsto: Cloudflare Pages.
- Directory di output: `src`.
- Funzioni: directory `functions/` alla radice.
- API: `GET /api/offers?query=pasta&city=Torino`.
- Fonte iniziale: `https://www.prezzinvista.it/api/v1/offers`.

Impostazioni Cloudflare Pages:
- Build command: `exit 0` (oppure nessun comando se il progetto è configurato per asset statici).
- Build output directory: `src`.
- Root directory: repository.
- La cartella `functions/` deve rimanere alla radice.

Il proxy non richiede chiavi. Prima di un utilizzo commerciale stabile, verificare termini, licenza, attribuzione, limiti di richiesta e autorizzazione alla redistribuzione dei dati presso la fonte.

## Struttura

- `src/index.html`: homepage e ricerca.
- `src/style.css`: grafica responsive.
- `src/app.js`: ricerca, lista locale e interazioni.
- `functions/api/offers.js`: proxy della fonte offerte.
- `src/privacy.html`, `src/termini.html`: bozze da completare.
- `.github/workflows/validate.yml`: controlli automatici.

## Prossimi passi tecnici

1. Verificare che il proxy API risponda correttamente dal deployment Cloudflare.
2. Testare la forma effettiva dei dati e adattare la normalizzazione dei campi.
3. Verificare con la fonte i termini di utilizzo e la possibilità di visualizzare/redistribuire i dati.
4. Valutare una fonte autorizzata per i prezzi ordinari e per la copertura punto vendita, oltre alle offerte.
5. Solo dopo dati sufficienti: confronti del carrello, budget settimanale e mappa dei negozi.
6. Completare privacy, termini, titolare, contatti e configurazione del consenso prima di attivare analytics o pubblicità.

## Controlli locali

```bash
node --check src/app.js
```

La pipeline GitHub Actions controlla la sintassi JavaScript, la presenza dei file essenziali e il riferimento alla funzione API.
