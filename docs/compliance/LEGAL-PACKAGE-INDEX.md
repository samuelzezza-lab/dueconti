# Sanità360 — indice del fascicolo legale e privacy

**Aggiornato:** 18 dicembre 2026  
**Stato complessivo:** documentazione di lavoro ampliata; non costituisce parere legale, certificazione, DPIA approvata o autorizzazione al trattamento di dati sanitari reali.

## Documenti preparati

| Documento | Scopo | Stato |
|---|---|---|
| `PRIVACY-NOTICE-SANITA360-WORKING-DRAFT.md` | Informativa per account professionali e trattamenti propri del gestore | Bozza non pubblicabile: identità, flussi, fornitori, retention e cookie da verificare |
| `DPA-ARTICLE-28-CUSTOMER-AGREEMENT-DRAFT.md` | Accordo completo titolare-responsabile con allegati | Bozza non firmabile: parti, istruzioni, sub-responsabili, misure e allegati da completare |
| `B2B-TERMS-OF-SERVICE-DRAFT.md` | Condizioni generali SaaS professionale | Bozza non firmabile: società, offerta, SLA, prezzi, responsabilità e foro da completare |
| `PATIENT-PRIVACY-NOTICE-TEMPLATE.md` | Modello che lo studio titolare adatta ai pazienti | Modello non pubblicabile: basi giuridiche e flussi del singolo studio |
| `AI-TRANSPARENCY-AND-USE-POLICY.md` | Destinazione d'uso, supervisione, AI literacy, trasparenza e provider | Regole operative predisposte; formazione, fascicolo funzione e approvazioni non completati |
| `RETENTION-AND-ERASURE-SCHEDULE.md` | Inventario e tabella di conservazione/cancellazione | Tempi definitivi non approvati; verifiche provider e restore reale mancanti |
| `COOKIE-AND-TRACKING-AUDIT.md` | Audit cookie, SDK e tracciamento | Audit browser non eseguito; nessuna cookie policy definitiva autorizzata |

| `CUSTOMER-LEGAL-ONBOARDING-CHECKLIST.md` | Checklist per attivare un nuovo studio/struttura senza saltare basi giuridiche, DPA, provider, retention e approvazioni | Modello interno da compilare per ogni cliente |
| `AI-LITERACY-TRAINING-AND-RECORD.md` | Programma minimo di formazione AI ed esercitazioni | Materiale predisposto; formazione non erogata |
| `DPA-ARTICLE-28-WORKING-DRAFT.md` | Prima bozza DPA | Superata dal nuovo accordo più completo; conservata come storico |
| `ARTICLE-28-DPA-IMPLEMENTATION-CHECKLIST.md` | Checklist art. 28 e sub-responsabili | Da usare insieme al nuovo DPA |
| `HEALTHCARE-DPIA-WORKING-DRAFT.md` | Valutazione d'impatto specifica per uso sanitario | Non approvata; richiede dati del titolare, screening, analisi e rischio residuo |
| `RECORD-OF-PROCESSING-ACTIVITIES-TEMPLATE.md` | Registro art. 30 separato per ruolo e finalità | Modello da compilare |
| `VENDOR-AND-TRANSFER-REGISTER.md` | Fornitori, sub-responsabili e trasferimenti | Nessun fornitore autorizzato per dati sanitari finché la due diligence non è chiusa |
| `HEALTHCARE-INCIDENT-RESPONSE-PLAYBOOK.md` | Incidenti e violazioni dati | Procedura tecnica predisposta; contatti, reperibilità ed esercitazione da completare |
| `HEALTHCARE-DATA-SUBJECT-REQUESTS.md` | Gestione diritti interessati | Procedura da completare con contatti, SLA e ruoli reali |
| `HEALTHCARE-DATA-LIFECYCLE-AUDIT.md` | Inventario documenti, OCR, cache, log, backup e cancellazioni | Verifiche codice disponibili; audit provider e cancellazione completa ancora aperti |
| `AI-AND-MEDICAL-DEVICE-ASSESSMENT.md` | Perimetro AI Act e MDR/IVDR | Pre-valutazione, non classificazione legale definitiva |
| `HEALTHCARE-LEGAL-REQUIREMENTS-MATRIX.md` | Matrice normativa e gate | Riferimento generale da riesaminare a ogni release |
| `HOSPITAL-ASL-READINESS.md` | Requisiti ulteriori per PA, ospedali e ASL | Percorso, non idoneità o qualificazione ACN |
| `HEALTHCARE-GO-LIVE-REGISTER.md` | Stato evidenze e blocchi di rilascio | Registro operativo; NO-GO sanitario resta attivo |

## Decisione di rilascio

**NO-GO per dati sanitari reali, elaborazione AI sanitaria e QR paziente.** La documentazione predisposta non sostituisce le approvazioni del titolare, del DPO/consulente e dei fornitori.

## Dati e decisioni che solo il gestore/titolare può fornire

