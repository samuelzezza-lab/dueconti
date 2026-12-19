# SUPERATO — flusso QR ritirato dalla roadmap MVP

Decisione del 19 dicembre 2026: Sanità360 non userà il QR come modalità standard di consegna al paziente. Il QR rimane disabilitato e questo file è conservato soltanto come documentazione storica dell'implementazione; non sviluppare nuove funzionalità sulla base di questa specifica e non riattivare il relativo feature flag.

La modalità prevista è generare un PDF da una versione revisionata e approvata dal professionista, poi consegnarlo attraverso un canale sicuro definito con il titolare. La generazione PDF e il canale di consegna richiedono ancora implementazione e test; non sono dichiarati già operativi.

Nuova specifica: [PDF paziente — flusso di approvazione e consegna](../../../docs/privacy/PDF-PAZIENTE-FLUSSO-E-CONTROLLI.md).

---

# Medora — consegna al paziente tramite QR monouso

**Stato: upload/OCR privato, bozza AI, approvazione esplicita del professionista, versione immutabile, QR monouso e pagina paziente presenti nel codice. Non attivare con dati reali finché scanner e AI privati non sono distribuiti e verificati e l'informativa del titolare/DPO non è approvata.**

## Esperienza prevista

1. Il professionista carica il documento: antivirus privato e OCR estraggono il testo e i riferimenti pagina.
2. Il professionista seleziona la lingua del paziente e genera una bozza con Documenti AI. Può correggerla; deve poi spuntare la conferma di revisione e premere **«Approva e salva versione per QR»**. Il server conserva la versione immutabile nel bucket privato, registra l'approvatore e scrive l'audit. La lingua è già impostata dal professionista: il paziente non deve scegliere tra lingue diverse.
3. Il professionista genera un QR casuale monouso, valido per 10 minuti (massimo consentito: 30 minuti). Il QR contiene solo un URL con token casuale nel frammento `#` (non viene inviato nella richiesta HTTP); non contiene testo, nome, diagnosi o documento.
4. Il paziente inquadra il QR e apre una pagina web senza installare un'app. Il server individua lo studio proprietario del codice e mostra la sua informativa, non un testo globale condiviso tra studi.
5. Il paziente dichiara di essere il destinatario previsto e conferma di aver letto l'informativa dello studio. Il server consuma il QR con un aggiornamento atomico solo se la versione dell'informativa è ancora quella corrente per quello studio; registra la versione presa visione e rilascia una sessione di lettura separata, valida al massimo 30 minuti.
6. Quando il server conferma la consegna, Medora rimuove il QR dallo schermo del professionista. Se nessuno lo usa, il QR scade e viene rimosso automaticamente.
7. Il paziente legge il testo e può premere **«Stampa o salva una copia»**. Dal dialogo di stampa può salvarlo come PDF sul telefono; la copia locale resta sul dispositivo finché il paziente non la elimina. Il pulsante è disponibile durante la sessione temporanea.
8. Il link temporaneo e la sessione online scadono. Il documento originale e le traduzioni approvate restano nell'archivio dello studio solo secondo la retention configurata e gli obblighi applicabili: non vengono conservati online per sempre per impostazione predefinita.

## Regole di sicurezza

- La lingua è scelta dal professionista prima della generazione del QR; il paziente non deve selezionare una lingua.
- Non generare una traduzione al momento della scansione: il professionista deve aver già approvato la versione linguistica prima della condivisione.
- Non mettere dati personali o sanitari nel QR o nel link. Il token è collocato nel frammento `#`, così il browser non lo invia al server nella richiesta HTTP; la pagina lo rimuove dalla cronologia visibile dopo il claim.
- Conservare nel database solo l'hash del token QR e della sessione, mai i token in chiaro.
- Il primo utilizzo valido vince: la migrazione 0005 definisce una funzione SQL atomica che aggiorna una sola riga e restituisce il riferimento al contenuto. Due scansioni simultanee non devono ottenere entrambe accesso.
- Dopo la conferma, il QR è revocato; il token paziente separato permette la lettura e il download per un massimo di 30 minuti.
- Cookie sessione: Secure, HttpOnly, SameSite=Strict; nessun token paziente in URL, referrer, analytics o log.
- Pagina paziente: no-store, no-referrer, niente pixel/analytics/terze parti e contenuto minimo.
- Il professionista deve poter revocare manualmente il QR prima della scansione.
- La copia scaricata dal paziente è un file locale e non può essere cancellata da Medora da remoto. La pagina deve spiegare al paziente che deve custodirla e cancellarla quando non serve più.
- La cancellazione del QR non cancella automaticamente il documento sorgente o le traduzioni approvate. Retention e cancellazione dei contenuti sono regole distinte, da definire con lo studio e il DPO.
- Conservare solo un evento di audit minimale (consegna, ora, lingua, identificativo tecnico), senza copiare il testo sanitario.

