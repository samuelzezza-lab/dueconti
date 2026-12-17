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

## Configurazione obbligatoria di Workers Builds per OpenNext

Questi valori si configurano in Cloudflare Dashboard → Workers & Pages → `fudget` → Settings → Build. Non sono letti da `wrangler.toml`.

Impostare:
- Root directory: lasciare vuoto (repository root).
- Build command: `npx @opennextjs/cloudflare build`.
- Deploy command: `npx @opennextjs/cloudflare deploy` (oppure `upload` solo se si usa esplicitamente il rilascio graduale).

Workers Builds deve avere anche le variabili/segreti richiesti dall'applicazione durante il build Next.js, configurati nella sezione Build variables and secrets. Non inventare o inserire valori fittizi: confrontare i nomi richiesti dal codice e configurare i valori reali nell'ambiente Cloudflare. Un build che non dispone di una variabile necessaria alla generazione statica può fallire anche se i comandi sono corretti.

La preview locale è uno script del repository, non un campo da presumere nelle impostazioni Workers Builds:
- `npm run preview`: `opennextjs-cloudflare build && opennextjs-cloudflare preview`.
- `npm run cf:build`: build OpenNext.
- `npm run deploy`: build e deploy tramite OpenNext.

Dopo aver salvato le impostazioni Cloudflare, riavviare il build della PR e controllare il log completo. Non unire finché il check Workers Builds non è verde sullo SHA corrente.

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

- `Portale Italia CI` sul commit `7ddbcd63da6d7495cb688553a4731352a5d07abb`: **success**; typecheck, test, build Next, build OpenNext, build scanner e build servizio voce completati.
- `Sanità360 PostgreSQL Migration Tests` sul commit `b6acedb4f92fcb886cf17942e5016adc89966ff6`: **success**, incluse le migrazioni fino a `0041` e le prove atomiche di calendario, inviti, documenti, QR, AI, upload e voce.
- CodeQL sul commit `b7b5a1a0a72213f1d4386a565fee2f849967c402`: **success** per il codice allora presente; la nuova analisi sullo SHA corrente è in esecuzione. La CI completa sullo SHA corrente è in attesa.
- Deploy Cloudflare: non verificato; nessun workflow GitHub di deploy presente nel repository.
- Smoke test del dominio `prezzospesa.it`: non completato in questa verifica.

## Gitleaks — eccezioni storiche

La scansione del 16 dicembre 2026 ha individuato 20 corrispondenze storiche. La revisione del codice ha classificato le corrispondenze come identificatori localStorage/cache, chiavi pubbliche Supabase anon/publishable o identificatori del catalogo fonti; nessuna corrispondenza è stata identificata come service-role key o secret server-side. Le eccezioni sono elencate in `.gitleaks.toml`, ognuna vincolata a uno specifico commit immutabile e percorso. Ogni nuova modifica e ogni nuovo percorso restano soggetti alla scansione completa. Il file `.env.production` tracciato è stato rimosso; `.env.example` ora contiene solo segnaposto.
