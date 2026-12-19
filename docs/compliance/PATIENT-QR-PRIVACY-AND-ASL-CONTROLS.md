# SUPERATO — non usare come specifica di prodotto

**Decisione Sanità360 del 19 dicembre 2026:** il flusso QR paziente viene ritirato dalla roadmap MVP e sostituito dalla consegna di un PDF generato da una versione approvata dal professionista. Il QR resta disabilitato e non deve essere riattivato. Questo documento è conservato soltanto come storico tecnico dei controlli implementati e dei rischi individuati; non descrive più il flusso previsto.

La sostituzione con PDF non autorizza automaticamente l'invio via email o altri canali. Il canale, la verifica del destinatario, la protezione del file, la retention e le basi giuridiche devono essere definiti con il titolare/DPO. Una copia già scaricata dal paziente non può essere revocata da remoto.

Nuova specifica: [PDF paziente — flusso di approvazione e consegna](../privacy/PDF-PAZIENTE-FLUSSO-E-CONTROLLI.md).

---

# Sanità360 — consegna QR al paziente: privacy e requisiti per enti sanitari

**Versione:** 1.0 — 16 dicembre 2026  
**Stato:** requisiti e prime protezioni implementati; NON autorizzato per dati sanitari reali.

> **Aggiornamento 18 dicembre 2026 — blocco preventivo:** la consegna QR al paziente è ora bloccata lato server da `src/server/medora/patient-qr-release.ts`. Il blocco riguarda creazione, claim e lettura del messaggio; non può essere riattivato con una variabile d'ambiente. Motivo: la conferma «sono il destinatario» è un'autodichiarazione e non verifica in modo indipendente l'identità. Il rilascio resta vietato finché non sono implementati e testati OTP o altro meccanismo proporzionato, valutazione del titolare/DPO, approvazione legale e test end-to-end. Le condivisioni già esistenti non devono essere usate con dati reali.

Questo documento definisce i sette controlli che devono essere presenti nel flusso QR. Non costituisce parere legale, certificazione, DPIA approvata o autorizzazione di una ASL.

## 1. Informativa specifica del titolare

Prima della lettura il paziente deve poter consultare l'informativa del soggetto che determina finalità e mezzi del trattamento (ASL, ospedale, clinica o studio). Deve identificare almeno:
- titolare e contatti;
- DPO/RPD e contatti, se nominato;
- finalità e categorie di dati;
- base giuridica ai sensi degli artt. 6 e 9 GDPR;
- destinatari e responsabili/sub-responsabili;
- tempi o criteri di conservazione;
- diritti, modalità di esercizio e reclamo al Garante;
- eventuali trasferimenti e informazioni pertinenti.

**Stato software:** endpoint e pagina paziente leggono dinamicamente i campi informativa configurati lato server (versione, titolare, contatto e testo). Il claim fallisce chiuso se i campi non sono configurati. Il controllo tecnico verifica solo presenza/lunghezza: non valuta completezza o validità giuridica. La pagina privacy generale di Sanità360 non sostituisce l'informativa del titolare. QR fuori dalla produzione finché il titolare/DPO non ha approvato il testo e verificato la versione mostrata.

## 2. Base giuridica e consensi separati

Non usare una casella generica «Acconsento al trattamento dei dati sanitari» per ogni messaggio. L'ente deve individuare la base giuridica corretta per ciascuna finalità e categoria di dati. Quando un consenso è davvero richiesto, deve essere:
- separato per finalità;
- specifico, informato e dimostrabile;
- libero e revocabile, senza conseguenze improprie;
- non preselezionato e non confuso con la presa visione dell'informativa.

**Stato software:** il flusso registra la presa visione e la dichiarazione di essere il destinatario; non le chiama consenso privacy. I consensi specifici non sono ancora implementati come moduli configurabili per finalità: non avviare trattamenti che li richiedono finché non è disponibile il relativo workflow approvato.

## 3. Prova della presa visione e delle dichiarazioni

Registrare solo gli elementi necessari:
- identificativo della condivisione;
- versione dell'informativa mostrata;
- timestamp server della presa visione;
- dichiarazione di essere il destinatario;
- lingua e versione esatta del messaggio approvato;
- esito del tentativo, apertura e revoca.

Non registrare nel log il testo clinico, token in chiaro, diagnosi, nominativi o codici fiscali. I log devono avere accessi, retention e protezione da alterazioni definiti dal titolare.

**Stato software:** migrazione 0010 aggiunge le attestazioni alla condivisione e un evento append-only di claim; creazione e revoca QR scrivono eventi di audit. La versione informativa è attualmente un identificatore tecnico provvisorio, non la prova che l'informativa specifica dell'ente sia stata pubblicata.

## 4. Verifica del destinatario

