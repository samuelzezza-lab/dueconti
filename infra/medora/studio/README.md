# Sanità360 — backend Supabase

**Stato: account, agenda e flusso QR paziente sono integrati in main. Il client di scansione ClamAV e il container antivirus isolato sono nel repository; il servizio non è ancora distribuito/configurato. Il caricamento resta disattivato finché non viene collegato il servizio HTTPS e attivato esplicitamente. Non inserire dati sanitari reali.**

## Database

- eivmktaoxyynjhhwmeri — ambiente principale collegato al client pubblico.
- cetoufgylarhsvjbmbxb — secondo ambiente separato per verifiche.
- Regione: eu-west-1.
- Entrambi contengono lo schema medora e le tabelle organizations, memberships, appointments, documents, qr_shares, audit_events e patient_message_versions.
- Le vecchie tabelle applicative sono isolate nello schema legacy_archive_20261216; i dati archiviati non sono stati cancellati.
- Il bucket sanita360-private-documents è privato.

## Migrazioni

- 0000: ruoli tecnici dedicati.
- 0001: organizzazioni, membership, agenda, documenti, QR e audit.
- 0002: protezione dell'ultimo proprietario.
- 0003: policy RLS per ruolo.
- 0004–0006: QR monouso, risoluzione atomica e revoca sessione.
- 0007: privilegi minimi per il ruolo applicativo.
- 0008–0009: isolamento archivio legacy, bucket privato e disattivazione job legacy.
- 0010: lingua scelta dal medico, versione approvata e dichiarazioni del paziente.
- 0011: bootstrap studio e agenda persistente con funzioni SQL protette.
- 0012: conflitti di agenda per professionista, prenotazioni parallele tra responsabili diversi e blocco delle date passate.
- 0013: modifica e riprogrammazione sicura degli appuntamenti.
- 0014: visibilità e gestione agenda limitate in base al ruolo del collaboratore.
- 0015: elenco sicuro dei professionisti attivi dello studio.
- 0016: collegamenti calendario cifrati, stati OAuth monouso, fasce occupate senza dettagli evento e blocco SQL delle sovrapposizioni con calendari esterni.
- 0017: indice per pulizia efficiente degli stati OAuth.
- 0018: mappatura persistente degli eventi Sanità360 nei calendari esterni; richiede nuova autorizzazione OAuth per i permessi di scrittura.
- 0019: intervalli dell'ultimo evento sincronizzato per distinguere i propri eventi dalle altre occupazioni esterne. Migrazioni 0016–0019 applicate su primary e staging.
- 0020: ottimizzazione delle cinque policy INSERT che leggevano il subject per ogni riga e indici composti per le foreign key delle condivisioni QR. Applicata e verificata su entrambi i progetti.
- 0021: bucket privato dedicato alla quarantena documentale; applicato e verificato su primary e staging. Entrambi sono non pubblici e non hanno policy su storage.objects per anon/authenticated: accesso previsto esclusivamente dal server con service role.
- 0022: privilegio UPDATE a livello di sola colonna `documents.scan_status` per service_role; applicato e verificato su entrambi gli ambienti. anon, authenticated e medora_app non possono aggiornare lo stato né cambiare l'object_key.

## Funzioni attive nel codice

- Account Supabase Auth email/password.
- Creazione del primo studio e ruolo proprietario.
- Elenco degli studi associati all'utente.
- Agenda persistente con tipo generico, data, ora e durata; modifica, annullamento, esportazione .ics e permessi diversi per proprietario, amministratore, professionista e sola lettura.
- Vista giorno/settimana, annullamento e controllo delle sovrapposizioni.
- Collegamento OAuth Google Calendar e Outlook; token cifrati AES-256-GCM lato server, stato monouso, scollegamento e rinnovo token.
- Sincronizzazione manuale delle fasce occupate per i successivi 60 giorni, senza leggere o salvare titoli, partecipanti, note o descrizioni degli eventi.
- Invio manuale degli appuntamenti Sanità360 a Google Calendar e Outlook: crea e aggiorna gli eventi e rimuove quelli annullati; mappatura persistente e controlli anti-duplicato.
- Gli eventi inviati contengono soltanto tipo generico e orari, senza nomi, recapiti, dati del paziente o informazioni cliniche.
- Sanità360 resta la fonte principale: le modifiche apportate direttamente su Google/Outlook non riscrivono l'appuntamento interno e possono essere sovrascritte al successivo aggiornamento.
- Le fasce importate bloccano lato database le nuove prenotazioni sovrapposte; la sincronizzazione è manuale e non usa webhook né processi in background.
- Isolamento per studio e audit delle operazioni.

