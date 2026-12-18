# WorkPilot AI — registro sicurezza archiviazione privata

## Architettura presente nel codice

- Bucket documenti privato: sanita360-private-documents.
- Bucket quarantena privato: sanita360-document-quarantine.
- Upload disabilitato di default e subordinato al flag MEDORA_DOCUMENT_UPLOAD_ENABLED.
- Limite upload applicativo: 15 MB.
- Controllo formato tramite firma del file, non solo estensione o MIME dichiarato.
- Scansione antivirus prima dell'attivazione.
- Estrazione del testo separata e conservata in area privata.
- Il testo estratto viene scaricato solo dopo autenticazione, sessione attiva, permessi e controllo reparto.
- Il download applicativo è limitato in dimensione e decodificato come UTF-8 rigoroso.
- Cancellazione documento: revoca QR, rimozione oggetti privati, tombstone e finalizzazione DB.

## Controlli da verificare sul progetto Storage reale

- confermare che entrambi i bucket siano privati;
- verificare le policy storage.objects e i grant effettivi;
- verificare che anon e authenticated non possano leggere gli oggetti;
- verificare che soltanto il backend autorizzato possa usare service_role;
- verificare cifratura a riposo, località, backup e accesso amministrativo;
- verificare log e telemetria del provider senza contenuti documentali;
- provare restore e cancellazione anche di oggetti orfani.

## Controlli prima di abilitare upload

- scanner aggiornato e isolato;
- timeout e limiti di memoria/cpu configurati;
- formati non supportati rifiutati;
- nessun URL pubblico o signed URL non necessario;
- test di traversal e manipolazione delle object key;
- controllo cross-tenant e cross-reparto;
- gestione di errori parziali e pulizia quarantena;
- retention approvata dal titolare e procedura di cancellazione verificata.

## Limiti

La presenza di codice e migrazioni non prova la configurazione effettiva dei bucket, delle policy, delle regioni o dei backup nel tenant cloud. Queste evidenze devono essere raccolte dall'account reale e verificate indipendentemente.
