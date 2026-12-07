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

La pubblicazione automatica effettiva è gestita dall'integrazione Git di Cloudflare Pages: il progetto Pages deve essere collegato a questo repository e al branch `main`. Il workflow GitHub **Cloudflare Pages · preflight statico 2026–2027** esegue il preflight degli asset; non sostituisce la connessione Git del progetto Pages.

## Modalità operative

L'applicazione comprende sette modalità: Bollette, Finanza, Bonus, Extra, Cibo, Cosa Posso Avere? e Confronti. Ogni modalità si apre in una vista dedicata con cronologia interna e pulsante Indietro. Fonti & Metodo è una vista separata.

## File principali

- `index.html`: applicazione completa con sette modalità, dashboard, preset, confronti, catalogo di almeno 50 agevolazioni ufficiali e locali, 500 confronti in una sola pagina e filtri offerte per città/insegna.
- `src/index.html` e `public/index.html`: copie sincronizzate dell'applicazione.
- `dati-mercato.json`: snapshot validato dei dati di mercato.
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
