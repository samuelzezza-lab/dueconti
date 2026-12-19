# Sanità360 — registro delle evidenze e gate di rilascio

**Versione:** 0.1 — 19 dicembre 2026  
**Stato complessivo:** PREPARAZIONE TECNICA IN CORSO — NO-GO per dati sanitari reali e per rilascio a strutture sanitarie.  
**Scopo:** raccogliere in un unico punto le prove disponibili, le verifiche non ancora eseguite e le approvazioni che restano in capo al titolare, al gestore e ai consulenti competenti.

Questo registro non è una certificazione, un audit indipendente, una DPIA approvata, un parere MDR o una dichiarazione di conformità GDPR/AI Act.

## 1. Backup, cancellazione e disaster recovery

| Controllo | Evidenza nel repository | Stato | Cosa manca |
|---|---|---|---|
| Backup database | `infra/medora/backup/create-encrypted-backup.sh`: dump ruoli, schema e dati; verifica project ref e conferma che le scritture siano state fermate | Implementato, non eseguito su tenant reale | Eseguire backup controllato con dataset sintetico e registrare checksum, durata e dimensione |
| Cifratura archivio | Archivio cifrato con AGE; sidecar SHA-256; permessi locali restrittivi via `umask 077` | Implementato nel flusso | Verificare gestione, custodia, rotazione e recuperabilità della chiave AGE |
| Storage | `export-storage.mjs`: export autenticato, manifest per bucket/oggetto, dimensione e SHA-256; ledger escluso | Implementato nel flusso | Verificare inventario e privacy effettiva di ogni bucket nel progetto reale |
| Protezione file temporanei | Gli script estraggono dump e file in directory temporanee in chiaro prima/durante cifratura o restore | Rischio operativo da presidiare | Eseguire solo su host/disco cifrato e temporaneo, con accesso ristretto; verificare cleanup anche dopo crash. Il codice non dimostra da solo che il disco sia cifrato |
| Restore isolato | `restore-encrypted-backup.sh` e `restore-target-empty.sql`: target distinto, conferma esplicita, controllo DB vuoto, checksum, controlli archivio, restore Storage | Procedura implementata; prova reale non eseguita | Ripristinare in un nuovo progetto isolato, esclusivamente con dati sintetici |
| Anti-resurrection cancellazioni | `reconcile-deletion-ledger.mjs`: legge tombstone dal progetto sorgente e applica cancellazioni al target | Codice e test presenti | Dimostrare con documento sintetico cancellato prima del backup/restore che non ricompaia |
| Retention documenti e backup | `RETENTION-AND-ERASURE-SCHEDULE.md` | Non approvata | Il titolare deve stabilire tempi per originali, OCR, versioni, audit, log, backup e copie provider |
| RPO/RTO | `WORKPILOT-BACKUP-RESTORE-DR-ACCEPTANCE.md` | Non definiti | Concordare valori, misurarli durante restore e approvarli contrattualmente |
| Backup provider e copie gestite | Configurazione reale e contratti non verificati dal repository | Aperto/bloccante | Ottenere dal provider retention, localizzazione, accessi, backup, cancellazione e responsabilità |

### Procedura obbligatoria per il test isolato

1. Aprire un ticket di esercitazione autorizzato e usare esclusivamente dati sintetici.
2. Verificare il project ref sorgente e creare un progetto Supabase temporaneo separato, vuoto e dedicato al test.
3. Mettere in pausa le scritture di documenti e agenda durante la finestra di backup; non considerare la variabile `BACKUP_QUIESCED=YES` una prova automatica della pausa.
4. Generare l'archivio cifrato, verificare SHA-256 e custodire separatamente la chiave AGE.
5. Ripristinare database e Storage sul target isolato; verificare conteggi, checksum, bucket privati, ruoli e policy.
6. Verificare la riconciliazione delle cancellazioni con almeno un documento sintetico cancellato.
7. Verificare che sorgente e ambienti non interessati siano rimasti invariati.
8. Misurare tempi effettivi e confrontarli con RPO/RTO approvati; registrare esito, anomalie e remediation senza includere contenuti o segreti.
9. Eliminare il progetto temporaneo e le copie di prova secondo istruzione documentata.

## 2. Isolamento tra studi, reparti e professionisti

