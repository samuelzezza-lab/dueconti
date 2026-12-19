# Sanità360 — checklist go-live e stato verificabile

Aggiornato: 19 dicembre 2026.
Stato: **NON AUTORIZZATO PER DATI SANITARI REALI**.

**Decisione aggiornata 19 dicembre 2026:** il QR paziente è ritirato dalla roadmap MVP e non va riattivato. I riferimenti QR nelle sezioni storiche sotto sono documentazione di migrazioni e controlli legacy, non requisiti di rilascio. Il nuovo gate è la consegna PDF: approvazione professionale con MFA, versione immutabile, hash, audit, anteprima di stampa browser e consegna manuale secondo procedura dello studio. Nessun invio automatico remoto è implementato. Il flusso PDF resta parziale e NO-GO per dati sanitari reali fino a test e approvazioni.
 Questo registro separa codice presente, prove automatiche e attivazioni/approvazioni esterne. Un elemento è chiuso soltanto con evidenza riproducibile sullo stesso ambiente e commit.

## Evidenze tecniche verificate

- Portale Italia CI completa (**typecheck, npm test, build Next, build OpenNext, build scanner ClamAV, build voice, verifica sintassi e guardie backup/restore, smoke test runtime sintetico e test restore-target vuoto**) con esito **success** sul commit `3cb1ef9cf4c86a072daa8e0d765cabb22a665b4c`.
- Sanità360 PostgreSQL Migration Tests: **success** sul commit `3cb1ef9cf4c86a072daa8e0d765cabb22a665b4c`, con migrazioni fino a `0043` e test di disconnessione calendario, cancellazione fasce occupate, audit atomico, limiti AI/upload/voce e test di regressione.
- CodeQL: **success** sul commit `3cb1ef9cf4c86a072daa8e0d765cabb22a665b4c`.
- La CI include typecheck, test, build Next.js e build OpenNext/Cloudflare; costruisce inoltre i container ClamAV e voice.
- Le migrazioni Supabase di account, agenda, QR, archivio documentale, checklist pratiche, inviti (0026), validazione sessioni/OAuth (0027–0029), deny-all esplicito sulle tabelle service-only (0031), revoca inviti atomica con audit (0032) e rate limit QR HMAC (0033), revoca QR atomica con audit (0034–0035), vincolo di ownership per i professionisti (0036), cancellazione documenti atomica con audit (0037) e creazione inviti atomica con audit (0038), disconnessione calendario atomica con audit (0039) e rate limit AI per professionista (0040), upload/voce (0041) e sincronizzazione calendario (0042) e salvataggio/ri-autorizzazione collegamento OAuth atomico con audit (0043) risultano applicati nei due ambienti EU. Le tabelle calendar e inviti sono RLS-enabled e FORCE RLS, hanno policy `USING(false) WITH CHECK(false)` per PUBLIC e grants tabellari solo a service_role; il ruolo service_role è verificato BYPASSRLS e viene usato esclusivamente dalle route server. La RPC di accettazione è concessa ad authenticated ma controlla email verificata e sessione attiva.
- Advisor Supabase del 17 dicembre 2026: nessun warning security severità warning in staging; in primary resta un solo warning, `pg_net` installato in `public`, non relocatable e lasciato invariato per non interrompere dipendenze legacy. Nessun warning RLS/performance riferito alle tabelle Sanità360 attive; gli avvisi informativi no-policy/indici non utilizzati riguardano lo schema isolato `legacy_archive_20261216`.
- Le tabelle Sanità360 risultano vuote; i test SQL di mutazione sono stati eseguiti con rollback.
- Il codice per Agenda interna, OAuth Google/Outlook, documenti, OCR, QR, checklist pratiche e gestione inviti collaboratori è presente nel repository. La presenza del codice non equivale a servizio live.
- CodeQL verde non equivale a penetration test o certificazione.
- Non è stata acquisita evidenza verificabile del deploy Cloudflare sullo SHA corrente, dello smoke test autenticato o della prima esecuzione del monitoraggio fonti.



## Snapshot aggiornato — 19 dicembre 2026

- Sul commit verificato `32eb1945304d0c9f01f342c1c9a57b9ceed588b4`: Sanità360 CI **SUCCESS**, PostgreSQL Migration Tests **SUCCESS**, CodeQL **SUCCESS**. L'artefatto Vitest riporta **700/700 test superati e 208/208 suite**, senza test falliti o pending. La CI include typecheck, build Next.js, build OpenNext/Cloudflare, smoke test applicazione/API, build container ClamAV e voice.
- Il commit successivo `c22c95c89d6755580291939aff798782d10132d3` aggiorna questa documentazione e ha avviato nuovi run CI/PostgreSQL/CodeQL: i relativi esiti devono essere verificati separatamente e non ereditano automaticamente quelli di `32eb1945`.
- Il workflow GitHub `Sanità360 Cloudflare Deploy` **esiste ed è attivo**. Il run `50413489610` sul commit `c22c95c8` è terminato **failure prima dell'installazione e del deploy**, perché manca il secret `CLOUDFLARE_API_TOKEN`. Il log mostra anche vuoti `CLOUDFLARE_ACCOUNT_ID` e `SANITA360_PRODUCTION_URL`.
- Azione necessaria: configurare in GitHub Actions i secret `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`, e la variable `SANITA360_PRODUCTION_URL` con URL HTTPS effettivo. Non inserire valori segreti nel repository o in chat. Dopo la configurazione, rilanciare il workflow e verificare deploy e smoke test HTTPS sullo stesso SHA.
- Fino al completamento del deploy non esiste evidenza che il Worker sia stato aggiornato al commit corrente o che il dominio risponda alla nuova versione.

## Le 12 aree di lancio

