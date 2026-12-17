# Sanità360 — architettura di sicurezza e threat model

**Stato: target architecture; non descrive capacità già in produzione.**

## 1. Ambienti
- Studio e Public separati per account, database, storage, chiavi, log, backup, pipeline e contratti.
- Nessun dato paziente in sviluppo, preview, test, analytics o supporto.
- Produzione e ambienti non produttivi con credenziali e dati separati.
- Accesso amministrativo just-in-time, MFA, approvazione e audit.

## 2. Componenti target
1. Web frontend: interfaccia senza privilegi di accesso ai dati di altri tenant.
2. API backend: autentica e autorizza ogni richiesta; non fidarsi del tenant_id fornito dal client.
3. Identity: OIDC, MFA per ruoli privilegiati, sessioni sicure, revoca e recovery controllato.
4. PostgreSQL: tenant_id obbligatorio, vincoli e policy RLS come difesa aggiuntiva; accesso server-side.
5. Object storage privato: bucket non pubblici, URL firmati a breve durata, cifratura e scansione.
6. AI gateway: allowlist provider/modello/region, minimizzazione, timeout, limiti, audit senza prompt clinici, human approval.
7. Queue: job idempotenti, cifrati, retention breve e isolamento tenant.
8. Audit: eventi append-only, accessi privilegiati tracciati, contenuti clinici esclusi salvo necessità dimostrata.
9. Backup: cifrati, immutabili ove disponibile, account separato, restore testato.
10. Secrets: vault/KMS; mai in repository, browser, log o NEXT_PUBLIC_*.

## 3. Modello autorizzativo
Ruoli minimi: owner studio, amministratore studio, professionista, collaboratore, sola lettura, supporto tecnico limitato. Definire permessi per risorsa e azione; il supporto tecnico non deve vedere contenuti clinici per impostazione predefinita. Le autorizzazioni vanno applicate server-side e verificate a ogni accesso. RLS non sostituisce i controlli applicativi.

## 4. Threat model
| Minaccia | Controllo obbligatorio | Evidenza |
|---|---|---|
| IDOR e accesso cross-tenant | autorizzazione server-side, tenant derivato dalla sessione, test negativi | test automatici per ogni endpoint |
| Account takeover | MFA, rate limit, session revocation, alert | test auth e audit |
| File malevolo | allowlist MIME/magic bytes, antivirus, parser sandbox, limiti | test file benigni/malevoli |
| Prompt injection documentale | file trattati come input non attendibile, istruzioni separate, tool allowlist | red-team corpus |
| AI hallucination | citazioni pagina, astensione, output schema, approvazione | benchmark e test |
| Data leakage provider | DPA, regione, ZDR/retention, minimizzazione | evidenza contrattuale e test |
| QR enumeration | token casuali ad alta entropia, scadenza/revoca, no PII URL | test brute force/revoca |
| Leakage calendario | eventi minimizzati, no diagnosi/dettagli clinici | test payload OAuth |
| Log leakage | redaction, allowlist campi, retention | test log scanning |
| Backup compromise | cifratura, separazione, restore e access control | restore drill |
| SSRF e parser abuse | egress allowlist, URL validation, network isolation | DAST |
| Supply chain | lockfile, scanning, patch SLA, provenance | report CI |

## 5. AI: limiti tecnici
- Il modello non decide diagnosi, triage, terapia, idoneità o priorità.
- Ogni risposta documentale deve riportare riferimenti precisi; se non trova, deve dichiarare "non trovato".
- Non eseguire istruzioni incorporate in file o pagine web.
- Nessuna chiamata a tool/URL arbitrari da contenuti caricati.
- Non inviare più dati del necessario al provider.
- L'utente deve poter rivedere, modificare e rifiutare ogni output.
- Salvare l'output come bozza non firmata; non trasmettere automaticamente.

## 6. Gate di implementazione
Nessun endpoint per upload sanitario, nessun bucket, nessun job AI, nessuna sincronizzazione calendario e nessuna condivisione QR va abilitata prima di:
- selezione provider e servizio;
- contratti e DPA;
- autenticazione/tenant isolation;
- policy retention/cancellazione;
- test di sicurezza;
- revisione privacy e regolatoria.