| Controllo | Evidenza | Stato | Cosa manca |
|---|---|---|---|
| Tenant organization | RLS e helper membership nelle migrazioni Sanità360 | Implementato nel database di test | Verifica end-to-end con identità distinte su ambiente isolato |
| Reparti | `enterprise-department-isolation.sql`: accesso al reparto assegnato, rifiuto del reparto diverso, membership e audit | Test SQL presente | Testare anche API e Storage con due utenti e due reparti |
| Cross-tenant | `cross-tenant-isolation.sql`: nuovo test negativo su lettura documenti/membership e inserimento su tenant diverso | Aggiunto alla suite PostgreSQL | Attendere CI; poi test end-to-end con due tenant sintetici |
| Ruoli | Policy RLS e autorizzazioni server-side | Test e contratti presenti | Verificare matrice completa owner/admin/professional/assistant/read-only e revoca immediata |
| Service role | Guardie esplicite nelle RPC e policy deny-all sulle tabelle solo server | Test SQL presente | Verificare che ogni endpoint server usi subject e tenant derivati dalla sessione, mai dal solo input client |
| Storage privato | Bucket documenti configurato `public=false`; chiavi oggetto con tenant/documento | Migrazione presente | Verificare bucket e policy reali, nessun bucket pubblico con contenuti sanitari e nessun URL permanente |
| Ambiente staging/produzione | Due progetti Supabase distinti risultano esistenti, ma il mapping runtime non è provato | Parziale | Associare con evidenza ogni runtime, project ref, secret, bucket, chiave, backup e provider a un solo ambiente |
| Test indipendenti | Nessun penetration test indipendente attestato | Mancante | Eseguire test autorizzato di sicurezza e isolamento, includendo IDOR, RLS bypass, Storage e session fixation |

### Nuovo test cross-tenant

Il test `infra/medora/studio/tests/cross-tenant-isolation.sql` crea due organizzazioni sintetiche, assegna un utente a una sola organizzazione e verifica che non possa leggere documenti o membership dell'altra né inserire documenti in quel tenant. È stato aggiunto al workflow `.github/workflows/medora-sql-validation.yml`. Il test non equivale a un penetration test né a una prova su un ambiente distribuito.

## 3. Pacchetto documentale GDPR, MDR e AI Act

| Documento | Stato | Approvazione necessaria |
|---|---|---|
| `docs/privacy/REGISTER-TRATTAMENTI-PRELIMINARE.md` | Bozza tecnica | Titolare e consulente privacy |
| `docs/privacy/DPIA-SCREENING-SANITA360.md` | Screening preliminare | Titolare/DPO: decidere e motivare necessità DPIA |
| `docs/compliance/HEALTHCARE-DPIA-WORKING-DRAFT.md` | Bozza incompleta, NO-GO | Titolare, DPO se nominato e consulente |
| `docs/compliance/DPIA-WORKING-TEMPLATE.md` | Modello di supporto | Compilazione per il contesto reale |
| `docs/compliance/PROVIDER-PRIVACY-NOTICE-DRAFT.md` | Non pubblicabile | Identità gestore, flussi, fornitori, basi e revisione legale |
| `docs/compliance/AI-INTENDED-PURPOSE-MDR-AI-ACT-ASSESSMENT.md` | Valutazione preliminare | Consulente MDR/IVDR e AI Act; decisione per singola funzione |
| `docs/compliance/RETENTION-AND-ERASURE-SCHEDULE.md` | Tempi non approvati | Titolare e contratti provider |
| `docs/compliance/INCIDENT-RESPONSE-AND-RETENTION.md` | Procedura da approvare | Nomina responsabili, reperibilità, escalation e test |
| `infra/medora/AI-DEPLOYMENT-FOR-ASL.md` | Piano tecnico, non attestazione ASL | Verifica sicurezza, contratti, architettura e procurement |
| `infra/medora/enterprise/ENVIRONMENT-ISOLATION.md` | Separazione runtime/segreti non provata integralmente | Inventario account e configurazioni reali |

### Decisioni e materiali ancora da produrre

- Identificare formalmente il soggetto giuridico che offrirà Sanità360, con sede, contatti privacy, codice fiscale/P.IVA e referente sicurezza.
- Stabilire ruoli titolare/responsabile per ciascun trattamento e predisporre DPA art. 28 GDPR, allegati tecnici, sub-responsabili e istruzioni.
- Inventariare ogni fornitore effettivo: entità contrattuale, servizio, regione, subfornitori, trasferimenti extra SEE, retention, supporto e accessi.
- Completare basi giuridiche art. 6 e condizioni art. 9 per ogni finalità con il titolare; non assumere che il consenso sia sempre la base corretta.
- Completare la DPIA quando richiesta; documentare il rischio residuo e valutare consultazione preventiva ex art. 36 se necessario.
- Per ogni attività AI: definire destinazione d'uso, input/output, utenti, limiti, rischio di danno, test, supervisione, classificazione MDR e ruolo AI Act.
- Approvare retention, cancellazione, backup, restore e gestione incidenti.
- Preparare istruzioni d'uso, formazione AI literacy e procedure per richieste degli interessati.
- Ottenere una revisione legale/regolatoria e una verifica di sicurezza indipendente prima del rilascio.

## 4. Perimetro funzionale attuale rilevante

