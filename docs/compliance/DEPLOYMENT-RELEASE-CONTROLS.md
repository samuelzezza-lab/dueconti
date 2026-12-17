# Sanità360 — controlli di rilascio Cloudflare

## Percorso verificato nel repository

1. Un push su `main` avvia `Portale Italia CI`.
2. La CI esegue installazione dipendenze, controllo runtime, sintassi service worker, scansione Gitleaks, audit dipendenze, SBOM, TypeScript, test, Next build e build OpenNext.
3. Il workflow `Sanità360 PostgreSQL Migration Tests` applica tutte le migrazioni in ordine su PostgreSQL isolato e verifica RLS, QR, account, agenda, pratiche, inviti, sessioni e retention effimera.
4. Il file `wrangler.toml` identifica il Worker `fudget`, l'entrypoint OpenNext e il binding AI remoto.
5. Il comando `npm run deploy` è definito in `package.json`, ma richiede un'autenticazione Cloudflare valida nell'ambiente che esegue Wrangler.

## Stato della pipeline di deploy

**Nel repository non esiste attualmente un workflow GitHub Actions di deploy Cloudflare.** La cartella `.github/workflows` contiene CI, CodeQL, test PostgreSQL, aggiornamento lockfile e monitor fonti; nessun job pubblica il Worker.

È stata documentata in precedenza una possibile integrazione Cloudflare Workers Builds collegata a GitHub, ma la sua configurazione e l'ultimo deploy non sono verificabili dal repository. Non considerare un commit, una build OpenNext o una CI verde come prova di pubblicazione.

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

## Stato verificato al 17 dicembre 2026

- `Portale Italia CI` sul commit `2245ed117f1a754cc5b3ac4bb5007e5e1a4586ba`: **success**; typecheck, test, build Next, build OpenNext, build scanner e build servizio voce completati.
- `Sanità360 PostgreSQL Migration Tests` sul commit `9f2179cec0d6509fa9608dd369af4a28cf1d7e2b`: **success**, incluse le nuove migrazioni e prove atomiche fino a calendario.
- Il test PostgreSQL aggiornato sul commit `f9774fc57fcbda4417cd1b84dc1a8d0fd560fa37` è in esecuzione; CodeQL e CI completa sullo SHA corrente devono ancora terminare.
- Deploy Cloudflare: non verificato; nessun workflow GitHub di deploy presente nel repository.
- Smoke test del dominio `prezzospesa.it`: non completato in questa verifica.

## Gitleaks — eccezioni storiche

La scansione del 16 dicembre 2026 ha individuato 20 corrispondenze storiche. La revisione del codice ha classificato le corrispondenze come identificatori localStorage/cache, chiavi pubbliche Supabase anon/publishable o identificatori del catalogo fonti; nessuna corrispondenza è stata identificata come service-role key o secret server-side. Le eccezioni sono elencate in `.gitleaks.toml`, ognuna vincolata a uno specifico commit immutabile e percorso. Ogni nuova modifica e ogni nuovo percorso restano soggetti alla scansione completa. Il file `.env.production` tracciato è stato rimosso; `.env.example` ora contiene solo segnaposto.
