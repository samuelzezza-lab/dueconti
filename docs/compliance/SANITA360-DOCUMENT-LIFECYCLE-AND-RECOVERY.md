# Sanità360 — ciclo di vita documenti, retention e ripristino

**Stato: procedure tecniche predisposte; non approvate dal Titolare e non ancora collaudate in produzione.**  
**Regola attuale: non caricare né trattare dati sanitari reali.**

## 1. Cancellazione documenti

La route autenticata `DELETE /api/medora/documents?organizationId=...&documentId=...` applica questa sequenza:

1. Verifica JWT, membership attiva, studio selezionato e permesso `documents:delete`.
2. Legge dal database le chiavi Storage originali e quelle delle versioni paziente; non accetta percorsi forniti dal browser.
3. Scrive l'evento di audit `document_deletion_started`.
4. Imposta il documento su `scan_status=error`, così non è più eleggibile per OCR o nuove condivisioni.
5. Revoca i QR non ancora utilizzati e le sessioni paziente già attivate.
6. Rilegge le condivisioni e verifica che ogni QR/sessione risulti revocata.
7. Rimuove gli oggetti dal bucket privato, a gruppi limitati.
8. Elimina la riga del documento; le foreign key eliminano in cascata versioni approvate e condivisioni.
9. Registra `document_deleted` senza contenuti clinici.

La procedura è fail-closed. Se la revoca o la rimozione Storage fallisce, non elimina la riga: il documento resta bloccato e l'operazione può essere ripetuta. Se la cancellazione DB fallisce dopo la rimozione Storage, le condivisioni sono già revocate e il record resta bloccato per riconciliazione manuale.

La cancellazione non equivale alla cancellazione immediata da eventuali backup già creati. La scadenza delle copie di backup deve seguire la policy del Titolare e le condizioni del provider.

## 2. Retention: nessuna durata inventata

Non impostare un TTL universale per documenti sanitari. Prima di attivare il trattamento, il Titolare deve approvare una tabella con finalità, categoria, base/istruzione applicabile, durata, evento di decorrenza, eccezioni legali e modalità di cancellazione.

| Categoria | Durata | Responsabile decisione | Stato |
|---|---|---|---|
| Documento originale | Da definire per categoria e finalità | Titolare | Bloccante |
| Versioni tradotte approvate | Da definire; legata al documento e alla finalità | Titolare | Bloccante |
| File temporanei OCR/antivirus | Eliminazione a fine elaborazione; verificare i log del servizio | Fornitore/Responsabile | Da testare |
| QR non consumati | Scadenza massima già limitata a 30 minuti; revoca immediata | Titolare e configurazione tecnica | Codice presente, test end-to-end mancante |
| Sessione paziente | Massimo 30 minuti; revoca immediata disponibile | Titolare e configurazione tecnica | Codice presente, test end-to-end mancante |
| Audit log | Da definire con motivazione e accessi limitati | Titolare | Bloccante |
| Backup database e oggetti Storage | Da coordinare con retention primaria e obblighi di cancellazione | Titolare e provider | Non configurato |

