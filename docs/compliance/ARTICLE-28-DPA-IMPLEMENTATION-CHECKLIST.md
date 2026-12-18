# Sanità360 — checklist accordo responsabile del trattamento (art. 28 GDPR)

**Stato:** modello di verifica per predisporre il DPA. Non è un contratto firmabile e non sostituisce la revisione legale. I dati societari e gli allegati non vanno inventati.

## 1. Identità e ruoli

- Titolare cliente: [ragione sociale, sede, contatti, rappresentante].
- Responsabile Sanità360: [ragione sociale, sede, contatti, rappresentante].
- DPO/RPD: [contatti, se nominato].
- Oggetto, durata, natura e finalità: [da definire per il cliente].
- Categorie di interessati e dati: [da definire].
- Istruzioni documentate del titolare: allegato obbligatorio.
- Trattamenti propri del fornitore (account, fatturazione, sicurezza): descritti separatamente e non confusi con il trattamento per conto del cliente.

## 2. Contenuti obbligatori dell'art. 28(3)

Il contratto deve disciplinare almeno:
- Oggetto, durata, natura e finalità del trattamento.
- Tipi di dati personali e categorie di interessati.
- Obblighi e diritti del titolare.
- Trattamento solo su istruzioni documentate, incluse istruzioni sui trasferimenti internazionali.
- Riservatezza delle persone autorizzate e impegni vincolanti.
- Misure di sicurezza ex art. 32.
- Condizioni per nominare sub-responsabili e obbligo di imporre loro obblighi equivalenti.
- Assistenza al titolare per richieste di esercizio diritti.
- Assistenza per artt. 32–36, incluse sicurezza, data breach, DPIA e consultazione preventiva.
- Cancellazione o restituzione dei dati al termine del servizio, a scelta del titolare, con cancellazione delle copie salvo obblighi di legge.
- Messa a disposizione delle informazioni necessarie a dimostrare conformità e audit/ispezioni, con modalità e limiti concordati.
- Obbligo di informare il titolare se un'istruzione viola il GDPR o altre norme UE/nazionali applicabili.

## 3. Allegato sub-responsabili — da completare con dati effettivi

| Fornitore | Servizio | Dati/operazioni | Entità contrattuale | Regione/trasferimenti | DPA e misure | Stato |
|---|---|---|---|---|---|---|
| Supabase | Auth, database, storage, backup | Account, documenti, metadati | [da verificare] | Progetto EU West (Irlanda); componenti accessori da verificare | [DPA, subprocessor list, backup, log] | Aperto |
| Cloudflare | Worker/runtime, protezione, log | Richieste, metadati, log | [da verificare] | [da verificare per piano/servizio] | [DPA, locality, log retention] | Aperto |
| Mistral AI | Inferenza AI | Testo inviato al modello | Mistral AI [entità da contratto] | Endpoint EU; account/metadata e altri flussi da verificare | DPA, opt-out training, ZDR approvato, subprocessor list | Aperto |
| OCR/antimalware | Estrazione e scansione | File/documenti | [verificare se esterno o self-hosted] | [da verificare] | [DPA e retention] | Aperto |
| Email/SMS | Comunicazioni | Recapiti e messaggi | [non configurato/verificare] | [da verificare] | [DPA e retention] | Aperto |
| Calendari | Sincronizzazione appuntamenti | Eventi e dati calendario | Google/Microsoft secondo integrazione effettiva | [da verificare] | OAuth scopes, DPA, trasferimenti | Aperto |

Non considerare la regione del database come prova della residenza di tutti i dati e servizi del fornitore. Non inserire un sub-responsabile nel contratto se non è effettivamente usato; aggiornare l'elenco prima di attivare nuovi flussi.

## 4. Istruzioni del titolare

Il cliente deve poter specificare:
- finalità consentite e funzioni abilitate;
- categorie di dati ammesse e vietate;
- utenti autorizzati e ruoli;
- provider AI e strumenti esterni autorizzati;
- tempi di conservazione per ogni categoria;
- modalità di cancellazione, esportazione e restituzione;
- modalità di consegna ai pazienti e verifica del destinatario;
- gestione di minori, deleghe e caregiver;
- canale per richieste interessati e incidenti;
- eventuali divieti di trasferimento o di uso di specifici servizi.

## 5. Data breach e assistenza

Il DPA deve fissare un canale di segnalazione e tempi interni molto più rapidi del termine esterno di 72 ore, così da permettere al titolare di valutare la notifica. Il responsabile non decide al posto del titolare se notificare al Garante o agli interessati.

## 6. Verifica prima della firma

- [ ] Identità legale del fornitore e del cliente verificate.
- [ ] Ruoli privacy confermati sulla base dei flussi reali.
- [ ] Istruzioni e allegato trattamenti completati.
- [ ] Sub-responsabili e trasferimenti verificati.
- [ ] Misure tecniche e organizzative allegate e verificabili.
- [ ] Retention, cancellazione e backup definite.
- [ ] Procedura data breach e supporto interessati concordati.
- [ ] Audit, evidenze e modalità di cooperazione definite.
- [ ] Revisione legale e approvazione del titolare completate.

**Regola:** non trattare dati sanitari reali per conto del cliente prima della firma del DPA e della chiusura degli altri gate di rilascio.
## 7. Modello contrattuale esteso

Per la bozza completa con clausole e allegati, utilizzare `DPA-ARTICLE-28-CUSTOMER-AGREEMENT-DRAFT.md`. La checklist resta il controllo di completezza: non sostituisce il contratto né autorizza il trattamento. Non firmare finché identità, sub-responsabili, istruzioni, retention, misure e contatti non corrispondono alla configurazione effettiva.