| # | Area | Stato verificato | Prova/azione necessaria per chiuderla |
|---|---|---|---|
| 1 | AI privata e gateway | BLOCCATA — codice presente, runtime non distribuito | Host privato, modello e licenza approvati, endpoint autenticato/TLS, test qualità e sicurezza, DPA e localizzazione verificati. |
| 2 | Scanner antivirus e OCR | BLOCCATA — container presente e build CI prevista | Distribuzione privata ClamAV/OCR, firme aggiornate, endpoint HTTPS allowlistato, test file puliti/infetti/malformati e attivazione upload soltanto dopo esito positivo. |
| 3 | Documenti AI | PARZIALE — route, storage privato, OCR e audit nel codice | Test end-to-end con file sintetici; limiti, cancellazione, retention, backup/restore; nessun dato reale prima della chiusura di 1, 2 e 9. |
| 4 | Consegna PDF al paziente | PARZIALE — API autenticata con MFA, permesso dedicato, approvazione immutabile, hash SHA-256, audit e anteprima di stampa browser implementati; nessun invio automatico | Completare CI, test integrazione Supabase e test browser/stampa; validare resa Unicode e metadati; approvare procedura di consegna manuale/portale con titolare e DPO; definire retention, informativa e DPIA. Nessun dato reale prima dei gate. |
| 5 | Controllo pratiche | PARZIALE — checklist persistenti e prompt con limiti probatori | Test con fonti regionali/istituzionali reali fornite dall'operatore, evidenze mancanti, casi ambigui e storico; nessuna attestazione automatica di conformità o rimborso. |
| 6 | Traduttore sanitario | PARZIALE — flusso di revisione/approvazione nel codice | Runtime e OCR operativi; smoke test sintetico per ClamAV/OCR/Whisper/AI presente ma non eseguito sui servizi live; test linguistici e terminologici, confronto originale/traduzione, approvazione umana e gestione errori. Valutare separatamente il trattamento di contenuti clinici. |
| 7 | Agenda interna ed esterna | PARZIALE — agenda e flussi OAuth Google/Outlook nel codice; salvataggio/ri-autorizzazione e audit atomici via RPC server-only (0043) | Test reale per account autorizzati, redirect, token cifrati/rotazione/revoca, conflitti, retry/idempotenza e audit; le chiamate OAuth rifiutano redirect e limitano le risposte provider. GipoNext/AlfaDocs non sono implementati e non sono gate del primo MVP. |
| 8 | Account, ruoli e isolamento | PARZIALE — inviti con creazione/elenco/revoca, token hash monouso, email verificata, scadenza 7 giorni, limite inviti 10/ora per creatore e 25 pending per studio; creazione/revoca invito, revoca QR, disconnessione e salvataggio/ri-autorizzazione calendario + audit atomici via RPC server-only (0039, 0043); cancellazione documento + audit atomica via RPC server-only; professionista può revocare solo i QR creati dal proprio account; rate limit QR: 30/10min informativa per IP, 10/10min claim per IP, 60/10min letture per sessione, 10/ora creazione QR per professionista, 10/ora elaborazioni AI, 10/ora upload documenti, 5/ora trascrizioni vocali e 20/ora sincronizzazioni per calendario collegato (0040–0042); chiavi HMAC pseudonimizzate con soglia 48h e cleanup giornaliero; migrazioni 0026–0043 applicate su primary e staging; session guard sulle API sensibili e session binding OAuth; deny-all RLS per tabelle service-only (0031) | PostgreSQL Migration Tests **success** sul commit `3cb1ef9cf4c86a072daa8e0d765cabb22a665b4c` (migrazioni 0000–0043 e test RLS, QR, inviti, sessioni, retention, rate limit, revoche/cancellazioni e salvataggio atomico calendario); le prove SQL sono state eseguite anche con rollback su primary e staging. Portale Italia CI, Sanità360 PostgreSQL Migration Tests e CodeQL sono **success** sullo SHA `3cb1ef9cf4c86a072daa8e0d765cabb22a665b4c`. Restano smoke test live logout/revoca, due account reali per invito, conferma email e redirect sul dominio definitivo, test cross-tenant indipendenti e verifica scanner/AI runtime. |
| 9 | Privacy, sicurezza e continuità | PARZIALE — isolamento tenant/RLS, policy deny-all sulle tabelle calendar/inviti service-only, Storage privato, audit, revoca sessioni; cron giornaliero 03:30 UTC per soli QR/OAuth effimeri attivo su primary e staging; runbook backup/restore, script export DB+Storage cifrato con age e script restore con checksum/controllo progetto sorgente-target presenti; CI verifica preflight backup, checksum e permessi 0600, conferma restore legata al project ref, guardia database vuoto (incl. Auth), bucket Storage vuoti e corrispondenti al manifest, rifiuto link e limite archivio; backup e restore reali non eseguiti; cancellazione documento con revoca QR, rimozione Storage e finalizzazione metadata+audit atomica (0037); creazione inviti e audit atomici (0038) | Definire retention legittima per documenti e log con titolare/DPO; automatizzare cancellazione Storage solo dopo approvazione; eseguire backup e restore end-to-end; procedura incidenti, test indipendente e monitoraggio live. |
| 10 | Documentazione commerciale e supporto | PARZIALE — manuale onboarding, supporto/SLA, condizioni di servizio e informativa account creati come bozze; DPA e DPIA template già presenti | Completare ragione sociale e contatti reali, canale supporto presidiato, prezzi/piani, SLA misurati, elenco fornitori approvati e allegati contrattuali; revisione legale/privacy prima della pubblicazione o firma. |
| 11 | Valutazioni normative e percorso ASL | BLOCCATA per ASL/ospedali | Intended purpose, valutazione MDR/AI Act/EHDS/NIS2 quando applicabili, revisione legale/regolatoria, requisiti PA/ACN e procurement per il servizio concreto. Non dichiarare certificazioni o approvazioni non ottenute. |
| 12 | Pubblicazione e lancio | PARZIALE — CI completa verde sul commit `3cb1ef9cf4c86a072daa8e0d765cabb22a665b4c` (typecheck, test, build Next/OpenNext, scanner, voce e controlli backup/restore); il workflow GitHub di deploy esiste ma il run 50413489610 è fallito prima del deploy per credenziali/variabile mancanti | Configurare CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID e SANITA360_PRODUCTION_URL in GitHub Actions; rilanciare la pipeline esistente; verificare deploy sullo stesso SHA, dominio/DNS definitivo, smoke test anonimo e autenticato, monitoraggio errori e rollback. |

## Dipendenze esterne non sostituibili dal solo codice

