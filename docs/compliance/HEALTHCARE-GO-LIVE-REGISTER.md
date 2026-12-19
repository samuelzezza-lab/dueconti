# Sanità360 — registro di rilascio legale e protezione dati sanitari

**Aggiornamento tecnico successivo — 19 dicembre 2026**

Questa sezione prevale sulle evidenze infrastrutturali datate 18 dicembre più sotto, che descrivono i vecchi progetti Supabase e non il progetto dedicato Sanità360 attuale.

- Progetto Supabase dedicato Sanità360: stato `ACTIVE_HEALTHY`, regione `eu-central-1`.
- Verifica SQL read-only: 20 tabelle applicative nello schema `medora`; 20/20 con RLS abilitata e FORCE RLS.
- Zero organizzazioni, membership, documenti e versioni paziente nel progetto al momento del controllo.
- Bucket `sanita360-document-quarantine` e `sanita360-private-documents`: entrambi privati, limite 15 MiB, MIME allowlist. Zero oggetti presenti al momento del controllo.
- `pg_net` non è installato nel progetto dedicato; lo schema `net` è assente. I riferimenti storici a pg_net nei progetti legacy non sono istruzioni per questo progetto.
- Supabase Security/Performance/Health advisor: controlli completati; nessun finding security/health nell'output corrente. Sono presenti 15 indici inutilizzati classificati informativi, coerenti con un database nuovo senza workload; non rimossi senza misurazioni di carico.
- QR paziente ritirato; PDF manuale è il flusso previsto. Sono stati aggiunti test unitari al renderer per escaping HTML, layout RTL, fallback lingua/versione e assenza di risorse remote.
- Ultimo commit verificato: `ec288a209fd567b66a501353303bcf7773461ef0`. Sanità360 CI `50500814679`, PostgreSQL Migration Tests `50500814706` e CodeQL `50500814720` sono terminati SUCCESS; l'artefatto Vitest riporta 743/743 test e 230/230 suite, zero falliti e zero pending. Cloudflare Deploy `50500814767` è SKIPPED intenzionalmente. Il workflow richiede ora anche `SANITA360_PRODUCTION_RELEASE_APPROVED=true`. La verifica completa delle sette aree è in `docs/compliance/SEVEN-AREA-READINESS-2026-12-19.md`.

**Decisione invariata:** NO-GO per dati sanitari reali. Queste verifiche non attestano contratti, DPIA, autorizzazioni, test indipendente, runtime OCR/AI o restore reale.

---

**Data di verifica normativa:** 18 dicembre 2026  
**Stato:** documento operativo per chiudere i prerequisiti; non è un parere legale, una DPIA approvata, una certificazione o un'autorizzazione sanitaria.

## Decisione non derogabile

Non inserire dati reali di pazienti, referti, prescrizioni, immagini cliniche o informazioni identificabili in Sanità360 finché i gate qui sotto non sono approvati e documentati dal titolare del trattamento e dai professionisti competenti.

È stato introdotto nel gateway AI il controllo server-side `MEDORA_AI_PROCESSING_APPROVED=true`. Se il valore manca o è diverso da `true`, nessuna richiesta raggiunge il provider AI. La variabile non deve essere impostata per comodità o per far funzionare una demo: può essere attivata soltanto dopo le verifiche contrattuali, privacy e di sicurezza. Il flusso QR paziente è stato ritirato dalla specifica MVP: non deve essere riattivato. Il percorso previsto è una versione PDF approvata dal professionista e consegnata manualmente secondo la procedura dello studio. Il PDF non è un canale automaticamente sicuro né una prova di autorizzazione al trattamento.

## 1. Normativa di riferimento da applicare

Questa è la matrice normativa pertinente ai servizi attualmente descritti, non un elenco astratto di tutte le leggi italiane ed europee. Il perimetro va aggiornato quando cambiano funzioni, destinatari, dati o fornitori.