Non attivare cancellazioni automatiche finché il Titolare non approva durate e casi di sospensione (contenzioso, obblighi di conservazione, richieste dell'autorità).

## 3. Backup: limiti del piano gratuito

Secondo la documentazione Supabase consultata, i backup automatici giornalieri sono previsti per i piani Pro, Team ed Enterprise. Per i progetti Free è indicata l'esportazione manuale regolare tramite Supabase CLI e la conservazione off-site. I backup del database **non includono i file binari** caricati tramite Storage API: contengono solo i metadati.

Riferimenti ufficiali:
- https://supabase.com/docs/guides/platform/backups
- https://supabase.com/docs/guides/platform/migrating-within-supabase/dashboard-restore

Con budget zero non dichiarare esistente un backup automatico, un backup off-site o un servizio di disaster recovery. Prima di qualsiasi uso reale servono almeno:

- esportazione database cifrata e conservata fuori dal progetto;
- copia separata e cifrata degli oggetti dei bucket `sanita360-private-documents` e `sanita360-document-quarantine`;
- inventario dei bucket, policy, ruoli, estensioni, trigger, funzioni, migrazioni e secrets da ricostruire;
- controllo SHA-256 tra inventario e file ripristinati;
- accesso ristretto ai backup e registro delle operazioni;
- verifica della retention e cancellazione anche sulle copie secondarie.

Non salvare backup, dump, file paziente o secrets nel repository GitHub.

## 4. Prova di ripristino obbligatoria

La prova va eseguita in un progetto di staging separato, mai direttamente in produzione:

1. Annotare timestamp UTC, versione schema e punto di ripristino scelto.
2. Ripristinare il dump database in un progetto isolato.
3. Ripristinare separatamente gli oggetti Storage: il restore del database non li ricrea.
4. Verificare che ogni oggetto inventariato esista e abbia lo stesso SHA-256.
5. Verificare RLS, ruoli tecnici, grant, bucket privati e assenza di accesso anonimo.
6. Verificare che i QR revocati non possano essere riutilizzati e che le sessioni paziente revocate non possano leggere messaggi.
7. Eseguire i test di isolamento tra due studi e i test agenda.
8. Registrare esito, durata, dati mancanti, RPO/RTO misurati e azioni correttive.

RPO e RTO restano **non definiti** finché non vengono misurati e approvati dal Titolare. Nessuna prova di restore è stata ancora eseguita.

## 5. Incidenti e privacy

Prima del go-live devono essere nominati i referenti, approvata la procedura incidenti, completate le valutazioni DPIA/DPA e definite le istruzioni del Titolare. La piattaforma non può auto-attribuirsi conformità GDPR, qualifica ACN o approvazione ASL/ospedali.

## 6. Gate tecnici ancora aperti

- Cloudflare Worker `fudget`: build PR #58 fallita, log non ancora disponibili; nessun deployment.
- ClamAV e OCR: immagini container costruite e smoke testate in CI, ma non esiste un host HTTPS persistente configurato.
- Runtime AI privato: compose di sviluppo presente, ma richiede host Linux e GPU compatibile non disponibili a costo zero.
- Email inviti: codice presente, ma SMTP/redirect e consegna end-to-end non verificati.
- Backup e restore: nessun backup off-site né test di ripristino configurato.
- Privacy/legale: approvazione del Titolare/DPO e verifica indipendente mancanti.

Non attivare `MEDORA_DOCUMENT_UPLOAD_ENABLED` o `MEDORA_DOCUMENT_OCR_ENABLED` per aggirare questi gate.

## 7. Verifiche aggiuntive sui database (16 dicembre 2026)

- Le cinque policy INSERT interessate dall'avviso `auth_rls_initplan` sono state lette direttamente da `pg_policies` in entrambi i progetti. Le espressioni `current_setting('medora.user_subject', true)` risultano già racchiuse in una sottoquery `SELECT`, come richiesto dalla regola di ottimizzazione. Il lint Supabase continua comunque a segnalarle: trattare l'avviso come non riconciliato dal linter, non come prova che la migrazione manchi. Non modificare ulteriormente le policy senza una riproduzione del piano e una verifica di autorizzazione.
- Nel progetto principale `eivmktaoxyynjhhwmeri`, `pg_net` risulta registrata nell'extension catalog come installata in `public`, ma i suoi oggetti funzione sono nello schema `net`; l'estensione è marcata `extrelocatable=false`. Non eseguire `ALTER EXTENSION ... SET SCHEMA`: potrebbe non essere consentito e non va rischiato di spostare o interrompere funzioni usate da job condivisi. Nel progetto secondario l'estensione risulta già registrata in `extensions`. Il warning sul progetto principale resta aperto con motivazione tecnica documentata.
- La query sui job `cron.job` del progetto principale non ha trovato comandi che richiamano direttamente `net.http_*`; ciò non dimostra che l'estensione sia inutilizzata da altri componenti. Nessuna modifica all'estensione è stata eseguita.

## 8. Stato delle prove di backup e ripristino

La documentazione della procedura non costituisce una prova di backup. Alla data di questo aggiornamento:
- nessun dump di dati reali è stato esportato;
- nessuna copia off-site di database o oggetti Storage è stata creata;
- nessun ripristino di un backup è stato eseguito;
- non sono stati generati o archiviati secrets o file di backup nel repository.

Il workflow PostgreSQL usa un database effimero e verifica l'applicazione delle migrazioni e i vincoli. È un test di ricostruzione dello schema, **non** un restore di backup. Per completare la prova serve un ambiente di staging isolato, credenziali autorizzate, export cifrato, copia degli oggetti Storage e verifica checksum; fino ad allora il gate backup/restore resta BLOCCANTE.