1. Il runtime AI privato e il servizio ClamAV/OCR richiedono un host/container sempre disponibile, rete privata, TLS, credenziali server-side e gestione operativa. Non sono servizi ospitati automaticamente da Cloudflare Workers.
2. Google/Outlook richiedono registrazione OAuth, redirect HTTPS, consenso degli utenti e segreti conservati lato server.
3. Il deploy Cloudflare usa il workflow GitHub esistente. Il workflow rifiuta intenzionalmente di procedere se mancano CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID o SANITA360_PRODUCTION_URL; configurare tali valori direttamente nelle impostazioni GitHub Actions.
4. Le approvazioni privacy, contrattuali, regolatorie e del titolare non possono essere generate o auto-approvate dal codice.
5. Non inviare chiavi, token o password in chat o nel repository. Configurarli direttamente nei pannelli dei rispettivi fornitori.

## Regola di rilascio

- **Demo tecnica:** solo dati sintetici e inventati; può essere usata per collaudi interni.
- **Primo lancio commerciale senza dati sanitari:** richiede deploy verificato, account funzionanti, funzioni effettivamente operative, contratti e privacy per i trattamenti realmente attivi.
- **Uso con dati sanitari reali:** vietato finché i gate pertinenti delle aree 1–9 e le approvazioni dell'area 11 non sono chiusi e documentati.
- **ASL/ospedali:** percorso separato; nessuna qualifica ACN, certificazione, gara o approvazione è dichiarata.
- **Pagamenti/Stripe:** esclusi da questa fase; verranno affrontati per ultimi.

Ogni chiusura deve riportare data, commit/ambiente, risultato del test o documento approvato e responsabile della verifica. Non trasformare un'attività bloccata da credenziali, infrastruttura o approvazione in un esito verde solo per rendere completa la tabella.


## Snapshot CI aggiornato — 19 dicembre 2026, commit `a4f801f5174ecffb129d459644fda5f1e22b7850`

- Sanità360 CI: **SUCCESS**, con typecheck, 98 suite / 704 test, build Next.js, smoke test produzione sintetico, build OpenNext Cloudflare e build dei container scanner e voice.
- PostgreSQL Migration Tests: **SUCCESS**.
- CodeQL: **SUCCESS**.
- Sanità360 Cloudflare Deploy: **FAILURE prima del deploy**. Il log mostra `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` e `SANITA360_PRODUCTION_URL` vuoti; errore bloccante: secret `CLOUDFLARE_API_TOKEN` mancante.
- Il codice è compilabile e i controlli automatizzati passano; il Worker non risulta pubblicato e non esiste smoke test HTTPS di produzione su questo commit.
- I test sintetici di orchestrazione backup/restore non costituiscono un backup reale né un ripristino end-to-end di database e Storage.

**Stato: NO-GO per dati sanitari reali.** Il QR è ritirato e hard-disabled; il PDF è parziale e richiede ancora test/approvazioni. Restano necessari deploy e smoke test live, configurazione dei servizi esterni, backup off-site e restore reale, verifiche indipendenti di sicurezza, approvazioni del titolare e contratti privacy. Le funzioni AI e upload documentale non vanno abilitate per uso clinico sulla sola base della CI.


## Verifica tecnica supplementare — 19 dicembre 2026, commit `688400ea`

Controlli ripetuti direttamente sui due progetti Supabase collegati (primary e staging), senza modificare dati o schema:

- **Sanità360 CI:** SUCCESS sul commit `688400ea`. I job scanner e voice sono SUCCESS; il job verify è SUCCESS, inclusi typecheck, test, build Next.js, smoke test sintetico, build OpenNext/Cloudflare e controlli degli script backup/restore.
- **PostgreSQL Migration Tests:** SUCCESS sullo stesso commit.
- **CodeQL:** SUCCESS sullo stesso commit.
- **Deploy Cloudflare:** SKIPPED, non è stato eseguito alcun deploy.
- **Tabelle schema medora:** tutte le 26 tabelle hanno RLS abilitato e FORCE RLS; zero tabelle senza policy e zero tabelle con RLS non forzato.
- **Policy:** nessuna policy medora con condizione permissiva `true` o priva di entrambe le condizioni.
- **Funzioni SECURITY DEFINER:** zero funzioni dello schema medora eseguibili dai ruoli `anon` o `public`. Le funzioni esposte ad `authenticated` sono limitate a RPC applicative e sono state esaminate per sessione, identità e appartenenza allo studio.
- **Grants tabellari:** nessun grant diretto a `anon`, `authenticated` o `public` sulle tabelle dello schema medora; le route server usano il ruolo di servizio.
- **Storage:** in entrambi i progetti i bucket `sanita360-private-documents`, `sanita360-document-quarantine` e `sanita360-deletion-ledger` risultano `public=false`. Limite file documenti/quarantena: 15 MiB; ledger: 1 MiB.
- **Advisor Supabase security:** staging senza finding warning; primary con il solo warning `extension_in_public` per `pg_net` nello schema `public`. Non è stata spostata perché l'estensione è non relocatable e la modifica potrebbe interrompere dipendenze esistenti.

Questi controlli sono read-only e non equivalgono a penetration test, prova indipendente di isolamento cross-tenant o certificazione. Le tabelle Sanità360 non contengono dati di pazienti e non sono state create credenziali, segreti o configurazioni esterne durante questa verifica.

**Esito:** controlli automatici e controlli database eseguiti senza credenziali aggiuntive sono verdi, con l'eccezione documentata di `pg_net`. Restano non eseguibili senza credenziali/approvazioni: deploy Cloudflare, collegamenti OAuth reali, runtime AI e scanner/OCR live, backup off-site e restore reale, verifiche legali e autorizzazione al trattamento di dati sanitari.

## Verifica isolamento reparti e Agenda — 19 dicembre 2026

