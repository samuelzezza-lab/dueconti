# Sanità360 — inventario preliminare dei trattamenti

**Versione:** 0.1 — bozza tecnica, 19 dicembre 2026  
**Stato:** DA VALIDARE — non è un registro GDPR definitivo e non autorizza l'uso di dati personali o sanitari reali.

## 1. Scopo e limiti

Questo documento inventaria in via preliminare i trattamenti che potrebbero essere necessari per le funzioni previste di Sanità360. Serve a preparare la valutazione del titolare, del responsabile privacy/DPO e del consulente legale.

Sanità360 è progettato come strumento di supporto operativo per professionisti sanitari. L'AI può estrarre, organizzare, riassumere e tradurre contenuti, ma non deve formulare diagnosi, prescrivere terapie o assumere decisioni cliniche autonome. Ogni output destinato al paziente deve essere esaminato e approvato dal professionista.

**Regola di rilascio:** fino alla chiusura documentata dei controlli tecnici, contrattuali e organizzativi, usare esclusivamente dati sintetici e inventati. Il QR paziente è ritirato; le copie PDF restano non abilitate per dati sanitari reali fino alla chiusura dei gate applicabili.

## 2. Ruoli privacy da verificare

- **Studio/professionista sanitario:** normalmente titolare del trattamento per i dati dei pazienti trattati nell'ambito della prestazione sanitaria, perché determina finalità e mezzi essenziali del trattamento.
- **Gestore Sanità360:** normalmente responsabile del trattamento ai sensi dell'art. 28 GDPR quando tratta dati per conto dello studio e secondo istruzioni documentate.
- **Gestore Sanità360 per finalità proprie:** può essere titolare autonomo per trattamenti distinti e limitati, ad esempio gestione degli account del proprio servizio, fatturazione quando applicabile, sicurezza e prevenzione degli abusi. Finalità, dati e basi giuridiche devono essere separati e documentati.

La qualifica effettiva dipende dai flussi reali e non può essere stabilita soltanto dal nome del contratto. Prima del servizio commerciale occorre una valutazione legale specifica.

## 3. Inventario preliminare per funzione

| Funzione | Finalità prevista | Categorie di dati potenzialmente trattate | Interessati | Destinatari/fornitori potenziali | Stato |
|---|---|---|---|---|---|
| Account e accessi | Creare account, autenticare utenti, gestire ruoli e accessi dello studio | Nome, email professionale, identificativi account, ruoli, log di accesso; eventuali dati di verifica professionale | Professionisti e collaboratori | Gestore Sanità360, provider autenticazione/hosting | Da verificare |
| Agenda | Organizzare appuntamenti e disponibilità | Dati identificativi e di contatto; data/ora; motivo o note solo se indispensabili (potrebbero rivelare dati sanitari) | Pazienti e professionisti | Studio, provider calendario scelto dall'utente, hosting | Da minimizzare e verificare |
| Documenti AI | OCR, estrazione, organizzazione e sintesi di documenti su istruzione del professionista | File, testo estratto, identificativi eventualmente presenti, dati relativi alla salute e altri dati particolari presenti nel documento | Pazienti e professionisti | Studio, hosting/storage, eventuale fornitore OCR/AI approvato | Bloccata per dati reali |
| Controllo pratiche | Supportare la verifica documentale/amministrativa rispetto a requisiti e fonti | Dati amministrativi e documenti; eventuali dati sanitari solo se presenti e strettamente necessari | Pazienti e professionisti | Studio, hosting, fonti istituzionali consultate | Da delimitare |
| Traduttore sanitario | Tradurre o semplificare contenuti selezionati dal professionista | Testo originale e tradotto; può contenere dati relativi alla salute | Pazienti | Studio, hosting, eventuale fornitore AI approvato | Bloccata per dati reali |
| Consegna PDF al paziente | Preparare una copia leggibile e approvata dal professionista, da consegnare tramite un canale scelto e autorizzato dallo studio | PDF con contenuto sanitario tradotto/semplificato, metadati strettamente necessari e registrazione minimale dell'approvazione/consegna | Pazienti e professionisti | Studio, hosting/storage; eventuale canale approvato | Flusso di approvazione e stampa PDF implementato; non abilitato per dati reali fino ai gate privacy e sicurezza |
| Sicurezza e audit | Rilevare abusi, proteggere account e ricostruire operazioni rilevanti | Identificativi account, eventi, timestamp, indirizzi IP o identificatori pseudonimizzati ove necessari | Utenti del servizio | Gestore Sanità360, hosting e sicurezza | Retention da definire |

