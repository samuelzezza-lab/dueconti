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

## Verifica effettiva dei progetti Storage — 18 dicembre 2026

Controllo eseguito sui due progetti Supabase collegati:
- `eivmktaoxyynjhhwmeri`
- `cetoufgylarhsvjbmbxb`

Su entrambi:
- i tre bucket `sanita360-private-documents`, `sanita360-document-quarantine` e `sanita360-deletion-ledger` esistono e risultano `public=false`;
- documenti e quarantena hanno limite 15 MiB e allowlist MIME coerente con i formati gestiti; il ledger ha limite 1 MiB e accetta solo JSON;
- `storage.objects` ha RLS attivo;
- non esistono policy RLS che concedano accesso diretto agli oggetti;
- le prove di lettura con ruolo `anon` e `authenticated` hanno restituito zero oggetti visibili.

**Interpretazione:** il percorso client diretto è chiuso e i bucket sono privati. Il backend usa il ruolo privilegiato per le operazioni autorizzate: la protezione di quella chiave, la configurazione reale di cifratura/backup/località e i test di restore restano da verificare separatamente. La verifica non dimostra ancora un test completo di upload, quarantena, scansione, download e cancellazione con file sintetici.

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
