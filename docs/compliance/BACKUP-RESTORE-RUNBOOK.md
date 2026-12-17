# Sanità360 — backup e ripristino

**Runbook operativo in bozza — non certifica che i backup siano attivi o che il restore sia già riuscito.**

## 1. Componenti da includere

| Componente | Metodo richiesto | Verifica |
|---|---|---|
| Database PostgreSQL | Backup gestito Supabase o \`pg_dump\` cifrato | checksum, schema, ruoli, migrazioni e conteggi |
| Supabase Storage privato | Export/download degli oggetti tramite API Storage | inventario oggetti, dimensioni e SHA-256 |
| Migrazioni | Repository Git e SHA approvato | replay completo su database vuoto |
| Secrets runtime | Secret manager separato, non Git | inventario nomi, proprietario, rotazione |
| OAuth Google/Microsoft | Non ripristinare token revocati senza nuova autorizzazione | riconnessione utente |
| DNS e Worker Cloudflare | configurazione versionata e dashboard export dove disponibile | smoke test e rollback |

## 2. Regole di sicurezza

- Non archiviare backup non cifrati su laptop, cartelle condivise o repository.
- Conservare le copie in un account/ambiente separato da quello di produzione.
- Limitare accesso, registrare chi scarica o ripristina e ruotare le credenziali dopo un incidente.
- Non esportare dati sanitari in strumenti di supporto o servizi non approvati.
- Non considerare \`storage.objects\` un backup dei file: i binari devono essere esportati tramite il servizio Storage.
- Non ripristinare sessioni utente o token OAuth; richiedere nuova autenticazione.
- Definire retention dei backup coerente con quella del Titolare e con i contratti.

## 3. Procedura backup database e Storage

È disponibile lo script operativo `infra/medora/backup/create-encrypted-backup.sh`. Richiede Supabase CLI, Node.js 22+, `age`, `tar` e `sha256sum`. Configurare le variabili nell'ambiente amministrativo protetto, senza inserirle in Git, chat o log:

```bash
export SUPABASE_DB_URL='[connection string percent-encoded]'
export SUPABASE_DB_PROJECT_REF='[project-ref sorgente]'
export SUPABASE_URL='https://[project-ref].supabase.co'
export SUPABASE_SERVICE_ROLE_KEY='[service role key]'
export AGE_RECIPIENT='age1...'
export BACKUP_DIR='/percorso/off-site-temporaneo'
# Solo dopo aver sospeso scritture su documenti e agenda durante l'intera esportazione:
export BACKUP_QUIESCED='YES'
bash infra/medora/backup/create-encrypted-backup.sh
```

Il processo richiede `BACKUP_QUIESCED=YES`: prima dell'avvio l'operatore deve mettere in sola lettura/sospendere le scritture su documenti e agenda e mantenerle sospese fino al completamento del dump DB e dell'export Storage. Senza questa conferma lo script si arresta. La procedura non crea da sola una modalità manutenzione applicativa. La chiave pubblica `AGE_RECIPIENT` cifra il backup; la corrispondente identity privata deve restare separata, protetta e accessibile solo agli addetti al ripristino. Il workspace temporaneo contiene dati in chiaro durante l'esportazione: eseguire solo su host con disco cifrato, accesso ristretto e pulizia sicura; lo script elimina la directory temporanea all'uscita ma non può garantire la sanitizzazione fisica del disco. Il file archive viene creato con `umask 077`; conservare archivio, checksum e identity age in domini di accesso separati.

Il dump usa `supabase db dump --db-url "$SUPABASE_DB_URL"` per ruoli, schema e dati; la CLI richiede `--db-url` quando si passa una connection string esplicita. La CLI esclude gli schemi gestiti Supabase (inclusi `auth` e `storage`); lo script esporta separatamente tutti gli oggetti Storage e ne registra dimensione e SHA-256. La documentazione ufficiale descrive i flag e i limiti del dump: <https://supabase.com/docs/reference/cli/supabase-db-dump> e <https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore>.



\`\`\`bash
umask 077
export PGPASSWORD="$SANITA360_DB_PASSWORD"
pg_dump --format=custom --no-owner --no-acl \
  --host="$SANITA360_DB_HOST" \
  --username="$SANITA360_DB_USER" \
  --dbname="$SANITA360_DB_NAME" \
  --file="sanita360-db-$(date -u +%Y%m%dT%H%M%SZ).dump"
unset PGPASSWORD
sha256sum sanita360-db-*.dump
\`\`\`

Cifrare il file prima di trasferirlo allo storage di backup. Il comando è un modello operativo: verificare versione PostgreSQL, estensioni, ruoli e permessi con il provider prima di usarlo in produzione.

## 4. Backup Storage

Per ciascun bucket:
1. ottenere l'elenco degli oggetti tramite API Storage autenticata;
2. scaricare i file con un processo che rispetti paginazione, retry e limiti;
3. calcolare SHA-256 e dimensione per ogni oggetto;
4. conservare manifest, bucket, object key e timestamp;
5. cifrare e caricare i file su storage separato;
6. verificare campioni di download e checksum.

Non copiare direttamente le righe di \`storage.objects\` aspettandosi di recuperare i binari.

## 5. Restore di prova

È disponibile `infra/medora/backup/restore-encrypted-backup.sh`. Richiede il file cifrato, il relativo checksum, l'identity privata age, una connessione DB e una service role key del progetto di destinazione. Il progetto target deve essere diverso da quello sorgente. Usare un progetto EU isolato e appena creato; il ripristino database non è una procedura da eseguire su produzione.

```bash
export BACKUP_ARCHIVE='/percorso/sanita360-[timestamp].tar.gz.age'
export AGE_IDENTITY_FILE='/percorso-protetto/age-identity.txt'
export SUPABASE_DB_URL='[connection string del progetto target]'
export SUPABASE_DB_PROJECT_REF='[project-ref target]'
export SUPABASE_URL='https://[project-ref-target].supabase.co'
export SUPABASE_SERVICE_ROLE_KEY='[service role key target]'
export RESTORE_CONFIRM="RESTORE_TO_${SUPABASE_DB_PROJECT_REF}"
export RESTORE_TARGET_ENV='isolated'
bash infra/medora/backup/restore-encrypted-backup.sh
```

Lo script richiede `RESTORE_TARGET_ENV=isolated` e una conferma legata all'identificativo esatto del target (`RESTORE_CONFIRM=RESTORE_TO_[project-ref-target]`), verifica il checksum, decripta in workspace temporaneo, rifiuta il ripristino sul progetto sorgente, rifiuta link e archivi oltre 6 GiB espansi, ripristina ruoli/schema/dati e poi ricrea bucket e oggetti Storage verificando SHA-256. Non ripristina utenti Auth, password hash, sessioni o token OAuth: gli utenti devono essere reinvitati e reimpostare la password. Un'esecuzione dello script non equivale a un restore riuscito: registrare output, tempi e verifiche funzionali.

Il restore deve essere effettuato prima su un ambiente isolato, mai direttamente su produzione.

1. creare un progetto/ambiente di ripristino nella regione approvata;
2. installare le estensioni e i ruoli richiesti;
3. ripristinare il dump database secondo le istruzioni Supabase/PostgreSQL;
4. applicare le migrazioni mancanti e confrontare lo SHA del repository;
5. verificare che l'export Storage abbia rifiutato directory di destinazione con symlink; il preflight locale abbia validato l'intero manifest, tutti i percorsi (rifiutando symlink e file non regolari), le dimensioni, i checksum e il totale byte prima di qualsiasi scrittura sul target; interrompere il restore al primo errore;
6. ripristinare gli oggetti Storage e confrontare i checksum;
7. verificare RLS, FORCE RLS, grants, funzioni SECURITY DEFINER e bucket privati;
8. verificare account, membership, agenda, documenti, QR, inviti, sessioni e audit con dati sintetici;
9. verificare che sessioni e token OAuth precedenti non siano riutilizzati;
10. eseguire smoke test anonimo e autenticato;
11. registrare tempi effettivi, errori, RPO/RTO e approvazione del responsabile.

## 6. Continuità e metriche

| Metrica | Valore |
|---|---|
| Frequenza backup DB | [da configurare e verificare] |
| Frequenza backup Storage | [da configurare e verificare] |
| Retention copie | [da approvare] |
| RPO | [da misurare] |
| RTO | [da misurare] |
| Ultimo restore riuscito | [non ancora verificato] |
| Responsabile operativo | [da nominare] |
| Destinazione off-site | [da configurare] |

Non dichiarare RPO/RTO o disponibilità prima di un test cronometrato. La pulizia cron dei dati effimeri non è un backup.

## 7. Stato attuale

- Migrazioni e schema sono versionati nel repository.
- Sono presenti due progetti Supabase EU (primary e staging), entrambi nell'organizzazione Supabase Free.
- Il piano Free non include backup automatici giornalieri gestiti da Supabase; l'export manuale/off-site è quindi un gate obbligatorio prima di dati reali.
- Script di export DB + Storage cifrato con age e script di restore protetto presenti in `infra/medora/backup/`; sintassi aggiunta alla CI, ma nessun backup è stato creato o trasferito off-site.
- Non è stato eseguito in questa sessione un backup completo di database e Storage.
- Non è stato eseguito un restore end-to-end.
- La presenza di due progetti nella stessa organizzazione non equivale a una copia di disaster recovery indipendente.
- Questo runbook è una procedura da completare con il titolare del servizio e il provider prima di accettare dati sanitari reali.