- Documenti AI, Controllo pratiche, Traduttore sanitario e Agenda restano nel progetto; i task AI con potenziale contenuto clinico sono soggetti a classificazione e gate.
- Il PDF paziente usa una versione sottoposta ad approvazione esplicita del professionista; la stampa/salvataggio avviene dal browser e la consegna è manuale. Non è un PDF firmato digitalmente né un canale di invio automatico.
- Il QR paziente è ritirato: nessun nuovo token o flusso paziente è disponibile; gli endpoint legacy rispondono solo HTTP 410.
- I gate AI per dati sanitari reali restano disattivati finché classificazione, contratti e verifiche non sono approvati.
- Nessun dato sanitario reale deve essere usato in sviluppo, CI o staging.

## 5. Criteri di rilascio — tutti obbligatori

- [ ] Backup cifrato eseguito e restore isolato riuscito con dataset sintetico.
- [ ] Replay tombstone dimostrato e nessun documento cancellato ricomparso.
- [ ] RPO/RTO misurati e approvati.
- [ ] Retention per dati, log, backup e sub-responsabili approvata.
- [ ] Test cross-tenant e department CI superati.
- [ ] Test end-to-end di autorizzazione, revoca, MFA e Storage superati.
- [ ] Mapping produzione/staging e segreti verificato.
- [ ] Penetration test indipendente e remediation chiuse.
- [ ] Ruoli privacy, DPA, informative e sub-responsabili completati.
- [ ] DPIA approvata quando richiesta.
- [ ] Classificazione MDR/AI Act documentata per ogni funzione.
- [ ] Provider AI/OCR approvati contrattualmente e tecnicamente.
- [ ] Responsabili incidenti, supporto e continuità nominati.
- [ ] Approvazione scritta del titolare e del responsabile del rilascio.

**Esito attuale: NO-GO.** I test automatizzati e il codice documentano controlli progettati, ma non provano configurazione live, contratti, ripristino reale, audit indipendente o conformità normativa.


## Verifica configurazioni e integrazioni — 19 dicembre 2026

### 1. CI, build e sicurezza del repository
- Sul commit `61c18a60535792e7d85ebfc691fd6a960c87b53e`: Sanità360 CI **success** (verify, scanner e voice), test PostgreSQL **success**, CodeQL **success**.
- Il workflow Cloudflare Deploy risulta **skipped**; nessun deploy è stato eseguito.
- Le esecuzioni precedenti sullo stesso ramo che risultano cancelled non rappresentano il risultato finale; fa fede la run completata sul commit sopra.

### 2. Progetti Supabase e Storage osservati in sola lettura
- L'account collegato espone due progetti Supabase attivi nella regione `eu-west-1`. Il progetto con schema `medora` contiene le migrazioni Sanità360 e il relativo schema applicativo; non è stato modificato.
- Nel progetto Sanità360 sono presenti i bucket `sanita360-document-quarantine` e `sanita360-private-documents`, entrambi `public=false`, limite 15 MiB e allowlist MIME esplicita. È presente anche il bucket privato `sanita360-deletion-ledger`.
- La query di sola lettura su `pg_policies` non ha restituito policy per `storage.objects`: l'accesso diretto via client non risulta abilitato da policy Storage; il backend usa credenziali server-side per le operazioni controllate. Da confermare con test end-to-end di autorizzazione e revoca.
- Il catalogo Supabase segnala un warning di sicurezza: estensione `pg_net` installata nello schema `public`. Non è stata spostata o rimossa: l'issue #63 mantiene aperta la correzione owner-level, con piano di rollback e verifica ACL prima/dopo.
- La presenza dei progetti e dei bucket non dimostra quale URL/secret sia associato a ciascun runtime Cloudflare o GitHub. Non sono stati letti o esposti segreti e non è stata effettuata alcuna modifica.

### 3. Tenant, organizzazione e reparto
- Revisione del contesto server: l'identità proviene da `auth.getUser(token)`, la membership viene letta lato server e l'organizzazione richiesta viene accettata soltanto se corrisponde a una membership attiva. Le operazioni documenti richiedono inoltre sessione attiva, MFA, settore sanitario e controllo reparto.
- Gli ID organizzazione inviati dal client sono quindi selettori sottoposti a verifica, non prove autonome di autorizzazione.
- Le policy RLS osservate su documenti/appuntamenti applicano membership e, dove previsto, un vincolo restrittivo di reparto. Le tabelle di credenziali calendario, stati OAuth, limiti e budget AI hanno policy di diniego client-side.
- Restano obbligatori test end-to-end con due identità e due tenant/reparti sintetici, inclusi tentativi IDOR, revoca sessione e accesso Storage.

