# WorkPilot AI — stato dell'implementazione enterprise

Aggiornato il 18 dicembre 2026. Questo registro separa il codice presente, le prove automatiche e le attività che dipendono da configurazioni esterne. Non è una certificazione né un'autorizzazione per dati sanitari reali.

## I sei interventi richiesti

| # | Intervento | Lavoro registrato | Stato reale |
|---|---|---|---|
| 1 | Ambienti separati | Progetti Supabase main/staging già distinti; requisiti di separazione runtime, secrets, storage, backup, AI e deploy documentati | PARZIALE — inventario e verifica account/deploy mancanti |
| 2 | Ospedali, reparti, operatori e permessi | Matrice permessi enterprise; resolver fail-closed; API autenticata per creazione reparti e assegnazione/revoca collaboratori; migrazioni SQL con unità organizzative, RPC server-only, audit e policy RLS restrittive | PARZIALE — API di gestione reparti presente; le route operative che leggono/scrivono documenti, QR, agenda, AI, export e storage non sono ancora tutte vincolate al reparto; modalità department resta disabilitata |
| 3 | Accesso aziendale | Specifica SSO, MFA, provisioning/deprovisioning, mapping identità e collaudo | PARZIALE — pulsante SSO e avvio Supabase `signInWithSSO` predisposti; servono configurazione IdP/metadata, flag build, MFA e collaborazione dell'ente |
| 4 | Audit delle operazioni | Audit append-only; trigger per creazione/modifica reparti e assegnazione/revoca membership; RPC server-only; API di lettura audit riservata a owner/admin con metadata allowlist | PARZIALE — occorre integrare gli eventi di tutte le route e testare export/SIEM |
| 5 | Test automatici | Test unitari permessi e department resolver; test PostgreSQL per isolamento tra reparti aggiunto alla pipeline SQL | IN ATTESA CI — nessun esito verde verificato |
| 6 | Evidenze per valutazioni istituzionali | Roadmap autorizzazioni, data governance, SSO, separazione ambienti e runbook di test | PARZIALE — evidenze provider, audit indipendente, contratti e valutazioni ufficiali mancanti |

## File aggiunti o aggiornati

- `src/server/medora/authorization.ts`: permessi per organizzazione, reparti, audit, sicurezza e identità.
- `src/server/medora/authorization.test.ts`: test sui confini dei ruoli.
- `src/server/medora/enterprise-access.ts`: risoluzione fail-closed dell'accesso a un reparto; nessun fallback all'accesso dell'intera organizzazione.
- `src/server/medora/enterprise-access.test.ts`: test per accesso autorizzato, reparto errato, membership inattiva, organizzazione errata e lookup non disponibile.
- `src/app/api/medora/departments/route.ts`: API autenticata per consultare i reparti assegnati, creare reparti e assegnare/revocare collaboratori; sessione attiva e permessi verificati server-side.
- `src/app/api/medora/audit/route.ts`: lettura audit per owner/admin, paginazione stabile e filtraggio allowlist dei metadati per evitare di esporre testo libero o contenuti documentali.
- `infra/medora/studio/migrations/0063_enterprise_department_admin_rpcs.sql`: RPC amministrative con verifica owner/admin e audit atomico.
- `infra/medora/studio/migrations/0061_enterprise_departments_and_resource_scope.sql`: unità organizzative, assegnazioni reparto, chiavi esterne, indici e policy RLS restrittive.
- `infra/medora/studio/migrations/0062_enterprise_audit_events.sql`: audit append-only delle operazioni amministrative sui reparti.
- `infra/medora/studio/migrations/0063_enterprise_department_admin_rpcs.sql`: RPC amministrative server-only con verifica owner/admin e audit atomico.
- `infra/medora/studio/tests/enterprise-department-isolation.sql`: test PostgreSQL di isolamento, autorizzazione RPC e audit immutabile.
- `.github/workflows/medora-sql-validation.yml`: esecuzione del nuovo test nella pipeline.
- `infra/medora/enterprise/ENVIRONMENT-ISOLATION.md`: regole ambienti e deploy.
- `infra/medora/enterprise/IDENTITY-AND-SSO-READINESS.md`: architettura e prove SSO/MFA.
- `src/app/medora-account.tsx`: punto di accesso SSO aziendale, mostrato soltanto quando `NEXT_PUBLIC_MEDORA_ENTERPRISE_SSO_ENABLED=true`; nessuna configurazione IdP è stata inventata.
- `docs/compliance/WORKPILOT-HOSPITAL-ASL-AUTHORIZATION-ROADMAP.md`: gate per PA, ospedali e ASL.
- `docs/compliance/WORKPILOT-DATA-GOVERNANCE-MULTISECTOR.md`: regole trasversali sui dati.

## Blocco di sicurezza non negoziabile

La migrazione 0061 mantiene tutte le organizzazioni esistenti in modalità `organization`. Non passare un ente a `department` finché tutte le API, job, upload, download, export, storage, calendario, QR e audit non usano il reparto autorizzato. Il ruolo Supabase `service_role` bypassa RLS: ogni endpoint che lo usa deve fare gli stessi controlli nel server. La presenza delle policy SQL non protegge da una route che usa service_role senza filtro reparto.

Il nuovo resolver di reparto è una base di autorizzazione server-side, ma non è ancora collegato a ogni endpoint. Di conseguenza il profilo ospedale/ASL può essere preparato nell'interfaccia, ma il trattamento dati per reparti distinti resta disabilitato fino all'integrazione e ai test end-to-end.

## Dipendenze esterne non simulabili

- Configurazione e metadata SSO dell'ente, policy MFA e dominio verificato.
- Conferme contrattuali dei provider AI/cloud, localizzazione, sub-responsabili, training opt-out e ZDR.
- DPA, istruzioni del titolare, DPIA approvata quando richiesta.
- Test di penetrazione indipendente, restore/DR e audit di sicurezza.
- Verifica ACN della classificazione e qualificazione SaaS applicabile alla PA.
- Collaudo e accettazione formale dell'ospedale/ASL.
- Valutazione MDR/IVDR e AI Act della destinazione d'uso effettiva.

## Regola di rilascio

Nessuna modifica di interfaccia, flag o commit può convertire automaticamente lo stato in autorizzato. Per dati sanitari reali lo stato resta NO-GO finché tutte le prove applicabili al caso d'uso e al singolo ente non sono documentate e approvate.