| Fonte | Parti rilevanti | Conseguenza per Sanità360 |
|---|---|---|
| Regolamento (UE) 2016/679 — GDPR | Artt. 5, 6, 9, 12–14, 22, 24–25, 28–30, 32–36, 44–49 | Base ex art. 6 e condizione ex art. 9 separate; informativa; ruoli e DPA; registro; sicurezza; gestione violazioni; DPIA quando richiesta/indicata; trasferimenti internazionali. |
| D.lgs. 196/2003, come modificato dal D.lgs. 101/2018 | Artt. 2-ter, 2-sexies, 2-septies e disposizioni applicabili | Coordinamento nazionale per trattamenti di soggetti pubblici, rilevanti interessi pubblici e garanzie per dati sanitari. |
| Provvedimento Garante n. 55 del 7 marzo 2019 | Chiarimenti sul trattamento dei dati relativi alla salute | Non presumere che studi e professionisti sanitari siano esenti dal registro ex art. 30 GDPR. |
| Garante, Decalogo AI sanitaria (2023) e comunicato del 30 luglio 2025 | Presupposto di liceità, DPIA, trasparenza, sicurezza e supervisione umana qualificata | Niente caricamento indiscriminato di referti su AI generativa; valutazione preventiva, controllo professionale e test prima dell'uso. |
| Regolamento (UE) 2024/1689 — AI Act | Artt. 4, 6, 14, 50 e allegati pertinenti | Alfabetizzazione AI; classificazione per destinazione d'uso; trasparenza; supervisione e obblighi specifici se alto rischio. Le date sono differenziate: 2 dicembre 2027 per talune categorie dell'Allegato III e 2 agosto 2028 per taluni sistemi collegati a prodotti dell'Allegato I secondo il testo consolidato consultato. |
| Regolamento (UE) 2017/745 — MDR e guida MDCG 2019-11 rev.1 | Destinazione d'uso e regola 11 | Se il software fornisce informazioni per decisioni diagnostiche o terapeutiche può essere dispositivo medico e ricadere in classi IIa/IIb/III. Non usare claim clinici senza classificazione e percorso MDR. |
| Legge 23 settembre 2025, n. 132 | In particolare artt. 13 e 14, ove applicabili | Nelle professioni intellettuali l'AI è strumentale e di supporto e il destinatario va informato in modo chiaro; nella PA l'AI supporta, non sostituisce, la decisione umana e va tracciata. |
| D.lgs. 138/2024 (NIS2) | Perimetro soggettivo e obblighi applicabili | Verificare se il fornitore o il cliente rientrano nel perimetro; predisporre gestione rischio, incidenti, continuità e supply-chain. Non tutti gli studi sono automaticamente soggetti. |
| D.l. 179/2012, art. 12 e D.M. Salute 7 settembre 2023 (FSE 2.0) | Solo se si integra o si dichiara interoperabilità FSE | Nessuna dichiarazione di interoperabilità o invio FSE senza autorizzazioni, specifiche e test applicabili. |
| Regolamento (UE) 2025/327 — EHDS | Applicazione generale dal 26 marzo 2027; obblighi scaglionati 2029/2031 e ulteriori date | Valutare se una funzione diventa un sistema di cartella clinica elettronica o si dichiara interoperabile; non qualificare automaticamente ogni SaaS come EHR. |
| Requisiti ACN e disciplina cloud PA applicabile | In caso di clienti PA/ASL e secondo classificazione del servizio/dati | Verificare qualificazione richiesta, catalogo, classificazione, procurement, SLA, audit, continuità e requisiti specifici dell'ente prima di vendere o dichiarare idoneità. |

## 2. Principi da rispettare nel prodotto

1. **Il consenso non è una scorciatoia.** Il cliente titolare deve determinare, per ogni finalità, la base dell'art. 6 e la condizione dell'art. 9. Per assistenza sanitaria può essere pertinente l'art. 9(2)(h) se ricorrono le condizioni di legge; non va applicato automaticamente a qualsiasi funzione o cliente. Informativa, presa visione, consenso e autorizzazione alla comunicazione sono concetti distinti.
2. **Ruoli reali, non solo etichette contrattuali.** Lo studio/struttura è normalmente titolare per finalità cliniche; Sanità360 può essere responsabile ex art. 28 se opera soltanto su istruzioni. Sanità360 può essere titolare autonomo per account, fatturazione e sicurezza. I ruoli dei provider dipendono da contratti e flussi effettivi.
3. **Minimizzazione e separazione.** Nessun dato clinico in URL, query string, log, analytics, titoli, nomi file o notifiche. Non riutilizzare dati paziente per addestramento o finalità proprie.
4. **Accesso minimo.** Separazione organizzazioni, ruoli e singoli documenti; MFA per ruoli privilegiati; revoca sessioni; accesso assistenza eccezionale autorizzato, limitato nel tempo e tracciato.
5. **Supervisione umana effettiva.** Traduzioni, sintesi e documenti AI sono bozze; il professionista controlla e approva prima della consegna. Nessuna diagnosi, triage, prescrizione o decisione terapeutica autonoma nel perimetro iniziale.
6. **Conservazione determinata dal titolare.** Tempi diversi per cartelle, documenti clinici, OCR, output AI, QR, audit, log e backup. Non imporre una cancellazione uniforme dei documenti clinici né conservare indefinitamente per comodità.
7. **Trasferimenti e sub-responsabili.** L'endpoint europeo non dimostra che account, supporto, telemetria, backup, log e tutti i sub-responsabili restino nel SEE. Verificare ogni flusso e le garanzie del Capo V GDPR.

## 3. Stato tecnico osservato e blocchi

