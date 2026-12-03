# SpesaFacile

SpesaFacile è un servizio informativo per cercare offerte, confrontare prezzi, organizzare la lista della spesa e stimare il costo di una ricetta.

## Funzioni principali

- Ricerca di offerte per prodotto e città tramite la fonte esterna Prezzi in Vista.
- Mappa dei supermercati e dei discount tramite OpenStreetMap e Overpass.
- Lista della spesa salvata nel browser, con confronto delle offerte disponibili per insegna.
- Calcolatore **Quanto costa il piatto**: quantità e prezzi degli ingredienti, consumo stimato di gas o elettricità e costo per porzione.
- Guide al risparmio, consigli pratici, FAQ e pagine istituzionali.

## Trasparenza dei dati

Le offerte dipendono dalla copertura e dagli aggiornamenti della fonte esterna. Il confronto del carrello usa associazioni testuali e non certifica l'identità di marca, formato o codice a barre. I punti vendita provengono da una banca dati collaborativa e possono essere incompleti o non aggiornati.

Il calcolatore del piatto usa valori iniziali indicativi e modificabili per i prezzi degli ingredienti, i consumi degli apparecchi e le tariffe energetiche. Non rappresenta una tariffa ufficiale né una bolletta personalizzata. L'utente deve verificare i prezzi dei prodotti e i propri costi effettivi.

## Pagine

- `src/index.html`: homepage e ricerca.
- `src/offerte.html`, `src/confronta.html`: ricerca e confronto.
- `src/supermercati.html`: mappa dei punti vendita.
- `src/lista.html`: lista e confronto del carrello.
- `src/quanto-costa-il-piatto.html` e `src/piatto.js`: calcolatore della ricetta.
- `src/guide*.html`, `src/consigli-faq.html`: contenuti editoriali.
- `src/chi-siamo.html`, `src/come-funziona.html`, `src/contatti.html`, `src/privacy-policy.html`, `src/cookie-policy.html`, `src/termini-e-condizioni.html`: pagine istituzionali e informative.
- `src/style.css`: grafica, accessibilità e layout responsive.
- `src/app.js`, `src/stores.js`, `src/compliance.js`: interazioni del sito, mappa e interfaccia delle preferenze.
- `worker.js`: API offerte, geocodifica e punti vendita; Cloudflare Assets serve le pagine statiche con URL puliti.
- `wrangler.toml`: configurazione Cloudflare Workers.

## Sviluppo e controlli

Richiede Node.js 22.

```bash
npm run build
```

La pipeline GitHub Actions controlla la build, la sintassi JavaScript, la presenza delle pagine, i collegamenti interni e l'assenza di alcuni refusi e testi segnaposto.

## Pubblicazione e compliance

Il Worker è configurato per Cloudflare Workers Builds con servizio `fudget`, asset statici nella cartella `src` (`assets.directory = "./src"`, binding `ASSETS`) e comando di pubblicazione `npx wrangler deploy`.

Prima di una pubblicazione commerciale, il titolare deve inserire e verificare i propri dati reali nelle pagine Chi siamo e Privacy, confermare i recapiti, verificare i fornitori e le basi giuridiche dei trattamenti, e configurare una CMP idonea e certificata da Google prima di attivare gli annunci per i mercati in cui è richiesta. Il pannello locale delle preferenze presente nel progetto non è una CMP certificata e non blocca da solo gli script di terze parti.

Verificare inoltre termini, licenza, attribuzione e autorizzazione alla redistribuzione dei dati presso le fonti esterne utilizzate.
