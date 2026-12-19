# Sanità360 — chiusura unificata dei cinque gate esterni

**Data verifica:** 19 dicembre 2026  
**Repository:** `samuelzezza-lab/dueconti`  
**Commit applicativo verificato:** `b702754c25974fe020931dc483f725dd906bc137`  
**Decisione:** NO-GO per dati sanitari reali e QR paziente. Le verifiche automatiche sono verdi, ma i cinque gate esterni sotto non risultano chiusi.

Questo documento raccoglie in un unico punto le azioni residue, le evidenze live e il criterio oggettivo di chiusura. Non contiene né richiede segreti in chiaro.

## Esito sintetico

| Gate | Stato verificato | Cosa manca per chiuderlo |
|---|---|---|
| 1. Pulizia e controllo Storage Supabase | BLOCCATO — workflow eseguito senza credenziali e quindi saltato | Configurare i due GitHub Actions secrets e avviare prima DRY-RUN; controllare il riepilogo; APPLY solo dopo approvazione esplicita e revisione del manifest. |
| 2. Deploy Cloudflare | BLOCCATO — deploy workflow skipped sul commit verificato | Configurare token/account e URL HTTPS definitivo nelle impostazioni GitHub; rilanciare il workflow e fare smoke test pubblico e autenticato sullo stesso SHA. |
| 3. Privilegi pg_net | BLOCCATO — verifica live ripetuta su entrambi i progetti | Intervento del proprietario dell'estensione/Supabase; il ruolo SQL disponibile non è superuser e non può revocare in sicurezza i privilegi del proprietario. |
| 4. Provider AI e calendari | BLOCCATO — codice presente, integrazioni live non dimostrate | Approvazione contrattuale/regionale e configurazione privata AI; credenziali OAuth Google/Microsoft, redirect HTTPS e test reali. |
| 5. Privacy e identità QR | BLOCCATO — QR paziente disabilitato | Verifica destinatario indipendente e proporzionata, DPIA/approvazione titolare, test end-to-end e approvazione formale prima di togliere il flag. |

## 1. Storage: pulizia degli oggetti orfani

**Evidenza:** il workflow `.github/workflows/sanita360-storage-cleanup.yml` è stato aggiornato per distinguere chiaramente `NOT EXECUTED`, `DRY-RUN` e `APPLY MODE`. Nel run precedente i secret non erano presenti e la procedura non ha interrogato né cancellato oggetti.

**Configurazione richiesta direttamente in GitHub → Settings → Secrets and variables → Actions:**
- `SANITA360_SUPABASE_URL`
- `SANITA360_SUPABASE_SERVICE_ROLE_KEY`

**Sequenza obbligatoria:**
1. Configurare i due valori direttamente nei GitHub Actions secrets, mai nel repository o in chat.
2. Avviare il workflow in modalità DRY-RUN.
3. Verificare che il riepilogo riporti l'inventario effettivamente letto, gli oggetti candidati e i motivi di esclusione.
4. Verificare che ogni oggetto candidato sia orfano e che i riferimenti di documento/organizzazione siano coerenti.
5. Solo dopo approvazione esplicita del titolare, eseguire APPLY e conservare il report.

**Stato attuale:** nessuna cancellazione eseguita; nessuna pulizia dichiarata completata. Non attivare APPLY in automatico.

## 2. Deploy Cloudflare

**Evidenza:** il workflow `Sanità360 Cloudflare Deploy` sul commit `b702754c25974fe020931dc483f725dd906bc137` risulta `skipped`. Un precedente run ha documentato l'assenza dei parametri di deploy.

**Configurazione richiesta direttamente in GitHub → Settings → Secrets and variables → Actions:**
- Secret `CLOUDFLARE_API_TOKEN`, con permessi minimi necessari per il Worker/Workers Builds.
- Secret `CLOUDFLARE_ACCOUNT_ID`.
- Variable `SANITA360_PRODUCTION_URL`, URL HTTPS del dominio definitivo scelto.

