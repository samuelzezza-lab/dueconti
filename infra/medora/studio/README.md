# Medora Studio backend foundation

**Stato: implementazione draft — non distribuita e non approvata per dati sanitari reali.**

Questa cartella è separata dal vecchio progetto Samuel/Supabase.

## Contenuto
- `migrations/0001_medora_studio_foundation.sql`: schema iniziale per organizzazioni, ruoli, agenda, documenti privati, QR revocabili e audit append-only.
- `migrations/0002_prevent_last_owner_removal.sql`: trigger draft per impedire la rimozione dell'ultimo proprietario attivo.
- `migrations/0003_role_based_rls_policies.sql`: policy RLS draft per ruoli e risorse.
- `migrations/0004_patient_qr_one_time_delivery.sql`: stato di consegna QR monouso e sessione paziente temporanea.
- `migrations/0005_patient_qr_atomic_resolver.sql`: versioni linguistiche approvate e funzioni SQL draft per claim atomico e lettura temporanea.
- `migrations/0006_patient_qr_session_revocation.sql`: revoca immediata della sessione paziente dopo la consegna.
- `migrations/0007_medora_app_least_privilege_grants.sql`: grants SQL minimi per il ruolo applicativo senza bypass RLS.
- `tests/migrations-and-qr.sql`: test PostgreSQL per isolamento tenant, protezione ultimo proprietario, QR monouso e revoca sessione.
- `QR-DELIVERY-FLOW.md`: esperienza prevista e regole di sicurezza del QR.
- `SUPABASE-PROVISIONING.md`: procedura per creare il progetto Medora Studio separato, applicare le migrazioni e configurare il bucket privato.

## Limiti attuali
- Nessun database è stato creato o modificato.
- Nessuna credenziale, storage, AI, OAuth o agenda esterna è configurata.
- Lo schema non memorizza nomi paziente, diagnosi, note cliniche, testo dei documenti o prompt AI.
- Il QR non è ancora utilizzabile pubblicamente: servono endpoint API, rate limit, cookie sicuro, polling di conferma sullo schermo medico, logging e test di concorrenza.
- Le policy RLS sono difesa aggiuntiva. L'API deve autenticare gli utenti, ricavare il tenant dalla sessione verificata, autorizzare ogni operazione e impostare il contesto DB per singola transazione.
- Le migrazioni sono bozze; non applicarle a database legacy. La GitHub Action `Medora PostgreSQL Migration Tests` le applica in un PostgreSQL effimero e verifica i controlli RLS/QR a ogni push e pull request.

## Prerequisito per il resolver QR
Prima della migrazione 0005, il provider deve creare:
- `medora_app`: ruolo applicativo dedicato con `NOBYPASSRLS`.
- `medora_qr_resolver`: ruolo tecnico `NOLOGIN BYPASSRLS`, senza membership assegnate ad altri ruoli. Deve avere solo i privilegi sulle tabelle e sulle due funzioni indicati nella migrazione.

Il ruolo con `BYPASSRLS` è isolato e non deve essere usato direttamente dall'applicazione. Le sole operazioni anonime devono passare attraverso le due funzioni SQL con `search_path` fissato e parametri hash.

## Onboarding e grants
La migrazione 0007 concede privilegi minimi a `medora_app`, lasciando la creazione di una nuova organizzazione a un'operazione di onboarding privilegiata e separata. Non concedere mai al ruolo applicativo proprietà dello schema, `BYPASSRLS`, `TRUNCATE`, `CREATE` o membership nel ruolo resolver.

## Prossimi gate tecnici
1. Selezionare e contrattualizzare hosting, database e storage SEE.
2. Configurare identity provider OIDC/MFA, revoca sessioni e recupero account.
3. Far revisionare schema e ruoli al provider e a un revisore sicurezza indipendente.
4. Implementare API server-only, middleware autorizzativo e test negativi cross-tenant.
5. Implementare storage privato cifrato, scansione malware, parser isolato e retention/cancellazione.
6. Attivare AI solo dopo verifica di DPA, regione, retention, sub-responsabili e no-training.
7. Collegare i calendari tramite OAuth con scope minimi e consenso esplicito.
8. Tenere Medora Public separata su infrastruttura e contratti distinti; non riutilizzare il database Studio per ASL.
