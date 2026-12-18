# WorkPilot AI — stato dell'implementazione enterprise

Aggiornato il 18 dicembre 2026. Questo registro separa il codice presente, le prove automatiche e le attività che dipendono da configurazioni esterne. Non è una certificazione né un'autorizzazione per dati sanitari reali.

## I sei interventi richiesti

| # | Intervento | Lavoro registrato | Stato reale |
|---|---|---|---|
| 1 | Ambienti separati | Due progetti Supabase distinti in eu-west-1; migrazioni 0061–0069 applicate su entrambi; requisiti di separazione runtime, secrets, storage, backup, AI e deploy documentati | PARZIALE — mapping main/staging e separazione effettiva di runtime/secrets non verificabili dalla sessione |
| 2 | Ospedali, reparti, operatori e permessi | Matrice permessi enterprise; resolver fail-closed; API di gestione reparti; RPC can_access_resource_department; 23 route API con verifica settore server-side o vincolo sanitario; test automatico di copertura; controlli reparto su documenti, AI, QR, pratiche, agenda e audit | PARZIALE — modalità department resta disabilitata: restano test end-to-end di tutte le route, job, export, storage, callback OAuth e processi in background; SSO/MFA dell'ente da configurare |
| 3 | Accesso aziendale | Specifica SSO, MFA, provisioning/deprovisioning, mapping identità e collaudo | PARZIALE — pulsante SSO e avvio Supabase `signInWithSSO` predisposti; controllo server-side aal2 e vincolo DB che impedisce di attivare la separazione per reparto senza MFA; servono configurazione IdP/metadata, flag build, enrollment MFA degli utenti e collaborazione dell'ente |
| 4 | Audit delle operazioni | Audit append-only; trigger amministrativi; audit API riservata; eventi documentali/AI/QR con reparto ove disponibile; lettura audit filtrata tramite controllo reparto | PARZIALE — occorre integrare tutte le route e testare export/SIEM |
| 5 | Test automatici | Test unitari permessi, settore e copertura di tutte le route; test PostgreSQL isolamento settore/reparto; CI, build Next/OpenNext, smoke test e CodeQL | VERDE sul commit `d363189ed082cc54be023dfea0df3b3c248d4406`: CI `50371264662`, PostgreSQL `50371264714`, CodeQL `50371264723` tutti success |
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


## Stato WorkPilot multi-settore — verifica 18 dicembre 2026

- Migrazioni 0061–0069 applicate su entrambi i progetti Supabase collegati.
- `sector_id` è registrato lato server; l'assegnazione è immutabile dopo il binding. Le organizzazioni legacy con dati di più settori restano senza settore e vengono bloccate.
- Le 23 route API Medora verificano ora il settore dello spazio oppure sono limitate esplicitamente al settore sanitario. È stato aggiunto un test automatico che controlla questa copertura.
- Le route generiche che prima non verificavano il settore assegnato (budget AI, audit, lettura/cancellazione documenti, testo estratto, agenda professionale e inviti) ora rifiutano gli spazi senza settore.
- Le route delle pratiche sanitarie, comprese modifica e cancellazione, rifiutano gli spazi non sanitari.
- Test transazionali remoti superati su entrambi i progetti: creazione di uno spazio finance; rifiuto di scrittura CRM con settore diverso; prova tra due account distinti con zero spazi esterni visibili. Tutte le transazioni di prova sono state annullate.
- Verifica RLS: 11 tabelle critiche hanno RLS attivo e `FORCE ROW LEVEL SECURITY`; il ruolo anon non ha accesso allo schema `medora` e il ruolo authenticated non ha privilegi diretti di lettura sulle tabelle organizzative. Le policy RLS restano applicate alle query consentite.
- Verifica storage: tre bucket privati su entrambi i progetti; RLS attivo su `storage.objects`, nessuna policy di accesso diretto e zero oggetti visibili ai ruoli anon/authenticated.
- CI, test PostgreSQL e CodeQL verdi sul commit `9289b9d602f14c7a606ffc135aa97124278cf970`: run `50370693028`, `50370692985`, `50370693015`.
- Gli advisor non rilevano problemi critici. Resta un warning sul solo progetto `eivmktaoxyynjhhwmeri`: estensione `pg_net` nello schema `public`, non rilocabile. Non è stata modificata.