**Sequenza obbligatoria:**
1. Inserire i valori nelle impostazioni Actions, non nel codice.
2. Eseguire il workflow sul commit che ha superato CI e CodeQL.
3. Verificare il deployment attivo del Worker `fudget`, non soltanto una build/versione creata.
4. Eseguire smoke test HTTPS anonimo e autenticato, API protette, login/logout e percorsi non autorizzati.
5. Verificare rollback e configurazione effettiva di osservabilità/logging nel dashboard Cloudflare.

**Stato attuale:** nessun deploy live verificato sul commit indicato. Non dichiarare il sito pubblicato o aggiornato.

## 3. pg_net: privilegi effettivi

**Verifica SQL live del 19 dicembre 2026**, eseguita in sola lettura su:
- Primary `eivmktaoxyynjhhwmeri`: schema estensione `public`.
- Staging `cetoufgylarhsvjbmbxb`: schema estensione `extensions`.

Entrambi riportano:
- `pg_net 0.20.0`, `extrelocatable=false`.
- Funzione `net.http_post(text,jsonb,jsonb,jsonb,integer)`.
- `EXECUTE` ancora disponibile a `anon`, `authenticated`, `medora_app` e `medora_qr_resolver`.
- Ruolo corrente `postgres`, `is_superuser=off`.

**Decisione:** non tentare di spostare o disinstallare l'estensione e non dichiarare risolto il warning. Le migrazioni applicative non possono assumere la proprietà dell'estensione o dei suoi oggetti.

**Azione necessaria:** aprire una richiesta al supporto Supabase/DBA chiedendo una procedura supportata per revocare l'accesso PUBLIC/ruoli non autorizzati alle funzioni `net.http_*`, senza interrompere dipendenze del provider. Dopo l'intervento, ripetere `has_function_privilege` su tutte le funzioni HTTP e tutti i ruoli elencati, su entrambi i progetti. Chiudere solo quando i risultati live sono negativi per i ruoli non autorizzati.

## 4. AI privata e calendari Google/Microsoft

### AI
Il gateway privato, lo scanner e il servizio di trascrizione hanno codice e build CI; ciò non prova che un runtime privato sia distribuito o approvato. Non usare Workers AI o provider pubblici come fallback per contenuti sanitari.

Prima di attivare il gateway:
- scegliere un provider/modello con licenza e condizioni compatibili con l'uso aziendale previsto;
- ottenere e archiviare DPA, sub-responsabili, localizzazione effettiva, retention, opt-out training e, quando necessario, ZDR approvato per lo specifico account/endpoint;
- distribuire l'endpoint privato con TLS, autenticazione server-to-server, allowlist e log minimizzati;
- configurare il secret solo nel runtime che lo utilizza;
- eseguire test sintetici di disponibilità, isolamento, timeout, limiti, cancellazione e revisione umana;
- mantenere i gate server-side disabilitati finché ogni prova non è acquisita.

### Google Calendar e Microsoft Outlook
Il codice OAuth è presente ma l'integrazione non è live senza configurazione del provider. Servono:
- applicazioni OAuth registrate nei rispettivi pannelli;
- redirect HTTPS esatto sul dominio definitivo;
- client ID e client secret conservati esclusivamente in secrets server-side;
- consenso esplicito degli utenti e scope minimi;
- test su account autorizzati di connessione, refresh, sincronizzazione, conflitti, disconnessione e revoca.

**Stato attuale:** non esistono prove di chiamate live riuscite a provider AI o calendari. Non mostrare queste integrazioni come collegate.

## 5. Consegna al paziente tramite PDF — QR ritirato

Decisione di prodotto del 19 dicembre 2026: il QR non fa più parte del flusso MVP. Il feature gate resta hard-disabled; la pagina paziente QR è stata disattivata e il pannello professionista mostra la nuova direzione PDF. Le vecchie API QR restano fail-closed; non riattivare il flag.

La nuova specifica è `docs/privacy/PDF-PAZIENTE-FLUSSO-E-CONTROLLI.md`.