| Controllo | Evidenza disponibile | Stato di rilascio |
|---|---|---|
| RLS tabelle sanitarie | Le tabelle dello schema `medora` risultano con RLS attiva nel controllo database | Presente; restano necessari test negativi cross-tenant e revisione indipendente |
| Documenti | Bucket privato, quarantena e scansione malware previsti/implementati | Non equivale a prova di cifratura applicativa o test penetration |
| Audit | Eventi di sicurezza senza prompt e output AI nei log di consumo | Verificare accesso, integrità, retention ed esportazione |
| Consegna paziente | QR ritirato; vecchi endpoint legacy chiusi (HTTP 410/404); PDF approvato e consegnato manualmente è il flusso previsto | Verificare test browser/stampa, procedura dello studio, informativa e retention; nessun invio automatico |
| AI | Gateway server-side, provider allowlist, rate limit, budget, revisione umana | Ora bloccato per default dal flag di rilascio; non impostare il flag prima delle approvazioni |
| Mistral EU | Gateway server-side con doppio controllo separato per opt-out training e ZDR | DPA, opt-out training effettivo, ZDR approvato e attivo, sub-responsabili e trasferimenti devono essere provati per iscritto nel tenant; le due attestazioni runtime non costituiscono prova del provider |
| Supabase | Database/Auth/Storage e backup core nella regione selezionata; RLS attiva | La FAQ ufficiale chiarisce che account/billing, supporto globale, telemetria/log e CDN possono comportare trattamenti fuori regione; mappare i flussi, DPA, sub-responsabili, retention e trasferimenti. Regione UE non significa che ogni metadato resta nell'UE |
| Cloudflare | Worker previsto per runtime | DPA, piano, log, retention, località e sub-responsabili effettivi da verificare |
| Backup e continuità | Documentazione e procedure previste | Restore testato, RPO/RTO, segregazione e cancellazione da backup ancora da provare |
| MFA e identità | Sessioni, ruoli, membership e revoca presenti | MFA obbligatoria per owner/admin e revisione di sessioni e recupero account da dimostrare |
| Sicurezza indipendente | Nessun rapporto di penetration test indipendente disponibile in questa sessione | Bloccante per dati sanitari reali e procurement sanitario |
| DPA e informative definitive | Modelli e checklist, ma dati societari e sub-responsabili effettivi non ancora verificati | Bloccante: non inventare ragione sociale, P.IVA, DPO, contatti, retention o ruoli |
| DPIA | Matrice e supporto documentale | Non risulta una DPIA approvata dal titolare; completare screening e DPIA prima dell'uso se richiesta/indicata |
| Consegna PDF | Test end-to-end di stampa e procedura dello studio non completati | Bloccante per uso reale del PDF; QR ritirato e fuori perimetro MVP |

## 4. Evidenze infrastrutturali verificate il 18 dicembre 2026

- Progetto Supabase principale `eivmktaoxyynjhhwmeri`: stato `ACTIVE_HEALTHY`, regione `eu-west-1` (Irlanda), PostgreSQL 17.
- Progetto Supabase staging `cetoufgylarhsvjbmbxb`: stato `ACTIVE_HEALTHY`, regione `eu-west-1` (Irlanda), PostgreSQL 17.
- Nel principale il controllo Supabase segnala `pg_net` installato nello schema `public`. L'estensione risulta installata alla versione 0.20.0.
- Il job `pg_cron` attivo osservato è `medora.cleanup_expired_ephemeral_data()`, pianificato giornalmente. Non è stato osservato un job cron che chiami `net.http_*`; questo non dimostra da solo che nessun altro processo o codice utilizzi `pg_net`.
- Non ho spostato o disinstallato `pg_net`: prima servono verifica completa delle dipendenze, backup e piano di modifica, perché la funzione HTTP asincrona potrebbe essere utilizzata da integrazioni o processi esterni.
- La documentazione Supabase aggiornata indica che database, Auth, Storage e backup core restano nella regione selezionata, ma account/billing, supporto globale, telemetria/log e CDN possono comportare trattamenti fuori regione. La mappa dei flussi e i trasferimenti devono quindi essere valutati nel DPA e nella DPIA.

Queste verifiche descrivono lo stato dei progetti al momento del controllo, non sono audit indipendenti né attestazioni di conformità.

## 5. Verifica del ciclo di cancellazione — 18 dicembre 2026


| Cancellazione documenti | Route server-side con rimozione Storage, tombstone privato persistente e finalizzazione DB successiva; migrazione applicata a principale e staging | Implementata nel percorso ordinario; test CI e restore isolato ancora da eseguire |
| Oggetti Storage presenti | Inventario dei due bucket privati senza oggetti al controllo del 18 dicembre 2026 | Nessun dato live eliminato; ripetere inventario prima del go-live |
| Cleanup automatico | Job DB giornaliero per dati temporanei; workflow GitHub giornaliero per file Storage orfani con soglia 24h, dry-run e limite 500 | Workflow predisposto ma non operativo finché non sono configurati i segreti GitHub dedicati |
| Ripristino backup | Bucket privato `sanita360-deletion-ledger` escluso dai backup Storage; procedura di replay dopo restore DB+Storage | Codice e migrazione presenti; manca prova reale su ambiente isolato; le copie backup scadono secondo retention |