### 4. Agenda e OAuth
- Il payload effettivamente costruito per Google e Microsoft contiene solo etichetta generica `Appuntamento`, intervallo orario e impostazioni private/busy. Non include nome, identificativo paziente, tipo appuntamento, note o dati clinici.
- La connessione richiede sessione attiva, MFA, membership e autorizzazione reparto; ogni professionista deve autorizzare il proprio account. Il callback consuma lo state monouso, ricontrolla la sessione e le membership, cifra i token e li salva tramite RPC atomica.
- Gli scope richiesti sono limitati alle funzioni di calendario dichiarate nel codice, ma il consenso reale, la corrispondenza esatta dei redirect URI, i refresh token, la revoca dal provider e la sincronizzazione reale non sono stati testati.
- Nessun segreto OAuth o chiave di cifratura è stato verificato in chiaro; il collegamento reale resta disabilitato fino al test owner in ambiente controllato.

### 5. Upload, antivirus e OCR
- Il codice limita il file a 15 MiB e la richiesta a un margine ristretto, controlla la firma dei byte e non si fida del solo MIME dichiarato.
- La pipeline prevede quarantena privata, scansione ClamAV con checksum e firme aggiornate, OCR limitato e promozione a documento utilizzabile solo dopo esito positivo e audit. Gli endpoint richiedono sessione, membership, MFA, permesso, settore e reparto.
- I bucket live osservati sono privati e hanno allowlist MIME più restrittiva dei tipi riconosciuti dal parser: i formati Office non sono attualmente ammessi dai bucket live. Questa restrizione è fail-closed, ma va mantenuta coerente con l'interfaccia e con i test di upload.
- I gate `MEDORA_DOCUMENT_UPLOAD_ENABLED`, `MEDORA_DOCUMENT_PROCESSING_APPROVED`, scanner e OCR dipendono da configurazioni runtime che non sono leggibili attraverso il collegamento GitHub/Supabase disponibile. Non è stato caricato alcun file né inviato alcun contenuto a servizi OCR.

### 6. Configurazioni owner e prove non eseguibili da questa sessione
- Non è disponibile un'interfaccia Cloudflare autorizzata per leggere in modo sicuro Worker bindings/secrets o verificare il deployment; non sono stati interrogati o modificati i valori segreti GitHub.
- Le configurazioni runtime di produzione/staging, i redirect URI registrati nei portali Google/Microsoft, la chiave AES calendario, i servizi ClamAV/OCR privati e i relativi contratti richiedono verifica nell'account owner.
- Il backup/restore reale richiede una destinazione isolata, chiave AGE e credenziali DB; non è stato eseguito.
- La revisione Supabase è stata in sola lettura. Non sono state applicate migrazioni, ruotate chiavi, creati progetti, collegati calendari, caricati file o avviati deploy.

### Esito aggiornato
**NO-GO invariato per dati sanitari reali e per il rilascio pubblico.** È stata verificata la CI e una parte delle configurazioni Supabase in sola lettura. Restano aperti: warning `pg_net`, mapping dei segreti/runtime, prove end-to-end tenant/Storage, backup/restore isolato, test OAuth reale, distribuzione e verifica contrattuale scanner/OCR, approvazioni privacy/MDR/AI Act e penetration test indipendente.


## Isolamento infrastrutturale Supabase — verifica 19 dicembre 2026

Il progetto Supabase che contiene lo schema applicativo `medora` (ref `eivmktaoxyynjhhwmeri`, regione `eu-west-1`) non è attualmente dedicato a Sanità360:
- La lista delle Edge Functions attive include componenti con nomi relativi a quiz universitari, flashcard, radar prezzi, portale booking e servizi energia.
- È presente lo schema `legacy_archive_20261216` con tabelle di altri prodotti; alcune contengono record. Le tabelle dell'archivio segnalate dal Security Advisor hanno RLS attiva e nessuna policy, quindi il comportamento predefinito è deny, ma non costituiscono una separazione organizzativa sufficiente.
- Le tabelle dello schema `medora` elencate nella verifica risultano vuote al momento del controllo.
- Il secondo progetto collegato contiene a sua volta funzioni estranee a Sanità360; non è quindi stato identificato come ambiente sanitario dedicato.
- I controlli Supabase security e health sul secondo progetto non hanno restituito issue; sul progetto che contiene `medora`, il Security Advisor segnala l'estensione `pg_net` in `public` e 18 tabelle archiviate con RLS senza policy. Non sono state modificate né eliminate.

**Decisione di sicurezza:** non caricare dati sanitari reali su un progetto Supabase condiviso con servizi di altri prodotti. Occorre un progetto dedicato Sanità360, in regione SEE, con solo schema, bucket, funzioni, credenziali e ruoli necessari. Non spostare dati o disattivare funzioni attuali: predisporre un ambiente pulito e migrare solo schema Sanità360 dopo verifica delle migrazioni e dei segreti.

