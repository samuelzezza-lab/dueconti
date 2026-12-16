# Sanità360 — backend Supabase

**Stato: schema iniziale installato nei due progetti Supabase collegati; integrazione applicativa e verifiche di sicurezza ancora in corso. Non usare dati sanitari reali.**

## Database configurati

- eivmktaoxyynjhhwmeri — primo ambiente Sanità360.
- cetoufgylarhsvjbmbxb — secondo ambiente Sanità360.

Entrambi contengono lo schema medora con le tabelle iniziali per organizzazioni, membership, agenda, documenti, QR e audit. Le vecchie tabelle applicative sono state spostate nello schema privato legacy_archive_20261216 per non esporle alle API; i dati archiviati non sono stati cancellati. I vecchi job pianificati sono stati disattivati nel primo progetto.

## Migrazioni

- 0000_sanita360_technical_roles.sql: ruoli tecnici dedicati.
- 0001_medora_studio_foundation.sql: organizzazioni, ruoli, agenda, documenti, QR e audit.
- 0002_prevent_last_owner_removal.sql: protezione dell'ultimo proprietario.
- 0003_role_based_rls_policies.sql: policy RLS per ruolo.
- 0004_patient_qr_one_time_delivery.sql: QR monouso e sessione temporanea.
- 0005_patient_qr_atomic_resolver.sql: versioni approvate e risoluzione QR atomica.
- 0006_patient_qr_session_revocation.sql: revoca della sessione paziente.
- 0007_medora_app_least_privilege_grants.sql: privilegi minimi.
- 0008_sanita360_archive_and_private_storage.sql: archivio legacy privato e bucket documenti non pubblico.
- 0009_sanita360_disable_legacy_workers.sql: disattivazione dei vecchi job pianificati.

## Limiti attuali

- Le tabelle Sanità360 sono vuote: non sono stati inseriti dati fittizi o sanitari.
- Il bucket sanita360-private-documents è privato; l'endpoint upload resta disattivato finché non esistono scansione malware, controlli e retention verificati.
- Le route AI e upload sono presenti nel codice, ma non sono un servizio attivo finché non vengono configurate le credenziali server-side e il runtime AI.
- Login, inviti, agenda sincronizzata, elaborazione documenti, traduzione e QR richiedono ancora API e test end-to-end.
- La presenza dello schema non costituisce certificazione GDPR, qualifica ACN o approvazione per ASL.
- I due ambienti restano separati; non condividere dati o credenziali fra loro.

## Sicurezza

Le policy RLS sono difesa aggiuntiva. L'API deve verificare l'identità, ricavare l'organizzazione dalla membership verificata, autorizzare ogni azione e impostare il contesto DB per singola transazione. Il ruolo medora_qr_resolver è NOLOGIN BYPASSRLS ed è dedicato alle sole funzioni QR; non deve essere concesso a ruoli applicativi.
