# Portale Italia

Portale Italia è un portale gratuito pensato per rendere più semplici alcune attività quotidiane: capire come chiedere un rimborso, trovare i canali per prenotare, seguire le offerte dei volantini e confrontare i prezzi della spesa.

## Le quattro aree

- **Rimborsi e reclami** — informazioni orientative, regole strutturate e ricerca di fonti pubbliche per individuare la procedura corretta. Non è consulenza legale e non invia reclami al posto dell'utente.
- **Prenotazioni** — ricerca di pagine pubbliche, strutture e canali ufficiali. Non accede alle agende private e non conferma appuntamenti.
- **Monitora prezzi** — i monitoraggi vengono salvati sul server e un worker Supabase programmato controlla ogni ora le offerte dei volantini indicizzati da Prezzi in Vista, anche a pagina chiusa. Gli eventi sono persistenti e si ritrovano con il codice di recupero. Non copre tutti gli e-commerce, hotel, voli o abbonamenti; gli avvisi browser richiedono il browser aperto.
- **Offerte spesa** — ricerca offerte dei volantini tramite l'API pubblica di Prezzi in Vista. È possibile indicare un comune o, dopo aver dato il consenso al browser, usare la posizione per cercare entro 15 km.

## Fonti e limiti dei dati

- Le offerte e i relativi collegamenti provengono da [Prezzi in Vista](https://www.prezzinvista.it/). Ogni offerta rimanda alla propria pagina fonte. I prezzi dei volantini sono indicativi: fa fede il prezzo esposto dal punto vendita.
- La ricerca di appuntamenti e canali pubblici usa DuckDuckGo. I risultati non rappresentano disponibilità in tempo reale.
- Le coordinate GPS vengono richieste solo quando l'utente preme il pulsante dedicato e vengono inoltrate al servizio di ricerca per filtrare i negozi vicini.
- Non sono presenti pagamenti, prenotazioni automatiche o invio automatico di reclami. Gli appuntamenti non sono ancora collegati a calendari con slot in tempo reale: la ricerca individua fonti e canali ufficiali.
- Il browser conserva soltanto i codici di accesso dei monitoraggi; il database conserva richieste ed eventi. Conserva il codice di recupero per riaprire un monitoraggio da un altro dispositivo.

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

La build Next.js e l'artefatto OpenNext vengono verificati in CI. Il monitoraggio dei volantini è attivo lato server con controlli programmati ogni cinque minuti e intervallo minimo di un'ora per singolo monitoraggio. Le notifiche email/push e la disponibilità appuntamenti in tempo reale non sono ancora attive e non devono essere presentate come tali.
