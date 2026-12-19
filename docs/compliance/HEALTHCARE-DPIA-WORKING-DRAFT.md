# Sanità360 — bozza di valutazione d'impatto (DPIA) sanitaria

**Stato: bozza di lavoro incompleta — NON approvata e NON sufficiente per autorizzare dati reali.**  
Data: 18 dicembre 2026. La DPIA deve essere completata dal titolare del trattamento, con il DPO se nominato, sulla base di dati reali sul contesto e sulle operazioni previste.

## 1. Titolare e contatti

- Titolare del trattamento: [DA COMPILARE DALLO STUDIO/STRUTTURA]
- Sede e contatti: [DA COMPILARE]
- DPO/RPD e contatti, se nominato: [DA COMPILARE]
- Responsabile del trattamento Sanità360: [ragione sociale, sede, contatti — da compilare]
- Referente privacy e sicurezza del fornitore: [DA COMPILARE]
- Data approvazione e versione: [DA COMPILARE]

## 2. Descrizione sistematica del trattamento

### Finalità ammesse da valutare
- Caricamento e archiviazione temporanea di documenti per attività amministrative e di supporto al professionista.
- Estrazione del testo/OCR per consentire al professionista di consultare e trasformare documenti.
- Sintesi e semplificazione linguistica di istruzioni già predisposte o approvate dal professionista.
- Traduzione di contenuti sanitari in una lingua scelta dal professionista.
- Preparazione di una versione PDF/di stampa da contenuto verificato e approvato dal professionista, con consegna manuale da parte dello studio e senza invio automatico.
- Il QR paziente è ritirato e fuori dal perimetro operativo: non è disponibile alcuna condivisione tramite QR.

### Finalità escluse dal perimetro iniziale
- Diagnosi automatica, triage, prescrizione o scelta terapeutica autonoma.
- Decisioni automatizzate che incidano su accesso, priorità o trattamento del paziente.
- Addestramento o miglioramento di modelli usando documenti o contenuti dei pazienti.
- Ricerca scientifica o riuso secondario dei dati senza progetto, base giuridica e autorizzazioni separati.

### Categorie di interessati e dati
Da confermare dal titolare:
- Pazienti adulti/minori e rappresentanti legali.
- Dati identificativi e di contatto strettamente necessari.
- Dati relativi alla salute, referti, prescrizioni, piani di cura, anamnesi o altre categorie: [specificare esattamente].
- Dati di professionisti e operatori.
- Metadati di accesso, sicurezza, audit e utilizzo.

Non assumere che tutti questi dati siano necessari: il titolare deve eliminare le categorie non indispensabili.

### Flusso e destinatari
1. Operatore autenticato carica un file o inserisce testo.
2. Il file è posto in quarantena e sottoposto a controlli antimalware.
3. Il sistema estrae testo e lo salva nello storage privato.
4. Se autorizzato, il backend invia il contenuto al provider AI configurato.
5. Il professionista verifica e approva il risultato.
6. Il professionista può preparare una versione stampabile/salvabile dal browser dopo approvazione esplicita; la consegna al paziente è manuale e il canale concreto deve essere scelto e approvato dal titolare. Non è previsto invio automatico.
7. Il flusso QR è ritirato: gli endpoint legacy restituiscono solo HTTP 410 e non devono essere descritti come funzione disponibile.
7. I dati sono cancellati secondo le istruzioni documentate del titolare e i periodi concordati.

Fornitori e destinatari effettivi da verificare: Supabase, Cloudflare, Mistral EU, servizi OCR/antimalware, calendari, email/SMS e ogni sub-responsabile effettivamente attivato. Per ciascuno servono entità contrattuale, DPA, sub-responsabili, localizzazione, trasferimenti, retention e istruzioni.

## 3. Necessità e proporzionalità

Il titolare deve documentare:
- Perché ogni categoria di dato è necessaria per ogni finalità.
- Perché non è possibile raggiungere la finalità con dati meno identificativi o senza AI.
- Chi può accedere e perché.
- Perché il periodo di conservazione scelto è necessario.
- Come vengono gestiti pazienti minori, incapaci, deleghe e caregiver.
- Come il paziente può esercitare i propri diritti e ricevere assistenza alternativa.
- Come si evita che l'AI decida o influenzi autonomamente diagnosi e trattamenti.

**Esito:** non determinabile finché il titolare non compila finalità, categorie, volumi, basi giuridiche, destinatari e retention.

## 4. Basi giuridiche

Per ogni finalità il titolare deve compilare una riga distinta:

