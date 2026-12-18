# Sanità360 — controlli di rilascio Cloudflare

## Percorso verificato nel repository

1. Un push su `main` avvia `Portale Italia CI`.
2. La CI esegue installazione dipendenze, controllo runtime, sintassi service worker, scansione Gitleaks, audit dipendenze, SBOM, TypeScript, test, Next build e build OpenNext.
3. Il workflow `Sanità360 PostgreSQL Migration Tests` applica tutte le migrazioni in ordine su PostgreSQL isolato e verifica RLS, QR, account, agenda, pratiche, inviti, sessioni e retention effimera.
4. Il file `wrangler.toml` identifica il Worker `fudget`, l'entrypoint OpenNext e il binding AI remoto.
5. Il comando `npm run deploy` è definito in `package.json`, ma richiede un'autenticazione Cloudflare valida nell'ambiente che esegue Wrangler.

## Stato della pipeline di deploy

È stato aggiunto `.github/workflows/cloudflare-deploy.yml`: avvia un deploy **solo manuale** (`workflow_dispatch`), esegue nuovamente typecheck e test, pubblica il Worker tramite `npm run deploy` e controlla che l'URL configurato risponda con HTTP valido e contenuto non vuoto. Non effettua deploy automatici a ogni commit.

Il workflow richiede questi valori nel repository GitHub:
- Secrets `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.
- Variable `WORKPILOT_PRODUCTION_URL`, URL HTTPS definitivo del sito.

Se anche uno solo manca, il workflow si interrompe prima del deploy. Il workflow è codice pronto, non prova che i secrets esistano o che un deploy sia già stato eseguito. Non considerare un commit o una build OpenNext come prova di pubblicazione.

## Requisiti per pubblicare

Una pipeline di deploy verificabile deve avere accesso a:
- account Cloudflare corretto;
- token API con permessi minimi Workers Deploy;
- configurazione del Worker `fudget`;
- variabili e secrets runtime necessari;
- dominio/DNS definitivo e binding corretti.

I valori segreti devono essere configurati direttamente nell'ambiente Cloudflare o nel secret store GitHub appropriato. Non inserirli nel repository, nei file di esempio, nelle issue o in chat.

## Criterio di completamento

Un rilascio è completato solo quando:
- CI verde sul commit esatto;
- deploy del medesimo SHA confermato dalla dashboard o dal workflow;
- versione Worker verificata;
- smoke test HTTP sul dominio di produzione;
- test anonimo e autenticato;
- test delle funzioni principali e dei collegamenti esterni;
- monitoraggio errori e rollback verificati.

Un deploy riuscito non certifica da solo DNS, dominio personalizzato, configurazione dei secrets o corretto funzionamento di tutte le route.

## Stato verificato al 18 dicembre 2026

- Sul commit `a8f3f93375a851937c8d55058429562d45bd9bc2`, `Portale Italia CI`, `Sanità360 PostgreSQL Migration Tests` e CodeQL risultano tutti **success**. I job CI `sanita360-scanner`, `sanita360-voice` e `verify` sono conclusi con successo.
- Il workflow manuale Cloudflare è stato introdotto nel commit `224450840f05b23c2c8b5e7381f196be6663ef57` e ulteriormente protetto nel commit `bd4770754baf881682f88a1f7bf2f8410a456f14` (solo branch main e controllo del marchio in homepage). Il run CI del commit `224450840f05b23c2c8b5e7381f196be6663ef57` è stato avviato; il commit più recente `7358cd0abcbc12f0a2d5f72ada7829ed0a3e1a3c` aggiunge il runbook operativo e deve superare la propria CI.
- Deploy Cloudflare: non ancora eseguito né verificato; il workflow manuale richiede i due secrets e la variable descritti sopra.
- Smoke test del dominio di produzione: non completato. Non assumere che `prezzospesa.it` sia il dominio definitivo di WorkPilot AI.

## Gitleaks — eccezioni storiche

La scansione del 16 dicembre 2026 ha individuato 20 corrispondenze storiche. La revisione del codice ha classificato le corrispondenze come identificatori localStorage/cache, chiavi pubbliche Supabase anon/publishable o identificatori del catalogo fonti; nessuna corrispondenza è stata identificata come service-role key o secret server-side. Le eccezioni sono elencate in `.gitleaks.toml`, ognuna vincolata a uno specifico commit immutabile e percorso. Ogni nuova modifica e ogni nuovo percorso restano soggetti alla scansione completa. Il file `.env.production` tracciato è stato rimosso; `.env.example` ora contiene solo segnaposto.
