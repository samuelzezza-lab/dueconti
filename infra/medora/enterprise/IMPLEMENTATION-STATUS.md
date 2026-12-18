# WorkPilot AI — stato dell'implementazione enterprise

Aggiornato il 18 dicembre 2026. Questo registro separa il codice presente, le prove automatiche e le attività che dipendono da configurazioni esterne. Non è una certificazione né un'autorizzazione per dati sanitari reali.

## I sei interventi richiesti

| # | Intervento | Lavoro registrato | Stato reale |
|---|---|---|---|
| 1 | Ambienti separati | Progetti Supabase main/staging già distinti; requisiti di separazione runtime, secrets, storage, backup, AI e deploy documentati | PARZIALE — inventario e verifica account/deploy mancanti |
| 2 | Ospedali, reparti, operatori e permessi | Matrice permessi enterprise; resolver fail-closed; API di gestione reparti; RPC can_access_resource_department per route service_role; controlli reparto su documenti, testo estratto, AI documentale, QR, versioni paziente, revoche, checklist e sincronizzazione appuntamenti; blocco fail-closed di CRM, preventivi e connessioni calendario generiche senza reparto | PARZIALE — ulteriori route, job, export, storage, callback OAuth e processi in background da verificare; modalità department resta disabilitata. il nuovo `sector_id` server-side è stato aggiunto con migrazione 0067 e controlli AI/documenti/CRM/preventivi; CI e test SQL di questa modifica sono ancora da verificare |
| 3 | Accesso aziendale | Specifica SSO, MFA, provisioning/deprovisioning, mapping identità e collaudo | PARZIALE — pulsante SSO e avvio Supabase `signInWithSSO` predisposti; controllo server-side aal2 e vincolo DB che impedisce di attivare la separazione per reparto senza MFA; servono configurazione IdP/metadata, flag build, enrollment MFA degli utenti e collaborazione dell'ente |
| 4 | Audit delle operazioni | Audit append-only; trigger amministrativi; audit API riservata; eventi documentali/AI/QR con reparto ove disponibile; lettura audit filtrata tramite controllo reparto | PARZIALE — occorre integrare tutte le route e testare export/SIEM |
| 5 | Test automatici | Test unitari permessi e department resolver; nuovo test unitario sector-boundary; test PostgreSQL isolamento settore da eseguire nella pipeline; CI/build/smoke test | In attesa della pipeline sul commit che introduce la migrazione 0067. Il precedente commit `999fa75250ba711b3d5653c72e2fa53d5c6bd0e7` aveva CI, PostgreSQL e CodeQL verdi; ciò non prova questa nuova modifica |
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
- `infra/medora/studio/migrations/0064_service_role_department_boundary.sql`: RPC fail-closed per verificare organizzazione, reparto e membership anche quando una route usa service_role.\n- `infra/medora/studio/migrations/0065_enterprise_mfa_requirement.sql`: rende obbligatoria la MFA per gli enti con separazione per reparto e impedisce di disattivarla finché tale modalità è attiva.\n- `src/server/medora/mfa-assurance.ts` e `.test.ts`: verifica del livello aal2 su token già verificato da Supabase; lookup organizzazione fail-closed; test dei casi MFA richiesto, non richiesto e dati non disponibili.
- `src/server/medora/department-boundary.ts` e `.test.ts`: helper centralizzato e test dei casi positivi, negativi e indisponibilità RPC.
- `infra/medora/studio/tests/enterprise-department-isolation.sql`: test PostgreSQL di isolamento, autorizzazione RPC, confini cross-reparto e audit immutabile.
- Le route documenti, testo estratto, AI documentale, QR, versioni/revoche, checklist e sincronizzazione appuntamenti ora chiamano il controllo server-side prima di operare sui record di reparto. Le sincronizzazioni generiche di calendario senza reparto associato sono bloccate per utenti non amministratori in organizzazioni department-scoped. Anche CRM, preventivi e gestione dei collegamenti calendario sono temporaneamente negati agli utenti non amministratori finché i relativi record non dispongono di un reparto verificabile. L'API audit filtra gli eventi in base al reparto autorizzato.
- `.github/workflows/medora-sql-validation.yml`: esecuzione del nuovo test nella pipeline.
- `infra/medora/enterprise/ENVIRONMENT-ISOLATION.md`: regole ambienti e deploy.
- `infra/medora/enterprise/IDENTITY-AND-SSO-READINESS.md`: architettura e prove SSO/MFA.
- `src/app/medora-account.tsx`: punto di accesso SSO aziendale, mostrato soltanto quando `NEXT_PUBLIC_MEDORA_ENTERPRISE_SSO_ENABLED=true`; nessuna configurazione IdP è stata inventata.
- `docs/compliance/WORKPILOT-HOSPITAL-ASL-AUTHORIZATION-ROADMAP.md`: gate per PA, ospedali e ASL.
- `docs/compliance/WORKPILOT-DATA-GOVERNANCE-MULTISECTOR.md`: regole trasversali sui dati.

