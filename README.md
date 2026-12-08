# Risparmio Subito Italia — Edizione 2026

Applicazione di Risparmio Subito Italia (Edizione 2026), autore Samuel Zezza. L'interfaccia e i calcoli girano nel browser; preferenze e simulazioni restano nel `localStorage`.

## Pubblicazione Cloudflare Workers

Il repository usa il Worker Cloudflare esistente `fudget` per mantenere le API compatibili e servire la nuova applicazione:

- repository: `samuelzezza-lab/dueconti`
- branch: `main`
- entrypoint Worker: `worker.js`
- configurazione: `wrangler.toml` (`main = "worker.js"`)
- asset statici pubblicati: `public/`
- binding: `ASSETS`, usato da `worker.js` per servire le pagine statiche
- `public/index.html` e `public/dati-mercato.json` sono il pacchetto web effettivamente servito dal Worker

Il Worker mantiene le route API esistenti e inoltra le altre richieste agli asset di Risparmio Subito Italia. Il workflow **Cloudflare Worker · preflight statico** verifica entrypoint, binding, file e sincronizzazione; il deploy effettivo è gestito dall'integrazione Cloudflare Workers Builds.

## Modalità operative

L'applicazione comprende sette modalità: Bollette, Finanza, Bonus, Extra, Cibo, Cosa Posso Avere? e Confronti. Ogni modalità si apre in una vista dedicata con cronologia interna e pulsante Indietro. Fonti & Metodo è una vista separata.

## File principali

- `index.html`: applicazione completa con sette modalità, dashboard, preset, confronti, catalogo di 84 agevolazioni ufficiali e locali, 500 confronti in una sola pagina e filtri offerte per città/insegna.
- `src/index.html` e `public/index.html`: copie sincronizzate dell'applicazione; `public/` è la directory servita dal Worker.
- `dati-mercato.json`: snapshot validato dei dati di mercato; `public/dati-mercato.json` è la copia distribuita con la pagina.
- `.github/scripts/aggiorna_dati.mjs`: aggiornamento e validazione di carburanti, PUN e PSV.
- `.github/workflows/aggiorna-dati.yml`: aggiornamento dei dati ogni sei ore; eseguibile anche manualmente.
- `.github/workflows/validate.yml`: controllo sintassi JavaScript, struttura HTML e funzionalità.
- `.github/workflows/deploy-cloudflare.yml`: preflight statico per Cloudflare Pages.

Il bot aggiorna il JSON solo quando cambiano i dati; prima del push fa rebase su `main` per evitare collisioni tra aggiornamenti concorrenti.

## Fonti e trasparenza

- **Carburanti:** mediane giornaliere pubblicate da OptEnergy, elaborate sui dati aperti MIMIT (IODL 2.0). È un'elaborazione indipendente, non una pubblicazione ufficiale del Ministero. Fonte: [OptEnergy — dati aperti](https://optenergy.it/dati/) e [MIMIT — Osservaprezzi](https://carburanti.mise.gov.it/OssPrezziSearch/).
- **Energia:** PUN e PSV tramite API pubblica Energy Index, con attribuzione della fonte GME. Il PUN/PSV sono indici all'ingrosso, non tariffe finali domestiche. Il riuso dei dati GME resta soggetto alle condizioni del GME: per un impiego commerciale/monetizzato va verificata l'eventuale autorizzazione richiesta. Fonte: [Energy Index API](https://energyindex.it/it/api), [GME](https://gme.mercatoelettrico.org/it-it/Home) e [ARERA](https://www.arera.it/).
- **Offerte supermercati:** PrezziInVista è citata come fonte gratuita di riferimento. Non viene simulata né dichiarata alcuna integrazione API con PrezziInVista.

Sono inoltre indicate le fonti istituzionali ARERA, AGCOM, INPS, Agenzia delle Entrate, Banca d'Italia, IVASS, MIMIT, MASE e GME.

## Note sui calcoli

Il cruscotto non somma risparmi presunti: senza dati personali verificabili mostra 0 €. Le agevolazioni mostrano requisiti e importi ufficiali di riferimento, ma non stimano un diritto personale senza tutti i dati necessari. I confronti richiedono consumi e prezzi inseriti dall'utente; i prezzi di mercato sono usati solo se aggiornati e verificati. Il PUN/PSV all'ingrosso non viene trattato come tariffa domestica.


## Pagine editoriali, legali e pubblicità

L'app include viste dedicate e raggiungibili dal menu **Info & Guide** e dal footer: Chi siamo, Guide pratiche, Privacy Policy, Cookie Policy e Termini & Condizioni. Il progetto è attribuito a **Samuel Zezza**. Prima della pubblicazione va sostituito il campo **EMAIL UFFICIALE DA CONFIGURARE** con un recapito reale e monitorato; non sono stati inventati indirizzi, numeri o dati fiscali.

Le guide sono contenuti originali di orientamento su bollette, ISEE, spesa, mobilità e sicurezza. Le pagine legali descrivono i flussi attuali: dati dei calcolatori salvati nel browser, risorse CDN e hosting. Il modulo newsletter non attivo è stato rimosso per non raccogliere email senza un servizio di invio funzionante.

**AdSense non è ancora integrato in questo commit.** Prima di attivare annunci occorre configurare una CMP idonea e certificata da Google, integrare i fornitori effettivi e aggiornare informativa privacy/cookie. Per gli annunci personalizzati in SEE, Regno Unito e Svizzera Google richiede una CMP certificata integrata con il TCF IAB. La presenza delle pagine informative non garantisce l'approvazione AdSense: Google valuta anche il sito pubblicato, il contenuto effettivo, la navigazione e il rispetto delle policy.