Dettaglio tecnico e lacune: `docs/compliance/HEALTHCARE-DATA-LIFECYCLE-AUDIT.md`. La cancellazione ordinaria è presente nel codice, ma non equivale ancora a cancellazione end-to-end dimostrata.

## 6. Gate obbligatori prima dei dati reali

- [ ] Identificare il soggetto giuridico che vende il servizio e completare i suoi dati reali.
- [ ] Per ogni cliente: mappa finalità, categorie di dati, interessati, base art. 6, condizione art. 9, ruoli, autorizzati e istruzioni.
- [ ] Completare informativa cliente e informativa Sanità360 per le proprie finalità.
- [ ] Firmare DPA art. 28, allegato sub-responsabili, istruzioni, audit, assistenza, incidenti, restituzione/cancellazione e trasferimenti.
- [ ] Ottenere prova documentale Mistral di opt-out training e ZDR per l'account e gli endpoint usati; verificare retention e sub-responsabili.
- [ ] Ottenere e archiviare DPA, regione, retention, trasferimenti e sub-responsabili di Supabase, Cloudflare, calendario, email e ogni altro fornitore.
- [ ] Eseguire screening DPIA e, se necessario/indicato, DPIA completa con titolare e DPO/consulente; valutare consultazione preventiva ex art. 36 se permane rischio elevato.
- [ ] Definire tempi di conservazione per ciascuna categoria e dimostrare cancellazione da DB, storage, provider, log, cache e backup secondo i tempi stabiliti.
- [ ] Completare test cross-tenant, ruoli, sessioni, MFA, upload, malware, PDF, rate limit, backup e ripristino; ottenere penetration test indipendente.
- [ ] Approvare destinazione d'uso per ogni funzione e valutazione MDR/AI Act; validare traduzioni e sintesi con professionisti.
- [ ] Definire playbook incidenti: notifica responsabile→titolare senza ingiustificato ritardo; supporto alla valutazione della notifica GDPR entro 72 ore ove dovuta; comunicazione agli interessati se richiesta.
- [ ] Per PA/ASL: classificazione servizio/dati, requisiti ACN, procurement, SLA, audit, continuità, interoperabilità e approvazione dell'ente.
- [ ] Solo dopo tutte le evidenze, approvare formalmente l'attivazione di `MEDORA_AI_PROCESSING_APPROVED=true`. Il QR è ritirato dall'MVP e non deve essere riattivato.

## 7. Modelli di lavoro già presenti nel repository

- `docs/compliance/HEALTHCARE-DPIA-WORKING-DRAFT.md`: bozza DPIA sanitaria da completare e approvare dal titolare, con DPO/consulente.
- `docs/compliance/ARTICLE-28-DPA-IMPLEMENTATION-CHECKLIST.md`: checklist dei contenuti dell'accordo art. 28 GDPR e dell'allegato sub-responsabili.
- `docs/compliance/HEALTHCARE-INCIDENT-RESPONSE-PLAYBOOK.md`: procedura di risposta agli incidenti, comunicazione al titolare e valutazione delle notifiche.
- `docs/compliance/HEALTHCARE-DATA-SUBJECT-REQUESTS.md`: procedura per accesso, rettifica, cancellazione, limitazione, portabilità e opposizione.
- `docs/compliance/HEALTHCARE-LEGAL-REQUIREMENTS-MATRIX.md`: matrice normativa e gate tecnici/organizzativi.

Questi sono modelli incompleti: non sono moduli già firmati, non certificano la conformità e non sostituiscono le valutazioni specifiche del cliente.

## 8. Documenti che vanno preparati e firmati

- Registro dei trattamenti del fornitore e modello di registro per il cliente.
- DPA art. 28 con istruzioni e allegato tecnico.
- Elenco sub-responsabili con funzione, sede, dati, trasferimenti, retention e data ultima verifica.
- Informativa privacy Sanità360 e modello informativa del titolare cliente.
- Procedura per richieste di accesso, rettifica, cancellazione, limitazione, opposizione e portabilità, secondo applicabilità.
- DPIA e screening preliminare; analisi dei rischi e piano di trattamento.
- Politica retention/cancellazione, backup e ripristino.
- Piano data breach, incident response e continuità operativa.
- Policy accessi, MFA, formazione, segreto professionale e accesso assistenza.
- Scheda AI per ogni funzione: scopo, limiti, dati, provider, modello, supervisione, test, rischi, versione e contatto.
- Condizioni B2B, SLA e allegato sicurezza; documenti PA/ASL separati se applicabili.

I documenti definitivi non possono essere completati con dati fittizi: ragione sociale, sede, P.IVA, contatti privacy/DPO, sub-responsabili contrattuali, retention approvata e ruoli devono essere confermati dai soggetti reali e rivisti da un legale.

## 9. Fonti ufficiali consultate

