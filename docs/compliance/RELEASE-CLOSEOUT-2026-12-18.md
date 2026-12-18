# Sanità360 — chiusura operativa e blocchi di rilascio
**Verifica:** 18 dicembre 2026  
**Repository:** `samuelzezza-lab/dueconti`  
**Worker previsto:** `fudget`  
**Decisione:** pronto per dimostrazioni e test con dati sintetici; NON autorizzato per dati sanitari reali, AI sanitaria o consegna QR al paziente.

Questo registro distingue ciò che è stato verificato da ciò che richiede accesso del titolare, approvazione di un cliente o revisione indipendente. Non è una certificazione, un parere legale o un'autorizzazione sanitaria.

## 1. Verifiche aggiornate in questa sessione

| Area | Evidenza | Esito |
|---|---|---|
| GitHub CodeQL sul commit `49733e86210017ce4e4a5244190e8e1426373335` | Run 1764 completata con `success` | Superata |
| CI applicazione sullo stesso commit | Run 3863 conclusa con `cancelled` dopo nuove push concorrenti | Non valutata; va rieseguita su un commit stabile |
| Test migrazioni PostgreSQL sullo stesso commit | Run 1727 conclusa con `cancelled` dopo nuove push concorrenti | Non valutati; va rieseguita su un commit stabile |
| Supabase principale | Stato ACTIVE_HEALTHY, regione eu-west-1; controlli Supabase security/performance/health completati, un warning | Attivo; warning da valutare |
| Supabase staging | Stato ACTIVE_HEALTHY, regione eu-west-1; nessun warning/critical nei controlli restituiti | Attivo |
| RLS sanitario | 24 tabelle medora con RLS e FORCE RLS secondo audit precedente | Presente; restano test indipendenti cross-tenant |
| AI | Gateway con gate server-side; nessuna prova di approvazione account provider | Bloccata per default; non sbloccare |
| QR paziente | Gate destinatario non chiuso | Bloccato |
| Backup/restore | Script e test sintetici presenti; restore reale non eseguito | Aperto |
| Cloudflare telemetry | `wrangler.toml` attuale imposta observability, logs e traces su false | Configurazione sorgente corretta; deploy e verifica dashboard ancora da fare |

## 2. Chiarimento Mistral: ZDR e endpoint UE

La documentazione ufficiale Mistral consultata il 18 dicembre 2026 precisa:

- ZDR copre soltanto endpoint stateless supportati; tra questi figurano `/v1/chat/completions` e `/v1/ocr`.
- ZDR non copre API/prodotti stateful, Agents, Batch, Conversations, Libraries e Files API.
- ZDR e training opt-out sono controlli distinti.
- ZDR richiede un'organizzazione idonea, piano pay-as-you-go, richiesta a Mistral e approvazione esplicita; la presenza di un flag nel codice non prova che Mistral lo abbia concesso.
- L'endpoint `api.eu.mistral.ai` instrada l'inferenza nell'UE, ma non rende regionali tutti i dati di account, billing, access management e analytics.

Fonti ufficiali:
- https://docs.mistral.ai/admin/monitor-comply/zero-data-retention/
- https://docs.mistral.ai/inference/regional-inference
- https://help.mistral.ai/it/articles/347629-dove-vengono-archiviati-i-miei-dati-o-quelli-della-mia-organizzazione

**Azione:** mantenere non impostati i gate runtime finché non sono archiviati prova dell'opt-out API, approvazione ZDR e conferma della copertura per gli endpoint e il modello effettivamente usati.

## 3. Supabase: warning pg_net

La verifica live ha rilevato sul progetto principale:
- estensione `pg_net` versione 0.20.0 registrata nello schema `public`;
- `pg_net` non relocatable (`extrelocatable=false`);
- funzioni esposte nello schema `net`;
- nessuna funzione applicativa esaminata richiama `net.http_*`;
- nessun job `pg_cron` attivo esaminato richiama `net.http_*`.

Lo staging ha invece `pg_net` installato nello schema `extensions`. La migrazione storica `20261209202505_enable_pg_net_for_radar_scheduler.sql` esegue `create extension if not exists pg_net;`, senza indicare uno schema.

**Decisione prudenziale:** non tentare `ALTER EXTENSION ... SET SCHEMA`, perché l'estensione installata sul principale dichiara `extrelocatable=false`; non disinstallarla senza una verifica completa delle dipendenze e un piano di rollback. Il warning non dimostra una vulnerabilità sfruttabile, ma va mantenuto nel registro e corretto soltanto con una procedura supportata e testata. Nessuna modifica live è stata eseguita.

## 4. Cloudflare: correzione dello stato documentale

