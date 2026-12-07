# Risparmio Subito Italia — Edizione 2026

Web application statica, gratuita e senza registrazione per simulare margini di risparmio su cinque aree: bollette, finanza, bonus, entrate extra e spesa alimentare.

## Struttura
- index.html: file principale richiesto dal progetto.
- public/index.html: output isolato pronto per Cloudflare Pages.
- src/index.html: copia statica mantenuta per compatibilità con l'asset directory preesistente.
- .github/workflows/validate.yml: controlli automatici su HTML, JavaScript inline, funzioni richieste e copie sincronizzate.
- worker.js / wrangler.toml: il Worker preesistente fudget resta intenzionalmente offline e continua a restituire la pagina bianca su tutte le richieste. Non pubblicare questo Worker per distribuire la nuova applicazione: è separato dal progetto Pages.

## Pubblicazione Cloudflare Pages (progetto separato)
Creare/collegare un progetto Pages distinto, chiamato ad esempio risparmio-subito-italia, collegato a questo repository e al branch main, con:
- Framework preset: None
- Build command: vuoto
- Build output directory: public
- Root directory: /

In questo modo Pages pubblica esclusivamente public/index.html; non espone le vecchie pagine statiche sotto src/ e non modifica il Worker fudget che mantiene PrezzoSpesa offline.

## Dati e trasparenza
Le cifre iniziali in window.APP_CONFIG sono benchmark di simulazione modificabili, non attestazioni di importi ufficiali aggiornati in tempo reale. Le otto offerte alimentari iniziali sono esempi dimostrativi e non promozioni confermate. I calcoli sono stime orientative e non costituiscono consulenza finanziaria, fiscale, legale o professionale.

Tutti i calcoli e le funzioni operative sono eseguiti nel browser. Lista, preferenze e iscrizione newsletter vengono conservate localmente; il webhook newsletter è disattivato finché non viene configurato un endpoint HTTPS.
