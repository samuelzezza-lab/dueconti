# Sanità360 — guida operativa per provare il ripristino su un ambiente isolato

**Scopo:** dimostrare che una copia di sicurezza cifrata può essere recuperata su un progetto Supabase separato, senza sovrascrivere il progetto principale.  
**Stato:** procedura pronta; prova reale non ancora eseguita.  
**Regola:** non usare dati sanitari reali finché il titolare non ha approvato il trattamento e l'ambiente di prova.

## 1. Che cosa serve

La persona che amministra gli account deve preparare, senza inviare password o chiavi in chat:

- una copia di backup Sanità360 prodotta da `create-encrypted-backup.sh`;
- il relativo file `.sha256`;
- la chiave privata AGE corrispondente al destinatario usato per cifrare il backup;
- un nuovo progetto Supabase dedicato esclusivamente alla prova, distinto dal progetto principale e dallo staging già esistente;
- la connessione PostgreSQL e la chiave server del progetto di destinazione;
- l'accesso al progetto sorgente per leggere il registro delle cancellazioni;
- i programmi `age`, `psql`, `node`, `tar` e `sha256sum`.

Non caricare le chiavi in GitHub, non inserirle nei file del repository e non inviarle via chat. Usare un computer fidato e variabili d'ambiente temporanee o un secret manager.

## 2. Creare una copia coerente

Prima della copia, il responsabile operativo deve pianificare una breve finestra in cui non vengono modificati documenti o appuntamenti. Il backup rifiuta di partire se non è confermato esplicitamente che le scritture sono state fermate.

### Area temporanea senza persistenza su disco

I dump SQL e gli oggetti Storage in chiaro vengono temporaneamente estratti prima della cifratura. Per impedire che questi file finiscano su un normale filesystem o nello swap, gli script ora rifiutano di partire se `SANITA360_SECURE_TMPDIR` non punta a un mount `tmpfs` con opzione `noswap`. Il mount deve essere preparato dall'amministratore sul computer fidato, con spazio RAM sufficiente e senza dati preesistenti. Non usare una normale cartella `/tmp` o un disco persistente.

Verificare il mount con:

```bash
findmnt --noheadings --output FSTYPE,OPTIONS --target "$SANITA360_SECURE_TMPDIR"
```

L'output deve indicare `tmpfs` e l'opzione `noswap`. Se il sistema non supporta o non consente questa configurazione, non eseguire il backup/ripristino su quel sistema: predisporre un host sicuro adeguato. La cartella di destinazione dell'archivio cifrato (`BACKUP_DIR`) deve invece essere persistente, privata e separata dall'area temporanea.

Impostare localmente le variabili richieste dallo script:

- `SUPABASE_DB_URL`: connessione PostgreSQL del progetto sorgente;
- `SUPABASE_DB_PROJECT_REF`: identificativo del progetto sorgente;
- `SUPABASE_URL`: URL del progetto sorgente;
- `SUPABASE_SERVICE_ROLE_KEY`: chiave server del progetto sorgente;
- `AGE_RECIPIENT`: destinatario pubblico AGE;
- `BACKUP_DIR`: cartella privata in cui salvare la copia;
- `BACKUP_QUIESCED=YES`: solo dopo aver effettivamente fermato le scritture.
- `SANITA360_SECURE_TMPDIR`: percorso del mount `tmpfs,noswap` verificato sopra.

Eseguire:

```bash
bash infra/medora/backup/create-encrypted-backup.sh
```

Conservare insieme l'archivio cifrato e il suo file `.sha256`. Copiare entrambi in una posizione sicura separata dal progetto sorgente.

## 3. Preparare il progetto di destinazione

Creare un nuovo progetto Supabase per la prova. Non usare il progetto principale e non usare lo staging esistente senza autorizzazione esplicita.

Prima di procedere, verificare che il progetto di destinazione sia vuoto: nessun utente, nessun dato applicativo e nessun oggetto Storage. Lo script ripete il controllo con `restore-target-empty.sql` e interrompe la procedura se trova dati.

Il progetto di destinazione deve avere un identificativo diverso dal progetto sorgente.

## 4. Eseguire il ripristino

Impostare localmente queste variabili:

- `BACKUP_ARCHIVE`: percorso dell'archivio cifrato;
- `AGE_IDENTITY_FILE`: percorso della chiave privata AGE;
- `SUPABASE_DB_URL`: connessione PostgreSQL del progetto di destinazione;
- `SUPABASE_DB_PROJECT_REF`: identificativo del progetto di destinazione;
- `SUPABASE_URL`: URL del progetto di destinazione;
- `SUPABASE_SERVICE_ROLE_KEY`: chiave server del progetto di destinazione;
- `SOURCE_LEDGER_SUPABASE_URL`: URL del progetto sorgente che contiene il registro cancellazioni;
- `SOURCE_LEDGER_SERVICE_ROLE_KEY`: chiave server del progetto sorgente;
- `RESTORE_TARGET_ENV=isolated`;
- `SANITA360_SECURE_TMPDIR`: percorso del mount `tmpfs,noswap` usato per la decifratura temporanea.
- `SANITA360_SECURE_TMPDIR`: percorso del mount `tmpfs,noswap` usato per decifrare e ricostruire temporaneamente i file.
- `RESTORE_CONFIRM=RESTORE_TO_<identificativo-progetto-destinazione>`.

Eseguire:

```bash
bash infra/medora/backup/restore-encrypted-backup.sh
```

Lo script controlla l'identità del progetto sorgente e di destinazione, verifica il checksum, controlla che il database di destinazione sia vuoto, decifra l'archivio, controlla i percorsi contenuti, ripristina database e Storage, applica la migrazione del registro cancellazioni e ripete sul progetto di destinazione le cancellazioni registrate nel progetto sorgente.

## 5. Controlli da registrare al termine

La prova può essere dichiarata superata solo se:

- lo script termina con codice 0;
- il database di destinazione contiene schema e dati attesi;
- i bucket e i file Storage attesi sono presenti;
- le cancellazioni registrate nel ledger sorgente risultano applicate alla destinazione;
- nessun documento cancellato ricompare dopo il ripristino;
- il progetto sorgente è rimasto invariato;
- utenti Auth e password vengono reinvitati/reimpostati: non sono inclusi nel backup;
- vengono annotate data, commit, identificativi dei due progetti, checksum, esito e durata, senza registrare chiavi o contenuti dei documenti.

Dopo la prova, il progetto temporaneo deve essere conservato solo per il tempo necessario alla verifica e poi eliminato secondo una decisione documentata del titolare. Prima della cancellazione, salvare solo evidenze tecniche non contenenti dati personali.

## 6. Limiti della prova

La prova su un progetto isolato dimostra il funzionamento della procedura per quello specifico backup e quelle specifiche versioni. Non dimostra da sola:

- che i backup futuri siano sempre completi;
- che il provider mantenga tutte le copie entro una regione;
- che i tempi RPO/RTO siano adeguati;
- che la cancellazione da backup e log avvenga entro i tempi contrattuali;
- che il sistema abbia superato un penetration test indipendente;
- che Sanità360 sia automaticamente conforme al GDPR o idoneo per ASL/ospedali.

Il backup contiene dati del progetto: anche se cifrato, deve essere gestito come informazione riservata e secondo le istruzioni del titolare.