Il preventivo Supabase per creare un progetto nell'organizzazione collegata ha restituito **0 USD/mese** al momento della verifica. Questo non garantisce assenza di limiti, costi variabili o variazioni del piano. La creazione non è stata eseguita: la piattaforma richiede che il titolare scelga/confermi l'organizzazione di destinazione.

### Verifica grants e RLS dello schema medora — 19 dicembre 2026

Audit SQL read-only sul progetto che contiene `medora`:
- Tutte le 26 tabelle enumerate nello schema `medora` hanno RLS **abilitata e FORCE RLS**.
- Nessuna delle 26 tabelle concede privilegi diretti SELECT/INSERT/UPDATE/DELETE ai ruoli `anon` o `authenticated`.
- Lo schema `medora` non concede USAGE a `PUBLIC` né ad `anon`; concede USAGE a `authenticated` e `service_role`. L'assenza di privilegi tabellari diretti ai ruoli client è confermata.
- I bucket Sanità360 elencati sono tutti `public=false`; limite 15 MiB per quarantine/private documents e 1 MiB per deletion ledger.
- Quattro funzioni nello schema hanno EXECUTE nominale a PUBLIC, ma lo schema non concede USAGE a PUBLIC; le funzioni sono invoker/trigger helper e non sono una via client dimostrata. Mantenerle nel prossimo audit di code review.
- Quattro tabelle hanno commenti espliciti che le qualificano come CRM non-health (`professional_contacts`, `professional_jobs`, `professional_quotes`, `professional_job_calendar_events`). Devono essere escluse/disabilitate dal perimetro sanitario iniziale o mantenute in un modulo separato, non esposte ai professionisti sanitari come funzioni Sanità360.

Questa è una verifica catalogo/ACL, non un test HTTP/IDOR end-to-end. Non modifica il NO-GO complessivo dovuto a infrastruttura condivisa, runtime non verificato, test DR/pen-test, contratti e valutazioni regolatorie mancanti.

## Riesame privilegi pg_net e accessibilità effettiva — 19 dicembre 2026

Questa sezione corregge e sostituisce le conclusioni troppo forti riportate nel precedente approfondimento pg_net. La verifica iniziale aveva confermato ACL PUBLIC, ma non aveva distinto tra privilegio SQL nominale e raggiungibilità effettiva dall'applicazione.

Verifica read-only ripetuta su entrambi i progetti:
- In entrambi, i ruoli `anon`, `authenticated` e `service_role` hanno `rolcanlogin=false`; non possono aprire connessioni PostgreSQL dirette.
- I ruoli con login osservati sono `postgres`, `supabase_admin` e `supabase_functions_admin`, ruoli infrastrutturali. Non sono state trovate credenziali/ruoli login applicativi aggiuntivi nella verifica eseguita.
- Lo schema `net` e le tabelle `net.http_request_queue` / `net._http_response` mostrano privilegi PUBLIC; questo resta un fatto ACL, ma da solo non prova accesso attraverso PostgREST.
- La configurazione `pgrst.db_schemas` non è leggibile tramite `current_setting` in questa sessione. La documentazione Supabase dichiara che `net` non è esposto dalla Data API per impostazione predefinita; occorre comunque acquisire conferma dalla configurazione API effettiva del progetto.
- Il parametro `pg_net.username` è vuoto in entrambi i progetti. La documentazione Supabase descrive il worker come eseguito dal ruolo bootstrap `supabase_admin` in questo caso.
- Non sono stati trovati trigger applicativi che richiamino `net.http_*`. L'unico job cron osservato in ciascun progetto è `medora.cleanup_expired_ephemeral_data()`; non contiene chiamate a `pg_net`.
- Supabase documenta che i grant sugli oggetti pg_net creati da `supabase_admin` non sono revocabili dal ruolo `postgres` e che non supporta la modifica individuale dei grant per progetto. Non eseguire REVOKE/ALTER o disinstallazione come remediation improvvisata.

**Valutazione corretta:** il privilegio PUBLIC esiste e va mantenuto nel registro come vincolo della piattaforma; le verifiche disponibili non dimostrano un percorso di accesso dall'applicazione per utenti anonimi/autenticati. Non è più corretto descriverlo da solo come prova di compromissione o come blocker risolvibile con REVOKE. Rimane da verificare che `net` non sia tra gli schemi esposti dalla Data API e che non esistano ruoli login personalizzati non censiti. La valutazione del rilascio resta NO-GO per gli altri gate indipendenti.

## Approfondimento privilegio pg_net — 19 dicembre 2026

Verifica SQL read-only eseguita direttamente sui due progetti Supabase collegati:

- Progetto applicativo `eivmktaoxyynjhhwmeri`: estensione `pg_net` nello schema `public`, owner `supabase_admin`.
- Secondo progetto collegato `cetoufgylarhsvjbmbxb`: estensione `pg_net` nello schema `extensions`, owner `supabase_admin`; le funzioni esaminate sono comunque presenti nello schema `net`.
- In entrambi i progetti, `net.http_get`, `net.http_post`, `net.http_delete` e `net.http_collect_response` risultano di proprietà `supabase_admin` e hanno ACL `EXECUTE` concessa a `PUBLIC` da `supabase_admin`. Di conseguenza `anon`, `authenticated`, `service_role` e `postgres` risultano tutti in grado di eseguire le funzioni; i ruoli applicativi hanno anche `USAGE` su `net`.
- La verifica è diretta, non un semplice warning del linter: il privilegio pubblico è confermato da `aclexplode` e `has_function_privilege`.

**Blocco di sicurezza confermato e prioritario.** Non ho eseguito `REVOKE`, trasferimenti di proprietà, spostamenti di schema o disinstallazione: il grant è stato concesso dal ruolo gestito `supabase_admin`, non dal ruolo applicativo. Una migrazione eseguita con privilegi insufficienti fallirebbe o lascerebbe il problema invariato; una modifica improvvisata potrebbe interrompere funzionalità gestite. Serve intervento Supabase/DBA che rimuova il grant PUBLIC in modo supportato, verifichi eventuali dipendenze, e poi ripeta le stesse query su entrambi i progetti.

### Gate aggiuntivi confermati
- Le run sul commit documentale `5d18d48f9f4f55a3f3b85b727e3314f3ca8642f6` sono terminate: Sanità360 CI **success**, PostgreSQL migration tests **success**, CodeQL **success**; Cloudflare Deploy **skipped**.
- Questo risultato certifica le verifiche automatiche del repository, non l'idoneità al trattamento di dati sanitari reali.


## Correzione pg_net e verifica live — 19 dicembre 2026, ore 14:xx

La precedente ipotesi di mantenere pg_net e chiedere una revoca ACL owner-level è superata. La Knowledge Base ufficiale Supabase (aggiornata 4 novembre 2026) conferma che Supabase non supporta la modifica dei grant sugli oggetti pg_net per singolo progetto. La guida raccomanda di rimuovere l'estensione quando non è utilizzata, dopo aver verificato code, webhook, funzioni e job.

Verifiche read-only sul solo progetto Sanità360 `eivmktaoxyynjhhwmeri`:
- pg_net 0.20.0 installato in `public`, non relocatable.
- Coda HTTP: 0 richieste pendenti.
- Nessun trigger o funzione applicativa richiama `net.http_get/post`.
- Nessun job pg_cron richiama pg_net; il solo job attivo è `medora.cleanup_expired_ephemeral_data()`, che non usa pg_net.
- Nessuna tabella Database Webhooks `supabase_functions.hooks` presente.
- 792 risposte storiche conservate nell'estensione; la rimozione ne comporta la cancellazione.
- L'altro progetto Supabase collegato non è stato modificato.

Azione eseguita con migrazione Supabase `remove_unused_pg_net_extension`:
- `DROP EXTENSION IF EXISTS pg_net` applicato con esito success.
- Verifica successiva: `pg_extension` restituisce 0 righe per pg_net e `to_regnamespace('net')` restituisce NULL.
- Supabase Security Issues: il warning `extension_in_public` relativo a pg_net non compare più. Restano 18 rilievi informativi RLS senza policy nello schema storico `legacy_archive_20261216`; non sono stati eliminati perché appartengono al progetto condiviso e non vanno alterati senza migrazione dedicata.

Nota di accuratezza: i grant EXECUTE/USAGE a PUBLIC erano effettivamente presenti, ma non dimostravano da soli che anon/authenticated potessero invocare pg_net tramite Data API; Supabase documenta che lo schema `net` non è esposto per default e che tali ruoli non hanno login DB. La decisione di rimuovere l'estensione è stata basata sull'assenza di dipendenze applicative e sulla configurazione non relocatable, non sull'assunto che fosse una RPC pubblica raggiungibile.

### CI sul commit `77bf1e512bc95d77c329ddb2729b03efa8084119`
- Sanità360 CI: success (typecheck, test, build, smoke test e build OpenNext).
- PostgreSQL Migration Tests: success.
- CodeQL: success.
- Cloudflare Deploy: skipped; nessun deploy.

### Gate ancora aperto
Il progetto Supabase attuale è condiviso con componenti legacy di altri prodotti e non è una base pulita da usare per dati sanitari reali. Resta necessario creare un progetto Supabase esclusivo Sanità360, applicare una baseline healthcare-only e verificare da zero RLS, Storage, API schema, ruoli, backup, runtime e contratti. La rimozione di pg_net non rende il progetto GO per dati sanitari.

## Ritiro definitivo del resolver QR — 19 dicembre 2026