Prima di implementare/attivare la consegna:
1. Generare il PDF soltanto da una versione immutabile revisionata e approvata dal professionista.
2. Definire con titolare/DPO il canale sicuro e la verifica del destinatario; non inviare automaticamente a recapiti non verificati.
3. Se viene scelto l'email, applicare le cautele pertinenti del Garante: indirizzo verificato, file protetto e password/chiave comunicata separatamente ove previsto.
4. Testare autorizzazioni, isolamento tra studi, metadati, cache, audit minimizzato, cancellazione dei file temporanei e accessibilità con dati sintetici.
5. Aggiornare informativa, registro e DPIA screening in base al flusso effettivamente implementato.

**Stato attuale:** QR ritirato e disabilitato; generazione PDF e canale di consegna non ancora dichiarati operativi. NO-GO per dati sanitari reali fino a chiusura dei gate pertinenti e approvazione del titolare.

## Verifiche automatiche sul commit

Sul commit `b702754c25974fe020931dc483f725dd906bc137` i run GitHub verificati risultano:
- Sanità360 CI `50475060716`: SUCCESS.
- PostgreSQL Migration Tests `50475060690`: SUCCESS.
- CodeQL `50475060700`: SUCCESS.
- Sanità360 Cloudflare Deploy `50475060655`: SKIPPED.

Il verde CI/CodeQL prova la riuscita dei controlli automatici eseguiti; non prova deploy live, configurazione dei secret, accesso provider, approvazione privacy o idoneità all'uso con dati sanitari reali.

## Criterio di chiusura complessivo

Sanità360 può passare a un pilota con dati sanitari soltanto dopo evidenza documentata per tutti i gate pertinenti, test live sul dominio definitivo, approvazione del titolare e revisione legale/privacy. Fino ad allora: demo e test con dati sintetici soltanto; QR, upload documentale e AI sanitaria restano fail-closed secondo i rispettivi gate.


## Verifica privilegi pg_net estesa — 19 dicembre 2026

La verifica in sola lettura è stata estesa a tutte e quattro le funzioni HTTP in entrambi i progetti. Per ciascuna funzione, `has_function_privilege` restituisce `true` per tutti i ruoli elencati:

| Funzione | Primary: anon/authenticated/medora_app/medora_qr_resolver | Staging: anon/authenticated/medora_app/medora_qr_resolver |
|---|---|---|
| `net.http_get(text,jsonb,jsonb,integer)` | EXECUTE | EXECUTE |
| `net.http_post(text,jsonb,jsonb,jsonb,integer)` | EXECUTE | EXECUTE |
| `net.http_delete(text,jsonb,jsonb,integer,jsonb)` | EXECUTE | EXECUTE |
| `net.http_collect_response(bigint,boolean)` | EXECUTE | EXECUTE |

Anche `service_role` dispone di EXECUTE. La verifica precedente su `http_post` era quindi rappresentativa, ma ora il problema è confermato per tutte le quattro funzioni e per entrambi gli ambienti. La query è stata eseguita come `postgres` non-superuser; nessun ACL è stato modificato.

**Impatto operativo:** non concedere ruoli applicativi l'accesso diretto allo schema `net` e non creare nuove dipendenze applicative da `pg_net`. La chiusura richiede intervento Supabase/owner-level e nuova verifica live di ogni funzione, non una migrazione eseguita dal normale ruolo applicativo.


### Conferma proprietario e ACL effettivi

Un'ulteriore query live in sola lettura ha verificato, per tutte e quattro le funzioni `net.http_*` e su entrambi i progetti:
- proprietario della funzione: `supabase_admin`;
- ACL effettivo: `{=X/supabase_admin,supabase_admin=X/supabase_admin}`, cioè EXECUTE a PUBLIC e al proprietario;
- USAGE sullo schema `net`: `true` per `anon`, `authenticated`, `medora_app` e `medora_qr_resolver`.

