# SpesaMeno

Comparatore gratuito per offerte e prezzi della spesa in Italia.

## Stato attuale

- Homepage responsive, mobile-first.
- Ricerca offerte per prodotto e comune tramite API pubblica di Prezzi in Vista.
- Worker Cloudflare che gestisce l'endpoint API e serve gli asset statici.
- Lista della spesa locale, senza account.
- Pagine preliminari Privacy e Termini.

**Importante:** questa versione interroga offerte da volantini. Non dichiara di avere un confronto completo dei prezzi ordinari di tutti i supermercati, né un totale completo del carrello. I risultati dipendono dalla copertura della fonte per prodotto e comune.

## Stack e pubblicazione

- Frontend statico: HTML, CSS, JavaScript senza framework.
- Hosting: Cloudflare Workers Builds.
- Worker: `fudget` (servizio SpesaMeno).
- Asset statici: directory `src`, configurata con `assets.directory`.
- API: `GET /api/offers?query=pasta&city=Torino`.
- Fonte iniziale: `https://www.prezzinvista.it/api/v1/offers`.

Il file `wrangler.toml` è la configurazione del Worker. Il Worker inoltra le richieste API a Prezzi in Vista e delega gli altri percorsi agli asset statici tramite il binding `ASSETS`. La regola `run_worker_first = ["/api/*"]` assicura che le richieste API passino dal codice Worker.

Workers Builds deve usare la root del repository, il comando di build `npm run build` (oppure nessun comando se non richiesto) e il deploy command `npx wrangler deploy`.

Il proxy non richiede chiavi. Prima di un utilizzo commerciale stabile, verificare termini, licenza, attribuzione, limiti di richiesta e autorizzazione alla redistribuzione dei dati presso la fonte.

## Struttura

- `src/index.html`: homepage e ricerca.
- `src/style.css`: grafica responsive.
- `src/app.js`: ricerca, lista locale e interazioni.
- `worker.js`: API e instradamento verso gli asset.
- `src/privacy.html`, `src/termini.html`: bozze da completare.

## Controlli locali

```bash
npm run build
```

La pipeline GitHub Actions controlla la sintassi JavaScript e la presenza dei file essenziali.
