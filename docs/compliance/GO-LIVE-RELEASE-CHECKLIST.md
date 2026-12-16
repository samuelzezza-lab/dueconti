# Medora — registro operativo dei gate di rilascio

**Aggiornato: 16 dicembre 2026 — Stato complessivo: BLOCCATO PER DATI REALI.**

Questa checklist distingue lavoro documentale, implementazione software e prove esterne. Un elemento è "chiuso" solo quando esiste evidenza riproducibile, non quando è stato scritto un requisito.

| ID | Gate | Stato iniziale | Criterio di chiusura |
|---|---|---|---|
| G01 | Identità e ruoli societari/privacy | BLOCCATO | società, contatti, ruoli e DPO se applicabile verificati |
| G02 | Mappa trattamenti e flussi | IN PREPARAZIONE | inventario dati, finalità, art. 6/9, destinatari e flussi approvati |
| G03 | DPIA | BLOCCATO | valutazione del titolare completata, parere DPO e consultazione art. 36 se necessaria |
| G04 | DPA art. 28 | BOZZA | contratto negoziato e firmato, allegati coerenti con il servizio reale |
| G05 | Provider hosting | BLOCCATO | servizio/regioni/sub-responsabili/DPA/backup/log/accessi verificati e approvati |
| G06 | Provider AI | BLOCCATO | DPA, regione effettiva, retention, training, metadati, log, sub-responsabili e trasferimenti approvati |
| G07 | Identità e MFA | PARZIALE | Email/password, conferma email e recupero password nel codice; MFA, revoca sessioni globale e test indipendenti ancora da completare |
| G08 | Isolamento tenant | PARZIALE | RPC con auth.uid(), membership attiva e controllo organizzazione; test cross-tenant SQL superati, restano revisione indipendente e test multi-utente completi |
| G09 | Database e RLS | PARZIALE — SCHEMA APPLICATO IN DUE PROGETTI | Schema medora, RLS e migrazioni QR/account/agenda applicati in entrambi i progetti; backup, restore e monitoraggio da verificare |
| G10 | Storage e upload | NON IMPLEMENTATO | bucket privato, malware scan, parser isolato, URL firmati, cifratura e cancellazione |
| G11 | Log e audit | PARZIALE | Audit append-only per studio, agenda e QR; retention, esportazione e monitoraggio centralizzato da completare |
| G12 | AI documentale | NON IMPLEMENTATO | fonti/pagine, astensione, prompt-injection tests, human approval, no autonomous actions |
| G13 | Controllo pratiche | SOLO CHECKLIST MANUALE DEMO | controlli automatici verificati e nessuna attestazione legale universale |
| G14 | Traduzione | SOLO UI DEMO | provider approvato, quality tests, controllo umano e gestione contenuti clinici |
| G15 | QR Paziente | PARZIALE — BLOCCATO PER DATI REALI | QR legato alla lingua/versione approvata dal medico, presa visione e dichiarazione destinatario registrate, audit creazione/claim/revoca, cookie HttpOnly, sessione breve e revoca. Restano informativa specifica per ente, OTP/identificazione adeguata, consensi specifici ove necessari, rate limit, test end-to-end e approvazione DPO/titolare. Vedi PATIENT-QR-PRIVACY-AND-ASL-CONTROLS.md |
| G16 | Agenda interna | PARZIALE — FUNZIONI BASE IMPLEMENTATE | Creazione, lettura, modifica, annullamento, fuso orario locale, conflitti per professionista, visibilità per ruolo, audit ed esportazione .ics; inviti, gestione completa stati, sincronizzazione e retention da completare |
| G17 | Google/Outlook/GipoNext/AlfaDocs | NON COLLEGATI | OAuth/API ufficiali, scopes minimi, contratti, secrets e revoca testati |
| G18 | Retention/cancellazione/export | NON IMPLEMENTATO | regole per categoria, cancellazione backup/log, export e test verificati |
| G19 | Incident response/BCDR | BOZZA | contatti, SLA, runbook, RPO/RTO e restore drill verificati |
| G20 | AI Act | VALUTAZIONE PRELIMINARE | ruolo, classificazione, alfabetizzazione, trasparenza e obblighi applicabili validati |
| G21 | MDR/IVDR | VALUTAZIONE PRELIMINARE | intended purpose e classificazione firmati da consulente regolatorio |
| G22 | EHDS | DA PIANIFICARE | applicability assessment e roadmap alle date di applicazione |
| G23 | NIS2 | DA VALUTARE | perimetro soggettivo e dimensionale documentato |
| G24 | Medora Public / ACN | BLOCCATO | separazione completa, classificazione PA, servizio cloud esatto e qualifica SaaS verificati |
| G25 | Test sicurezza | PARZIALE | CodeQL, audit dipendenze, test PostgreSQL RLS/QR; restano DAST, secret scan, penetration test indipendente e remediation |
| G26 | Verifica legale indipendente | NON ESEGUITA | parere scritto su contratti, informative, ruoli, AI Act e MDR |
| G27 | Deploy produzione | PARZIALE — DOMINIO LIVE, ULTIMO RILASCIO DA VERIFICARE | Homepage Sanità360 e pagina /paziente raggiungibili; CI e migrazioni verificate sul repository. L'ultima versione account/agenda deve ancora risultare Ready su Cloudflare e superare smoke test autenticati |
| G28 | Go-live con dati reali | BLOCCATO | tutti i gate pertinenti chiusi e autorizzazione del titolare cliente |