L'agenda non deve contenere nomi, recapiti, diagnosi, note cliniche o identificativi dei pazienti. Registra soltanto tipo generico, orari, responsabile e autore.

## Configurazione

Il client usa il progetto principale e una chiave publishable, che è pubblica per definizione. Può essere sovrascritto con:
- NEXT_PUBLIC_MEDORA_SUPABASE_URL
- NEXT_PUBLIC_MEDORA_SUPABASE_PUBLISHABLE_KEY

Le route server-side per QR, documenti e collegamenti calendario richiedono secrets server-side:
- MEDORA_SUPABASE_URL
- MEDORA_SUPABASE_ANON_KEY
- MEDORA_SUPABASE_SERVICE_ROLE_KEY
- MEDORA_DOCUMENT_UPLOAD_ENABLED=true (solo dopo verifiche e autorizzazione del titolare)
- MEDORA_AV_SCANNER_URL=https://<hostname-raggiungibile-dal-worker>/scan
- MEDORA_AV_SCANNER_TOKEN (segreto casuale di almeno 32 caratteri)
- MEDORA_AV_SCANNER_ALLOWED_HOSTS (hostname esatto del servizio)
- MEDORA_DOCUMENT_OCR_ENABLED=true (solo dopo test del servizio OCR e approvazione privacy)
- MEDORA_OCR_URL=https://<hostname-raggiungibile-dal-worker>/extract
- MEDORA_OCR_TOKEN (segreto casuale di almeno 32 caratteri)
- MEDORA_OCR_ALLOWED_HOSTS (hostname esatto del servizio OCR)
- MEDORA_CALENDAR_TOKEN_ENCRYPTION_KEY (32 byte casuali codificati Base64)
- GOOGLE_CALENDAR_CLIENT_ID e GOOGLE_CALENDAR_CLIENT_SECRET
- GOOGLE_CALENDAR_REDIRECT_URI (callback Sanità360 con query provider=google)
- MICROSOFT_CALENDAR_CLIENT_ID e MICROSOFT_CALENDAR_CLIENT_SECRET
- MICROSOFT_CALENDAR_REDIRECT_URI (callback Sanità360 con query provider=microsoft)
- NEXT_PUBLIC_APP_URL (origine pubblica Sanità360, usata dopo il callback)

Non inviare chiavi o password in chat, non inserirle nel browser e non committarle nel repository. La chiave service role è esclusivamente server-side.

## Supabase Auth — impostazioni richieste

