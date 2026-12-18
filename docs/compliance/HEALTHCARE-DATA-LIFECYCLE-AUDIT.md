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
- Rimuove i file dal bucket `sanita360-private-documents` con `storage.from(...).remove(...)`.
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

## Lacune ancora aperte

1. **Oggetti orfani e caricamenti interrotti.** L'upload passa dalla quarantena e poi archivia originale e testo estratto. Se il processo si interrompe dopo un upload e prima della registrazione/eliminazione, può rimanere un oggetto senza riga documento. La cancellazione ordinaria non può trovare un oggetto di quarantena non registrato. Serve un processo periodico server-side che confronti oggetti più vecchi di una soglia di sicurezza con i riferimenti DB, elimini soltanto orfani verificati e registri l'esito senza conservare nomi o contenuti clinici.
2. **Ripristino dei backup.** Un ripristino DB precedente può riportare metadati di un documento che era stato cancellato dopo il backup. Serve una procedura post-restore che applichi un registro di cancellazioni indipendente dal database ripristinato, verifichi i riferimenti Storage e impedisca che un documento cancellato torni accessibile. Non dichiarare cancellazione immediata dai backup.
3. **Test dei guasti.** Non è stato eseguito in questa verifica un test automatizzato con Storage failure, timeout, retry, revoca QR, accesso cross-tenant e finalizzazione DB fallita.
4. **Retention definitiva.** Non risultano ancora approvati dal titolare tempi distinti per originali, OCR, output, QR, audit, log e backup.
5. **Altri artefatti applicativi.** Questa verifica ha coperto documenti, OCR salvato, versioni paziente e QR. Non è ancora dimostrato che ogni output temporaneo di altre funzioni AI, cache, code, log applicativi e provider sia inventariato e governato dallo stesso ciclo di vita.
6. **Quarantena.** Il codice rimuove il file di quarantena nei percorsi di errore ordinari, ma non è stata dimostrata la pulizia automatica di residui causati da crash, timeout o terminazione del processo.

## Prossimi interventi tecnici

- Aggiungere una pulizia programmata e sicura degli oggetti orfani in entrambi i bucket, con modalità dry-run, soglia minima di anzianità, confronto con documenti e versioni, limiti per esecuzione e log solo metadati.
- Aggiungere un registro di cancellazione resistente ai restore, esterno al database ripristinabile, o una procedura equivalente controllata e documentata.
- Automatizzare test con storage finto e database di test: successo, ripetizione idempotente, fallimento Storage, fallimento DB dopo Storage, QR non revocato, sessione paziente attiva, utente non autorizzato e tenant diverso.
- Verificare che ogni funzione di generazione AI non persista output o cache fuori dalle tabelle e bucket inventariati.
- Aggiornare DPA, policy di conservazione e playbook di ripristino con i tempi reali dei fornitori.

## Fonti tecniche

- Supabase Storage: gli oggetti vanno eliminati tramite Storage API, non cancellando righe SQL da `storage.objects`: https://supabase.com/docs/guides/storage/management/delete-objects
- Supabase Backups: i backup DB non includono i file Storage; un restore può ripristinare lo stato del database a un punto precedente: https://supabase.com/docs/guides/platform/backups

**Conclusione:** la cancellazione ordinaria di un documento è implementata a livello applicativo, ma la cancellazione completa nel tempo non è ancora dimostrata. I gate AI e QR restano disattivati e i dati sanitari reali restano vietati fino alla chiusura delle lacune e all'approvazione del titolare.