- Individuato un punto non coperto dai soli controlli API: le RPC PostgreSQL dell'Agenda (list_my_appointments, create_my_appointment, update_my_appointment, cancel_my_appointment e list_my_studio_professionals) sono invocabili direttamente da utenti autenticati e usano funzioni SECURITY DEFINER. La precedente migrazione di session guard ridefiniva queste RPC dopo la prima bozza di protezione reparti; per questo la correzione è stata collocata dopo tale migrazione, in 20261219010000_enterprise_department_scoped_agenda_rpcs.sql.
- La nuova migrazione applica i controlli reparto dentro le RPC: lettura filtrata, creazione assegnata al reparto attivo condiviso da attore e professionista, modifica vincolata al reparto dell'appuntamento, annullamento senza effetto per appuntamenti non accessibili, roster assistenti limitato ai professionisti dello stesso reparto. Gli amministratori mantengono la visibilità prevista dal loro ruolo.
- Test PostgreSQL aggiunti per due professionisti in reparti diversi e un assistente: lettura, roster, creazione, modifica e annullamento cross-department. I test verificano anche che l'annullamento non autorizzato non modifichi il record.
- Migrazione 20261219010000_enterprise_department_scoped_agenda_rpcs applicata e registrata sia sul progetto principale eivmktaoxyynjhhwmeri sia sullo staging cetoufgylarhsvjbmbxb. Verifica read-only successiva: le quattro RPC appuntamenti contengono il controllo reparto; il roster usa il filtro sulle assegnazioni di reparto.
- Entrambi i database risultano senza organizzazioni Sanità360 e senza organizzazioni con access_scope='department': la verifica comportamentale è quindi stata eseguita nel database PostgreSQL isolato della CI con dati sintetici, non su utenti o appuntamenti reali.
- Sul commit 3b327b5ac6ce: Sanità360 CI SUCCESS, PostgreSQL Migration Tests SUCCESS, CodeQL SUCCESS. Il workflow Cloudflare Deploy è SKIPPED perché le credenziali/variabili di deploy non sono configurate; nessun deploy del Worker è dichiarato.

## Verifica supplementare — inviti, ruoli e QR paziente — 19 dicembre 2026

Commit codice verificato: `9a7346503a6821826ddbdc63215916d9708a815d`.

- Sanità360 CI: **SUCCESS** (typecheck, suite Vitest, build Next.js, smoke test produzione sintetico, build OpenNext/Cloudflare e container scanner ClamAV e voice).
- PostgreSQL Migration Tests: **SUCCESS**.
- CodeQL: **SUCCESS**.
- Cloudflare Deploy: **SKIPPED**; nessun deploy Worker è stato eseguito.
- Aggiunta la suite `team-invitations-security-contract.test.ts` per verificare il flusso API e le migrazioni degli inviti: sessione attiva, email verificata, MFA, membership e permesso `team:manage`, accesso organizzativo completo, divieto di auto-invito, divieto per admin di invitare altri admin, token SHA-256 nel database, token bearer soltanto nel frammento URL, accettazione monouso vincolata all'email, scadenza, ruolo attivo dell'invitante e limiti di creazione.
- La prima esecuzione del nuovo test aveva due riferimenti errati alle migrazioni sorgenti. Entrambi sono stati corretti; la CI finale sul commit sopra ha eseguito tutti i test con esito **success**.
- Verifica read-only su primary `eivmktaoxyynjhhwmeri` e staging `cetoufgylarhsvjbmbxb`: `team_invitations`, `memberships`, `organizations` e `audit_events` hanno RLS abilitato e FORCE RLS; i ruoli `anon` e `authenticated` non hanno grant tabellari diretti su queste tabelle. Le RPC di creazione/revoca inviti sono eseguibili soltanto da `service_role`; l'accettazione è concessa ad `authenticated` e controlla sessione attiva, email verificata, email destinataria, scadenza, monouso e stato/ruolo dell'invitante.
- La gestione inviti lato API richiede sessione attiva, MFA, membership e ruolo autorizzato; in organizzazioni con isolamento per reparto la gestione degli inviti richiede accesso a livello organizzazione. Il token grezzo è mantenuto nel frammento URL e rimosso dalla barra degli indirizzi dal client; la sua accettazione è atomica.
- QR: la costante `PATIENT_QR_RELEASE_ENABLED` resta hardcoded `false`; la variabile ambiente non può abilitarla. Le RPC `claim_patient_qr` e `read_patient_qr_message` non sono eseguibili da `anon` o `authenticated`; sono riservate ai ruoli server previsti. Il claim richiede conferma del destinatario e presa visione dell'informativa configurata dallo studio; la sessione usa cookie HttpOnly/SameSite Strict e scade entro 30 minuti. Il paziente può stampare o salvare una copia del messaggio approvato; la copia salvata resta sotto il suo controllo e non è revocabile dallo studio.
- Queste verifiche non dimostrano l'identità indipendente del destinatario: la conferma attuale è un'autodichiarazione. Per questo il QR resta disabilitato fino a un meccanismo adeguato di verifica del destinatario, approvazione del titolare, revisione DPIA/privacy e test end-to-end indipendenti.
- I due database non contengono organizzazioni Sanità360 né dati di pazienti; i controlli database sono read-only. Non è stato eseguito un test con account clinici reali, OAuth live o deploy Cloudflare.

**Esito:** inviti e ruoli hanno superato i controlli automatici e le verifiche database disponibili. Il QR resta **NO-GO**. Sanità360 resta **NON AUTORIZZATO PER DATI SANITARI REALI** fino alla chiusura dei gate esterni e operativi elencati sopra.

## Audit conservazione, disaster recovery e integrazioni — 19 dicembre 2026

Commit codice verificato: `7b466db6ea38461a9a6ecabfa13afd8e8bd73dea`.

### Pipeline
- Sanità360 CI: **SUCCESS** — typecheck, 101 suite / 725 test, build Next.js, smoke test app/API, build OpenNext/Cloudflare, build container ClamAV e voice.
- PostgreSQL Migration Tests: **SUCCESS**.
- CodeQL: **SUCCESS**.
- Cloudflare Deploy: **SKIPPED** — non è stato eseguito alcun deploy Worker.