## Limiti ancora aperti

- Non è verificabile dalla sessione quale dei due progetti Supabase sia collegato a produzione e quale a staging: i secret Cloudflare/GitHub non sono leggibili.
- Non è stato eseguito il deploy Cloudflare del commit corrente; la versione pubblica non è quindi certificata come corrispondente a questo commit.
- Scanner antivirus e servizio voce superano la build dei container, ma non sono stati distribuiti su un server privato.
- Provider AI non selezionato e gate di elaborazione AI chiuso; nessun invio di dati reali.
- QR paziente disabilitato.
- Restore, cifratura, backup, accessi amministrativi, penetration test indipendente e collaudo end-to-end restano da completare.
- Nessuna idoneità o autorizzazione ospedaliera/ASL è stata ottenuta.



## Verifiche aggiuntive — 18 dicembre 2026, sera

- Applicata la migrazione `0070_professional_job_foreign_key_indexes` su entrambi i progetti Supabase per indicizzare le due chiavi esterne composite dei moduli lavori/calendario. Il controllo advisor successivo non segnala più chiavi esterne non indicizzate nello schema `medora`.
- Advisor aggiornati: il progetto `cetoufgylarhsvjbmbxb` non presenta finding; sul progetto `eivmktaoxyynjhhwmeri` resta il warning `pg_net` nello schema `public` e finding informativi relativi allo schema di archivio legacy. Nessuna estensione o tabella legacy è stata modificata.
- Inventario delle Edge Functions completato e registrato in `infra/medora/enterprise/EDGE-FUNCTION-INVENTORY.md`: entrambi i progetti contengono funzioni di altri prodotti; nessuna funzione dedicata WorkPilot/Sanità360 risulta presente. Non è stato disattivato nulla per evitare di interrompere servizi preesistenti.
- Questo inventario rafforza il blocco ambienti: i due progetti non possono essere dichiarati ambienti WorkPilot isolati finché non sono verificati titolarità, segreti, scheduler, funzioni, backup e mapping runtime. Per uso sanitario reale serve un ambiente dedicato o una separazione formalmente approvata e collaudata.


## Aggiornamento multi-settore — 18 dicembre 2026

La matrice WorkPilot ora comprende 12 settori selezionabili: sanitario, finanziario/contabile, elettricisti, idraulici/termoidraulici, legale, edilizia/progettazione, automotive, immobiliare, logistica/trasporti, alberghi/ristorazione, risorse umane e altri professionisti.

Sono stati estesi in modo coerente il controllo server-side del settore, il binding immutabile dello studio, i vincoli database per contatti/lavori/preventivi/versioni, le API di gestionale/preventivi/agenda e l'instradamento degli strumenti. La migrazione 0071_workpilot_additional_sectors è stata applicata e verificata su entrambi i progetti Supabase collegati. Test SQL sintetici con transazione annullata hanno verificato per immobiliare, logistica, hospitality e HR creazione di contatti, lavori, preventivi e versione automatica del preventivo.

Il test automatico confronta ora l'elenco settori della UI con l'allowlist server-side, per evitare che un settore appaia selezionabile ma venga respinto dalle API. La CI successiva a queste modifiche deve ancora essere confermata. I nuovi settori non ricevono autorizzazioni speciali: valgono gli stessi confini di organizzazione, reparto, MFA, audit e gate AI. In particolare, per HR l'AI non deve decidere assunzioni o scarti; per immobiliare non certifica regolarità; per logistica non certifica sicurezza o conformità; per hospitality non inventa allergeni, disponibilità o conferme.