La versione attuale di `wrangler.toml` contiene:
- `[observability] enabled = false`;
- `[observability.logs] enabled = false`, `invocation_logs = false`, `persist = false`;
- `[observability.traces] enabled = false`, `persist = false`;
- `redact_query_string = true`.

Un precedente audit vendor riporta ancora la vecchia configurazione `enabled = true`: quel passaggio è superato e deve essere letto insieme a questo registro e al file `docs/compliance/CLOUDFLARE-TELEMETRY-PRIVACY-HARDENING-2026-12-18.md`.

**Non dichiarare il controllo chiuso:** la configurazione nel repository non prova il deployment. Dopo il deployment, verificare nel dashboard Cloudflare che il Worker effettivo abbia logs/traces disattivati e controllare separatamente Logpush, zone logs, security events, analytics, Customer Metadata Boundary, DPA e sub-responsabili. La documentazione Cloudflare segnala che Workers Logs possono seguire il Metadata Boundary configurato e, in assenza di tale confine, essere conservati globalmente.

Fonte ufficiale: https://developers.cloudflare.com/workers/observability/logs/workers-logs/

## 5. Supabase: residenza e backup

I progetti principale e staging sono nella regione Irlanda `eu-west-1`. Il DPA Supabase distingue il database e i backup nella regione selezionata da metadati, log, telemetria, supporto e altri trattamenti che possono avvenire altrove. I backup giornalieri del piano a pagamento non sostituiscono il restore reale e la verifica della retention effettiva.

Fonti ufficiali:
- https://supabase.com/legal/customer-resources/data-processing-addendum
- https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq
- https://supabase.com/docs/guides/platform/backups

**Azione:** archiviare il DPA effettivamente applicabile all'account, sub-responsabili, retention e prova del piano; completare restore su un nuovo progetto isolato, mai sovrascrivendo produzione o staging esistente.

## 6. Cosa può essere considerato chiuso adesso

- Struttura tecnica e controlli server-side principali predisposti.
- Gate AI fail-closed presenti: senza approvazione esplicita non deve partire alcuna richiesta al provider.
- QR paziente mantenuto bloccato.
- Documentazione di lavoro privacy, DPA, condizioni B2B, DPIA, MDR/AI Act e percorso PA/ASL presente nel repository.
- Listino pilota e stima costi documentati in `docs/COMMERCIAL-COST-BASELINE-DEC-2026.md`.
- Configurazione sorgente Cloudflare con telemetria persistente disattivata.

Questi elementi consentono demo, revisione interna e test con dati sintetici. Non consentono di dichiarare Sanità360 conforme, certificato, idoneo per ospedali/ASL o pronto a trattare dati di pazienti.

## 7. Ultimi gate prima di un pilota con dati sanitari reali

### Da completare tecnicamente
- [ ] Rieseguire CI applicazione e test migrazioni PostgreSQL sullo stesso commit stabile e ottenere `success`.
- [ ] Eseguire il deployment Cloudflare controllato e verificare la configurazione effettiva nel dashboard.
- [ ] Eseguire restore reale su progetto Supabase nuovo e isolato, con backup cifrato autentico e chiavi gestite fuori dalla chat.
- [ ] Eseguire penetration test indipendente e chiudere le vulnerabilità.
- [ ] Completare test negativi cross-tenant, MFA, recupero account, upload, malware, retention e cancellazione.

### Da completare dal gestore e dai professionisti
- [ ] Identificare il soggetto giuridico che vende il servizio e completare dati reali.
- [ ] Ottenere DPA, sub-responsabili, opt-out training e ZDR Mistral con prove account-specific.
- [ ] Verificare DPA, piano, log, trasferimenti e sub-responsabili Supabase e Cloudflare.
- [ ] Completare cookie/SDK audit nel browser.
- [ ] Completare screening e, se richiesta/indicata, DPIA del titolare cliente.
- [ ] Far revisionare e armonizzare informativa, DPA art. 28, condizioni B2B, retention e SLA da legale italiano.
- [ ] Ottenere parere scritto sulla destinazione d'uso e sulla classificazione MDR/AI Act delle funzioni.
- [ ] Erogare e registrare AI literacy.
- [ ] Chiudere la verifica del destinatario QR e la relativa valutazione privacy/sicurezza.
- [ ] Ottenere approvazione scritta del cliente titolare e firmare gli accordi prima di attivare i gate.

## 8. Regola finale

**GO limitato:** demo e prove interne con dati sintetici o effettivamente anonimizzati, senza invio di dati sanitari a provider esterni.

**NO-GO:** referti, prescrizioni, immagini cliniche, dati identificabili di pazienti; AI sanitaria; consegna di contenuti sanitari via QR; vendita come prodotto certificato o approvato da ASL/ospedali.