Questa tabella è una mappa iniziale: non prova che ogni campo sia già raccolto o che ogni fornitore sia già attivo.

## 4. Principi e controlli obbligatori

1. **Minimizzazione:** non chiedere codice fiscale, nome o diagnosi se la funzione non ne ha bisogno. Non inserire dati personali o sanitari in URL, nomi file, metadati o notifiche.
2. **Separazione per studio e ruolo:** ogni studio deve poter accedere soltanto ai propri dati; applicare privilegi minimi e verifiche server-side.
3. **Approvazione umana:** output AI non consegnabile al paziente prima della revisione e conferma esplicita del professionista; conservare evidenza dell'approvazione senza duplicare inutilmente il contenuto.
4. **Fornitori AI/OCR:** nessun invio a un fornitore prima di aver verificato contratto/DPA, sub-responsabili, localizzazione, trasferimenti extra SEE, retention, riuso per training, misure di sicurezza e istruzioni del titolare.
5. **Consegna PDF:** generare il PDF soltanto da una versione revisionata e approvata dal professionista; non inviare automaticamente a recapiti non verificati; usare un canale di consegna scelto e approvato dal titolare, con accesso proporzionato alla sensibilità; minimizzare metadati, log e copie temporanee; chiarire che una copia scaricata dal paziente non è revocabile da remoto. Il QR non fa parte del flusso MVP; la consegna avviene manualmente dal professionista.
6. **Cifratura e segreti:** TLS in transito, cifratura a riposo, segreti solo lato server, rotazione e accessi amministrativi tracciati.
7. **Conservazione e cancellazione:** definire tempi distinti per documenti originali, versioni approvate, file PDF temporanei, audit e log. Non inventare periodi standard: devono derivare da finalità, obblighi del titolare e necessità di sicurezza.
8. **Diritti e incidenti:** procedure per accesso, rettifica, cancellazione, limitazione, esportazione, violazioni e richieste degli interessati, con responsabilità e tempi definiti.
9. **Backup e ripristino:** backup cifrati, accessi limitati, retention definita, test documentati di restore e cancellazione coerente.
10. **Valutazione d'impatto:** valutare con titolare/DPO se il trattamento, soprattutto su larga scala o con nuove tecnologie e dati sanitari, richiede una DPIA ai sensi dell'art. 35 GDPR prima dell'avvio.

## 5. Decisioni ancora aperte — non compilare per supposizione

- Identità giuridica, contatti e inquadramento fiscale del soggetto che offrirà il servizio.
- Elenco effettivo dei fornitori, sub-responsabili, sedi di trattamento e trasferimenti internazionali.
- Campi esatti raccolti in ciascuna schermata e contenuti ammessi nei documenti.
- Base giuridica art. 6 e condizione applicabile dell'art. 9 GDPR per ciascun trattamento, da individuare con il titolare e il consulente.
- Tempi di conservazione per ogni categoria e procedura di cancellazione.
- Canale di consegna PDF, verifica del recapito/destinatario, protezione del file, informativa e basi giuridiche.
- Necessità e perimetro della DPIA, consultazione preventiva se applicabile e nomina del DPO ove obbligatoria.
- Contratto art. 28 GDPR, istruzioni documentate, misure tecniche e organizzative, audit e gestione dei sub-responsabili.
- Valutazione normativa della finalità software, incluso MDR e AI Act ove applicabili.

## 6. Gate prima dell'uso con dati sanitari reali

- [ ] Mappa dei flussi verificata sul codice e sull'ambiente distribuito.
- [ ] Ruoli titolare/responsabile definiti per ogni trattamento.
- [ ] Basi giuridiche e condizioni art. 9 documentate dal titolare.
- [ ] DPA e informative approvati e completati con dati reali del soggetto che offre il servizio.
- [ ] Fornitori e trasferimenti verificati e contrattualizzati.
- [ ] Retention, cancellazione, backup e ripristino provati.
- [ ] DPIA completata quando richiesta e misure attuate.
- [ ] Test indipendenti di sicurezza e isolamento tra studi.
- [ ] PDF: testare generazione da versione approvata, autorizzazioni, protezione del file, consegna tramite canale approvato, minimizzazione dei metadati e cancellazione delle copie temporanee con dati sintetici.
- [ ] Approvazione scritta del titolare e autorizzazione al rilascio.

**Esito attuale: NO-GO per dati sanitari reali.** Questo documento è una base di lavoro e deve essere completato e validato da professionisti competenti prima di qualsiasi utilizzo operativo.
