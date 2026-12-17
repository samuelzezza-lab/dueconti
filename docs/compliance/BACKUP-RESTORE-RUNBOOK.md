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

## 3. Procedura backup database

Eseguire da un ambiente amministrativo controllato, con una connessione dedicata e senza stampare la connection string:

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

Il restore deve essere effettuato prima su un ambiente isolato, mai direttamente su produzione.

1. creare un progetto/ambiente di ripristino nella regione approvata;
2. installare le estensioni e i ruoli richiesti;
3. ripristinare il dump database secondo le istruzioni Supabase/PostgreSQL;
4. applicare le migrazioni mancanti e confrontare lo SHA del repository;
5. ripristinare gli oggetti Storage e confrontare i checksum;
6. verificare RLS, FORCE RLS, grants, funzioni SECURITY DEFINER e bucket privati;
7. verificare account, membership, agenda, documenti, QR, inviti, sessioni e audit con dati sintetici;
8. verificare che sessioni e token OAuth precedenti non siano riutilizzati;
9. eseguire smoke test anonimo e autenticato;
10. registrare tempi effettivi, errori, RPO/RTO e approvazione del responsabile.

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
- Script di export DB + Storage cifrato con age presente in `infra/medora/backup/`; sintassi aggiunta alla CI, ma nessun backup è stato creato o trasferito off-site.
- Non è stato eseguito in questa sessione un backup completo di database e Storage.
- Non è stato eseguito un restore end-to-end.
- La presenza di due progetti nella stessa organizzazione non equivale a una copia di disaster recovery indipendente.
- Questo runbook è una procedura da completare con il titolare del servizio e il provider prima di accettare dati sanitari reali.
