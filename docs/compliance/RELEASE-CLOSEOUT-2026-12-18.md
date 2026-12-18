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