## Evidenze repository disponibili
- Account e agenda sono ora collegati al database per dati generici. Documenti AI, controllo automatico pratiche, traduzione automatica, upload e scansione restano demo/non attivi; non inserire dati sanitari reali.
- Il flusso QR ora fissa la lingua e la versione del messaggio approvato dal medico, registra la presa visione dichiarata e la conferma di destinatario, e traccia creazione, claim e revoca. La dichiarazione non autentica l'identità; informativa specifica dell'ente, OTP/SSO, consensi specifici configurabili e test end-to-end restano bloccanti. Vedi `PATIENT-QR-PRIVACY-AND-ASL-CONTROLS.md`.
- Il middleware ora consente la pagina `/paziente` e solo gli endpoint Sanità360 revisionati; gli handler continuano a verificare token, JWT, appartenenza allo studio e permessi. Il test live senza cookie sull'endpoint di lettura restituisce `401`, non un redirect alla homepage.
- Le migrazioni 0000–0014 per QR, account e agenda sono applicate a entrambi i database. Le prove SQL di bootstrap studio, creazione, modifica, conflitto, annullamento, visibilità per ruolo e isolamento tenant sono state eseguite con ROLLBACK; le tabelle organizations, memberships, appointments, documents e qr_shares risultano vuote in entrambi gli ambienti.
- Tutte e sette le tabelle dello schema medora hanno RLS attivo e FORCE ROW LEVEL SECURITY in entrambi i progetti. Il controllo Supabase non ha rilevato problemi di sicurezza di livello critical; resta un warning per un'estensione nello schema public, lasciata invariata per non interferire con gli altri servizi condivisi.
- L'area personale usa Supabase Auth email/password; email e signup sono abilitati e la conferma email è obbligatoria. Google OAuth è disabilitato. La redirect allowlist del dominio e la consegna email devono ancora essere verificate.
- Il QR non è end-to-end: la pagina paziente è raggiungibile, ma la creazione del codice richiede upload sicuro, scansione malware e una versione approvata; questi passaggi non sono ancora disponibili nell'interfaccia.
- La configurazione corrente usa Cloudflare Worker `fudget` e un binding AI remoto; non è stata approvata per dati sanitari.
- Il file `.env.production` contiene configurazione pubblica Supabase di un altro progetto (URL e publishable key); non va considerata configurazione Medora né prova di un ambiente clinico sicuro.
- Sono stati aggiunti test unitari per autorizzazioni, token, QR e validazione file, oltre a una GitHub Action PostgreSQL effimera che applica le migrazioni draft e verifica RLS, ultimo proprietario, QR monouso e revoca. Verificare sempre l'esito sullo SHA corrente.
- CodeQL è attivo. L'audit npm e la generazione SBOM sono stati aggiunti alla CI e devono superare la prima esecuzione.
- Il deploy viene gestito da Cloudflare Workers Builds collegato al repository. Il workflow GitHub duplicato è stato rimosso per evitare un secondo percorso di pubblicazione. La pubblicazione è verificata solo quando il build Cloudflare del commit corrente risulta `Ready` e lo smoke test del dominio ha esito positivo; non dedurre il deploy dal solo push su GitHub.
- Il workflow PostgreSQL ora usa l'immagine ufficiale PostgreSQL su Amazon ECR Public. Sul commit f66b4607 sono verdi: CI completa (typecheck, test, Next build e OpenNext build), CodeQL e suite PostgreSQL con migrazioni 0000–0014, QR atomico, bootstrap studio, isolamento tenant, agenda, modifica appuntamenti e permessi per ruolo.

## Criterio di chiusura
Nessun gate può essere marcato chiuso sulla base di questa tabella. Aggiornare stato, data, responsabile, collegamento alla prova e revisore. Non aprire il servizio a dati sanitari reali finché G01–G28 applicabili non sono chiusi.