Il QR paziente era già disattivato lato applicazione (endpoint legacy HTTP 410, pagina paziente non disponibile). Audit read-only sul progetto Sanità360:
- `medora.qr_shares`: 0 righe.
- `medora_qr_resolver`: ruolo `NOLOGIN BYPASSRLS`, dedicato al vecchio resolver.
- Il ruolo possedeva soltanto le funzioni `medora.claim_patient_qr(...)` e `medora.read_patient_qr_message(...)`; nessun oggetto relazionale posseduto, nessuna dipendenza di altre funzioni, nessun default privilege e nessun membro diverso dal ruolo amministrativo `postgres`.

Azione eseguita con migrazione Supabase `remove_retired_qr_resolver`: `DROP OWNED BY medora_qr_resolver` e `DROP ROLE medora_qr_resolver`. Verifica successiva: ruolo assente, entrambe le funzioni assenti, tabella QR legacy ancora vuota. Nessun dato paziente o documento è stato cancellato. La tabella vuota resta temporaneamente come struttura legacy non esposta; la baseline dedicata dovrà ometterla del tutto.

Migrazioni versionate aggiunte al repository:
- `infra/medora/studio/migrations/20261219132000_remove_retired_qr_resolver.sql`
- `supabase/migrations/20261219132000_remove_retired_qr_resolver.sql`

La guida backend è stata aggiornata nel commit `874f420011bc733f90198c88adc4758ff090e1a3`. La suite PostgreSQL è stata aggiornata per verificare l'assenza sia di pg_net sia del resolver QR; le nuove run CI/CodeQL sono in corso o in coda, quindi non ancora dichiarate superate.

**Stato:** QR ritirato sia lato route sia a livello di ruolo/funzioni DB. Il PDF approvato dal professionista e consegnato manualmente resta il flusso paziente previsto.

## 6. Evidenze tecniche aggiornate — 19 dicembre 2026

- Progetto Supabase dedicato Sanità360 (mucwnowpslcslgddssbt), regione eu-central-1, stato ACTIVE_HEALTHY. Il progetto legacy secondario cetoufgylarhsvjbmbxb è in stato INACTIVE; non è stato cancellato. Il progetto legacy eivmktaoxyynjhhwmeri resta separato e attivo.
- Database Sanità360: 20 tabelle applicative nello schema medora; tutte e 20 hanno Row Level Security abilitata e forzata. Verifica eseguita direttamente sul progetto.
- Storage: bucket sanita360-document-quarantine e sanita360-private-documents risultano entrambi privati (public=false), con limite file di 15 MiB e allowlist MIME. Nessun oggetto è presente nei bucket Sanità360 al momento della verifica.
- Il controllo Supabase corrente non restituisce issue di sicurezza, prestazioni o stato. È un controllo automatizzato del provider, non un audit indipendente.
- Le funzioni e la tabella dedicate al QR paziente sono state rimosse dal database Sanità360; una verifica SQL non rileva tabelle o funzioni QR residue. Gli endpoint legacy dell'app restano chiusi con HTTP 410.
- Il flag mfa_required delle nuove organizzazioni ha default true; le RPC che richiedono sessione verificano AAL2. L'interfaccia account include configurazione TOTP e verifica MFA. Il test di migrazione PostgreSQL è passato dopo l'aggiornamento dei test al flusso PDF senza QR.
- Il profilo privacy per studio è salvabile solo da owner/admin tramite endpoint autenticato, sessione attiva e MFA; il salvataggio crea un evento di audit. Il test SQL sintetico del salvataggio e dell'audit è passato.
- CI Sanità360, scanner e voice checks sono passati sul commit 33ebb469566589efe0927b1788b1ed53f4cce55c; CodeQL è passato sullo stesso commit. Il commit successivo b2c704f9701e9b239db44ef7e0423e099eccf222 modifica solo la vecchia route /security, reindirizzata alla pagina privacy; le verifiche di quel commit sono in corso.
- Il deploy Cloudflare non è stato eseguito: il workflow è intenzionalmente condizionato a una richiesta esplicita di deploy o a un avvio manuale. Il dominio e il mapping runtime/segreti restano fuori da questa fase.

Queste evidenze migliorano la preparazione tecnica, ma non chiudono i gate legali, contrattuali, clinici, di sicurezza indipendente o di disaster recovery elencati sopra. Il progetto resta **NO-GO per dati sanitari reali**.


## Riesame Sanità360 dedicato — 19 dicembre 2026, verifica successiva

Questa sezione aggiorna e, dove necessario, sostituisce le descrizioni storiche precedenti. Fa fede la configurazione osservata nel progetto dedicato Sanità360 e nel commit corrente, non le descrizioni legacy degli ambienti precedenti.