## Blocco di sicurezza non negoziabile

La migrazione 0061 mantiene tutte le organizzazioni esistenti in modalità organization. La migrazione 0064 aggiunge un controllo esplicito utilizzabile dalle route service_role, che bypassano RLS. Sono stati collegati diversi percorsi sensibili (documenti, AI, QR, checklist e appuntamenti) e aggiunti test unitari/SQL. Le sincronizzazioni calendario prive di un reparto verificabile vengono bloccate per gli utenti non amministratori quando l'organizzazione usa il modello department.

La MFA viene verificata nei percorsi API protetti aggiornati; l'enrollment effettivo di ogni operatore e la configurazione dei fattori MFA nel tenant Supabase restano prerequisiti operativi. La separazione per reparto non può essere attivata se `mfa_required` è falso.\n\nQuesto non è ancora un controllo universale: restano da verificare e collegare ogni route, background job, export, download/storage, cache, integrazione e processo operativo. Non abilitare access_scope='department' per un ente reale finché la copertura non è completa e testata end-to-end.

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


## Aggiornamento WorkPilot multi-settore — 18 dicembre 2026

- Migrazione `0067_workpilot_organization_sector.sql` con `sector_id` server-side, assegnazione immutabile e blocco dei record CRM/preventivi incoerenti.
- Migrazioni `0068` e `0069` ottimizzano e rendono riproducibile la policy RLS delle membership.
- RPC account/workspace restituiscono e richiedono il settore dello spazio.
- AI, upload documenti, CRM, preventivi e funzioni sanitarie dedicate confrontano il settore server-side o verificano che lo spazio appartenga al settore sanitario.
- Migrazioni 0061–0069 applicate su entrambi i progetti Supabase collegati; test remoti transazionali di creazione spazio e rifiuto CRM cross-settore superati.
- Pipeline CI, test PostgreSQL e CodeQL verdi sul commit `3315aa565f172cb31e72c8c814fe4137d1c64179` (run 50366636635, 50366636969, 50366639485).
- Il mapping tra i due progetti Supabase e i secret degli ambienti Cloudflare/GitHub non è visibile dalla sessione: non è dimostrato quale progetto sia produzione e quale staging.


## Stato Supabase verificato

I progetti Supabase `eivmktaoxyynjhhwmeri` e `cetoufgylarhsvjbmbxb` sono entrambi attivi in `eu-west-1` e avevano zero organizzazioni/membership al controllo. Le migrazioni 0061–0067 sono state applicate a entrambi; la colonna `sector_id`, i trigger di settore e le RPC sono presenti. Il mapping tra ref e ambiente di runtime resta da verificare perché i secret Cloudflare/GitHub non sono leggibili dalla sessione.


## Stato Supabase aggiornato — 18 dicembre 2026

- Migrazioni 0061–0069 applicate a `eivmktaoxyynjhhwmeri` e `cetoufgylarhsvjbmbxb`.
- Test transazionale remoto della RPC di creazione spazio con settore `finance`: superato su entrambi i progetti e rollback verificato.
- Test transazionale remoto di scrittura CRM con settore errato: rifiutato dal trigger su entrambi i progetti.
- Nessun problema critico rilevato dagli advisor Supabase. Il warning RLS init-plan è stato rimosso; resta il warning `pg_net` in public sul solo progetto `eivmktaoxyynjhhwmeri`.
- Entrambi i progetti avevano zero organizzazioni/membership al controllo; nessun dato esistente è stato modificato.


## Verifica storage reale — 18 dicembre 2026

Su entrambi i progetti Supabase collegati i tre bucket privati risultano presenti (`public=false`), RLS è attivo su `storage.objects` e non esistono policy che concedano accesso diretto ad anon/authenticated. Le prove con entrambi i ruoli hanno restituito zero oggetti visibili. Il backend privilegiato resta l'unico percorso applicativo previsto; protezione della service key, cifratura, backup e restore richiedono evidenze separate.
