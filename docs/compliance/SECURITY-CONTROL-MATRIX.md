# Sanità360 — matrice dei controlli di sicurezza verificabili

**Stato: requisiti target. Nessun controllo è considerato operativo finché non è implementato e testato.**

| ID | Dominio | Controllo richiesto | Test/evidenza obbligatoria | Stato iniziale |
|---|---|---|---|---|
| IAM-01 | Identità | Supabase Auth email/password, email verificata, recovery e password minima 12 caratteri | test login, conferma email, reset e session revocation; MFA admin da attivare e verificare | auth e recovery nel codice; MFA non verificata |
| IAM-02 | Ciclo utenti | inviti email-bound monouso, scadenza 7 giorni, revoca, rate limit 10/ora per creatore e 25 pending per studio; revoca sessioni | test SQL email mismatch, replay, scadenza, creator revocato, sessione revocata; smoke test live ancora necessario | migrazioni 0026/0032/0038 presenti; creazione/revoca e audit atomici testati in CI e rollback su primary/staging; smoke test live ancora necessario |
| IAM-03 | Privilegi | RBAC owner/admin/professional/assistant/read_only e assegnazione admin riservata all’owner | test permessi positivi/negativi e access review | policy server-side e test unitari presenti; access review operativa da definire |
| TEN-01 | Tenant | tenant da sessione server, non da client | test cross-tenant per ogni endpoint | non implementato |
| TEN-02 | Database | RLS + FORCE RLS per tabelle tenant; deny-all esplicito su tabelle calendar/inviti service-only; service_role solo lato server | test PostgreSQL migrazioni, ruoli e policy deny-all | migrazione 0031 applicata a primary e staging; advisor non rileva più tabelle medora RLS senza policy |
| CRY-01 | Trasporto | TLS e HSTS, cookie Secure/HttpOnly/SameSite | scan configurazione e TLS | header HSTS configurato; TLS live e cookie da verificare |
| CRY-02 | Dati | cifratura storage/db/backup con KMS | evidenza provider e key rotation | non implementato |
| KEY-01 | Segreti | vault, rotazione, separazione ambienti | secret scanning e audit accessi | non implementato |
| FIL-01 | Upload | allowlist, magic bytes e struttura Office verificabile da parser isolato | corpus file benigni/malevoli e limiti zip-bomb | helper e test unitari presenti; non collegati a endpoint upload |
| FIL-02 | Parsing | antivirus, sandbox, zip-bomb limits, timeout | test parser isolato | non implementato |
| STO-01 | Storage | bucket privati, URL firmati brevi | test accesso anonimo e scadenza | non implementato |
| AI-01 | Provider | DPA, SEE, sub-responsabili, retention e no-training | contratti e test regione/config | non selezionato |
| AI-02 | Prompt injection | contenuti documentali non sono istruzioni | red-team prompt injection | non implementato |
| AI-03 | Grounding | citazioni pagina, astensione e schema validato | benchmark documentale | solo schema preparato |
| AI-04 | Supervisione | approvazione umana prima di export/share | test flusso end-to-end | non implementato |
| QR-01 | Condivisione | token 256-bit, hash-only DB, claim atomico monouso, scadenza 10 minuti, sessione 30 minuti, revoca e rate limit HMAC | test replay, concorrenza, scadenza, sessione revocata, rate limit e cleanup | endpoint e RPC attivi in codice; revoca QR e disconnessione calendario + audit atomici; professionista limitato ai propri QR e al proprio calendario;  test PostgreSQL CI e test rollback su primary/staging; smoke test mobile live ancora aperto |
| QR-02 | Privacy | nessun dato paziente nel token/URL; token nel frammento, cookie HttpOnly/SameSite Strict e Secure in produzione; informativa specifica versionata e presa visione distinta dal consenso | test URL/log/cache/referrer, cookie, versione informativa, destinatario e accessibilità | flusso server e pagina paziente implementati; informativa configurabile per studio; OTP/SSO e test indipendenti destinatario non implementati |
| CAL-01 | Agenda | permessi e audit per appuntamento | test accesso per ruolo | non implementato |
| CAL-02 | Esterni | OAuth ufficiale e scope minimi | verifica scope/token/revoca | non collegato |
| LOG-01 | Audit | append-only, accessi/azioni, niente testo clinico | test integrità e redaction | non implementato |
| LOG-02 | Telemetria | no PII/PHI in analytics e crash reports | scansione log/telemetria | non verificato |
| BAK-01 | Backup | backup DB e Storage cifrati con age, export/restore con checksum e controllo source-target; copia separata | backup reale e restore drill DB+Storage | script export e restore presenti; backup reale, copia off-site e restore end-to-end non eseguiti |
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
