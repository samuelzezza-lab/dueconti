# Sanità360 — informativa privacy del servizio B2B (bozza)

**Versione:** 0.1 — 18 dicembre 2026  
**Stato:** bozza da completare e sottoporre a revisione legale. Non pubblicare finché i campi tra parentesi non sono completati e i flussi non sono verificati.

> Questa informativa riguarda i trattamenti per i quali il gestore di Sanità360 agisce come titolare autonomo, principalmente account professionali, contatti commerciali, fatturazione, sicurezza del servizio e richieste di assistenza. Non sostituisce l'informativa che lo studio/struttura deve fornire ai propri pazienti. Per i dati dei pazienti trattati per conto dello studio si applica il DPA art. 28 e l'informativa del titolare sanitario.

## 1. Chi tratta i dati

Titolare per i trattamenti descritti in questa informativa:

- Ragione sociale: **[DA INSERIRE — soggetto giuridico effettivo]**
- Forma giuridica e sede: **[DA INSERIRE]**
- Codice fiscale/P.IVA: **[DA INSERIRE]**
- Email privacy: **[DA INSERIRE]**
- PEC: **[DA INSERIRE, se applicabile]**
- DPO/RPD: **[DA INSERIRE se nominato; altrimenti non indicare un DPO inesistente]**

Non pubblicare questa bozza con campi vuoti o dati ipotetici.

## 2. Quali dati trattiamo

A seconda delle funzioni effettivamente utilizzate:
- dati identificativi e professionali dell'utente (nome, cognome, ruolo, organizzazione);
- email, recapiti e dati di autenticazione;
- dati contrattuali, amministrativi e di fatturazione;
- richieste inviate all'assistenza e comunicazioni commerciali;
- dati tecnici e di sicurezza strettamente necessari (eventi di accesso, data/ora, identificativi pseudonimizzati, informazioni di dispositivo/rete nella misura effettivamente raccolta).

**Non inserire dati sanitari di pazienti nei campi account, assistenza o fatturazione.** I dati sanitari caricati da uno studio sono trattati secondo le istruzioni dello studio e il DPA, non per finalità commerciali proprie di Sanità360.

## 3. Finalità e basi giuridiche

| Finalità | Base giuridica da verificare e documentare |
|---|---|
| Creare e gestire account, autenticazione e servizio richiesto | Art. 6(1)(b) GDPR, ove il trattamento sia necessario al contratto o a misure precontrattuali |
| Gestire fatture, contabilità e obblighi fiscali | Art. 6(1)(c) GDPR e normativa fiscale applicabile |
| Sicurezza, prevenzione abusi, difesa dei diritti | Art. 6(1)(f) GDPR, dopo test di bilanciamento e minimizzazione |
| Rispondere a richieste di assistenza | Art. 6(1)(b) o 6(1)(f), secondo natura della richiesta |
| Marketing diretto | Solo se esiste una base valida e, quando richiesto, consenso separato; nessun consenso preselezionato |

Le basi definitive devono essere confermate dal titolare in relazione ai dati realmente raccolti. Non utilizzare dati sanitari per marketing o profilazione.

## 4. Conferimento dei dati

I dati account necessari sono indispensabili per creare e amministrare l'utenza. I dati facoltativi sono indicati come tali. Non chiedere informazioni cliniche per registrazione o assistenza ordinaria.

## 5. Destinatari e fornitori

I dati possono essere trattati da personale autorizzato e da fornitori tecnici effettivamente attivati, nei limiti del loro ruolo e dei contratti applicabili. Prima della pubblicazione compilare il registro fornitori con:
- ragione sociale contrattuale;
- servizio e finalità;
- ruolo privacy;
- categorie di dati;
- paese/regione per contenuti, metadati, log, backup e supporto;
- DPA e sub-responsabili;
- retention e modalità di cancellazione.

Non elencare come destinatario attivo un candidato non collegato. Il registro aggiornato è `VENDOR-AND-TRANSFER-REGISTER.md`.

## 6. Trasferimenti fuori dallo Spazio economico europeo

Il titolare deve descrivere solo trasferimenti effettivi. Se vi sono trasferimenti o accessi da paesi terzi, indicare il paese, il destinatario, la decisione di adeguatezza o lo strumento ex artt. 46–49 GDPR e le misure supplementari applicabili. La presenza di un database in una regione UE non dimostra che account, telemetria, log, assistenza e sub-fornitori restino nell'UE.

## 7. Tempi di conservazione

Definire periodi distinti e motivati per account inattivi, contratti, fatture, assistenza, log di sicurezza e backup. Non usare formule vaghe come “per il tempo necessario” senza criteri. Gli obblighi fiscali e contabili devono essere verificati con il consulente. La tabella operativa è in `RETENTION-AND-ERASURE-SCHEDULE.md`; non pubblicare periodi non ancora approvati o tecnicamente verificati.

## 8. Diritti degli interessati

L'interessato può esercitare i diritti previsti dagli artt. 15–22 GDPR, nei limiti e alle condizioni di legge, scrivendo a **[EMAIL PRIVACY]**. Se Sanità360 tratta dati sanitari per conto di uno studio, la richiesta deve essere indirizzata al titolare sanitario; Sanità360 assiste lo studio secondo il DPA e non decide autonomamente la richiesta.

È possibile proporre reclamo al Garante per la protezione dei dati personali: https://www.garanteprivacy.it/.

## 9. Sicurezza

Sono applicate misure tecniche e organizzative commisurate al rischio e descritte nel DPA e nell'allegato sicurezza. Le misure non eliminano ogni rischio. Non dichiarare certificazioni, penetration test, SLA o disponibilità che non siano dimostrati da evidenze aggiornate.

## 10. Decisioni automatizzate e intelligenza artificiale

Sanità360 utilizza funzioni AI di supporto documentale, sintesi, traduzione o assistenza operativa secondo il modulo attivato. Gli output possono essere inesatti, incompleti o tradotti in modo non corretto e devono essere verificati da un professionista. Il prodotto non deve essere presentato come strumento diagnostico o terapeutico senza la preventiva valutazione e conformità regolatoria applicabile. I dati dei pazienti non sono autorizzati per addestrare modelli o per finalità autonome del fornitore.

## 11. Cookie e tecnologie analoghe

Questa informativa non è una cookie policy. Prima della pubblicazione occorre inventariare cookie, local storage, SDK, pixel, analytics e strumenti di terze parti effettivamente caricati, verificare se sono strettamente necessari e predisporre un banner/consenso preventivo quando richiesto. Non dichiarare “solo cookie tecnici” senza audit del browser e delle dipendenze.

## 12. Modifiche

Versione, data, motivazione e data di efficacia delle modifiche devono essere registrate. Le modifiche sostanziali devono essere comunicate agli utenti secondo modalità documentate.

## 13. Controllo prima della pubblicazione

- [ ] Identità legale e contatti verificati.
- [ ] Mappa dati account e sicurezza verificata sul codice e in produzione.
- [ ] Fornitori e trasferimenti effettivi completati.
- [ ] Retention per categoria approvata e implementata.
- [ ] Cookie/SDK audit completato.
- [ ] DPO indicato solo se nominato.
- [ ] Revisione legale e approvazione del titolare completate.

**Stato attuale: NON PUBBLICABILE.**
