# Medora Studio — creazione del progetto Supabase dedicato

**Questa procedura crea solo l'ambiente tecnico di sviluppo. Non autorizza dati sanitari reali e non costituisce una verifica GDPR, ACN o idoneità ASL.**

## 1. Crea un progetto separato

1. Apri https://supabase.com/dashboard.
2. Crea un nuovo progetto chiamato `Medora Studio`.
3. Non riutilizzare progetti Samuel, SMLQUIZ o altri progetti esistenti.
4. Scegli una regione SEE disponibile e verifica prima contratto, DPA, sub-responsabili, localizzazione di backup/log/supporto e condizioni del piano.
5. Imposta una password database lunga e unica. Conservala in un password manager.

## 2. Recupera le credenziali

Da **Project Settings → API** copia:
- Project URL → `MEDORA_SUPABASE_URL`
- Publishable/anon key → `MEDORA_SUPABASE_ANON_KEY`
- Secret/service_role key → `MEDORA_SUPABASE_SERVICE_ROLE_KEY`

La chiave secret/service_role è privilegiata: non inserirla nel browser, in file `.env` tracciati, nei commit, nei ticket o in chat. Va configurata solo come secret server-side. Non inviare mai la password database o le chiavi qui.

## 3. Applica le migrazioni nell'ordine

Apri **SQL Editor** del progetto Medora appena creato. Prima di ogni esecuzione verifica che il nome del progetto sia Medora Studio. Esegui una migrazione per volta, nell'ordine numerico:

1. `migrations/0001_medora_studio_foundation.sql`
2. `migrations/0002_prevent_last_owner_removal.sql`
3. `migrations/0003_role_based_rls_policies.sql`
4. Crea i ruoli tecnici richiesti dalla migrazione 0005 (istruzioni sotto).
5. `migrations/0004_patient_qr_one_time_delivery.sql`
6. `migrations/0005_patient_qr_atomic_resolver.sql`
7. `migrations/0006_patient_qr_session_revocation.sql`
8. `migrations/0007_medora_app_least_privilege_grants.sql`

Non saltare le migrazioni e non eseguirle su database già esistenti o condivisi. Se una migrazione fallisce, fermati: non proseguire con le successive e conserva il messaggio d'errore senza includere credenziali.

### Ruoli QR richiesti

La migrazione 0005 verifica che esistano:
- `medora_app`: ruolo senza login e senza BYPASSRLS;
- `medora_qr_resolver`: ruolo senza login con BYPASSRLS, dedicato esclusivamente alle due funzioni SQL QR.

Solo nel progetto appena creato, e solo se il provider consente queste opzioni, esegui prima della migrazione 0005:

```sql
CREATE ROLE medora_app NOLOGIN NOBYPASSRLS;
CREATE ROLE medora_qr_resolver NOLOGIN BYPASSRLS;
```

Non concedere questi ruoli agli utenti applicativi o a ruoli con login. Se il provider rifiuta la creazione del ruolo resolver, fermati: serve adattare e far revisionare il disegno SQL al modello di privilegi supportato dal provider. Non sostituirlo con una concessione più ampia improvvisata.

## 4. Configura l'API Data

Il backend attuale usa Supabase server-side per verificare l'utente e leggere le membership nello schema `medora`.

In **Project Settings → Data API**, aggiungi `medora` agli schemi esposti solo dopo aver applicato e verificato le migrazioni. Non concedere accesso allo schema a `anon` o `authenticated`. La migrazione 0007 concede i privilegi applicativi dedicati; il backend usa la chiave privilegiata esclusivamente lato server.

Non abilitare l'esposizione automatica di nuove tabelle. Dopo aver modificato gli schemi esposti, verifica che l'API risponda solo alle operazioni autorizzate e che le tabelle non siano accessibili dal browser.

## 5. Crea il bucket documenti privato

Nel progetto Medora apri **Storage → New bucket** e crea:
- nome: `medora-private-documents`
- accesso pubblico: **disattivato**
- limite dimensione: **15 MB**
- MIME consentiti: `application/pdf`, `text/plain`, `application/rtf`, `image/jpeg`, `image/png`, `image/webp`, `image/heic`, `image/heif`, `image/avif`, `image/tiff`

Non creare policy che permettano lettura pubblica o accesso anonimo. L'applicazione usa il bucket solo dal server con la chiave secret. I file appena caricati restano nello stato `pending`: non sono disponibili all'AI e non devono essere condivisi finché un sistema di scansione malware isolato non li abbia verificati e un processo autorizzato non abbia aggiornato lo stato. I formati Office sono temporaneamente rifiutati finché non è integrato un parser di archivio sicuro.

L'endpoint di caricamento è disattivato per impostazione predefinita. Non impostare `MEDORA_DOCUMENT_UPLOAD_ENABLED=true` finché scansione malware, controllo accessi, retention e verifiche privacy/sicurezza non sono completati.

## 6. Crea i secrets di runtime

Nel sistema di deploy/server configura:
- `MEDORA_SUPABASE_URL`
- `MEDORA_SUPABASE_ANON_KEY`
- `MEDORA_SUPABASE_SERVICE_ROLE_KEY`

Non creare variabili `NEXT_PUBLIC_*` per le chiavi segrete. L'anon/publishable key può essere pubblica in altri flussi Supabase, ma in questa integrazione è usata dal server per verificare il bearer token. La service role key non deve mai uscire dal server.

L'AI privata richiede inoltre un endpoint self-hosted e una versione del modello formalmente selezionata e approvata. Non attivare `MEDORA_AI_MODE=private` finché modello, licenza, infrastruttura e test non sono stati verificati.

## 7. Verifica prima di collegare l'app

- Esegui la workflow GitHub **Medora PostgreSQL Migration Tests**: deve risultare verde.
- Verifica login, logout, revoca sessione e recupero account.
- Verifica che un membro di uno studio non possa leggere o modificare dati di un altro studio.
- Verifica i ruoli e la protezione dell'ultimo proprietario.
- Verifica claim QR simultanei, monouso, scadenza, revoca e sessione temporanea.
- Configura storage privato, scansione malware, limiti dimensione, retention e cancellazione prima di caricare documenti.
- Non caricare dati sanitari reali durante il collaudo.

## Stato

Questo documento è una procedura di provisioning. Le migrazioni presenti nel repository sono testate in PostgreSQL CI ma non sono state applicate a un progetto Supabase reale. Nessuna autenticazione, archiviazione o consegna QR è attiva finché il progetto non viene creato, configurato, migrato e verificato.