### Conservazione e cancellazione
- Verifica read-only su primary `eivmktaoxyynjhhwmeri` e staging `cetoufgylarhsvjbmbxb`: bucket `sanita360-private-documents`, `sanita360-document-quarantine` e `sanita360-deletion-ledger` tutti privati; limiti dei primi due 15 MiB e MIME allowlist coerente con il flusso di upload.
- Il job `sanita360_ephemeral_cleanup` è schedulato ogni giorno alle 03:30 UTC su entrambi i database. Le ultime due esecuzioni osservate (18 e 19 dicembre) risultano `succeeded`.
- La funzione elimina stati OAuth scaduti da oltre 24 ore, QR scaduti da oltre 30 giorni solo dopo la fine della sessione paziente e identificativi HMAC del rate limit non aggiornati da oltre 48 ore. Non elimina automaticamente documenti clinici, versioni paziente o audit.
- Le funzioni di cleanup, cancellazione documento e replay tombstone risultano eseguibili soltanto da `service_role` su entrambi i progetti.
- Le tabelle `calendar_connections` e `calendar_oauth_states` hanno RLS e FORCE RLS attivi e nessun grant diretto a `anon` o `authenticated`. `storage.objects` ha RLS attivo e non sono state trovate policy Storage; i bucket sanitari sono privati.
- Primary e staging risultano vuoti per organizzazioni, documenti, connessioni calendario, stati OAuth, QR, oggetti Storage documentali e tombstone. Nessun dato paziente reale è stato interrogato o modificato.
- Aggiunta suite `retention-backup-security-contract.test.ts`: controlla le soglie del cleanup effimero, l'esclusione del ledger dai normali export, la conferma di quiescenza backup, cifratura AGE, restore isolato legato al project ref e replay tombstone. Dopo una prima asserzione errata sulla capitalizzazione del grant SQL, il test è stato corretto; sul commit finale tutti i 725 test sono **SUCCESS**.
- La retention clinica e degli audit resta **NON APPROVATA**: tempi e finalità devono essere definiti dal titolare per ogni cliente e recepiti in informativa/DPA. Nessuna cancellazione automatica dei documenti è stata introdotta.

### Backup e disaster recovery
- `export-storage.mjs` esclude esplicitamente `sanita360-deletion-ledger`; il ledger resta privato e viene letto dal progetto sorgente durante il restore per riprodurre le cancellazioni sul target.
- Il backup richiede conferma esplicita di sospensione scritture, dump DB, export Storage via API, manifest SHA-256 e cifratura AGE. Il restore richiede target isolato, project ref diverso, database/Storage vuoti, checksum e conferma esatta del target; quindi ripristina i file e applica le tombstone.
- I test CI verificano orchestrazione sintetica e replay tombstone con fetch mock. **Non è stato creato un backup reale, non è stato trasferito off-site alcun archivio e non è stato eseguito un restore end-to-end reale.**
- RPO/RTO, frequenza/retention backup, ubicazione off-site, responsabilità operative e procedure di rotazione chiavi restano da definire e misurare.

### Integrazioni e servizi esterni
- Google Calendar e Microsoft Outlook: codice OAuth Authorization Code, state monouso hashato e legato alla sessione, scadenza, controllo membership/ruolo, MFA, scope allowlist, token cifrati AES-256-GCM, refresh token aggiornato e re-cifrato. Le tabelle di connessione e stato OAuth sono isolate con FORCE RLS e grant client assenti.
- La sincronizzazione eventi usa payload generici e minimizzati; non include automaticamente nominativi o diagnosi. Nessuna connessione è presente nei database e non è stato eseguito OAuth live: client ID/secret, redirect URI HTTPS e chiave cifratura sono ancora valori da configurare e verificare.
- AI: `.env.example` non seleziona un provider e lascia commentate le approvazioni. Il gateway richiede approvazione globale, allowlist settore e credenziali valide; Mistral richiede conferme separate training opt-out e ZDR. Nessun contratto o trattamento AI clinico è approvato.
- Documenti/OCR: upload e processing richiedono entrambi i gate espliciti e un servizio privato ClamAV/OCR raggiungibile via HTTPS allowlist; non è stata verificata alcuna istanza runtime.
- GipoNext e AlfaDocs non hanno adapter API/OAuth implementati e non sono inclusi nel perimetro del primo MVP.
- Il deploy Cloudflare resta bloccato dai prerequisiti GitHub Actions `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` e `SANITA360_PRODUCTION_URL`; nessuna verifica live del dominio/Worker.

**Esito dei tre blocchi:** controlli automatici e verifiche read-only su primary/staging superati. Rilascio per dati sanitari reali ancora **NO-GO**: mancano backup/restore reali, retention approvata, servizi privati e OAuth live configurati, deploy e smoke test HTTPS, contratti/DPIA e verifica indipendente. Il QR resta hard-disabled.

## Lettura documenti OCR e verifica finale rate-limit — 19 dicembre 2026

Commit codice finale verificato: df5f03c4828f1b22b335648d48e02073dc4ec363.

### Controllo accesso al testo estratto
- La route GET /api/medora/documents/[documentId]/text già richiede sessione attiva, membership con permesso documents:read, settore sanitario, MFA e accesso al reparto.
- Aggiunto un budget separato professional_document_read: 120 letture per professionista in 60 minuti. Al superamento restituisce HTTP 429 con Retry-After: 3600; se il servizio rate-limit non è disponibile, la lettura fallisce chiusa con HTTP 503.
- L'identificativo professionista è memorizzato soltanto come HMAC-SHA256 dal rate limiter; il limite è indipendente da upload e AI.
- Nuova migrazione 20261219093000_sanita360_document_read_rate_limit.sql e test SQL document-read-rate-limit.sql; migrazione applicata con successo sia su primary eivmktaoxyynjhhwmeri sia su staging cetoufgylarhsvjbmbxb.
- Verificato su entrambi: 120 letture ammesse, 121ª rifiutata, chiave professionista diversa indipendente; procedura rate-limit eseguibile solo da service_role.
- Il test ephemeral-retention ora verifica anche che le chiavi HMAC più vecchie di 48 ore vengano eliminate e quelle di 24 ore restino; il test è passato su entrambi i database in transazione con rollback ed è incluso nella pipeline PostgreSQL.
- Durante la prima pipeline, il test AI ha individuato una regressione: la nuova funzione aveva ristretto erroneamente a 3600 secondi la finestra massima. Correzione applicata con migrazione 20261219094500_restore_ai_daily_rate_limit_window.sql, limite massimo ripristinato a 86400 secondi. Il test document-read ora include anche il controllo del budget AI giornaliero da 500 richieste, per impedire regressioni.

### Pipeline finale commit codice
- Sanità360 CI: SUCCESS — 102 suite / 728 test; typecheck, build Next.js, smoke test app/API, OpenNext build Cloudflare, container scanner e voice.
- PostgreSQL Migration Tests: SUCCESS — inclusi i test di budget AI giornaliero, lettura OCR e retention HMAC a 48 ore; il workflow esegue esplicitamente document-read-rate-limit.sql e ephemeral-retention.sql.
- CodeQL: SUCCESS.
- Cloudflare Deploy: SKIPPED — nessun deploy Worker eseguito.