- GDPR: https://eur-lex.europa.eu/eli/reg/2016/679/oj/?locale=it
- Codice Privacy: https://www.normattiva.it/
- Garante, Provvedimento n. 55/2019: https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9091942
- Garante, Decalogo AI sanitaria 2023: https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9938038
- Garante, comunicato su referti medici e AI, 30 luglio 2025: https://garanteprivacy.it/web/guest/home/docweb/-/docweb-display/docweb/10154670
- AI Act: https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- MDR: https://eur-lex.europa.eu/eli/reg/2017/745/oj
- Guida MDCG 2019-11 rev.1: https://health.ec.europa.eu/system/files/2025-06/mdcg_2019_11_en.pdf
- Legge 23 settembre 2025, n. 132: https://www.normattiva.it/eli/id/2025/09/25/25G00143/CONSOLIDATED/20260924
- NIS2 Italia, D.lgs. 138/2024: https://www.normattiva.it/eli/stato/DECRETO_LEGISLATIVO/2024/09/04/138/ORIGINAL
- EHDS, Regolamento (UE) 2025/327: https://eur-lex.europa.eu/eli/reg/2025/327/oj
- FSE 2.0, D.M. 7 settembre 2023: https://www.salute.gov.it/

**Regola di aggiornamento:** riesaminare le fonti e la presente matrice prima di ogni nuovo settore sanitario, integrazione FSE/EDS, modifica del provider AI, uso per PA/ASL o variazione sostanziale delle finalità.


## 5. Prova preliminare del target di ripristino — 18 dicembre 2026

- Sul progetto staging `cetoufgylarhsvjbmbxb` è stato eseguito il controllo SQL di `restore-target-empty.sql`: esito positivo, nessuna tabella applicativa con righe e nessun utente Auth presente secondo il controllo.
- I bucket Storage osservati sullo staging (`household-receipts`, `sanita360-deletion-ledger`, `sanita360-document-quarantine`, `sanita360-private-documents`) risultano tutti privati e con zero oggetti al momento della verifica.
- Anche sul progetto principale e sullo staging risultano zero documenti, zero versioni paziente, zero oggetti nei bucket privati/quarantena e zero tombstone nel ledger. Nessun dato è stato creato, cancellato o ripristinato durante questa verifica.
- Questo è soltanto un controllo preliminare di vuotezza: **non è un restore end-to-end** e non certifica ancora la capacità di recuperare un backup.
- Il restore completo non è stato lanciato perché in questa sessione non sono disponibili un archivio cifrato di backup con relativo checksum, la chiave privata AGE, la connessione PostgreSQL del target e le credenziali server necessarie per Storage e ledger. Non chiedere né inserire questi segreti in chat.
- Prima del test completo, il titolare deve creare/indicare un target dedicato e approvarne l'uso come ambiente isolato. Il progetto staging non viene sovrascritto automaticamente. Il test deve registrare durata, conteggi prima/dopo, verifica checksum, verifica oggetti e riconciliazione ledger; deve concludersi con test di accesso e cancellazione senza usare dati reali di pazienti.
- La CI sul commit `643a4d8370bdb2cec473d930ad6a3cf396c6558c` è stata avviata; l'esito finale di Portale Italia CI e CodeQL è ancora in attesa al momento dell'aggiornamento.

## 10. Verifica aggiornata dei fornitori e dei blocchi AI — 18 dicembre 2026

Questa sezione integra le fonti ufficiali pubblicate/aggiornate dai fornitori. Non sostituisce la verifica dell'account Sanità360, l'accettazione dei contratti o la revisione del titolare.

### Mistral AI — condizioni da verificare prima di qualsiasi dato sanitario

- Il DPA Mistral in vigore dal 27 luglio 2026 prevede che Mistral possa trattare dati come titolare per finalità di training secondo la propria Privacy Policy, salvo opt-out del cliente. Il feedback inviato tramite pulsanti di valutazione può includere input e output associati: non inviare feedback contenente dati di pazienti.
- Il training opt-out API va disattivato separatamente nelle impostazioni Privacy dell'organizzazione, nella sezione relativa ai dati di miglioramento anonimi. Le impostazioni Vibe e API sono distinte.
- ZDR è un controllo separato: è disponibile solo per richieste API stateless e per account pay-as-you-go; deve essere richiesto e approvato da Mistral. L'attivazione si verifica nel pannello Admin > Privacy. Il solo fatto di usare un endpoint europeo non dimostra che ZDR sia attivo.
- L'endpoint `/v1/chat/completions` è tra quelli coperti da ZDR quando l'organizzazione è stata approvata. ZDR non copre API/prodotti stateful, file, agenti, conversazioni, librerie o batch.
- Le variabili runtime `MEDORA_MISTRAL_TRAINING_OPTOUT_CONFIRMED` e `MEDORA_MISTRAL_ZDR_CONFIRMED` devono rimanere assenti/non vere finché un amministratore non ha verificato i due controlli nell'account e archiviato evidenza datata. Le variabili non attivano i controlli del fornitore.
- Non è stato eseguito alcun test con dati sanitari reali e non è stata richiesta/ottenuta in questa sessione l'approvazione ZDR.