La casella «Confermo di essere il destinatario» è una dichiarazione, non un'identificazione certa. Per dati sanitari l'ente deve scegliere e collaudare un livello adeguato, per esempio:
- QR consegnato tramite canale autenticato già in uso dall'ente;
- OTP su recapito verificato o altro secondo fattore;
- verifica assistita dal personale con procedura documentata;
- SSO/identità digitale, se applicabile e proporzionata.

Non inserire dati identificativi nel QR o nell'URL. Prevedere alternative accessibili per chi non possiede smartphone o non può usarlo.

**Stato software:** QR casuale monouso e dichiarazione del destinatario implementati; OTP, SSO e verifica indipendente del destinatario non sono ancora collegati. La sola dichiarazione non deve essere considerata sufficiente per consegnare documenti clinici riservati.

## 5. Sicurezza, revoca e tracciabilità

Controlli minimi:
- token casuale ad alta entropia; nel database solo hash;
- QR monouso, scadenza breve e sessione temporanea;
- messaggio immutabile, approvato da un professionista e associato a una lingua scelta dal medico;
- bucket privato, checksum e risposta senza cache;
- cookie HttpOnly, Secure in produzione e SameSite;
- revoca server-side immediata;
- rate limiting, monitoraggio abuso, protezione da replay e test concorrenza;
- audit di creazione, claim, lettura e revoca.

**Stato software:** token hash, QR monouso, sessione a tempo, versione approvata vincolata al QR, verifica checksum, revoca server-side, pagina paziente e gestione professionista presenti nel progetto. Il token è trasportato nel frammento URL `#`, che non viene inviato nelle richieste HTTP standard. L'upload è collegato a un gate ClamAV separato: il QR può selezionare soltanto documenti marcati `clean`, dopo esito positivo e audit. Il container antivirus non è ancora distribuito/configurato; upload disattivato finché non viene completato il deployment. **Rate limiting implementato:** consultazione informativa 30 richieste/10 minuti per IP client; claim QR 10/10 minuti per IP; lettura messaggio 60/10 minuti per sessione paziente; emissione QR 10/ora per professionista; elaborazioni AI 10/ora, upload documenti 10/ora e trascrizioni vocali 5/ora per professionista, con HMAC server-side e fail-closed. Le chiavi rate-limit sono HMAC con segreto server-side, non memorizzano IP/session token/account in chiaro; le righe vengono eliminate dal job giornaliero quando superano 48 ore (retention effettiva massima circa 72 ore). Gli identificativi HMAC restano dati pseudonimizzati, non anonimi, da includere nel registro del Titolare. L'antivirus non sostituisce parser/OCR isolati, test end-to-end, verifica dei log client-side e test mobile/accessibilità.

## 6. Contratti, governance e valutazioni dell'ente

Prima dell'uso operativo:
- definire ruoli privacy effettivi e firmare il DPA art. 28 quando Sanità360 opera da responsabile;
- completare la DPIA del titolare con DPO e consultazione preventiva se richiesta;
- approvare sub-responsabili, localizzazione, trasferimenti e accessi di supporto;
- definire retention, cancellazione, backup, export e gestione richieste interessati;
- definire incident response, notifica al titolare, continuità, RPO/RTO e audit;
- verificare sicurezza, penetration test, vulnerabilità, SBOM e segregazione tenant;
- valutare ACN/cloud PA, NIS2, AI Act e MDR/IVDR in base a servizio, cliente e destinazione d'uso.

**Stato software/documentale:** modelli e checklist sono presenti in docs/compliance, ma DPA/DPIA sono bozze e le verifiche esterne non sono concluse. Nessuna approvazione ASL/ospedaliera è implicita.

## 7. Accessibilità, comprensibilità e percorso alternativo

La pagina deve:
- usare testo grande, istruzioni brevi e pulsanti chiari;
- essere compatibile con screen reader, tastiera e zoom;
- supportare lingua scelta dal medico e testo approvato;
- non affidare al paziente la scelta di una traduzione non approvata;
- indicare un contatto dello studio per dubbi;
- offrire un'alternativa assistita o cartacea senza penalizzare il paziente;
- essere testata con anziani, persone con disabilità e persone con bassa alfabetizzazione digitale.

**Stato software:** pagina mobile semplificata, lingua fissata dal medico e istruzioni essenziali presenti. Mancano test di accessibilità indipendenti, contatti dinamici dello studio e percorso alternativo integrato.

## Blocco di rilascio

**Non attivare il QR con dati reali** finché non sono completati almeno: informativa specifica dell'ente e sua versione registrata; base giuridica/consensi per finalità; livello di verifica destinatario approvato; OTP o alternativa equivalente quando richiesta; rate limiting implementato e testato in CI/DB; retention dei log pseudonimi e audit approvati; accessibilità testata; DPA/DPIA e autorizzazione del titolare.

La presa visione dell'informativa e la dichiarazione di destinatario non equivalgono a consenso privacy né provano da sole l'identità della persona.