### Progetto Supabase dedicato
- Il progetto Sanità360 dedicato è attivo e sano nella regione UE `eu-central-1`.
- Lo schema `medora` contiene 20 tabelle applicative; query SQL read-only ha confermato RLS abilitata e FORCE RLS su tutte le 20.
- I bucket `sanita360-document-quarantine` e `sanita360-private-documents` sono entrambi `public=false`, limite 15 MiB e allowlist MIME esplicita.
- Non risultano policy su `storage.objects`. Questo mantiene chiuso l'accesso diretto del client; non è una configurazione upload pronta. Il percorso server-side deve essere verificato end-to-end con identità sintetiche e permessi minimi.
- Nessun oggetto è presente nei bucket del progetto dedicato e non risultano dati paziente.
- La query su `pg_extension` non rileva `pg_net` installato nel progetto dedicato.
- I controlli Supabase security/performance/health sono completati; nessuna issue warning/critical è stata restituita. Sono rimasti rilievi informativi di indici non ancora usati, non una certificazione di sicurezza.

### CI e codice
- Sul commit `cf6442cb30d61ae10ddadcf5af303133161661fe`: Sanità360 CI **success** (verify, scanner e voice), test PostgreSQL **success**, CodeQL **success**.
- Cloudflare Deploy risulta **skipped** intenzionalmente: nessun deploy è stato eseguito.
- Il commit successivo `d29ad4477ad7ad8bb1ea4cc78034d4abd844e2fc` aggiunge la checklist owner-only di configurazione e rilascio; le nuove run CI devono essere controllate prima di attribuire loro un esito.

### Agenda e integrazioni
- Il codice Google/Microsoft OAuth e la cifratura AES-256-GCM dei token sono presenti.
- Non risultano completati in questa sessione i test reali OAuth, redirect HTTPS definitivi, refresh, revoca e sincronizzazione. Non è stato letto alcun valore segreto.
- La chiave `MEDORA_CALENDAR_TOKEN_ENCRYPTION_KEY`, i client secret OAuth e i redirect URI runtime restano da configurare e verificare dal titolare nel secret store appropriato.
- L'integrazione non va considerata attiva solo perché esistono route e un client OAuth Google.

### Upload, antivirus e OCR
- Il servizio ClamAV/Tesseract/Poppler è documentato come container separato e non è fornito automaticamente dal Worker.
- Host privato, HTTPS, firewall, token, allowlist, aggiornamento firme, test file infetto e OCR sintetico non sono stati verificati live.
- I gate di upload e processing devono restare chiusi. I bucket privati senza policy Storage non costituiscono prova che la pipeline upload funzioni.

### AI
- Il gateway è fail-closed in assenza delle variabili e dell'approvazione esplicita.
- Nessun endpoint AI privato, credenziale provider, localizzazione effettiva, DPA o prova ZDR/training opt-out è stata verificata in questa sessione.
- Non abilitare `MEDORA_AI_PROCESSING_APPROVED` né approvare settori prima di documentazione contrattuale, tecnica, privacy e regolatoria.

### Backup e continuità
- Gli script di backup cifrato, export Storage, checksum e restore isolato sono presenti nel repository.
- Non è stato eseguito backup/restore live. Gli script usano directory temporanee in chiaro: il test richiede host/disco cifrato ed effimero, chiave AGE custodita separatamente e target distinto.
- RPO/RTO, retention e cancellazione delle copie restano da definire e approvare.

### Decisione aggiornata
**NO-GO invariato per dati sanitari reali e rilascio pubblico.** Il progetto dedicato e i controlli automatizzati sono migliorati, ma provider AI, scanner/OCR, OAuth, backup/restore, runtime Cloudflare, prove end-to-end, approvazioni privacy/regolatorie e penetration test indipendente non sono completati. La checklist operativa per il titolare è in `docs/compliance/OWNER-SETUP-AND-RELEASE-GATES.md`.


## Verifica successiva — commit 89397afe8d72f80cd43adaffeae09f9493d854b2

- Sanità360 CI: **success**. Typecheck, test automatici, build Next.js, smoke test produzione/API protette e build OpenNext per Cloudflare completati.
- Sanità360 PostgreSQL Migration Tests: **success**.
- CodeQL Security Analysis: **success**.
- Job scanner ClamAV/OCR: **success** per sintassi, limiti di estrazione e build container. Non dimostra che un host scanner sia stato distribuito o che la pipeline sia pronta per dati reali.
- Job voice: **success** per sintassi e build del container CPU. Non dimostra disponibilità live.
- Cloudflare Deploy: **skipped** intenzionalmente; nessuna pubblicazione effettuata.
- Il documento `infra/medora/INTEGRATION-READINESS.md` è stato riscritto per eliminare istruzioni storiche superate e distinguere codice predisposto da integrazioni live.

**Decisione invariata: NO-GO per dati sanitari reali e rilascio pubblico.** I controlli CI non sostituiscono configurazione del runtime, prove end-to-end con identità sintetiche, scanner privato, AI contrattualizzata, OAuth live, restore isolato, DPIA/approvazioni e penetration test indipendente.