1. Identità del soggetto che vende il servizio: ragione sociale, forma, sede, CF/P.IVA, rappresentante e contatti.
2. DPO/RPD solo se nominato; altrimenti non inventare un nominativo.
3. Servizi e fornitori effettivamente attivati, entità contrattuali, piani, regioni, sub-responsabili, log, supporto e retention.
4. Prezzi, piani, SLA, RPO/RTO, canali assistenza e reperibilità.
5. Destinazione d'uso definitiva di ciascuna funzione, decisione MDR/IVDR e ruolo AI Act.
6. Retention approvata dal titolare per ogni categoria e cliente.
7. Basi giuridiche art. 6 e condizioni art. 9 decise dal titolare sanitario per ciascuna finalità.
8. Firma dei DPA, istruzioni e allegati per ogni cliente.
9. DPIA completata e approvata; eventuale consultazione preventiva ex art. 36 GDPR se il rischio residuo resta elevato.
10. Audit indipendente, restore reale, cookie/SDK audit, test di sicurezza e verifiche dei provider.

## Sequenza di chiusura

- [ ] Identificare il soggetto giuridico che vende Sanità360.
- [ ] Congelare la destinazione d'uso iniziale e le funzioni autorizzate.
- [ ] Verificare contratti, piani, regioni, sub-responsabili e trasferimenti dei fornitori.
- [ ] Eseguire cookie/SDK audit e verificare log, backup e retention reali.
- [ ] Completare screening e DPIA con un titolare cliente rappresentativo e DPO/consulente.
- [ ] Finalizzare informativa del gestore, DPA, condizioni B2B e allegati.
- [ ] Preparare informativa pazienti per ogni titolare cliente.
- [ ] Erogare e registrare AI literacy.
- [ ] Eseguire restore reale e penetration test indipendente.
- [ ] Ottenere approvazioni e firme, poi chiudere ogni gate runtime separatamente.

## Fonti normative ufficiali principali

- GDPR (UE) 2016/679: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- Codice Privacy: https://www.normattiva.it/
- AI Act consolidato: https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng
- MDR (UE) 2017/745: https://eur-lex.europa.eu/eli/reg/2017/745/oj
- Guida MDCG 2019-11 rev.1: https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en
- NIS2 (UE) 2022/2555: https://eur-lex.europa.eu/eli/dir/2022/2555/oj
- EHDS (UE) 2025/327: https://eur-lex.europa.eu/eli/reg/2025/327/oj
- Garante — referti medici e AI: https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/10154670

**Nota:** questo fascicolo è preparatorio. Prima di firmare o pubblicare, un legale italiano specializzato in privacy/sanità deve verificare il testo rispetto all'effettivo soggetto giuridico, servizio, contratti, clienti e normativa vigente.


## Integrazioni del 18 dicembre 2026

Sono stati aggiunti ulteriori documenti di lavoro, da leggere insieme ai modelli già elencati sopra:

- `PRE-INCORPORATION-LEGAL-ROADMAP-ITALY.md`: decisione provvisoria sulla forma giuridica, confronto SRL unipersonale/SRLS/ditta individuale e attività ammesse prima della costituzione.
- `PROVIDER-PRIVACY-NOTICE-DRAFT.md`: nuova bozza dell'informativa del gestore, con separazione fra trattamenti propri e dati trattati per conto dello studio.
- `TERMS-OF-SERVICE-B2B-DRAFT.md`: nuova bozza condizioni B2B, non firmabile e da coordinare con il DPA.
- `AI-INTENDED-PURPOSE-MDR-AI-ACT-ASSESSMENT.md`: valutazione preliminare funzione per funzione della destinazione d'uso e dei possibili obblighi MDR/AI Act.

Questi nuovi documenti non sostituiscono automaticamente i modelli precedenti con nomi diversi. Prima della pubblicazione va scelta una sola versione controllata di ciascun documento, confrontata e armonizzata da un legale. In particolare, non pubblicare due informative o due condizioni contrattuali discordanti.


## Verifica normativa ufficiale — 18 dicembre 2026

È stato aggiunto `LEGAL-SOURCE-VERIFICATION-REGISTER.md`, che raccoglie fonti primarie UE e istituzionali, calendario AI Act aggiornato al testo consolidato consultato, MDR/MDCG 2019-11 rev.1, GDPR, chiarimenti Garante su dati sanitari e calendario EHDS. Il registro chiarisce anche che il preavviso di 30 giorni ai sub-responsabili è una possibile clausola negoziale e non un termine imposto in generale dal GDPR.

Il registro delle fonti è il riferimento di controllo per le sintesi normative precedenti. Prima di pubblicare o firmare, le bozze devono essere armonizzate e validate da un legale. Le fonti normative non certificano la configurazione dei fornitori né sostituiscono DPIA, DPA firmato, audit o parere MDR.


- `EXTERNAL-COUNSEL-REVIEW-BRIEF.md`: incarico strutturato da sottoporre ad avvocato privacy/sanità/tecnologia, consulente MDR/AI Act, commercialista e notaio, con risultati attesi e criteri di accettazione.


## Audit fornitori — 18 dicembre 2026

È stato aggiunto `VENDOR-EVIDENCE-AUDIT-2026-12-18.md`, con confronto delle evidenze pubbliche Mistral, Supabase e Cloudflare, controlli effettivamente eseguiti sugli account Supabase e configurazione del Worker letta dal repository. Il registro chiarisce anche che il controllo dashboard Cloudflare non è stato completato e che le impostazioni Mistral training opt-out/ZDR non sono state verificate nel tenant.

**Esito:** NO-GO per dati sanitari reali. I gate AI restano chiusi. Non sono state modificate impostazioni del provider né l'interfaccia.
