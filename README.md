# Radar Italia — Radar Watchdog

Il Watchdog controlla esclusivamente feed ufficiali CSV/JSON configurati esplicitamente. Non effettua scraping HTML, non aggira login o protezioni e non importa automaticamente URL generici di portali istituzionali.

## Avvio
Node.js 22+. Eseguire npm install, copiare .env.example in .env.local e avviare npm run dev.

## Database
Applicare le migrazioni 001, 002, 003, 004, 005, 006 e 007 in ordine. La migrazione 003 crea snapshot versionati, storico variazioni e RPC atomica; 006 materializza gli snapshot nelle tabelle pubbliche e chiude la validità dei record precedenti senza cancellarli. I record demo non vengono cancellati. Una fonte deve essere registrata con stato verificata e licenza/termini documentati prima dell'attivazione.

Dopo le migrazioni, nella dashboard Supabase verificare che lo schema public esponga tramite Data API solo gli oggetti necessari al server: fonti, import_batch, watcher_latest e la funzione RPC apply_watch_snapshot. Le tabelle nuove non vengono esposte automaticamente sui progetti creati/aggiornati secondo le regole Data API introdotte nel 2026. Non esporre SUPABASE_SERVICE_ROLE_KEY al browser.

## Connettori
Sono predisposti i moduli AGENAS/PNLA-PNE, open data regionali, Ministero della Salute, listini diretti delle strutture private e tariffari ALPI delle Aziende Sanitarie, INPS, ISTAT, Giustizia e Banca d'Italia. CNDCEC resta on-demand: niente dump massivi dell'albo.
Per i tariffari ALPI il dominio viene autorizzato solo dal record fonte verificato in Supabase; per i listini privati restano attive le allowlist dei gruppi sanitari indicati. Gli endpoint non sono precompilati: i siti istituzionali indicati non sono necessariamente feed/API. Configurare solo URL diretti CSV/JSON dopo verifica di licenza, robots.txt, formato e mappatura.

Ogni feed usa record normalizzati con entity_key, target_table, payload, affidabilita, fonte_url e periodo_riferimento. L'etichetta ufficiale è riservata a fonti registrate e verificate. Stime e segnalazioni restano distinte. I dati per tribunali devono conservare la formula disposition time e la nota che è una stima; i dati nido devono dichiarare l'anno educativo; i dati PS sono indicatori ufficiali per struttura, senza classifiche qualitative.

## Configurazione server
Impostare NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e CRON_SECRET. Per ogni fonte configurare RADAR_WATCHER_<NOME>_URL e RADAR_SOURCE_<NOME>_ID. La service role key non deve mai essere esposta al browser.

Vercel Cron esegue il primo passaggio alle 04:00 UTC. Per il secondo passaggio alle 14:00 UTC, abilitare Vault e applicare manualmente scripts/schedule/watchdog.sql nel progetto Supabase: usa pg_cron, pg_net e Vault. Il job Supabase invia POST alla stessa route, che accetta GET e POST. URL e segreto sono salvati in Vault, mai nel repository. Gli orari sono UTC, non ora locale italiana.

I watcher sono sequenziali e isolati; un errore non interrompe gli altri. Le scritture dello snapshot, della proiezione e dello storico sono atomiche via RPC. La cache Next.js viene invalidata solo dopo commit. Gli errori e i checksum sono registrati in import_batch.

## Import
Lo script scripts/import/csv.mjs effettua parsing CSV quotato, dry-run, checksum SHA-256 e invio alla RPC atomica. Ogni import richiede RADAR_SOURCE_ID riferito a una fonte già registrata e verificata.

## Garanzie
Nessun dato mancante diventa zero. Nessuno scraping di aggregatori medici commerciali. PDF di delibere, rendiconti e fogli informativi richiedono revisione documentale controllata. I dati precedenti non vengono cancellati in caso di feed offline o schema inatteso.