### Ulteriori rilievi Supabase
- Il controllo advisor segnala pg_net installato nello schema public sul database primary; sullo staging l'estensione è nello schema extensions. Le funzioni operative sono nello schema net.
- Verifica SQL su entrambi: net è escluso da pgrst.db_schemas (public, graphql_public, medora); pertanto le funzioni HTTP non sono esposte tramite PostgREST.
- Le funzioni net.http_post risultano ancora con EXECUTE a PUBLIC e lo schema net concede USAGE ai ruoli client. Il proprietario è supabase_admin; la normale connessione di migrazione non può modificare i relativi ACL. Questo resta un rischio residuo da far correggere/verificare con Supabase, non da considerare risolto dal solo isolamento PostgREST.
- Gli advisor segnalano inoltre 18 tabelle RLS senza policy nello schema archivio legacy sul primary e 3 FK senza indice; le tabelle sono in legacy_archive_20261216, non nello schema applicativo medora. Non sono state modificate senza una verifica di dipendenze.

### Automazione pulizia Storage
- Il workflow .github/workflows/sanita360-storage-cleanup.yml esegue inventario quotidiano senza cancellare; la cancellazione richiede avvio manuale workflow_dispatch con apply=true, credenziali valide, soglia minima 24 ore, batch massimo 500 e inventario DB/Storage completo. Il test Node verifica che il trigger pianificato non possa eliminare oggetti.
- Nessuna esecuzione GitHub Actions di questo workflow è stata trovata nello storico consultato. Le credenziali SANITA360_SUPABASE_URL e SANITA360_SUPABASE_SERVICE_ROLE_KEY non sono verificabili con gli strumenti disponibili: non si dichiara quindi la pulizia Storage automatica come operativa.
- Il cleanup PostgreSQL effimero tramite pg_cron è invece stato verificato separatamente su entrambi i database.

Esito: rate limit OCR implementato e testato; budget AI giornaliero preservato; nessun dato clinico reale nei database. Restano deploy, verifica della pulizia Storage pianificata, rischio residuo pg_net, backup/restore reale e approvazioni privacy/contrattuali. QR ancora hard-disabled.


## Verifica finale — commit ccbdadc05e7810f98800bc9ae374a5f83285296e — 19 dicembre 2026