| Finalità | Art. 6 GDPR | Condizione art. 9 GDPR | Norma nazionale/settoriale | Consenso necessario? | Responsabile approvazione |
|---|---|---|---|---|---|
| Gestione assistenziale/documentale | [da valutare] | [da valutare] | [da valutare] | [da valutare] | [nome/ruolo] |
| Supporto AI e sintesi | [da valutare] | [da valutare] | [da valutare] | [da valutare] | [nome/ruolo] |
| Traduzione e semplificazione | [da valutare] | [da valutare] | [da valutare] | [da valutare] | [nome/ruolo] |
| Consegna al paziente | [da valutare] | [da valutare] | [da valutare] | [da valutare] | [nome/ruolo] |
| Sicurezza e audit | [da valutare] | [da valutare] | [da valutare] | [da valutare] | [nome/ruolo] |

Non inserire automaticamente «consenso» per ogni riga. La base e la condizione speciale vanno determinate dal titolare in relazione alla finalità e al contesto.

## 5. Valutazione dei rischi per gli interessati

Scala da compilare con il titolare: probabilità (1–5), gravità (1–5), rischio inerente e rischio residuo dopo le misure.

| Scenario | Possibile impatto | Misure esistenti/da verificare | Rischio residuo |
|---|---|---|---|
| Accesso cross-tenant | Divulgazione di referti o dati clinici | RLS, controlli organizzazione, test negativi, pentest | Non valutato |
| Account o sessione compromessi | Accesso a documenti e funzioni AI | MFA, sessioni revocabili, reautenticazione, alert | Non valutato |
| Provider AI conserva o riutilizza input | Perdita di controllo dei dati sanitari | DPA, opt-out training, ZDR approvato, verifica endpoint e subprocessor | Aperto |
| Trasferimento extra SEE non mappato | Trasferimento illecito o non trasparente | Mappa trasferimenti, SCC/adeguatezza, misure supplementari | Aperto |
| Consegna PDF/copia al destinatario errato | Divulgazione di informazioni sanitarie | Consegna manuale da parte del professionista, verifica del destinatario, minimizzazione dei metadati e canale approvato dal titolare | Aperto: processo organizzativo da definire e testare |
| Traduzione/sintesi errata | Il paziente può seguire istruzioni inesatte | Revisione clinica, confronto, test linguistici, versionamento | Non valutato |
| Allucinazione o uso improprio AI | Informazioni potenzialmente dannose | Limiti intended purpose, supervisione umana, blocco decisioni cliniche | Non valutato |
| Perdita o ransomware | Indisponibilità o perdita documenti | Backup cifrati, restore, RPO/RTO, test | Aperto |
| Log o analytics contengono dati clinici | Esposizione indiretta | Log minimizzati, no prompt/output, verifica provider | Non valutato |
| Cancellazione incompleta | Conservazione oltre finalità | Cancellazione DB/storage/provider/backup e attestazione | Aperto |
| Accesso improprio da supporto | Violazione riservatezza | Accesso eccezionale approvato, limitato, temporaneo e auditato | Non valutato |

## 6. Misure previste

- Minimizzazione e pseudonimizzazione ove possibile.
- Cifratura in transito e a riposo, con verifica delle chiavi e delle responsabilità.
- MFA e privilegi minimi; ruoli e isolamento tenant.
- Storage privato e quarantena file; scansione malware.
- Audit minimizzato, senza contenuti clinici.
- Nessun addestramento sui dati dei clienti/pazienti.
- Provider AI bloccato per dati reali finché DPA, opt-out training, ZDR e trasferimenti non siano documentati.
- QR paziente ritirato e fuori dal perimetro MVP; nessun token viene generato o consegnato.
- PDF paziente: approvazione professionale esplicita e consegna manuale; verificare il processo di identificazione del destinatario e la protezione delle copie.
- Supervisione umana qualificata e approvazione prima della consegna.
- Retention, cancellazione e backup definiti per categoria.
- Incident response e supporto al titolare per data breach.
- Test di sicurezza, accessibilità, accuratezza e ripristino.

## 7. Consultazione DPO e Garante

- Parere DPO: [da compilare].
- Rischio residuo dopo le misure: [da calcolare].
- Se il rischio residuo resta elevato, il titolare deve valutare la consultazione preventiva dell'Autorità ai sensi dell'art. 36 GDPR prima del trattamento.

## 8. Decisione di rilascio

- [ ] Descrizione e finalità complete.
- [ ] Basi giuridiche art. 6 e condizioni art. 9 validate.
- [ ] Ruoli e DPA firmati.
- [ ] Fornitori e trasferimenti verificati.
- [ ] DPIA approvata da titolare e DPO/consulente.
- [ ] Misure tecniche testate con evidenze.
- [ ] Flusso QR formalmente escluso dal perimetro iniziale.
- [ ] Processo PDF/manuale verificato con dati sintetici, inclusi destinatario, metadati, stampa, copie e cancellazione temporanei.
- [ ] Intended purpose AI e MDR/AI Act valutati.
- [ ] Rischio residuo accettato e motivato.
- [ ] Data e firma del titolare: [DA COMPILARE].

**Esito attuale:** NO-GO per dati sanitari reali. La bozza non può essere considerata una DPIA conclusa e non sostituisce la valutazione del titolare.