Questo conferma che il permesso non deriva da un grant diretto nominativo a ciascun ruolo: è il privilegio PUBLIC sulla funzione, combinato con USAGE sullo schema. La revoca va eseguita dal proprietario `supabase_admin` o tramite un intervento supportato dal provider. Il ruolo `postgres` disponibile non è superuser e non possiede gli oggetti; non tentare di forzare l'operazione.


## Verifica advisor RLS legacy archive — 19 dicembre 2026

Il warning advisor del progetto primary segnala 18 tabelle con RLS attivo e nessuna policy nello schema isolato `legacy_archive_20261216`. La verifica live dei privilegi ha confermato su primary (29 tabelle) e staging (11 tabelle):

- `USAGE` sullo schema: `false` per `anon`, `authenticated` e `service_role`;
- `SELECT` sulle tabelle: zero privilegi per `anon`, `authenticated` e `service_role`.

Il warning è quindi relativo a tabelle archiviate non accessibili ai ruoli API/applicativi verificati; non è una ragione per aggiungere policy permissive. Non è stata eseguita alcuna modifica o cancellazione dell'archivio. Conservare l'isolamento e valutare una rimozione solo con retention approvata, backup verificato e change plan.


## Verifica Supabase Storage live — 19 dicembre 2026

Su primary e staging sono stati verificati i tre bucket Sanità360:

| Bucket | Visibilità | Limite | MIME |
|---|---:|---:|---|
| `sanita360-deletion-ledger` | privato | 1 MiB | JSON |
| `sanita360-document-quarantine` | privato | 15 MiB | PDF, testo, RTF, JPEG, PNG, WEBP, HEIC/HEIF, AVIF, TIFF |
| `sanita360-private-documents` | privato | 15 MiB | PDF, testo, RTF, JPEG, PNG, WEBP, HEIC/HEIF, AVIF, TIFF |

Verifica delle tabelle `storage.objects` e `storage.buckets` in entrambi i progetti:
- RLS attivo su entrambe;
- zero policy RLS definite su entrambe;
- i privilegi SQL di tabella SELECT/INSERT risultano concessi anche ai ruoli API, ma senza policy RLS questi ruoli non ottengono righe tramite il normale accesso SQL; `service_role` è distinto e bypassa RLS secondo il modello Supabase;
- `FORCE ROW LEVEL SECURITY` non è attivo.

**Limite della verifica:** questa fotografia di configurazione non prova il corretto funzionamento di upload/download via Storage API, signed URL, isolamento per organizzazione, né la protezione del service-role key. Non è stato eseguito alcun test con dati reali o cancellazione.


## Verifica CI aggiornata — commit da622a8 — 19 dicembre 2026

Sul commit `da622a8de99df4605fc978d58703d5c973dfce91` i run GitHub Actions sono stati verificati dopo il completamento:

- Sanità360 CI `50475843776`: **SUCCESS**. Typecheck, test Vitest, build Next.js, smoke test locale dell'app/API e build OpenNext per Cloudflare completati.
- Sanità360 PostgreSQL Migration Tests `50475843779`: **SUCCESS**.
- CodeQL Security Analysis `50475843775`: **SUCCESS**.
- Sanità360 Cloudflare Deploy `50475843772`: **SKIPPED**. Non equivale a deploy attivo.
- Nel CI, i job scanner ClamAV e trascrizione vocale isolata sono entrambi **SUCCESS** (build container). Questo prova la build, non il loro deployment o la configurazione dei segreti runtime.

**Conclusione:** tutti i controlli automatici di CI, migrazioni e CodeQL sul commit `da622a8` sono verdi. Rimangono invariati i cinque gate esterni descritti sopra: Storage DRY-RUN con credenziali, deploy Cloudflare e smoke test live, intervento owner-level pg_net, provider AI/calendari configurati e approvati, verifica indipendente destinatario/approvazione privacy QR. QR e trattamento documenti sanitari reali restano non autorizzati fino alla chiusura dei gate pertinenti.
