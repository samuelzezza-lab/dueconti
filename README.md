# Risparmio Subito Italia — Edizione 2026

Applicazione statica, senza backend a pagamento. I calcoli vengono eseguiti nel browser; preferenze e simulazioni restano nel `localStorage`.

## Pubblicazione Cloudflare Pages

Il repository è predisposto per Cloudflare Pages:

- repository: `samuelzezza-lab/dueconti`
- branch di produzione: `main`
- comando di build: nessuno
- directory di output: `.` (radice del repository)
- variabili d'ambiente: nessuna
- file di configurazione: `wrangler.toml`, con `pages_build_output_dir = "."`

La pubblicazione automatica effettiva è gestita dall'integrazione Git di Cloudflare Pages: il progetto Pages deve essere collegato a questo repository e al branch `main`. Il workflow GitHub **Cloudflare Pages · verifica build statico** esegue il preflight degli asset e dei JSON; non sostituisce la connessione Git del progetto Pages.

## File principali

- `index.html`: applicazione completa con otto modalità, dashboard, preset, confronti, catalogo da 500 voci e Giornale.
- `src/index.html` e `public/index.html`: copie sincronizzate dell'applicazione.
- `articoli.json`: articoli RSS e metadati per il Giornale.
- `dati-mercato.json`: snapshot validato dei dati di mercato.
- `.github/scripts/aggiorna_news.mjs`: lettura, pulizia, categorizzazione e deduplicazione dei feed RSS.
- `.github/scripts/aggiorna_dati.mjs`: aggiornamento e validazione di carburanti, PUN e PSV.
- `.github/workflows/aggiorna-giornale.yml`: aggiornamento RSS quattro volte al giorno; eseguibile anche manualmente.
- `.github/workflows/aggiorna-dati.yml`: aggiornamento dei dati ogni sei ore; eseguibile anche manualmente.

I bot committano i JSON solo quando cambiano i dati; prima del push fanno rebase su `main` per evitare collisioni tra aggiornamenti concorrenti.

## Fonti e trasparenza

- **Carburanti:** mediane giornaliere pubblicate da OptEnergy, elaborate sui dati aperti MIMIT (IODL 2.0). È un'elaborazione indipendente, non una pubblicazione ufficiale del Ministero. Fonte: [OptEnergy — dati aperti](https://optenergy.it/dati/) e [MIMIT — Osservaprezzi](https://carburanti.mise.gov.it/OssPrezziSearch/).
- **Energia:** PUN e PSV tramite API pubblica Energy Index, con attribuzione della fonte GME. Il PUN/PSV sono indici all'ingrosso, non tariffe finali domestiche. Il riuso dei dati GME resta soggetto alle condizioni del GME: per un impiego commerciale/monetizzato va verificata l'eventuale autorizzazione richiesta. Fonte: [Energy Index API](https://energyindex.it/it/api), [GME](https://gme.mercatoelettrico.org/it-it/Home) e [ARERA](https://www.arera.it/).
- **Notizie:** feed RSS pubblici; ogni scheda rimanda alla fonte originale. Il Giornale usa guide locali di riserva se i feed non sono raggiungibili e non presenta le guide come notizie in tempo reale.
- **Offerte supermercati:** PrezziInVista è citata come fonte gratuita di riferimento. Non viene simulata né dichiarata alcuna integrazione API con PrezziInVista.

Sono inoltre indicate le fonti istituzionali ARERA, AGCOM, INPS, Agenzia delle Entrate, Banca d'Italia, IVASS, MIMIT, MASE e GME.

## Note sui calcoli

I valori dei simulatori sono ipotesi modificabili e non costituiscono preventivi, consulenza o riconoscimento automatico di bonus. I prezzi del mercato all'ingrosso non vengono confusi con le tariffe applicate ai clienti finali. Le schede informative del catalogo comparazioni non sono tutte simulatori: il confronto auto elettrica/benzina è quello attualmente parametrico.
