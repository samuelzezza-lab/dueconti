# WorkPilot AI — percorso di ammissibilità per ospedali e ASL

**Aggiornato:** 18 dicembre 2026  
**Stato attuale: NON AUTORIZZATO / NON QUALIFICATO.** Questo documento è un piano di lavoro verificabile, non una certificazione, un parere legale, un'approvazione ACN o un'autorizzazione di un ente sanitario.

## Principio non negoziabile

WorkPilot AI può essere presentato come prodotto in fase di valutazione, ma non può essere descritto come già autorizzato per ospedali/ASL né usato con dati sanitari reali finché non sono completati i gate tecnici, contrattuali, regolatori e quelli richiesti dal singolo ente. Un profilo "ospedale" nell'interfaccia non attribuisce alcuna autorizzazione.

## A. Tre percorsi distinti

### 1. Strutture sanitarie private
Non esiste un unico certificato generale che autorizzi qualsiasi SaaS a trattare dati sanitari per tutte le cliniche. Ogni struttura deve verificare finalità, base giuridica, ruoli GDPR, DPA art. 28, DPIA quando necessaria, misure di sicurezza, fornitori, trasferimenti e supervisione professionale. Possono inoltre essere richiesti standard, audit, assicurazioni e integrazioni specifiche.

### 2. Ospedali pubblici, ASL e aziende sanitarie pubbliche
Si aggiungono classificazione dei dati e servizi da parte dell'amministrazione, disciplina cloud ACN, eventuale qualificazione del servizio SaaS, procurement pubblico, capitolati, SLA/SLI, requisiti regionali, continuità operativa, audit, sicurezza e autorizzazioni per le integrazioni. Non basta usare un provider con data center in UE o un'infrastruttura qualificata: occorre verificare il servizio cloud esatto e il suo perimetro nel catalogo ACN.

### 3. Funzioni software con finalità clinica
La destinazione d'uso va valutata funzione per funzione rispetto a MDR/IVDR e AI Act. Il primo perimetro deve restare amministrativo/documentale e con controllo umano. Non pubblicizzare diagnosi, triage, prognosi o raccomandazioni terapeutiche finché non è stata completata una valutazione regolatoria formale e, se necessario, il percorso da dispositivo medico.

## B. Gate bloccanti — non attivare con una semplice variabile

| ID | Gate | Evidenza necessaria | Stato |
|---|---|---|---|
| G01 | Identità societaria e responsabilità | Soggetto giuridico, P.IVA, sede, contatti privacy/sicurezza, assicurazione adeguata | BLOCCATO — dati societari da definire/verificare |
| G02 | Mappa completa dei trattamenti | Data flow, finalità, categorie dati/interessati, basi giuridiche, retention, ruoli | IN LAVORAZIONE |
| G03 | Contratti GDPR | DPA art. 28 completo, allegato TOM, istruzioni, sub-responsabili, audit, cancellazione/exit | BLOCCATO — revisione legale e dati fornitori |
| G04 | Fornitori AI | DPA, opt-out training, ZDR se richiesto, subprocessor list, località, supporto, telemetria, backup, trasferimenti provati per iscritto | BLOCCATO — evidenza tenant/provider mancante |
| G05 | Cloud database e storage | DPA, località di tutti i flussi, sub-responsabili, cifratura, accesso supporto, retention e backup | DA VERIFICARE |
| G06 | Runtime e CDN | DPA Cloudflare, regione/edge, log, telemetria, retention, sub-responsabili e configurazione effettiva | DA VERIFICARE |
| G07 | Architettura multi-tenant | Isolamento verificato per ogni query, file, cache, job, export, log e supporto | DA TESTARE INDIPENDENTEMENTE |
| G08 | Identità e accesso enterprise | SSO/OIDC/SAML ove richiesto, MFA, SCIM/provisioning, ruoli reparto, PAM/JIT, revoca | PARZIALE — controllo `aal2` server-side e vincolo DB implementati; SSO, enrollment MFA tenant, SCIM e collaudo con IdP restano aperti |
| G09 | Audit trail | Log immutabili/integrità, accesso ristretto, retention, esportazione SIEM, no contenuto sanitario | DA TESTARE |
| G10 | Sicurezza applicativa | Threat model, SAST/SCA/DAST, secret scan, SBOM, patch process, vulnerability disclosure | DA COMPLETARE |
| G11 | Test indipendenti | Penetration test indipendente, remediation verificata, test cross-tenant e cross-role | BLOCCATO — nessun report disponibile |
| G12 | Continuità | Backup separati/cifrati, restore test, RTO/RPO, BCP/DR e incident exercise | DA TESTARE |
| G13 | DPIA e governance cliente | Screening, DPIA del titolare quando richiesta, approvazione DPO/uffici competenti | BLOCCATO — non approvata |
| G14 | Classificazione cloud PA | Classificazione ufficiale dell'ente e livello ACN applicabile al servizio e ai dati | BLOCCATO — dipende dall'ente |
| G15 | Qualificazione SaaS ACN | Determinare se WorkPilot SaaS deve essere qualificato; presentare domanda e ottenere esito ACN se richiesto | BLOCCATO — non qualificato |
| G16 | Procurement PA | Requisiti gara/capitolato, SLA/SLI, penali, supporto, exit plan, assicurazioni | DIPENDE DALLA PROCEDURA |
| G17 | Interoperabilità sanitaria | Accordi, autorizzazioni, API, standard e test con sistemi specifici | NON ABILITATA |
| G18 | MDR/IVDR e AI Act | Intended purpose, classificazione per funzione, valutazione firmata e conformità applicabile | DA COMPLETARE |
| G19 | QR/consegna paziente | Verifica destinatario indipendente, autorizzazione titolare, privacy review, penetration test end-to-end | BLOCCATO — hard-disabled |
| G20 | Go-live per singolo ente | Collaudo, accettazione formale, DPA, DPIA ove richiesta, sicurezza, procurement e autorizzazione scritta | NON OTTENUTO |