- Provider email/password: abilitato; conferma email obbligatoria.
- Google OAuth: disabilitato e non mostrato nell'interfaccia.
- Prima del test pubblico verificare nel pannello Auth → URL Configuration che Site URL e Redirect URLs includano il dominio effettivo (attualmente https://prezzospesa.it e https://prezzospesa.it/**). La configurazione allowlist non è stata verificata via API.
- La registrazione e il recupero password ritornano a /?account=confirm e /?account=recovery.
- Se il dominio cambia, aggiornare Site URL e Redirect URLs prima di riattivare la registrazione.

## Limiti attuali

- Le tabelle Sanità360 risultano vuote; le prove SQL di agenda sono state eseguite con ROLLBACK.
- Il flusso di registrazione deve essere verificato sul dominio definitivo, inclusi conferma email e redirect URL.
- Inviti collaboratori, elenco membri, modifica ruolo e rimozione sono implementati via API server-side e interfaccia account. Il flusso email va ancora verificato su ambiente di test: richiede configurazione Auth email/SMTP e NEXT_PUBLIC_APP_URL con redirect consentito. Il trasferimento della proprietà dello studio non è ancora implementato.
- Recupero password è implementato nel client; il flusso email e la revoca sessioni vanno ancora verificati end-to-end sul dominio definitivo.
- L'endpoint upload richiede sia MEDORA_DOCUMENT_UPLOAD_ENABLED=true sia un servizio ClamAV HTTPS allowlistato. Se il servizio manca, non risponde, usa firme più vecchie di 48 ore, restituisce un checksum diverso o segnala un file infetto, il file non viene archiviato.
- È presente un container ClamAV separato in infra/medora/scanner: il file entra prima nel bucket privato sanita360-document-quarantine; il servizio verifica checksum, scansiona in un file temporaneo con permessi 0600, elimina il temporaneo e limita a due le scansioni concorrenti. Solo dopo esito clean il file viene copiato nel bucket documentale privato e rimosso dalla quarantena. Nessun esito clean in caso di errore. Il container non è ancora distribuito né collegato a Cloudflare.
- Il documento viene registrato prima come pending e passa a clean solo dopo scansione positiva e scrittura del relativo audit event. Il QR interroga esclusivamente documenti clean.
- È presente un container OCR isolato in infra/medora/ocr: Poppler estrae il testo digitale dai PDF, Tesseract OCR elabora pagine scansionate e immagini, RTF/TXT sono estratti senza AI. Massimo 5 pagine PDF, 15 MB e 28.000 caratteri; un job contemporaneo; file temporanei eliminati; output con riferimenti di pagina e revisione umana obbligatoria. Il servizio non è ancora distribuito/configurato.
- Documenti AI e Traduttore sanitario possono caricare un file già passato da ClamAV e richiederne l'estrazione OCR solo dopo verifica autenticata del servizio. Il testo viene inserito nel campo modificabile: l'operatore deve correggere gli errori OCR e avviare separatamente l'elaborazione AI. Il Traduttore supporta anche la modalità linguistica semplificata, senza eliminare avvertenze, numeri o istruzioni.
- L'endpoint di estrazione richiede un documento con scan_status=clean, verifica nuovamente checksum e dimensione, autorizza solo membri con documents:read e registra nell'audit solo motore/versione, checksum, pagine e numero di caratteri. Il testo non viene conservato dal servizio OCR e viene restituito al professionista per revisione.
- Il bucket privato esiste. La route DELETE dei documenti è implementata nel ramo `feat/sanita360-document-lifecycle`: blocca il documento, revoca QR e sessioni paziente, rimuove gli oggetti originali/versionati e poi elimina i metadati. Richiede test end-to-end e riconciliazione dei casi di errore prima del go-live.
- Retention: nessuna durata è stata inventata; il Titolare deve approvare i tempi per originali, traduzioni, audit e backup. Backup off-site e restore non sono configurati. I backup DB Supabase non comprendono i file Storage: vedere `docs/compliance/SANITA360-DOCUMENT-LIFECYCLE-AND-RECOVERY.md`.
- Le route AI sono presenti ma non costituiscono un servizio attivo finché non vengono configurate e approvate le credenziali e il runtime AI.
- Il codice QR dispone di endpoint autenticati per elenco dei documenti idonei, creazione, revoca, claim atomico, cookie paziente e lettura con checksum; esistono la pagina paziente e l'interfaccia professionista. La creazione resta bloccata in pratica finché non esistono documenti con scansione clean e versioni approvate.
- La pagina paziente fallisce chiuso se l'informativa del titolare non è configurata. La verifica di presenza e lunghezza dei campi non sostituisce la revisione legale/DPO.
- Prima del rilascio verificare redazione dei token nei log, rate limiting, test end-to-end su browser/mobile, concorrenza, revoca e retention.
- Google Calendar e Outlook: codice OAuth e sincronizzazione manuale degli eventi implementati. Credenziali OAuth e chiave di cifratura Cloudflare devono ancora essere configurate; ogni studio deve autorizzare nuovamente i permessi di scrittura.
- Non sono attivi webhook o sincronizzazione in background. GipoNext e AlfaDocs richiedono abilitazione e credenziali API ufficiali dei rispettivi fornitori; non vanno simulati con link o pulsanti finti.
- La presenza dello schema non costituisce certificazione GDPR, qualifica ACN o approvazione per ASL/ospedali.

## Sicurezza

Le funzioni di account e agenda verificano auth.uid() e membership attiva nello stesso studio. Le funzioni SQL sono eseguibili solo dal ruolo authenticated e gli utenti non hanno accesso diretto alle tabelle dell'agenda. Il ruolo medora_qr_resolver è NOLOGIN BYPASSRLS ed è dedicato esclusivamente alle funzioni QR; non deve essere concesso a ruoli applicativi.

**Regola:** non usare dati sanitari reali finché upload, AI, QR end-to-end, cancellazione, backup/ripristino, contratti, DPIA e verifiche indipendenti non sono completati.
