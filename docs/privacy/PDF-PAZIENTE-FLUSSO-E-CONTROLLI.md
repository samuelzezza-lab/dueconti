# Sanità360 — PDF paziente: approvazione e consegna

**Versione:** 1.0 — 19 dicembre 2026  
**Stato:** flusso MVP implementato nel codice; test unitari del renderer PDF aggiunti per escaping HTML, layout RTL, fallback lingua/versione e assenza di risorse remote. Verifiche CI sul commit più recente, integrazione Supabase reale, test browser e approvazione privacy del titolare ancora necessari. Non autorizza dati sanitari reali.

## Decisione di prodotto

Il QR paziente viene ritirato dal flusso MVP. Sanità360 deve preparare un PDF che il professionista sanitario possa controllare, approvare e consegnare al paziente. Il QR resta disabilitato e non deve essere riattivato per questo flusso.

La scelta riduce la complessità di accessi anonimi, token, claim, sessioni temporanee e revoche. Non elimina però i rischi privacy: un PDF sanitario è comunque un documento contenente dati particolari.

## Flusso funzionale richiesto

1. Il professionista carica una foto, un PDF, un file supportato o inserisce testo.
2. Sanità360 estrae e prepara una bozza; se richiesto, traduce o semplifica nella lingua scelta dal professionista.
3. L'interfaccia mostra chiaramente originale e versione proposta, con avviso che l'AI può commettere errori.
4. Il professionista può modificare, rifiutare o approvare esplicitamente la versione destinata al paziente.
5. Il sistema archivia una versione immutabile soltanto dopo una conferma esplicita di approvazione da parte di un professionista autorizzato con MFA; l'approvazione registra attore e timestamp. L'anteprima di stampa viene ricavata esclusivamente da quell'ID versione e dal contenuto verificato tramite SHA-256.
6. Il professionista apre un'anteprima HTML autonoma e usa la funzione di stampa del browser, scegliendo «Salva come PDF» o stampa su carta. La consegna automatica non è prevista: il professionista consegna direttamente al destinatario secondo la procedura dello studio.
7. Il paziente può conservare la copia ricevuta. L'interfaccia deve chiarire che una copia già scaricata o stampata non può essere cancellata o revocata a distanza.

## Regole inderogabili

- Nessuna consegna di output AI non revisionato e non approvato dal professionista.
- Nessuna diagnosi, prescrizione o decisione clinica autonoma dell'AI.
- Nessun invio automatico a indirizzi email o numeri non verificati.
- Non considerare la normale email con PDF non protetto un canale sicuro per default.
- Il canale di consegna deve essere selezionato e approvato dal titolare in base al rischio e al contesto operativo (ad esempio portale autenticato già in uso o consegna diretta al paziente secondo procedura dello studio).
- Se viene valutata una email, occorre una valutazione specifica di destinatario, rischio di errore/inoltro, protezione del file, consegna della password su canale separato ove appropriato e procedure per incidenti. Non implementare questo canale come default.
- Il nome del file, i metadati PDF, il titolo, i log e le notifiche non devono esporre diagnosi o informazioni cliniche non necessarie.
- Conservare la prova di approvazione in audit minimizzato; evitare di duplicare il testo sanitario nei log.
- Definire separatamente la retention del documento originale, della versione approvata, dei PDF temporanei, dei log e dei backup.
- Non inserire dati reali finché i gate privacy, sicurezza, AI/OCR, contrattuali e del titolare non sono chiusi.

## Implementazione tecnica presente nel repository

- API `/api/medora/patient-pdf`: sessione Supabase verificata, sessione attiva, membership, permesso dedicato `documents:patient_pdf`, MFA obbligatoria, controllo organizzazione e reparto, rate limit, bucket privato, hash SHA-256 e audit minimale.
- Soltanto ruoli owner, admin e professional possono approvare/esportare; assistant e read_only non hanno il permesso dedicato.
- L'approvazione richiede `humanApproved: true`, un documento originale con antivirus `clean` ed estrazione `completed`, testo limitato e lingua ammessa. Il contenuto viene archiviato in storage privato e associato a una versione immutabile.
- L'esportazione rilegge la versione dal server, verifica tenant, reparto, stato del documento, percorso storage e SHA-256. Il client non può inviare testo libero direttamente all'endpoint di esportazione.
- Il renderer crea una pagina HTML autonoma, senza script, font remoti, immagini, analytics o richieste esterne; il contenuto è escapato e il browser gestisce la stampa/«Salva come PDF» per conservare il supporto alle lingue Unicode.
- Nessun invio automatico email/WhatsApp e nessun link pubblico o URL firmato condivisibile. L'operatore stampa o salva localmente e consegna in presenza o tramite un portale autenticato già approvato dal titolare.

