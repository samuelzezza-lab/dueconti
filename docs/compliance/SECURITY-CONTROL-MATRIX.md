# Sanità360 — matrice dei controlli di sicurezza verificabili

**Stato: requisiti target. Nessun controllo è considerato operativo finché non è implementato e testato.**

| ID | Dominio | Controllo richiesto | Test/evidenza obbligatoria | Stato iniziale |
|---|---|---|---|---|
| IAM-01 | Identità | OIDC, MFA per admin, recovery protetto | test login, phishing-resistant MFA ove possibile, recovery | non implementato |
| IAM-02 | Ciclo utenti | invito, approvazione, disattivazione, revoca sessioni | test ex collaboratore non accede più | non implementato |
| IAM-03 | Privilegi | RBAC e least privilege, access review | matrice permessi e test negativi | non implementato |
| TEN-01 | Tenant | tenant da sessione server, non da client | test cross-tenant per ogni endpoint | non implementato |
| TEN-02 | Database | policy per tenant e ruoli, transazioni | test RLS/SQL e accesso diretto | non implementato |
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
| QR-01 | Condivisione | token ad alta entropia, claim atomico monouso, scadenza breve e revoca sessione | test replay, concorrenza, enumeration e revoca | funzioni SQL draft e test PostgreSQL; nessun endpoint/cookie/rate limit |
| QR-02 | Privacy | QR/URL senza dati paziente, PIN opzionale, no index | test URL/log/cache/referrer | contratto SQL e UI descrittiva; endpoint, cookie e test runtime mancanti |
| CAL-01 | Agenda | permessi e audit per appuntamento | test accesso per ruolo | non implementato |
| CAL-02 | Esterni | OAuth ufficiale e scope minimi | verifica scope/token/revoca | non collegato |
| LOG-01 | Audit | append-only, accessi/azioni, niente testo clinico | test integrità e redaction | non implementato |
| LOG-02 | Telemetria | no PII/PHI in analytics e crash reports | scansione log/telemetria | non verificato |
| BAK-01 | Backup | cifrati, account separato, immutabilità ove disponibile | restore drill | non implementato |
| BAK-02 | Continuità | RTO/RPO concordati e testati | report BCP/DR | non implementato |
| NET-01 | Rete | segmentazione, egress allowlist, no SSRF | test DAST/SSRF | non implementato |
| SEC-01 | SDLC | review, SAST, SCA, secret scan, SBOM | report CI e SBOM | CI/CodeQL e npm audit/SBOM in attivazione; secret scan e pen test non ancora presenti |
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
