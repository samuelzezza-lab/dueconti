# Medora — consegna al paziente tramite QR monouso

**Stato: specifica e schema draft. Il flusso non è attivo e non deve essere usato con dati reali.**

## Esperienza prevista

1. Il professionista prepara il messaggio e seleziona la lingua del paziente (o le lingue necessarie se deve predisporre più versioni).
2. Medora prepara la versione nella lingua scelta; una persona qualificata rivede e approva il testo prima della condivisione. La lingua è già impostata dal professionista: il paziente non deve scegliere tra lingue diverse.
3. Il professionista genera un QR casuale monouso, valido per 10 minuti (massimo consentito: 30 minuti). Il QR contiene solo un URL con token casuale; non contiene testo, nome, diagnosi o documento.
4. Il paziente inquadra il QR e apre una pagina web senza installare un'app. Vede direttamente il messaggio nella lingua predisposta.
5. Il paziente preme **«Ho ricevuto il messaggio»**. Il server consuma il QR con un aggiornamento atomico: revoca il QR, registra l'evento di consegna e rilascia una sessione di lettura separata, valida al massimo 30 minuti.
6. Quando il server conferma la consegna, Medora rimuove il QR dallo schermo del professionista. Se nessuno lo usa, il QR scade e viene rimosso automaticamente.
7. Il paziente legge il testo e può premere **«Scarica una copia»** per conservarlo sul proprio telefono (preferibilmente come PDF). Il pulsante di download è disponibile durante la sessione temporanea; il file scaricato resta sul dispositivo del paziente finché non lo elimina.
8. Il link temporaneo e la sessione online scadono. Il documento originale e le traduzioni approvate restano nell'archivio dello studio solo secondo la retention configurata e gli obblighi applicabili: non vengono conservati online per sempre per impostazione predefinita.

## Regole di sicurezza

- La lingua è scelta dal professionista prima della generazione del QR; il paziente non deve selezionare una lingua.
- Non generare una traduzione al momento della scansione: il professionista deve aver già approvato la versione linguistica prima della condivisione.
- Non mettere dati personali o sanitari nel QR, nel link, nei parametri URL o nei log.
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

## Gate prima dell'attivazione

Mancano ancora database dedicato, endpoint HTTP che invochino le funzioni SQL, sessione cookie, rate limit, monitoraggio, test di concorrenza sul provider, storage privato, generazione PDF sicura, policy di conservazione e verifica privacy/sicurezza. La funzione SQL è una bozza non applicata e richiede i ruoli tecnici dedicati. La migrazione SQL è una bozza non applicata.