- Corretto il controllo del nome file del deletion ledger in `infra/medora/backup/reconcile-deletion-ledger.mjs`: i nomi tombstone validi con suffisso `.json` non vengono più rifiutati dalla regex. La modifica non allenta il controllo dei percorsi tenant/documento.
- Sanità360 CI: **SUCCESS** sul commit `ccbdadc05e7810f98800bc9ae374a5f83285296e` ([run 50471930940](https://github.com/samuelzezza-lab/dueconti/actions/runs/50471930940)); job verify, scanner e voice completati con successo.
- PostgreSQL Migration Tests: **SUCCESS** sullo stesso commit ([run 50471930962](https://github.com/samuelzezza-lab/dueconti/actions/runs/50471930962)).
- CodeQL: **SUCCESS** sullo stesso commit ([run 50471931062](https://github.com/samuelzezza-lab/dueconti/actions/runs/50471931062)).
- Cloudflare Deploy: **SKIPPED** ([run 50471930989](https://github.com/samuelzezza-lab/dueconti/actions/runs/50471930989)); nessun deploy o smoke test HTTPS di produzione è dichiarato.
- I test aggiornati di riconciliazione tombstone e cleanup Storage sono inclusi nella CI verde; ciò prova i controlli automatizzati con fixture/mock, non una cancellazione Storage reale o un restore reale.
- Stato di rilascio invariato: **NO-GO per dati sanitari reali e QR paziente**. Restano necessari deploy e smoke test live, configurazione/verifica dei servizi privati AI e ClamAV/OCR, OAuth live, backup off-site e restore reale, revisione retention/DPA/DPIA e approvazioni del titolare. Il rischio residuo `pg_net` descritto sopra resta aperto.


## Verifica pipeline documentale — commit `7f39207a6d0469857a01887963ccfaf1db60d2c8`

- Sanità360 CI: **SUCCESS** (job verify, scanner e voice; typecheck, test, build Next.js, smoke test sintetico e build OpenNext/Cloudflare completati).
- PostgreSQL Migration Tests: **SUCCESS**.
- CodeQL: **SUCCESS**.
- Workers Builds: **SUCCESS**.
- Cloudflare Deploy: **SKIPPED**. Nessun aggiornamento del Worker di produzione è stato eseguito.
- Run: CI [50472190752](https://github.com/samuelzezza-lab/dueconti/actions/runs/50472190752), PostgreSQL [50472190820](https://github.com/samuelzezza-lab/dueconti/actions/runs/50472190820), CodeQL [50472190806](https://github.com/samuelzezza-lab/dueconti/actions/runs/50472190806), deploy [50472190803](https://github.com/samuelzezza-lab/dueconti/actions/runs/50472190803).
- Il check Cloudflare **Workers Builds: fudget** è **SUCCESS** sul commit `0e02ed56bb9e3c4e0ab9f8861a63c3e7cf27c0fe`, ambiente `production`, Build ID `5bfbbc74-24e2-4cb6-b531-5617fe54e26d`, Version ID `d8440477-b6b9-4fc8-b4fe-ca7c07f2ddf9`. Cloudflare documenta che Workers Builds esegue build e deploy sulla branch di produzione e crea una nuova versione; questa è evidenza di build/versione di produzione completata, ma senza lettura della dashboard non si dichiara che tale versione sia quella attiva né che il dominio pubblico risponda correttamente. Il workflow GitHub Actions separato resta SKIPPED. Rimangono validi tutti i NO-GO e i prerequisiti esterni già elencati sopra.


## Evidenza Cloudflare e pipeline — commit `c68f6a0ef6c1dfe72e4b7d5ea2f97816c901c5c3` — 19 dicembre 2026

- Sanità360 CI: **SUCCESS** ([50472660515](https://github.com/samuelzezza-lab/dueconti/actions/runs/50472660515)); verify, scanner e voice tutti completati con successo.
- PostgreSQL Migration Tests: **SUCCESS** ([50472660512](https://github.com/samuelzezza-lab/dueconti/actions/runs/50472660512)).
- CodeQL: **SUCCESS** ([50472660499](https://github.com/samuelzezza-lab/dueconti/actions/runs/50472660499)).
- Cloudflare Workers Builds: **SUCCESS**, build `27246ab9-9cfa-4a3c-a832-ef01c24fb54f`, Version ID `1411f04b-3bed-4df9-9bea-5ca9d99932d3` ([Cloudflare build](https://dash.cloudflare.com/12dabea813ec2b10b9a0062e5054045b/workers/services/view/fudget/production/builds/27246ab9-9cfa-4a3c-a832-ef01c24fb54f)).
- Il workflow GitHub Actions `Sanità360 Cloudflare Deploy` resta **SKIPPED** ([50472660479](https://github.com/samuelzezza-lab/dueconti/actions/runs/50472660479)).
- La documentazione Cloudflare specifica che una build sulla production branch crea una nuova Version; la promozione ad Active Deployment dipende dalla configurazione deploy della build. Non è stato acquisito un controllo dashboard indipendente dello stato Active Deployment né uno smoke test HTTP sul dominio, quindi non si dichiara qui il dominio live.
- Restano invariati i NO-GO clinici e i prerequisiti esterni riportati in questa checklist. Build verde e versione creata non equivalgono a conformità GDPR/DPIA, collaudo dei provider o autorizzazione all'uso di dati sanitari reali.


## Evidenza pipeline e audit Supabase — commit `cef71cd3658eb24db10aba2a47e8f3bdb6e43c36` — 19 dicembre 2026

- Sanità360 CI: **SUCCESS** ([50472822126](https://github.com/samuelzezza-lab/dueconti/actions/runs/50472822126)); verify, ClamAV scanner container e voice container completati.
- PostgreSQL Migration Tests: **SUCCESS** ([50472822147](https://github.com/samuelzezza-lab/dueconti/actions/runs/50472822147)).
- CodeQL: **SUCCESS** ([50472822157](https://github.com/samuelzezza-lab/dueconti/actions/runs/50472822157)).
- Cloudflare Workers Builds: **SUCCESS**, build `be0cc67c-59c6-42d6-9891-38c8aa8b5fa3`, Version ID `95ca87da-4251-4d06-bd48-b06ad48ba189` ([Cloudflare build](https://dash.cloudflare.com/12dabea813ec2b10b9a0062e5054045b/workers/services/view/fudget/production/builds/be0cc67c-59c6-42d6-9891-38c8aa8b5fa3)).
- Il job GitHub Actions `Verify and deploy Worker fudget` resta **SKIPPED** ([50472822176](https://github.com/samuelzezza-lab/dueconti/actions/runs/50472822176)); non è una conferma di deploy pubblico.
- Audit Supabase aggiornato: entrambi i progetti risultano ACTIVE_HEALTHY e le migrazioni sono presenti. Il Security Advisor sul primary segnala ancora `pg_net` installato in `public`; staging segnala zero lints security. Verifica SQL read-only su entrambi: `net.http_post(text,jsonb,jsonb,jsonb,integer)` conserva ACL EXECUTE a PUBLIC, e i ruoli anon/authenticated ereditano USAGE su `net`. Il namespace `net` è distinto dal namespace di installazione dell'estensione sul primary/staging; non è stato alterato perché la funzione è posseduta da `supabase_admin` e una modifica impropria può interrompere integrazioni gestite da Supabase. Il namespace `net` deve restare fuori dagli schemi esposti da PostgREST; richiedere verifica/mitigazione al supporto Supabase o al DBA con privilegi adeguati.
- Il primary mantiene inoltre 18 avvisi RLS-no-policy e 3 FK senza indice esclusivamente nello schema archivio `legacy_archive_20261216`; le precedenti verifiche non hanno trovato privilegi diretti anon/authenticated sulle tabelle Medora. Non sono state modificate tabelle archiviate o indici non usati senza prova di dipendenze.
- La build Cloudflare crea una versione di produzione, ma non è stata verificata l'attivazione effettiva sul dominio pubblico né lo smoke test HTTP live. Tutti i NO-GO clinici e i prerequisiti esterni già elencati restano validi.


## Evidenza finale pipeline e dettaglio `pg_net` — commit `feb64e0bac4e9968de0e7d8804eb76e0a285c33d` — 19 dicembre 2026

- Sanità360 CI: **SUCCESS** ([50473052942](https://github.com/samuelzezza-lab/dueconti/actions/runs/50473052942)); verify, scanner ClamAV e voice tutti verdi.
- PostgreSQL Migration Tests: **SUCCESS** ([50473052910](https://github.com/samuelzezza-lab/dueconti/actions/runs/50473052910)).
- CodeQL: **SUCCESS** ([50473052892](https://github.com/samuelzezza-lab/dueconti/actions/runs/50473052892)).
- Cloudflare Workers Builds: **SUCCESS**, build `7d435eb6-f248-4259-8c28-89f0cb49194e`, Version ID `5688eb6b-dee1-4f6a-b98a-1b448625b09f` ([Cloudflare build](https://dash.cloudflare.com/12dabea813ec2b10b9a0062e5054045b/workers/services/view/fudget/production/builds/7d435eb6-f248-4259-8c28-89f0cb49194e)).
- Il job GitHub Actions `Verify and deploy Worker fudget` è **SKIPPED** ([50473052906](https://github.com/samuelzezza-lab/dueconti/actions/runs/50473052906)); nessuna verifica HTTP pubblica è stata eseguita da quel job.
- Ulteriore verifica SQL read-only su entrambi i progetti: `pg_net` versione 0.20.0, owner `supabase_admin`, `extrelocatable=false`; schema estensione `public` sul primary e `extensions` sullo staging. Non è possibile spostarla con `ALTER EXTENSION SET SCHEMA`; non tentare una migrazione forzata. La funzione `net.http_post` è posseduta da `supabase_admin` e ACL EXECUTE include PUBLIC; `anon` e `authenticated` ereditano EXECUTE/USAGE. Il ruolo SQL disponibile è `postgres` ma non superuser, quindi non può correggere in sicurezza ACL di oggetti posseduti da `supabase_admin`. Richiedere a Supabase una mitigazione supportata e verificare separatamente che `net` resti escluso dagli schemi PostgREST esposti.
- Supabase Security Issues: primary zero critical e un warning relativo a `pg_net`; staging zero warning/critical. Gli avvisi RLS senza policy e FK senza indice sul primary riguardano lo schema archivio legacy `legacy_archive_20261216`; non modificare senza una verifica di dipendenze.
- Il Worker ha una nuova versione generata, ma non si dichiara deployment attivo né dominio pubblico funzionante senza controllo Active Deployment e smoke test HTTP sul dominio HTTPS definitivo. I NO-GO clinici restano invariati.


## Audit di completamento senza credenziali — 19 dicembre 2026

### Pipeline sul commit `fe6b922db09449d5fa5f9029598b908ec3c90fa4`
- Sanità360 CI **SUCCESS** ([50473232387](https://github.com/samuelzezza-lab/dueconti/actions/runs/50473232387)).
- PostgreSQL Migration Tests **SUCCESS** ([50473232375](https://github.com/samuelzezza-lab/dueconti/actions/runs/50473232375)).
- CodeQL **SUCCESS** ([50473232407](https://github.com/samuelzezza-lab/dueconti/actions/runs/50473232407)).
- GitHub Actions deploy Worker **SKIPPED** ([50473232369](https://github.com/samuelzezza-lab/dueconti/actions/runs/50473232369)); Cloudflare Workers Build e Active Deployment restano due verifiche distinte.

### Verifica definitiva pg_net sui due progetti
- Primary `eivmktaoxyynjhhwmeri` e staging `cetoufgylarhsvjbmbxb`: tutte e quattro le funzioni `net.http_get`, `net.http_post`, `net.http_delete`, `net.http_collect_response` risultano eseguibili da `PUBLIC`, quindi anche da `anon`, `authenticated`, `medora_app` e `medora_qr_resolver`. Owner: `supabase_admin`.
- Mitigazione effettivamente verificata: il ruolo PostgREST `authenticator` espone soltanto `public, graphql_public, medora` su entrambi i database; `net` non è esposto via PostgREST. Questo riduce la raggiungibilità diretta tramite API PostgREST, ma **non** equivale alla revoca ACL né alla completa risoluzione del finding.
- `pg_net` 0.20.0 è non-relocatable e owned da `supabase_admin`; il ruolo `postgres` disponibile non è superuser. La pipeline SQL CI crea invece un PostgreSQL di test dove `postgres` è superuser e può revocare ACL: perciò il test CI `pg-net-privileges.sql` dimostra la policy nel fixture isolato, ma non riproduce il vincolo proprietario dei progetti Supabase. Non interpretare il test verde come prova di revoca in produzione.
- Azione residua non risolvibile in sicurezza dal normale ruolo SQL: richiesta a Supabase/DBA per revoca owner-level o alternativa ufficialmente supportata. Non spostare né eliminare l'estensione.

### Advisor e superficie applicativa
- Supabase security: primary zero critical; un warning `extension_in_public` relativo a `pg_net`; 18 note RLS-no-policy esclusivamente in `legacy_archive_20261216`. Staging zero security issues.
- Supabase performance: zero warning su entrambi. Primary riporta solo note info per 3 FK non indicizzate e 60 indici non usati in schema legacy; nessuna modifica automatica eseguita.
- Ricerca mirata nel repository per TODO/FIXME nelle route/server Medora, placeholder nelle app routes e `Not implemented`: nessun match. Test di copertura verificano che tutte le route Medora siano nell'inventario e includano controlli MFA/settore/reparto previsti.
- Nessun dato paziente reale è stato usato nei test. QR paziente e upload/processing documenti restano disabilitati finché i gate esterni e i provider non sono approvati.

## Verifica pipeline aggiornata — commit `b808da6863e986f96a63220ac75394efa2586e87` — 19 dicembre 2026

Run GitHub Actions completati e verificati:
- Sanità360 CI `50476446966`: **SUCCESS**. Typecheck, test automatici, build di produzione, smoke test delle API protette e build OpenNext per Cloudflare completati.
- PostgreSQL Migration Tests `50476446948`: **SUCCESS**.
- CodeQL Security Analysis `50476447019`: **SUCCESS**.
- Build container `sanita360-scanner` ClamAV: **SUCCESS**.
- Build container `sanita360-voice`: **SUCCESS**.
- Sanità360 Cloudflare Deploy `50476446977`: **SKIPPED**. Nessuna attivazione del Worker o verifica HTTP sul dominio pubblico è dimostrata da questo run.

La pipeline automatica del commit è verde. Restano aperti i gate esterni già descritti in questo documento: configurazione dei secrets e deploy/smoke test live Cloudflare; intervento supportato del provider per i privilegi owner-level di `pg_net`; credenziali e smoke test OAuth Google/Microsoft; runtime privati e approvazione contrattuale/privacy del provider AI; configurazione e DRY-RUN Storage; verifica indipendente del destinatario e approvazione privacy per QR. Il flag QR resta hard-disabled. Non usare dati sanitari reali finché i gate pertinenti non sono chiusi e approvati.



## Verifica pipeline aggiornata — commit `4fd6620fd49904c96324f664fae31c2294629985` — 19 dicembre 2026

- Sanità360 CI run [50476641346](https://github.com/samuelzezza-lab/dueconti/actions/runs/50476641346): **SUCCESS**. Job `verify`, build container `sanita360-scanner` e build container `sanita360-voice` completati.
- PostgreSQL Migration Tests run [50476641367](https://github.com/samuelzezza-lab/dueconti/actions/runs/50476641367): **SUCCESS**.
- CodeQL run [50476641333](https://github.com/samuelzezza-lab/dueconti/actions/runs/50476641333): **SUCCESS**.
- Sanità360 Cloudflare Deploy run [50476641420](https://github.com/samuelzezza-lab/dueconti/actions/runs/50476641420): **SKIPPED**; nessun deploy o smoke test live è dimostrato da questo run.

La pipeline automatica del commit è verde. I cinque gate esterni descritti in `FINAL-5-BLOCKERS-2026-12-19.md` restano aperti; non sono stati configurati secrets, non sono state eseguite cancellazioni Storage, non è stata modificata l'ACL owner-level di `pg_net`, non sono stati collegati provider live e il QR paziente resta disabilitato. NO-GO per dati sanitari reali fino alla chiusura documentata dei gate pertinenti.