## Requisiti tecnici residui per il rilascio

- Endpoint server-side autenticato, con sessione attiva, membership dello studio e permesso specifico di lettura/esportazione.
- Controllo server-side che il professionista appartenga allo studio proprietario del documento e sia autorizzato a esportarlo.
- Il PDF deve essere costruito esclusivamente a partire dall'ID di una versione immutabile già approvata; non accettare dal client un testo libero presentato come approvato.
- Verificare che il documento sorgente sia pulito da malware e che OCR/AI abbiano completato i controlli previsti prima della generazione.
- Risposte senza cache condivisa; TLS; storage privato; URL firmati brevi solo se indispensabili e non pubblici; nessun URL permanente o indicizzabile.
- Niente analytics o pixel di terze parti sul flusso di generazione/consegna.
- Audit minimale: organizzazione, attore, ID versione, evento di generazione/esportazione, timestamp ed esito. Non registrare testo, diagnosi, contenuto PDF o recapiti in chiaro nell'audit.
- Nome file generico e privo di identificativi o dettagli clinici; metadati PDF ripuliti dai campi non necessari.
- Rate limit, limiti dimensione, protezione CSRF dove applicabile, validazione MIME/estensione, gestione errori senza esporre contenuto.
- Cancellazione dei file temporanei verificabile; la cancellazione delle copie locali già scaricate dal paziente non è tecnicamente garantibile.

## Canale di consegna

Per l'MVP implementato il canale digitale di invio non esiste: il sistema consegna il file al professionista autenticato, che lo salva o stampa e lo consegna personalmente al paziente secondo le procedure dello studio. Eventuale invio remoto dovrà essere un'integrazione separata, non attiva, con portale autenticato e approvazione del titolare/DPO. Non usare email ordinaria o messaggistica consumer come default.

Questa specifica non sceglie in automatico email, WhatsApp o altri canali. Prima di attivare la consegna occorre documentare chi è il titolare, come viene verificato il destinatario, se il canale è autenticato e sotto controllo dello studio, protezione durante trasmissione e accesso, gestione di errori/inoltri/dispositivi condivisi, eventuali secondi fattori, alternative accessibili, retention e incident response.

## Test obbligatori con dati sintetici

I test unitari del renderer sono in `src/server/medora/patient-pdf.test.ts`; coprono escaping XSS, lingue RTL, fallback dei parametri e assenza di risorse remote. Non sostituiscono i test d'integrazione Supabase o il collaudo browser/stampa.


- utente non autenticato: export negato;
- membro di altro studio: export negato;
- ruolo senza permesso: export negato;
- documento in quarantena/non pulito: export negato;
- bozza non approvata: export negato;
- versione approvata: PDF corrispondente esattamente alla versione approvata;
- modifica successiva della bozza: non altera una versione già approvata;
- verifica metadati, nome file, cache, header, log e assenza di contenuti clinici non necessari;
- cancellazione dei file temporanei e gestione degli errori;
- test browser desktop/mobile, leggibilità, stampa e accessibilità;
- test del canale di consegna separato, scelto e autorizzato dal titolare.

## Stato e criteri di rilascio

- QR: **ritirato dal flusso MVP, flag sempre disabilitato**.
- Generazione PDF: **anteprima di stampa e salvataggio PDF dal browser implementati**; verificare resa su browser/dispositivi supportati e test di stampa.
- Consegna: **download/stampa riservati al professionista implementati**; consegna manuale secondo procedura dello studio. Invio remoto non implementato.
- Dati sanitari reali: **NO-GO** fino a chiusura documentata dei gate applicabili e approvazione del titolare con revisione privacy/legale.

Questa specifica è un requisito di prodotto e sicurezza, non una certificazione né un parere legale.

## Riferimenti ufficiali da considerare

- Garante per la protezione dei dati personali, FAQ «Referti online»: per la consegna via email il referto va allegato e il file protetto, ad esempio con password; per la consultazione online sono indicati HTTPS e autenticazione forte. Le indicazioni si riferiscono ai servizi di refertazione online e vanno applicate/interpretate sul caso concreto: https://www.garanteprivacy.it/faq/referti-online
- Garante Privacy, Linee guida in tema di referti online: prevedono anche la convalida dell'indirizzo email per evitare invii a destinatari diversi e la protezione del file con password/chiave comunicata tramite canale differente, secondo lo scenario descritto: https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/1630271

Questi riferimenti rafforzano il requisito: non basta produrre un PDF; occorre controllare il destinatario e proteggere il canale/file secondo il contesto e le indicazioni applicabili. La scelta finale spetta al titolare con il proprio DPO/consulente.
