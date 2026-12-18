# Audit tecnico — cancellazione documenti, OCR e QR

**Data verifica:** 18 dicembre 2026  
**Ambienti osservati:** Supabase principale `eivmktaoxyynjhhwmeri` e staging `cetoufgylarhsvjbmbxb`  
**Ambito:** sola verifica di lettura; nessun documento o file reale è stato eliminato.

## Esito sintetico

La cancellazione ordinaria del documento è già implementata nell'API server-side. Il percorso verifica la sessione, l'appartenenza allo studio e il ruolo, raccoglie i riferimenti dei file originali, del testo estratto e delle versioni paziente, revoca i QR e le sessioni paziente, rimuove gli oggetti dal bucket privato tramite Storage API e solo dopo finalizza la cancellazione delle righe nel database.

Questo è un buon flusso di base, ma non chiude ancora l'intero ciclo di vita: restano da realizzare e provare la pulizia dei caricamenti interrotti/orfani, la protezione dai ripristini di backup che riportino in vita metadati cancellati, la retention approvata e i test end-to-end con guasti simulati.

## Evidenze verificate

### Percorso di cancellazione applicativo

File esaminato: `src/app/api/medora/documents/[documentId]/route.ts`.

- Richiede un token Bearer, verifica l'utente presso Supabase Auth e controlla che la sessione Sanità360 sia ancora attiva.
- Risolve l'organizzazione e il permesso `documents:delete`; il controllo non si basa soltanto sull'ID inviato dal client.
- Recupera il documento limitandosi all'organizzazione autorizzata.
- Recupera al massimo 501 versioni collegate e blocca oltre 500.
- Costruisce i percorsi dei file originali, OCR e versioni con `collectSafeDocumentObjectKeys`, che rifiuta chiavi fuori dal prefisso organizzazione/documento e percorsi non validi.
- Scrive un evento di audit prima di iniziare la cancellazione.
- Revoca separatamente QR non utilizzati e sessioni paziente già aperte.
- Rimuove i file dal bucket `sanita360-private-documents` con `storage.from(...).remove(...)` e, dopo aver elencato in modo limitato e verificato il prefisso dello stesso documento, rimuove anche eventuali residui dal bucket `sanita360-document-quarantine`.
- Solo dopo la rimozione dei file chiama `complete_document_deletion` per cancellare QR, versioni e documento nel database.
- Se la rimozione Storage fallisce, conserva i metadati per consentire un nuovo tentativo. Se la finalizzazione database fallisce dopo la rimozione Storage, restituisce errore e permette un nuovo tentativo sul record ancora presente.

### Funzione database

La funzione `medora.complete_document_deletion`:
- è `SECURITY DEFINER` con `search_path` fissato;
- verifica che l'utente sia membro attivo owner/admin/professional dell'organizzazione;
- blocca la cancellazione se restano QR non revocati o sessioni paziente non revocate;
- elimina QR, versioni paziente e documento nella stessa transazione;
- registra un evento di audit con soli conteggi e stato della revoca, non con testo clinico;
- è eseguibile da `service_role`, non dai ruoli client.

Le chiavi Storage vengono raccolte e rimosse dalla route applicativa, non dalla funzione SQL. I parametri numerici della funzione sono conteggi di audit e non costituiscono una prova autonoma che i file siano stati rimossi: la garanzia dipende dal corretto ordine della route.

### QR e dati temporanei

La funzione `medora.revoke_patient_qr_share` revoca un codice non consumato o la sessione paziente già creata. La funzione `claim_patient_qr` imposta monouso, scadenza della sessione a 30 minuti e revoca il QR originario dopo la presa in carico.

Il job giornaliero `medora.cleanup_expired_ephemeral_data()` elimina:
- stati OAuth scaduti da oltre 24 ore;
- QR scaduti da oltre 30 giorni, purché la sessione paziente sia assente o già scaduta;
- limiti di richiesta inattivi da oltre 48 ore.

Il job non cancella oggetti Storage, documenti o testo OCR. La retention di 30 giorni dei record QR deve essere confermata dal titolare e motivata nella policy definitiva.

### Archivi Storage e dati presenti al momento del controllo

Sono presenti due bucket privati:
- `sanita360-private-documents`;
- `sanita360-document-quarantine`.

Entrambi hanno limite file di 15 MiB e tipi MIME ammessi espliciti. La query di inventario non ha restituito oggetti nei due bucket al momento del controllo. Non sono stati quindi eliminati dati live né usati documenti reali per i test.

## Verifica aggiuntiva su principale e staging

Il controllo in sola lettura del 18 dicembre 2026 ha confermato su entrambi i progetti: stato `ACTIVE_HEALTHY`, regione `eu-west-1`, PostgreSQL 17; zero righe in `medora.documents`, `medora.patient_message_versions` e `medora.qr_shares`; zero oggetti nei due bucket Sanità360. Tutte le 24 tabelle dello schema `medora` osservate hanno RLS attiva e `FORCE ROW LEVEL SECURITY`. È stato osservato su entrambi il job `sanita360_ephemeral_cleanup`, schedulato ogni giorno alle 03:30 UTC, che richiama soltanto `medora.cleanup_expired_ephemeral_data()`.

Questi conteggi sono una fotografia puntuale, non un test di cancellazione né una prova di assenza di copie nei sistemi esterni.

## I quattro interventi richiesti — stato al 18 dicembre 2026

### 1. Pulizia automatica degli oggetti orfani

Aggiunto `infra/medora/cleanup-orphaned-storage.mjs` e il workflow programmato `.github/workflows/sanita360-storage-cleanup.yml`.