## C. Cloud pubblico: percorso ACN

1. Il cliente pubblico classifica dati e servizi secondo la disciplina ACN applicabile. WorkPilot fornisce una scheda tecnica veritiera per supportare la classificazione; non la decide al posto dell'ente.
2. Identificare ogni servizio cloud effettivamente usato: runtime, database, storage, backup, CDN, logging, AI, supporto e disaster recovery.
3. Verificare nel Catalogo ACN la scheda del servizio specifico, il fornitore, il livello, il perimetro, le regioni, le dipendenze e gli SLI. Non assumere che la qualifica del solo IaaS renda automaticamente qualificato il SaaS.
4. Verificare il Regolamento unico ACN per infrastrutture e servizi cloud PA adottato con Decreto Direttoriale n. 21007/24 del 27 giugno 2024 e le determinazioni/requisiti vigenti al momento della domanda e della procedura.
5. Ottenere consulenza qualificata per stabilire se WorkPilot, come servizio SaaS fornito alla PA, necessita di propria qualificazione ACN e a quale livello in base alla classificazione.
6. Se richiesta, completare la domanda, produrre le evidenze e ottenere l'inserimento/qualificazione prima di dichiarare il servizio acquistabile dalla PA.
7. Il contratto con la PA deve includere gli SLI obbligatori applicabili, i livelli di servizio, sicurezza, continuità, audit, portabilità e uscita.
8. Ogni ente verifica la qualifica del servizio cloud al momento dell'acquisto e per la durata del contratto, oltre alle proprie regole e al capitolato.

Fonti ufficiali:
- ACN / Cloud Italia, percorso di qualificazione: https://cloud.italia.it/qualificazione-servizi-cloud/
- Catalogo dei servizi cloud qualificati: https://catalogocloud.acn.gov.it/
- Catalogo e modalità d'uso: https://cloud.italia.it/qualificazione-servizi-cloud/catalogo-servizi-cloud/
- Regolamento ACN e risorse: https://cloud.italia.it/it/qualificazioni/
- GDPR art. 28: https://eur-lex.europa.eu/eli/reg/2016/679/oj

## Stato aggiornato dell'identità e della separazione per reparto\n\nIl codice verifica il livello `aal2` della sessione Supabase già autenticata e richiede MFA quando l'organizzazione imposta `mfa_required=true` oppure usa `access_scope='department'`. La migrazione 0065 impedisce di attivare la separazione per reparto lasciando MFA disabilitata. Le API protette controllano il livello prima di leggere o modificare dati. Questo non prova che gli operatori abbiano già registrato un secondo fattore: enrollment, policy Supabase, IdP aziendale, SSO e collaudo per l'ente sono ancora prerequisiti.\n\n## D. Cosa possiamo completare senza credenziali o approvazioni esterne

- Mantenere i gate di produzione chiusi per default.
- Costruire checklist e vendor pack con campi non inventati.
- Scrivere architettura, data-flow map, threat model e matrice accessi.
- Aggiungere test automatici negativi per isolamento organizzazioni/ruoli.
- Preparare schema di SSO/SCIM e ruoli enterprise senza attivare provider.
- Preparare template SLA/SLI, BCP/DR, incident response, vulnerability management, SBOM e exit plan.
- Separare codice e configurazioni per ambienti privati e PA, senza trasferire dati.
- Preparare documentazione per consulente privacy, legale, sicurezza e valutatore ACN.
- Eseguire test solo con dati sintetici o non personali autorizzati.

## E. Cosa richiede necessariamente soggetti esterni o dati reali di account

- Costituzione/identificazione della società e contratti firmabili.
- Conferme contrattuali e impostazioni verificabili dei provider.
- Penetration test indipendente e audit specialistici.
- DPIA e decisioni del titolare/DPO del cliente.
- Domanda e valutazione ACN se richiesta.
- Procurement, collaudo e autorizzazione del singolo ospedale/ASL.
- Autorizzazioni e collaudi per integrazioni regionali/ospedaliere.
- Parere legale/regolatorio su MDR/IVDR e AI Act.

## F. Regola di comunicazione commerciale

Fino alla chiusura dei gate:
- consentito: "WorkPilot AI è in preparazione per valutazioni enterprise e sanità pubblica";
- non consentito: "certificato ACN", "approvato da ASL", "conforme a tutti gli ospedali", "pronto per cartelle cliniche", "autorizzato al trattamento di dati sanitari";
- non usare loghi, nomi o referenze di ospedali senza autorizzazione;
- non trattare dati reali di pazienti in test, demo o piloti senza tutti i presupposti e le autorizzazioni pertinenti.

**Obiettivo di completamento:** chiudere ogni gate tecnico interno con evidenze verificabili; avviare i percorsi esterni solo con soggetto giuridico, documentazione reale e supporto professionale. Il rilascio resta NO-GO finché i gate che si applicano al caso d'uso non sono formalmente chiusi.