## Perché il testo non deve restare online per sempre

La soluzione più equilibrata è: QR monouso, pagina temporanea e download volontario del paziente. In questo modo il paziente può conservare il documento senza lasciare un collegamento permanente a informazioni sanitarie su un server. Se il paziente perde la copia, lo studio può preparare e condividere un nuovo QR dopo aver verificato la richiesta e l'identità secondo la propria procedura.

## Implementazione presente nel repository

- `GET /api/medora/qr-shares`: elenca solo documenti con `scan_status=clean`, versioni linguistiche approvate e stato minimale delle ultime condivisioni; richiede sessione Supabase, membership attiva e permesso `qr:create`.
- `POST /api/medora/qr-shares/versions`: riceve solo testo esplicitamente approvato dal professionista, lo salva nel bucket privato, calcola SHA-256 e chiama il RPC `medora.create_patient_message_version`; l'approvazione è immutabile e genera audit.
- `POST /api/medora/qr-shares`: crea un token casuale monouso, conserva solo l'hash e associa il QR all'ultima versione immutabile approvata.
- Migrazione `0023_sanita360_patient_message_approval_rpc.sql`: crea la versione solo per un membro attivo con ruolo owner/admin/professional, blocca il documento sorgente durante l'incremento versione e scrive l'evento audit nella stessa transazione.
- Migrazione `0024_sanita360_organization_privacy_notices.sql`: archivia un'informativa per ogni studio, limita le modifiche a owner/admin, registra la versione SHA-256 e lega atomicamente il claim QR alla versione corrente dello stesso studio.
- `POST /api/medora/qr-shares/revoke`: revoca il QR non utilizzato o la sessione del paziente già aperta.
- `POST /api/medora/privacy-notice`: GET per membri dello studio e PUT per owner/admin; salva l'informativa specifica dello studio e registra una versione SHA-256 senza copiare il testo nell'audit.
- `POST /api/patient/qr/notice`: riceve il token nel body, individua lo studio del QR e restituisce esclusivamente l'informativa di quello studio; non mette il token in URL o query string.
- `POST /api/patient/qr/claim`: consuma il codice tramite funzione SQL atomica; verifica nuovamente in transazione la versione dell'informativa dello stesso studio, registra le dichiarazioni e rilascia un cookie HttpOnly/SameSite Strict.
- `GET /api/patient/qr/message`: restituisce soltanto la versione approvata legata alla sessione e ne verifica checksum e scadenza.
- `/patient/qr#<token>` e `/patient/qr`: pagina web paziente, senza app, noindex e no-referrer; dopo l'accesso rimuove il token dall'indirizzo e usa il cookie temporaneo.
- La schermata professionista genera il QR, aggiorna lo stato e consente la revoca della sessione attiva.

## Gate ancora necessari

- La pipeline upload/OCR e l'approvazione versione sono nel codice, ma il caricamento resta disattivato finché il container scanner aggiornato non è distribuito e la verifica end-to-end con file sintetici non è superata.
- Il testo informativo deve essere fornito e approvato dal titolare/DPO. Owner/admin lo configurano nell'Area personale dello studio; senza una versione valida il QR non viene creato e il portale paziente fallisce chiuso. La validazione tecnica non certifica la completezza legale dell'informativa.
- Il token QR viene trasportato nel frammento URL `#`, non nel path o nella query, quindi non viene trasmesso nelle richieste HTTP e non compare nei log HTTP standard. Verificare comunque eventuali log client-side e strumenti di osservabilità.
- Configurare e testare rate limiting, monitoraggio, alert e retention.
- Generazione PDF non ancora implementata; il paziente può stampare/salvare la pagina tramite le funzioni del browser.
- Test end-to-end su browser/mobile, concorrenza e revoca immediata da eseguire sull'ambiente di staging.
- Nessun deploy pubblico né autorizzazione all'uso di dati sanitari reali finché i gate sopra non sono superati.
