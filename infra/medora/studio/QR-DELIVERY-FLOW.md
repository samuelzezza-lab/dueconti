# Medora — consegna al paziente tramite QR monouso

**Stato: specifica e schema draft. Il flusso non è attivo e non deve essere usato con dati reali.**

## Esperienza prevista

1. Il professionista prepara il messaggio e le traduzioni nelle lingue necessarie.
2. Una persona qualificata rivede e approva ogni versione prima della condivisione.
3. Medora genera un QR casuale monouso, valido per 10 minuti (massimo consentito: 30 minuti). Il QR contiene solo un URL con token casuale; non contiene testo, nome, diagnosi o documento.
4. Il paziente inquadra il QR e apre una pagina web senza installare un'app.
5. Il paziente sceglie una delle lingue già approvate e preme **«Ho ricevuto il messaggio»**.
6. Il server consuma il QR con un aggiornamento atomico: revoca il QR, registra la lingua e rilascia una sessione di lettura separata, valida al massimo 30 minuti.
7. Il paziente legge il contenuto approvato. La sessione non è un link condivisibile e non è inserita nell'URL.
8. Medora rimuove il QR dallo schermo del professionista appena il server conferma la consegna. Se nessuno lo usa, il QR scade e viene rimosso.

## Regole di sicurezza

- Non generare una traduzione al momento della scansione: il professionista deve aver già approvato le versioni linguistiche.
- Non mettere dati personali o sanitari nel QR, nel link, nei parametri URL o nei log.
- Conservare nel database solo l'hash del token QR e della sessione paziente, mai i token in chiaro.
- Il primo utilizzo valido vince: la migrazione 0005 definisce una funzione SQL atomica che aggiorna una sola riga e restituisce il riferimento al contenuto. Due scansioni simultanee non devono ottenere entrambe accesso.
- Dopo il claim, il QR è revocato; il token paziente separato permette la lettura solo per un massimo di 30 minuti.
- Cookie sessione: Secure, HttpOnly, SameSite=Strict; nessun token paziente in URL, referrer, analytics o log.
- Pagina paziente: no-store, no-referrer, niente pixel/analytics/terze parti e contenuto minimo.
- Il professionista deve poter revocare manualmente il QR prima della scansione.
- La cancellazione del QR non cancella automaticamente il documento sorgente o le traduzioni approvate. Retention e cancellazione dei contenuti sono regole distinte, da definire con lo studio e il DPO.
- Conservare solo un evento di audit minimale (consegna, ora, lingua, identificativo tecnico), senza copiare il testo sanitario.

## Perché non eliminare subito tutto

Se si cancella anche il messaggio nel momento in cui il paziente conferma la ricezione, il paziente potrebbe non riuscire a leggerlo. Per questo Medora revoca subito il QR ma mantiene una sessione di lettura breve e separata. Il contenuto viene cancellato secondo la retention concordata, non in modo ambiguo al click.

## Gate prima dell'attivazione

Mancano ancora database dedicato, endpoint HTTP che invochino le funzioni SQL, sessione cookie, rate limit, monitoraggio, test di concorrenza sul provider, storage privato, policy di conservazione e verifica privacy/sicurezza. La funzione SQL è una bozza non applicata e richiede i ruoli tecnici dedicati. La migrazione SQL è una bozza non applicata.
