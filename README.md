# Portale Italia

Portale Italia è un portale gratuito pensato per rendere più semplici alcune attività quotidiane: capire come chiedere un rimborso, trovare i canali per prenotare, seguire le offerte dei volantini e confrontare i prezzi della spesa.

## Le quattro aree

- **Rimborsi e reclami** — informazioni orientative, regole strutturate e ricerca di fonti pubbliche per individuare la procedura corretta. Non è consulenza legale e non invia reclami al posto dell'utente.
- **Prenotazioni** — ricerca di pagine pubbliche, strutture e canali ufficiali. Non accede alle agende private e non conferma appuntamenti.
- **Monitora prezzi** — consente di impostare un prezzo obiettivo per un prodotto e controllare le offerte disponibili nei volantini indicizzati da Prezzi in Vista. In questa versione i monitoraggi restano nel browser e i controlli periodici funzionano mentre la pagina è aperta; non sono ancora notifiche server-side 24/7.
- **Offerte spesa** — ricerca offerte dei volantini tramite l'API pubblica di Prezzi in Vista. È possibile indicare un comune o, dopo aver dato il consenso al browser, usare la posizione per cercare entro 15 km.

## Fonti e limiti dei dati

- Le offerte e i relativi collegamenti provengono da [Prezzi in Vista](https://www.prezzinvista.it/). Ogni offerta rimanda alla propria pagina fonte. I prezzi dei volantini sono indicativi: fa fede il prezzo esposto dal punto vendita.
- La ricerca di appuntamenti e canali pubblici usa DuckDuckGo. I risultati non rappresentano disponibilità in tempo reale.
- Le coordinate GPS vengono richieste solo quando l'utente preme il pulsante dedicato e vengono inoltrate al servizio di ricerca per filtrare i negozi vicini.
- Non sono presenti account, pagamenti, prenotazioni automatiche o invio automatico di reclami.
- La lista dei monitoraggi è salvata in localStorage sul dispositivo. Cancellando i dati del sito dal browser, la lista può andare persa.

## Sviluppo

Requisiti: Node.js 22.

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
npm run cf:build
```

## Pubblicazione

Il target di produzione resta il Worker Cloudflare esistente **fudget** e il dominio **prezzospesa.it**. Il workflow di deploy usa il commit verificato da CI e non crea nuovi Worker o domini.

La pubblicazione non è considerata completata finché il workflow non esegue il deploy e il dominio non viene verificato. Al momento il controllo del workflow si arresta perché l'autorizzazione Cloudflare richiesta non è disponibile nell'ambiente GitHub Actions.

## Stato

La build Next.js e l'artefatto OpenNext vengono verificati in CI. Le funzioni dichiarate come non ancora disponibili — sincronizzazione cloud, notifiche quando il browser è chiuso, disponibilità appuntamenti in tempo reale e automazioni autonome — non devono essere presentate come già attive.