Nessun segreto, password, chiave privata, token o dato di paziente deve essere inserito in chat o in repository.

## 9. Verifica tecnica aggiuntiva — database, storage e privilegi (18 dicembre 2026)

### Database e isolamento
- Produzione e staging risultano `ACTIVE_HEALTHY` nella regione Irlanda `eu-west-1`.
- L'organizzazione Supabase collegata risulta sul piano `Free`.
- Nel database principale sono presenti 26 tabelle nello schema `medora`: tutte 26 hanno RLS abilitato e FORCE RLS; nessuna è priva di policy.
- Le tabelle Sanità360 risultano vuote al momento del controllo; non risultano organizzazioni Sanità360 create.
- I test automatici PostgreSQL per isolamento tra organizzazioni/settori, ruoli, QR, sessioni e migrazioni sono passati nel run `50381706016` sul commit `3bcd73ca3599`.

### Storage
I tre bucket Sanità360 esaminati sono tutti `public=false`:
- `sanita360-private-documents`
- `sanita360-document-quarantine`
- `sanita360-deletion-ledger`

La tabella `storage.objects` ha RLS attivo e nessuna policy client: l'accesso diretto anonimo/autenticato è quindi negato; i flussi applicativi devono usare esclusivamente accesso server-side autorizzato. Questa verifica riguarda la configurazione live, non un test di upload/download end-to-end.

### Blocco residuo pg_net — NON RISOLTO
La verifica live su entrambi i progetti ha rilevato `pg_net 0.20.0`, con funzioni HTTP nello schema `net`. I privilegi effettivi consentono ancora `EXECUTE` ai ruoli `anon`, `authenticated`, `medora_app` e `medora_qr_resolver`, perché le funzioni mantengono il privilegio `PUBLIC EXECUTE`.

L'estensione è non-relocatable; non va rimossa o spostata con `ALTER EXTENSION SET SCHEMA`. Il ruolo di connessione disponibile è `postgres`, che non è membro del ruolo proprietario `supabase_admin`. Un tentativo di modificare i default privileges di `supabase_admin` è stato rifiutato dal database per mancanza di privilegi. La migrazione di revoca è stata registrata sullo staging, ma la successiva verifica ha dimostrato che gli ACL effettivi non sono cambiati: **non considerare il controllo risolto**.

Non è stata modificata la produzione. Per chiudere questo punto serve un intervento autorizzato dal proprietario dell'estensione o da Supabase, seguito da verifica live con `has_function_privilege` per ogni ruolo. Il job cron attivo esaminato esegue soltanto la pulizia dei dati effimeri e non richiama `net.http_*`; non risultano funzioni applicative Sanità360 che chiamino tali endpoint.

### Backup e ripristino
- I test sintetici degli script di backup/ripristino controllano cifratura, conferma esplicita, target vuoto e riconciliazione del deletion ledger.
- Non è stato eseguito un backup autentico né un ripristino su un nuovo progetto.
- L'organizzazione Supabase è sul piano Free; la documentazione Supabase indica i backup giornalieri per i database dei clienti a pagamento e il ripristino su nuovo progetto/PITR come funzioni dei piani a pagamento. Non è stato creato un progetto aggiuntivo, per evitare costi non autorizzati.

### AI e Mistral
Il gateway applicativo continua a richiedere approvazione globale e approvazione per settore; per Mistral richiede inoltre conferma separata di training opt-out e ZDR. Non è disponibile evidenza account-specific che tali controlli siano stati approvati da Mistral. I gate restano quindi chiusi. L'endpoint EU prova la geografia dell'inferenza, non la residenza di tutti i metadati di account e controllo.

### Cloudflare
La configurazione sorgente `wrangler.toml` disabilita observability, logs e traces persistenti e ora la CI verifica questi valori. Non è stata verificata la configurazione del Worker già distribuito, né Logpush, zone logs, analytics o Metadata Boundary nel dashboard. La verifica live richiede accesso al pannello Cloudflare o un deployment controllato seguito da controllo account.

### Test applicativi
I test precedenti hanno evidenziato fixture non aggiornate rispetto al campo obbligatorio `sectorId` e alla lista dei settori autorizzati. Le fixture sono state corrette senza indebolire la validazione server-side. Il routing della voce `Lista materiali` è stato corretto affinché apra la chat; `Computo materiali` resta un documento.

**Stato dell'ultimo commit:** `9412a0de33fb`. I workflow di CI, CodeQL e migrazioni PostgreSQL sono stati avviati su questo commit; non dichiararli verdi finché GitHub non riporta `completed/success`.

