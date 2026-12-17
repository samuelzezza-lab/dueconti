# Sanità360 — matrice dei controlli di sicurezza verificabili

**Stato: requisiti target. Nessun controllo è considerato operativo finché non è implementato e testato.**

| ID | Dominio | Controllo richiesto | Test/evidenza obbligatoria | Stato iniziale |
|---|---|---|---|---|
| IAM-01 | Identità | Supabase Auth email/password, email verificata, recovery e password minima 12 caratteri | test login, conferma email, reset e session revocation; MFA admin da attivare e verificare | auth e recovery nel codice; MFA non verificata |
| IAM-02 | Ciclo utenti | inviti email-bound monouso, scadenza 7 giorni, revoca, rate limit 10/ora per creatore e 25 pending per studio; revoca sessioni | test SQL email mismatch, replay, scadenza, creator revocato, sessione revocata; smoke test live ancora necessario | migrazioni 0026/0032/0038 presenti; creazione/revoca e audit atomici testati in CI e rollback su primary/staging; smoke test live ancora necessario |
| IAM-03 | Privilegi | RBAC owner/admin/professional/assistant/read_only e assegnazione admin riservata all’owner | test permessi positivi/negativi e access review | policy server-side e test unitari presenti; access review operativa da definire |
| TEN-01 | Tenant | tenant derivato da sessione verificata e membership server-side, mai dal solo input client | test cross-tenant indipendenti per ogni endpoint e ruolo | contesto server-side e RLS presenti; matrice di test cross-tenant completa ancora da eseguire |
| TEN-02 | Database | RLS + FORCE RLS per tabelle tenant; deny-all esplicito su tabelle calendar/inviti service-only; service_role solo lato server | test PostgreSQL migrazioni, ruoli e policy deny-all | migrazione 0031 applicata a primary e staging; advisor non rileva più tabelle medora RLS senza policy |
| CRY-01 | Trasporto | TLS e HSTS, cookie Secure/HttpOnly/SameSite | scan configurazione e TLS | header HSTS configurato; TLS live e cookie da verificare |
| CRY-02 | Dati | cifratura storage/db/backup con KMS | evidenza provider e key rotation | non implementato |
| KEY-01 | Segreti | vault, rotazione, separazione ambienti | secret scanning e audit accessi | non implementato |
| FIL-01 | Upload | allowlist, limiti dimensione, magic bytes e validazione del tipo file prima dello storage | corpus file benigni/malevoli, formati HEIC/PDF/Office e limiti zip-bomb | controlli di formato e limiti collegati al flusso upload; test E2E su corpus sintetico ancora necessario |
| FIL-02 | Parsing | antivirus ClamAV e OCR isolati, timeout e limiti | test file puliti/infetti/malformati, parser isolato e scansione live | container ClamAV e OCR nel repository; build CI verde; smoke test pronto per scansione sintetica e OCR italiano, runtime privato non distribuito |
| STO-01 | Storage | bucket privato, download server-side e nessun URL pubblico permanente | test accesso anonimo, isolamento tenant, checksum e scadenza | bucket privato e route server-side nel codice; smoke test live anonimo ancora necessario |
| AI-01 | Provider | DPA, SEE, sub-responsabili, retention e no-training | contratti e test regione/config | non selezionato |
| AI-02 | Prompt injection | contenuti documentali non sono istruzioni | red-team prompt injection | non implementato |
| AI-03 | Grounding | citazioni pagina, astensione e schema validato | benchmark documentale | solo schema preparato |
| AI-04 | Supervisione | approvazione esplicita del professionista prima di generare la versione paziente/QR | test end-to-end su bozza, modifica, approvazione e versione immutabile | workflow di approvazione e versionamento nel codice; test live bloccato dal runtime AI/OCR non distribuito |
| AI-05 | Abuso/costi | limite 10 elaborazioni AI/ora per professionista, chiave HMAC server-side, fail-closed se il rate-limit store non risponde | test fixed-window, soglia 10/11, scope non valido e indisponibilità RPC | migrazione 0040 applicata su primary/staging; test SQL rollback superato su entrambi; CI PostgreSQL **success** sullo SHA `3cb1ef9cf4c86a072daa8e0d765cabb22a665b4c` |
| FIL-03 | Abuso upload | limite 10 caricamenti documenti/ora per professionista; autenticazione e sessione verificate prima di leggere il body | test fixed-window 10/11 e verifica ordine auth/body; test upload E2E quando scanner live | migrazione 0041 applicata su primary/staging; test SQL rollback superato; smoke test scanner live non disponibile |
| VOI-01 | Abuso voce | limite 5 trascrizioni/ora per professionista; autenticazione e sessione verificate prima di leggere l'audio | test fixed-window 5/6 e test audio autorizzato/non autorizzato | migrazione 0041 applicata su primary/staging; test SQL rollback superato; servizio voce non distribuito |
| CAL-03 | Abuso integrazioni | limite 20 sincronizzazioni/ora per singolo calendario esterno, HMAC e fail-closed | test fixed-window 20/21 e sync provider autorizzato | migrazione 0042 applicata su primary/staging; test SQL rollback superato; credenziali provider/live sync ancora da verificare |
| QR-01 | Condivisione | token 256-bit, hash-only DB, claim atomico monouso, scadenza 10 minuti, sessione 30 minuti, revoca e rate limit HMAC | test replay, concorrenza, scadenza, sessione revocata, rate limit e cleanup | endpoint e RPC attivi in codice; revoca QR e disconnessione calendario + audit atomici; professionista limitato ai propri QR e al proprio calendario;  test PostgreSQL CI e test rollback su primary/staging; smoke test mobile live ancora aperto |
| QR-02 | Privacy | nessun dato paziente nel token/URL; token nel frammento, cookie HttpOnly/SameSite Strict e Secure in produzione; informativa specifica versionata e presa visione distinta dal consenso | test URL/log/cache/referrer, cookie, versione informativa, destinatario e accessibilità | flusso server e pagina paziente implementati; informativa configurabile per studio; OTP/SSO e test indipendenti destinatario non implementati |
| CAL-01 | Agenda | permessi per ruolo/professionista, controllo conflitti e audit | test accesso per ruolo, concorrenza e isolamento studio | agenda persistente e controlli server-side presenti; smoke test multi-account live ancora necessario |
| CAL-02 | Esterni | OAuth Google/Outlook con scope dichiarati, token cifrati, session binding e callback same-origin | test scope, refresh, revoca, conflitti, retry e account reali | flussi OAuth e sincronizzazione nel codice; cifratura AES-256-GCM con chiave Base64 canonica da 32 byte; salvataggio/ri-autorizzazione e audit atomici via RPC service_role (0043), reset dei busy slot/cursore al ricollegamento; test SQL rollback su primary/staging e CI verdi; richieste OAuth con redirect:error e risposte JSON limitate; credenziali provider, consenso e test live ancora mancanti |
| LOG-01 | Audit | eventi server-side per accessi e operazioni sensibili, senza testo clinico | test copertura, redaction, accessi, integrità e retention | eventi audit presenti su flussi chiave; append-only non garantito a livello DB e revisione accessi/retention ancora da completare |
| LOG-02 | Telemetria | no PII/PHI in analytics e crash reports | scansione log/telemetria | non verificato |
| BAK-01 | Backup | backup DB e Storage cifrati con age, export/restore con checksum e controllo source-target; preflight completo del manifest prima di ogni scrittura; export/restore rifiutano symlink nei percorsi; copia separata | test manifest valido, path traversal, symlink in export e restore, duplicati, MIME non valido, file mancante/corrotto, byte totals e nessuna richiesta remota su backup corrotto; backup reale e restore drill DB+Storage | script export/restore presenti; preflight Storage implementato e test unitari aggiunti; backup reale, copia off-site e restore end-to-end non eseguiti |
| BAK-02 | Continuità | RTO/RPO concordati e testati | report BCP/DR | non implementato |
| NET-01 | Rete | segmentazione, egress allowlist, no SSRF | test DAST/SSRF | non implementato |
| SEC-01 | SDLC | review, SAST, SCA, secret scan, SBOM | report CI e SBOM sullo SHA rilasciato | CI include CodeQL, npm audit, Gitleaks e SBOM; esito da verificare per ogni SHA |
| SEC-02 | Vulnerabilità | triage, patch SLA, disclosure e remediation | registro vulnerabilità | non implementato |
| SEC-03 | Pen test | test indipendente pre-go-live e dopo cambiamenti rilevanti | report e retest | non eseguito |
| IR-01 | Incidenti | runbook, escalation, notifica cliente e tabletop | esercitazione documentata | bozza |
| SUP-01 | Fornitori | due diligence, DPA, audit, sub-responsabili | vendor register approvato | non completato |
| PUB-01 | Public | account, rete, DB, storage, chiavi, log e backup distinti | test isolamento infrastrutturale | non provisionato |
| PUB-02 | ACN | verifica servizio cloud e qualifica SaaS se applicabile | scheda catalogo e attestazione valida | non avviato |
| REG-01 | MDR/AI Act | intended purpose e classificazione per funzione | parere regolatorio documentato | preliminare |
| PRIV-01 | GDPR | basi art.6/9, ruoli, DPIA, retention e diritti | documenti firmati e test richieste | bozza |
| ACC-01 | Accessibilità | WCAG/EN 301 549 secondo applicabilità | audit automatico e manuale | non verificato |

## Criterio di chiusura

Ogni riga deve avere: responsabile, data, versione, prova, ambiente testato, risultato, eccezioni e approvatore. Un documento descrittivo non dimostra l'effettiva implementazione. Le prove contenenti informazioni sensibili devono essere conservate in un repository di compliance ad accesso limitato.