Fonti ufficiali: [DPA Mistral, efficace 27 luglio 2026](https://legal.mistral.ai/terms/data-processing-addendum/); [ZDR Mistral](https://docs.mistral.ai/admin/monitor-comply/zero-data-retention); [opt-out training API](https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training).

### Supabase — residenza e trasferimenti

- La regione specifica dei due progetti verificati è `eu-west-1` (Irlanda). La FAQ Supabase aggiornata il 6 ottobre 2026 indica che database, Auth, Storage e backup core restano nella regione selezionata.
- La stessa FAQ precisa che account/fatturazione, supporto globale, telemetria/log e CDN possono comportare trattamenti o accessi fuori dalla regione. Per trasferimenti verso Stati Uniti/Singapore Supabase descrive l'uso di SCC e misure supplementari.
- La regione Irlanda è una prova della collocazione dei servizi core, non una garanzia che ogni metadato, log, accesso di supporto o contenuto servito da CDN resti nell'UE.
- Prima del go-live occorre archiviare il DPA effettivamente applicabile all'account, la lista sub-responsabili e la valutazione dei trasferimenti; configurare la distribuzione Storage/CDN coerentemente con le istruzioni del titolare.

Fonti ufficiali: [Supabase Data Residency and Transfers FAQ, 6 ottobre 2026](https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq); [Supabase DPA](https://supabase.com/legal/customer-resources/data-processing-addendum).

### Cloudflare — contratto e configurazione

- Cloudflare pubblica un DPA versione 6.4, efficace dal 3 aprile 2026. La sua applicabilità dipende dall'accordo e dal servizio effettivamente sottoscritti.
- Va verificato nell'account quale piano e quali servizi sono attivi, quali log vengono generati, tempi di conservazione, località e sub-responsabili. La pubblicazione del DPA non prova da sola che l'account Sanità360 lo abbia accettato o che una specifica configurazione soddisfi i requisiti del cliente.

Fonte ufficiale: [Cloudflare Customer DPA, versione 6.4](https://www.cloudflare.com/cloudflare-customer-dpa/).

### Decisione aggiornata

**NO-GO invariato per dati sanitari reali e attivazione AI/documenti.** Il QR è ritirato dall'MVP; il percorso previsto è PDF revisionato e consegnato manualmente, ancora soggetto a test e approvazioni. Nessuna variabile di autorizzazione è stata attivata durante questa verifica.

Per chiudere la parte che richiede l'accesso del titolare agli account, servono prove non segrete e datate (screenshot o esportazioni dei pannelli privacy/contratti, senza token o chiavi): DPA e sub-responsabili Mistral/Supabase/Cloudflare; stato opt-out API Mistral; stato ZDR approvato; piano e impostazioni Cloudflare; retention e località dei log. Dopo la raccolta, legale/privacy del titolare deve approvare ruoli, finalità, basi giuridiche, informative, DPA cliente, DPIA e rischio residuo.

## 11. Procedura per la prova reale di ripristino

È stata aggiunta la guida operativa `docs/compliance/HEALTHCARE-RESTORE-ISOLATED-RUNBOOK.md`, che descrive in modo ripetibile la creazione del backup, la preparazione di un progetto separato e il ripristino controllato.

La CI ora include anche una prova sintetica dell'intera sequenza di ripristino: archivio di prova, verifica checksum, controllo del target vuoto, decifratura simulata, ripristino DB, Storage e replay del registro cancellazioni. Questa prova verifica l'orchestrazione degli script con servizi simulati; **non equivale a una prova crittografica AGE né a un ripristino reale su Supabase**.

La prova reale resta aperta fino a quando un amministratore non mette a disposizione, in ambiente sicuro, un backup cifrato autentico, la relativa identità AGE, le credenziali del progetto sorgente e quelle di un nuovo progetto di destinazione isolato. Non usare il progetto staging esistente come destinazione senza approvazione esplicita.

## 12. Esito delle verifiche automatiche complete — 18 dicembre 2026

Commit verificato: `d183acae3681de3621e2ff05dea99557cb227116`.

| Verifica | Esecuzione | Esito |
|---|---:|---|
| CI applicazione: dipendenze, controllo credenziali, SBOM, TypeScript, test, build produzione, smoke test API/pagine e build Cloudflare OpenNext | Portale Italia CI #3603 | Superata |
| Test migrazioni PostgreSQL, RLS, QR, sessioni, cancellazioni, limiti AI e procedure collegate | Sanità360 PostgreSQL Migration Tests #1467 | Superata |
| Analisi statica di sicurezza TypeScript/JavaScript | CodeQL #1504 | Superata |
| Build container scanner ClamAV | Portale Italia CI #3603 | Superata |
| Build container trascrizione vocale CPU | Portale Italia CI #3603 | Superata |
| Test sintetico backup/ripristino: checksum, target vuoto, flusso DB/Storage/ledger e blocchi di sicurezza | Step CI #16 | Superata |

Le tre esecuzioni GitHub Actions sono concluse con `success`. La prova di ripristino dello step CI usa servizi simulati e non sostituisce un restore autentico con AGE e Supabase. Non è stato sovrascritto alcun progetto, non sono stati cancellati dati live e non è stata attivata l'elaborazione AI.

### Decisione dopo i test

La qualità del codice e le verifiche automatiche elencate sopra risultano superate sul commit indicato. Rimangono aperti i blocchi di rilascio sanitario: restore reale su progetto isolato, evidenze contrattuali e impostazioni effettive dei provider, completamento e approvazione della DPIA, DPA e informative con identità giuridiche reali, verifica indipendente della sicurezza e chiusura del metodo di verifica del destinatario QR.

**Esito complessivo: test automatici verdi; NO-GO per dati sanitari reali e AI/documenti finché i blocchi sopra non sono chiusi. Il QR è ritirato; il PDF manuale resta da collaudare e approvare.**
## 13. Fascicolo legale ampliato — 18 dicembre 2026

Creato l'indice `docs/compliance/LEGAL-PACKAGE-INDEX.md` e predisposte bozze distinte per: informativa privacy del gestore, accordo DPA art. 28 con allegati, condizioni B2B, informativa pazienti per i titolari clienti, politica AI/trasparenza, retention/cancellazione e audit cookie/SDK.

Questi documenti sono modelli preparatori, non contratti firmabili o informative pubblicabili. Restano da inserire l'identità giuridica del gestore, i contatti reali, i fornitori effettivamente attivati, le basi giuridiche e istruzioni del singolo titolare, i tempi di conservazione approvati e le condizioni commerciali/SLA. Non sono stati inventati dati societari, DPO, prezzi o certificazioni.

La bozza DPA estesa è `DPA-ARTICLE-28-CUSTOMER-AGREEMENT-DRAFT.md`; il precedente `DPA-ARTICLE-28-WORKING-DRAFT.md` resta storico. La policy AI è `AI-TRANSPARENCY-AND-USE-POLICY.md`; la tabella retention è `RETENTION-AND-ERASURE-SCHEDULE.md`; l'audit cookie è `COOKIE-AND-TRACKING-AUDIT.md` e non è ancora stato eseguito nel browser.

**Decisione invariata: NO-GO per dati sanitari reali e AI sanitaria. Il QR è ritirato e non è un gate di riattivazione dell'MVP.** La preparazione documentale non equivale ad approvazione legale o conformità dimostrata.


## 14. Percorso societario e nuove bozze legali — 18 dicembre 2026

Il progetto non ha ancora un soggetto societario dedicato. È stata predisposta la roadmap `PRE-INCORPORATION-LEGAL-ROADMAP-ITALY.md`: l'orientamento è chiedere un confronto scritto a commercialista e notaio sulla SRL unipersonale ordinaria rispetto a SRLS e ditta individuale, senza costituire una società prima di avere stimato costi annuali e sostenibilità. La scelta non è una consulenza fiscale né una decisione formalmente eseguita.

Sono state aggiunte queste bozze:
- `PROVIDER-PRIVACY-NOTICE-DRAFT.md` — informativa del gestore per i trattamenti propri;
- `TERMS-OF-SERVICE-B2B-DRAFT.md` — condizioni B2B da coordinare con il DPA;
- `AI-INTENDED-PURPOSE-MDR-AI-ACT-ASSESSMENT.md` — analisi preliminare di destinazione d'uso e qualificazione regolatoria;
- aggiornato `LEGAL-PACKAGE-INDEX.md` per elencare le integrazioni.

I modelli preesistenti con nomi differenti sono mantenuti: prima di pubblicare o firmare occorre confrontare e armonizzare le versioni per evitare informative o contratti discordanti. Nessuna bozza è firmabile o pubblicabile allo stato attuale.

### Elementi che non possono essere completati senza il titolare del progetto o il cliente

- identità e forma giuridica del fornitore, sede, CF/P.IVA, PEC e rappresentante;
- scelta fiscale/previdenziale e atto di costituzione, da professionisti abilitati;
- titolarità e trasferimento alla società di codice, repository, dominio e marchio;
- contratti e impostazioni effettive dei provider, sub-responsabili, località, retention e trasferimenti;
- finalità, basi giuridiche art. 6 e condizioni art. 9 del singolo titolare sanitario;
- completamento e approvazione della DPIA nel contesto reale;
- parere scritto MDR/AI Act e decisione sulla destinazione d'uso;
- cookie/SDK audit nel browser, pentest indipendente e restore reale;
- firme del DPA e approvazioni del cliente.

**Stato:** preparazione documentale ampliata; NO-GO invariato per dati sanitari reali e AI. QR ritirato; PDF manuale da testare. Nessun gate runtime è stato attivato.


## 15. Verifica delle fonti normative — 18 dicembre 2026

Aggiunto `LEGAL-SOURCE-VERIFICATION-REGISTER.md` con riferimenti ufficiali EUR-Lex, Commissione europea e Garante. La verifica ha fissato alcune precisazioni essenziali:
- il consenso non è sempre la base per i trattamenti strettamente necessari alla cura; il titolare deve applicare correttamente art. 6 e art. 9 GDPR e la disciplina nazionale;
- la DPIA è responsabilità del titolare, con assistenza del fornitore e consultazione del DPO se designato;
- il DPO non è automaticamente obbligatorio per ogni piccolo studio;
- il preavviso di 30 giorni per sub-responsabili è una clausola contrattuale negoziabile, non un termine generale fissato dal GDPR;
- il calendario AI Act va letto nel testo consolidato aggiornato, con date differenziate;
- EHDS ha applicazione generale dal 26 marzo 2027 e attuazione progressiva;
- la classificazione MDR dipende dalla destinazione d'uso e dalle funzioni effettive.

Questa verifica è normativa e documentale, non una verifica di configurazioni, contratti provider o sicurezza tecnica. Il NO-GO per dati sanitari reali e AI sanitaria resta invariato; il QR è ritirato e il PDF manuale deve essere collaudato.


## 16. Aggiornamento verifiche GitHub Actions — 19 dicembre 2026

Commit di riferimento: `db7639c5e257817b1ff145972991892d541d11ab`.

| Workflow | Run | Esito | Dettaglio |
|---|---:|---|---|
| Sanità360 CI | 50499801597 | SUCCESS | Job `verify`, `sanita360-voice` e `sanita360-scanner` tutti completati con successo. Include typecheck, test, build applicazione/OpenNext, smoke test, controlli dipendenze/secret, build container voice e scanner. |
| Sanità360 PostgreSQL Migration Tests | 50499801634 | SUCCESS | Job `postgres-migrations` completato con successo. |
| CodeQL Security Analysis | 50499801608 | SUCCESS | Analisi TypeScript/JavaScript completata con successo. |
| Sanità360 Cloudflare Deploy | 50499801594 | SKIPPED | Nessun deploy eseguito; esclusione intenzionale finché configurazione e gate di rilascio non sono approvati. |

È stato inoltre riallineato il test del ciclo di cancellazione al flusso MVP senza QR: il test verifica l'audit `document_deletion_started` prima della finalizzazione e l'assenza delle dipendenze dal vecchio flusso QR.

### Evidenza scanner e file temporanei

Il Compose del servizio scanner configura filesystem root in sola lettura, `/tmp` su `tmpfs` con limite 1 GiB, porta pubblicata solo su loopback, volume persistente soltanto per le firme ClamAV, `no-new-privileges`, limiti CPU/memoria/processi. Questo riduce la persistenza dei file temporanei sul disco host nel deployment conforme al Compose; non dimostra che un host di produzione sia già configurato così, né sostituisce cifratura del disco, controllo dell'host, TLS privato e verifica dei backup.

### Esito complessivo aggiornato

I tre workflow automatici applicativi/database/sicurezza sono verdi. Il deploy resta non eseguito. Restano NO-GO: uso di dati sanitari reali, attivazione AI e upload documenti, finché non siano verificati provider e contratti effettivi, DPIA e informative approvate, identità/ruoli del titolare e responsabile, restore reale isolato, test indipendente, distribuzione reale dello scanner e collaudo browser/stampa PDF. Per ASL/ospedali servono inoltre classificazione e requisiti ACN/procurement dell'ente. Nessuna attestazione di conformità o autorizzazione è derivata dai soli test CI.


## 17. Audit RLS e hardening backup — 19 dicembre 2026

Sul progetto Supabase dedicato, audit live: 20/20 tabelle applicative RLS + FORCE RLS, tutte con policy; nessuna tabella applicativa senza policy. `storage.objects` mantiene RLS attivo e nessuna policy, quindi l'accesso diretto client resta chiuso. Le due bucket documentali sono private. 45 funzioni `medora`: nessuna SECURITY DEFINER senza search_path fisso e nessuna SECURITY DEFINER eseguibile da anon. Advisor Supabase Security e Health senza finding; 15 indici non usati sono avvisi informativi, non rimossi.

Backup e restore ora rifiutano file temporanei in chiaro su filesystem persistenti: `SANITA360_SECURE_TMPDIR` deve essere un mount `tmpfs,noswap`. Il test sintetico CI verifica il rifiuto di ext4 e il flusso di backup/ripristino simulato. Non è stato eseguito un backup reale né un restore su un secondo progetto.

Commit di codice verificato `b572a960de8fe8bcfd70994f5b0eab81fe43e083`: CI `50503752054`, PostgreSQL `50503752136`, CodeQL `50503752090` SUCCESS; Cloudflare Deploy `50503752063` SKIPPED. Vitest 743/743 e 230/230. La cartella di backup cifrato è forzata a permessi 700; archivio e checksum a 600. NO-GO per dati sanitari reali invariato.