- Ogni esecuzione confronta l'inventario completo dei documenti e delle versioni con entrambi i bucket privati.
- Considera soltanto oggetti non referenziati e più vecchi di almeno 24 ore; gli oggetti recenti o privi di data verificabile vengono conservati.
- Limite di 500 cancellazioni per esecuzione, inventario massimo di 100.000 oggetti, cancellazione tramite Storage API, nessuna chiave file nei log.
- La modalità predefinita è dry-run; il workflow giornaliero esegue prima l'inventario e poi la pulizia. L'avvio effettivo è subordinato alla configurazione dei segreti GitHub `SANITA360_SUPABASE_URL` e `SANITA360_SUPABASE_SERVICE_ROLE_KEY`. Questi segreti non sono stati creati né letti da questa sessione: finché non vengono configurati il job programmato non può operare.
- Nessuna pulizia è stata eseguita sui dati live in questa sessione.

### 2. Registro di cancellazione resistente ai ripristini

Aggiunto il bucket privato `sanita360-deletion-ledger`, escluso intenzionalmente dall'esportazione dei backup Storage. La route di cancellazione ora segue quest'ordine: elimina i file, scrive un tombstone minimo nel ledger, finalizza la cancellazione del database. Se il ledger non è scrivibile, il record DB resta disponibile per riprovare.

La migrazione `sanita360_deletion_ledger_restore_reconciliation` è stata applicata con esito positivo sia al progetto principale sia allo staging. Il bucket è stato verificato privato. Il ledger contiene solo versione schema, UUID dello studio/documento e data di cancellazione; non contiene nomi, referti, testo OCR o output AI.

Aggiunto `infra/medora/backup/reconcile-deletion-ledger.mjs`. La procedura di restore ora richiede le credenziali del progetto sorgente per leggere il ledger e, dopo il ripristino DB e Storage, elimina dal progetto isolato file originali/OCR/versioni e metadati corrispondenti. L'esecuzione richiede una conferma esatta del progetto di destinazione. Il ledger deve essere conservato almeno quanto il più vecchio backup che potrebbe essere ripristinato; la retention finale va approvata dal titolare.

### 3. Test dei guasti e dei confini tra studi

Aggiunti test automatici per:
- ordine obbligatorio Storage → tombstone → database;
- errore Storage senza passare alle fasi successive;
- errore ledger senza cancellare i metadati;
- errore DB con tombstone conservato e retry;
- rifiuto di chiavi Storage appartenenti a un altro studio o contenenti traversal;
- pulizia orfani in dry-run e apply, oggetti recenti conservati, inventario DB incompleto che blocca ogni cancellazione;
- replay tombstone nel restore, cancellazione dei file prima del database e conferma esplicita della destinazione.

La CI è stata aggiornata per eseguire questi test con Node.js. Fino a quando la run GitHub non risulta conclusa con successo, i test sono aggiunti ma non vanno dichiarati verdi.

### 4. Inventario delle copie temporanee, OCR, AI, cache e log

Verifiche sul codice:
- Il servizio OCR/antivirus riceve il file in memoria, crea una cartella temporanea con permessi limitati e la elimina nel blocco `finally` al termine della richiesta.
- Aggiunta pulizia periodica e all'avvio delle cartelle temporanee `sanita360-scan-*` più vecchie di un'ora, per recuperare residui lasciati da arresti anomali del processo.
- Il servizio scanner restituisce `Cache-Control: no-store`; non scrive intenzionalmente il testo estratto o i byte del documento nei log applicativi.
- Il gateway AI usa `cache: no-store`, non registra prompt, contenuti, risposte o credenziali; le tabelle di audit e consumo salvano solo metadati operativi (tipo attività, modello, conteggi, dimensioni), non il testo del paziente.
- Le risposte AI sono consegnate al browser e non vengono persistite dal gateway in una tabella di output. Il testo OCR persistente resta nel bucket privato e viene rimosso dalla cancellazione documento.
- I gate del provider AI restano disattivati: non è stata autorizzata alcuna elaborazione reale né verificata l'assenza di conservazione presso provider esterni.

**Limiti ancora aperti:** non è stato eseguito un audit indipendente dei log del provider OCR/hosting, dei log Cloudflare, della telemetria Supabase, dei backup off-site e delle retention effettive dei provider. Il controllo del codice non dimostra l'assenza di copie presso fornitori o in backup. La documentazione contrattuale, le retention e i trasferimenti devono essere verificati con i fornitori e approvati dal titolare.

## Lacune residue non risolte dai quattro interventi

1. Il job automatico non può partire finché non sono configurati i due segreti GitHub richiesti.
2. Non è stato eseguito un restore reale su ambiente isolato con dati sintetici e ledger; il codice e i test sono predisposti, ma manca una prova operativa end-to-end.
3. Non è stata approvata dal titolare la retention distinta per originali, OCR, output, QR, audit, log e backup.
4. I log esterni e la conservazione dei provider non sono verificati da un audit indipendente.
5. La cancellazione da backup immutabili non è immediata: il tombstone impedisce la ricomparsa dopo restore, ma le copie archiviate scadono secondo la retention del backup e non sono cancellate retroattivamente.



## Fonti tecniche

- Supabase Storage: gli oggetti vanno eliminati tramite Storage API, non cancellando righe SQL da `storage.objects`: https://supabase.com/docs/guides/storage/management/delete-objects
- Supabase Backups: i backup DB non includono i file Storage; un restore può ripristinare lo stato del database a un punto precedente: https://supabase.com/docs/guides/platform/backups

**Conclusione:** la cancellazione ordinaria di un documento è implementata a livello applicativo, ma la cancellazione completa nel tempo non è ancora dimostrata. I gate AI e QR restano disattivati e i dati sanitari reali restano vietati fino alla chiusura delle lacune e all'approvazione del titolare.
