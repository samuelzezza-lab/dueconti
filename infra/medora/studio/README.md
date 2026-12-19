# Sanità360 — backend Supabase

**Aggiornamento 19 dicembre 2026 — NO-GO per dati sanitari reali.** È stata creata una nuova istanza Supabase dedicata a Sanità360. La separazione infrastrutturale è avviata, ma non equivale a una certificazione GDPR, MDR, AI Act o idoneità ASL. Non caricare dati sanitari reali finché non sono completati tutti i gate descritti sotto.

**Stato: account, agenda, Documenti AI, Controllo pratiche, Traduttore sanitario e PDF paziente manuale sono nel perimetro. QR paziente ritirato: nessun nuovo token, endpoint legacy HTTP 410 e pagina paziente non disponibile. Il client ClamAV e il container antivirus sono nel repository, ma il servizio non è ancora distribuito/configurato; upload e AI restano disattivati finché non sono completati i gate. Non inserire dati sanitari reali.**

## Database — istanza dedicata

- Progetto Supabase: `mucwnowpslcslgddssbt` (Sanità360), regione `eu-central-1` (Francoforte).
- API URL: `https://mucwnowpslcslgddssbt.supabase.co`.
- Creato sul piano Free; la quotazione del nuovo progetto era 0 USD/mese, soggetta ai limiti del piano.
- Il client pubblico `src/lib/medora-client.ts` ora punta a questa istanza per default; le variabili `NEXT_PUBLIC_MEDORA_SUPABASE_URL` e `NEXT_PUBLIC_MEDORA_SUPABASE_PUBLISHABLE_KEY` possono sovrascriverla.
- Lo schema `medora` è esposto a PostgREST insieme a `public` e `graphql_public`; i controlli Supabase sono stati ricaricati.
- 20 tabelle applicative presenti; tutte e 20 hanno RLS abilitata e forzata. Tutte sono vuote.
- La tabella QR, le funzioni QR e il ruolo `medora_qr_resolver` non esistono nella nuova istanza.
- I bucket `sanita360-private-documents` e `sanita360-document-quarantine` sono privati; nessuna policy Storage concede accesso diretto ad anon/authenticated.
- I controlli Supabase Security e Performance non segnalano problemi dopo le correzioni RLS initplan.
- La validazione delle sessioni controlla `auth.sessions`; la funzione interna di guardia non è eseguibile direttamente dai ruoli client. I nuovi studi sanitari richiedono MFA/AAL2 per le operazioni protette già dal default DB.
- Cleanup automatico `pg_cron` ogni giorno alle 03:30 UTC: elimina solo stati OAuth scaduti da oltre 24 ore e chiavi HMAC di rate-limit più vecchie di 48 ore. Non tocca documenti, versioni PDF o audit.
- Smoke test transazionali superati: creazione studio, creazione/lettura appuntamento e creazione/lettura versione PDF approvata. Tutti i test sono stati eseguiti con dati fittizi e `ROLLBACK`; il database è rimasto vuoto.
- Il profilo privacy dello studio è salvato in `medora.organization_patient_notices` e registrato nell'audit; non abilita QR o condivisioni automatiche.
- L'area account usa le RPC sanitarie `list_my_studios` e `bootstrap_my_studio`; la schermata MFA consente enrollment TOTP e verifica AAL2.
- Tipi TypeScript generati in `src/types/sanita360-database.types.ts`.

## Configurazione esterna ancora necessaria — non attivare dati reali

- Il workflow Cloudflare Deploy risulta **skipped**: il codice aggiornato non è ancora pubblicato sul Worker.
- Sul Worker, prima del deploy, impostare `MEDORA_SUPABASE_URL`, `MEDORA_SUPABASE_ANON_KEY` e `MEDORA_SUPABASE_SERVICE_ROLE_KEY`. L'ultima è una chiave privilegiata: va inserita solo come secret Cloudflare, mai nel repository, nel browser o in chat.
- Impostare anche le variabili pubbliche `NEXT_PUBLIC_MEDORA_SUPABASE_URL` e `NEXT_PUBLIC_MEDORA_SUPABASE_PUBLISHABLE_KEY` nel processo di build, se il deploy non usa i fallback del client.
- Il gate AI resta chiuso: `MEDORA_AI_PROCESSING_APPROVED` non va attivato prima della verifica del provider, del DPA, delle condizioni di non-training/ZDR e della valutazione regolatoria.
- Upload documenti e OCR restano chiusi finché non è configurato e testato un antivirus scanner privato, con quarantena, limiti, cancellazione e audit.
- Google/Microsoft Calendar richiedono credenziali OAuth server-side e URI di callback definitivi; il dominio personalizzato resta intenzionalmente l'ultimo passaggio.
- Prima di dati sanitari reali servono ancora test end-to-end con account reali non clinici, backup cifrati e restore verificato, RPO/RTO, DPIA/ruoli GDPR, contratti responsabili, valutazione MDR/AI Act e revisione indipendente della sicurezza.

## Ambienti precedenti — conservati per riferimento

- `eivmktaoxyynjhhwmeri` è il precedente database principale, non cancellato e non modificato durante la creazione della nuova istanza.
- `cetoufgylarhsvjbmbxb` è stato messo temporaneamente in pausa per liberare il limite di progetti Free; non è stato cancellato.
- I dati e gli schemi precedenti non sono stati copiati nella nuova istanza.

## Migrazioni

- 0000: ruoli tecnici dedicati.
- 0001: organizzazioni, membership, agenda, documenti, tabella QR legacy e audit. La tabella QR non è più esposta da alcun flusso attivo.
- 0002: protezione dell'ultimo proprietario.
- 0003: policy RLS per ruolo.
- 0004–0006: migrazioni storiche del QR; le funzioni resolver sono state rimosse e il flusso paziente è ritirato.
- 0007: privilegi minimi per il ruolo applicativo.
- 0008–0009: isolamento archivio legacy, bucket privato e disattivazione job legacy.
- 0010: migrazione storica del flusso QR; le dichiarazioni paziente collegate al QR non sono un flusso attivo.
- 0011: bootstrap studio e agenda persistente con funzioni SQL protette.
- 0012: conflitti di agenda per professionista, prenotazioni parallele tra responsabili diversi e blocco delle date passate.
- 0013: modifica e riprogrammazione sicura degli appuntamenti.
- 0014: visibilità e gestione agenda limitate in base al ruolo del collaboratore.
- 0015: elenco sicuro dei professionisti attivi dello studio.
- 0016: collegamenti calendario cifrati, stati OAuth monouso, fasce occupate senza dettagli evento e blocco SQL delle sovrapposizioni con calendari esterni.
- 0017: indice per pulizia efficiente degli stati OAuth.
- 0018: mappatura persistente degli eventi Sanità360 nei calendari esterni; richiede nuova autorizzazione OAuth per i permessi di scrittura.
- 0019: intervalli dell'ultimo evento sincronizzato per distinguere i propri eventi dalle altre occupazioni esterne. Migrazioni 0016–0019 applicate su primary e staging.
- 0020: ottimizzazione delle policy INSERT e indici composti; include indici storici sulla tabella QR legacy.
- 0021: bucket privato dedicato alla quarantena documentale; applicato e verificato su primary e staging. Entrambi sono non pubblici e non hanno policy su storage.objects per anon/authenticated: accesso previsto esclusivamente dal server con service role.
- 0022: privilegio UPDATE a livello di sola colonna `documents.scan_status` per service_role; applicato e verificato su entrambi gli ambienti. anon, authenticated e medora_app non possono aggiornare lo stato né cambiare l'object_key.
- 0023: RPC per creare versioni paziente immutabili, approvate da un professionista attivo.
- 0024: informativa privacy specifica per studio, modifica riservata a owner/admin e audit atomico; il claim QR è parte del flusso legacy ritirato.
- 0025: archivio delle checklist amministrative per studio; salva solo attività, professione, caselle verificate, stato e collegamento opzionale a un documento pulito. Nessun testo sanitario o output AI viene archiviato nella pratica.
- 0026: inviti collaboratori monouso, vincolati all'email verificata, con hash del token, scadenza di 7 giorni, ruoli consentiti, controllo che l'invitante mantenga i permessi e audit dell'accettazione. Applicata su primary (20261217161440) e staging (20261217161446); RLS attiva/forzata, accesso tabella negato a anon/authenticated/medora_app, RPC eseguibile solo da authenticated.
- 0027: verifica server-side del `session_id` JWT contro `auth.sessions`, con accesso RPC riservato a `service_role`; applicata su primary (20261217162002) e staging (20261217162006).
- 0028: associa ogni handshake OAuth Google/Microsoft alla sessione Auth che lo ha iniziato; callback rifiuta il completamento se la sessione è stata revocata. Applicata su primary (20261217162044) e staging (20261217162047).
- 0029: anche l'RPC di accettazione inviti verifica che la sessione Auth sia ancora attiva; applicata su primary (20261217162154) e staging (20261217162158).
- 0030: pulizia automatica degli stati OAuth scaduti da oltre 24 ore e dei soli eventuali record QR legacy scaduti; nessun nuovo QR viene creato. Cron giornaliero 03:30 UTC attivo su primary e staging. Documenti e audit non vengono eliminati automaticamente: la durata va definita dal titolare.

 - 0047: CRM operativo per settori non sanitari: contatti aziendali e lavori, relazione opzionale cliente-lavoro, scadenze/importi/stati, RLS forzata e accesso server-side tramite service_role dopo verifica sessione e membership. Non archivia dati clinici o categorie particolari.\n\n## Funzioni attive nel codice\n\n- Gestionale professionale non sanitario: rubrica contatti, lavori collegati, stato operativo, scadenza e importo previsto. La route verifica JWT, sessione attiva, membership e permessi; i record sono filtrati sempre per organizzazione e settore. La migrazione 0047 è stata applicata il 18/12/2026 su primary (20261218131909) e staging (20261218131916); tabelle, RLS forzata e grants sono state verificate. Non è un archivio sanitario, non gestisce promemoria push né fatturazione.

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

Le route server-side per documenti e collegamenti calendario richiedono secrets server-side:
- MEDORA_SUPABASE_URL
- MEDORA_SUPABASE_ANON_KEY
- MEDORA_SUPABASE_SERVICE_ROLE_KEY
- MEDORA_DOCUMENT_UPLOAD_ENABLED=true (solo dopo verifiche e autorizzazione del titolare)
- MEDORA_AV_SCANNER_URL=https://<hostname-privato>/scan
- MEDORA_AV_SCANNER_TOKEN (segreto casuale di almeno 32 caratteri)
- MEDORA_AV_SCANNER_ALLOWED_HOSTS (hostname esatto del servizio)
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
- Inviti collaboratori: creazione, elenco e revoca sono implementati; link monouso legato all'email verificata, hash SHA-256 nel database, scadenza 7 giorni, massimo 25 inviti in attesa per studio, ruoli limitati e audit. Migrazioni 0026 e 0029 applicate su primary e staging; il link viene condiviso manualmente dal proprietario/amministratore: non viene inviata un'email automatica. Restano test end-to-end con due account reali e verifica del redirect email sul dominio definitivo.
- Sessioni: il backend controlla il `session_id` dei token verificati contro `auth.sessions` per le API sensibili (AI, documenti, pratiche, agenda, privacy, voce e inviti); l'OAuth agenda è vincolato alla sessione iniziale. Migrazioni 0027–0029 applicate su primary e staging. Restano test end-to-end di logout/revoca.
- Retention: migrazione 0030 e cron giornaliero attivi su primary e staging; il test transazionale staging conferma la cancellazione degli stati OAuth oltre la finestra di grazia e la conservazione di quelli scaduti da poco. La retention dei documenti clinici e dei log non è automatizzata finché il titolare non definisce periodi legittimi e contrattuali; non è corretto inventare un numero di giorni.
- Recupero password e conferma email devono essere verificati end-to-end sul dominio definitivo.
- L'endpoint upload richiede sia MEDORA_DOCUMENT_UPLOAD_ENABLED=true sia un servizio ClamAV HTTPS allowlistato. Se il servizio manca, non risponde, usa firme più vecchie di 48 ore, restituisce un checksum diverso o segnala un file infetto, il file non viene archiviato.
- È presente un container ClamAV separato in infra/medora/scanner: il file entra prima nel bucket privato sanita360-document-quarantine; il servizio verifica checksum, scansiona in un file temporaneo con permessi 0600, elimina il temporaneo e limita a due le scansioni concorrenti. Solo dopo esito clean viene copiato nel bucket documentale privato e rimosso dalla quarantena. Nessun esito clean in caso di errore. Il container non è ancora distribuito né collegato a Cloudflare.
- Il documento viene registrato prima come pending e passa a clean solo dopo scansione positiva e scrittura del relativo audit event. Il PDF paziente può usare soltanto una versione approvata dal professionista e non abilita accesso remoto del paziente.
- Il bucket privato esiste; retention, cancellazione verificata, parser/OCR isolato, backup e ripristino restano da completare.
- Le route AI sono presenti ma non costituiscono un servizio attivo finché non vengono configurate e approvate le credenziali e il runtime AI.
- QR paziente: funzione ritirata. Gli endpoint legacy rispondono HTTP 410, la pagina `/patient/qr` non è disponibile, il ruolo `medora_qr_resolver` e le funzioni SECURITY DEFINER di risoluzione sono stati rimossi. Nessun nuovo token viene generato.
- L'informativa dello studio resta configurabile da owner/admin per la documentazione interna; non viene usata da un portale paziente QR, che è stato ritirato.
- Prima del rilascio verificare redazione dei token nei log, rate limiting, test end-to-end browser/mobile, revoca sessioni e retention.
- Google Calendar e Outlook: codice OAuth e sincronizzazione manuale degli eventi implementati. Credenziali OAuth e chiave di cifratura Cloudflare devono ancora essere configurate; ogni studio deve autorizzare nuovamente i permessi di scrittura.
- Non sono attivi webhook o sincronizzazione in background. GipoNext e AlfaDocs richiedono abilitazione e credenziali API ufficiali dei rispettivi fornitori; non vanno simulati con link o pulsanti finti.
- La presenza dello schema non costituisce certificazione GDPR, qualifica ACN o approvazione per ASL/ospedali.

## Sicurezza

Le funzioni di account e agenda verificano auth.uid() e membership attiva nello stesso studio. Le funzioni SQL sono eseguibili solo dal ruolo authenticated e gli utenti non hanno accesso diretto alle tabelle dell'agenda. Il ruolo `medora_qr_resolver` e le due funzioni SECURITY DEFINER che possedeva sono stati rimossi perché il QR è stato ritirato.

**Regola:** non usare dati sanitari reali finché upload/OCR, AI, cancellazione, backup/ripristino, contratti, DPIA, classificazione MDR/AI Act e verifiche indipendenti non sono completati.


### Migrazione 0048 — archivio preventivi professionali

La migrazione `0048_professional_quotes.sql` è stata applicata il 18 dicembre 2026 a:
- database principale `eivmktaoxyynjhhwmeri`;
- database staging `cetoufgylarhsvjbmbxb`.

Verifica eseguita su entrambi: tabella presente, RLS e FORCE RLS attivi, privilegi CRUD del solo service role, SELECT di `medora_app` filtrato dalle policy tenant, nessun SELECT diretto per `anon` e `authenticated`. Entrambe le tabelle sono vuote. I preventivi conservano le voci e gli importi ricalcolati lato server; l'eliminazione del contatto scollega il riferimento senza cancellare il preventivo. Restano da completare i test CI end-to-end e la verifica su account applicativi reali.


### Migrazione 0049 — storico revisioni preventivi

La migrazione `0049_professional_quote_versions.sql` è applicata su principale (versione `20261218133216`) e staging (versione `20261218133218`). Il trigger database registra uno snapshot numerato ad ogni inserimento o modifica di un preventivo. La tabella versioni ha RLS e FORCE RLS attivi, CRUD per service_role, SELECT per medora_app tramite policy tenant e nessun SELECT per anon/authenticated. Entrambi gli archivi quote e versioni sono vuoti al momento della verifica.


### Migrazione 0050 — privilegio trigger versioni

La migrazione `0050_professional_quote_version_trigger_grant.sql` concede EXECUTE sulla funzione di trigger esclusivamente a `service_role`, mantenendo revocato il privilegio ai ruoli `PUBLIC`, `anon` e `authenticated`. Applicata a principale e staging il 18 dicembre 2026.


### Migrazioni 0051–0052 — agenda lavori e calendari esterni

Applicate il 18 dicembre 2026 a database principale e staging:
- `0051_professional_job_calendar_events.sql`: orari appuntamento nei lavori CRM e collegamento tra lavoro, account calendario ed evento esterno;
- `0052_professional_job_calendar_tenant_foreign_keys.sql`: chiavi esterne composte che impediscono di associare un lavoro a un calendario di un'altra organizzazione.

Verifiche su entrambi i database: RLS e FORCE RLS attivi sulla tabella eventi, CRUD solo per `service_role`, SELECT per `medora_app` filtrato dalle policy tenant, nessun SELECT per `anon` e `authenticated`. Non sono stati creati lavori o eventi dimostrativi.


### Migrazione 0053 — ritorno al contesto OAuth

La migrazione `0053_calendar_oauth_return_context.sql` è stata applicata il 18 dicembre 2026 a principale (versione `20261218134232`) e staging (versione `20261218134234`). La colonna `return_to_crm` distingue un collegamento avviato dal CRM multi-settore dal collegamento avviato dall'agenda sanitaria, mantenendo separato il ritorno alle rispettive schermate.


### Migrazione 0055 — misurazione consumi AI

La migrazione `0055_sanita360_ai_usage_metering.sql` è stata applicata a database principale e staging il 18 dicembre 2026. Crea un registro riservato ai servizi server: per ogni elaborazione riuscita conserva studio, operatore, attività, modello e token di input/output. Non salva prompt, testo dei documenti o risposte AI. RLS è attiva e forzata; anon, authenticated e medora_app non hanno accesso; service_role può inserire e leggere i dati.

Il gateway ora richiede il conteggio token restituito dal provider. Per Mistral EU registra una stima del costo in micro-dollari basata sulla tariffa versionata `mistral-small-2603-eu-2026-12`; per altri provider registra i token ma lascia il costo non valorizzato finché non viene definita la tariffa esatta. Se il conteggio non è presente o non può essere registrato, il risultato non viene consegnato. La stima non è una fattura e non include cambio, OCR, hosting o altri costi.

Verifica transazionale eseguita su entrambi gli ambienti: inserimento con service_role, lettura di controllo, RLS/FORCE RLS e assenza di accesso per anon, authenticated e medora_app. I dati di test sono stati annullati con ROLLBACK; nessun dato dimostrativo è rimasto nel database.


### Migrazioni 0056–0057 — budget AI mensile per organizzazione e piani

Le migrazioni `0056_sanita360_monthly_ai_budgets.sql` e `0057_sanita360_ai_budget_plans_and_summary.sql` sono state applicate il 18 dicembre 2026 a database principale e staging.

Ogni organizzazione riceve automaticamente un piano tecnico `pilot` in stato `trial`, con tetto iniziale di 3 USD/mese di costo provider. Le quote interne configurate sono: Pilot/Essential 3 USD, Professional 8 USD, Studio 25 USD, Team 60 USD; Enterprise richiede un tetto personalizzato. Sono limiti interni in USD, non crediti commerciali né abbonamenti già venduti. Il cambio di piano/stato è eseguibile solo da `service_role`; il collegamento al pagamento non è ancora attivo.

Prima di ogni richiesta Mistral EU il server prenota atomicamente il costo massimo prudenziale: byte UTF-8 del contenuto come limite superiore dei token in ingresso, margine di 8.192 token per le istruzioni e l'intero limite di 2.000 token in uscita. Le richieste concorrenti vengono conteggiate; le prenotazioni scadono dopo 15 minuti. Dopo la risposta, il server registra il consumo effettivo e chiude la prenotazione nella stessa transazione. Se il budget non basta, il piano è sospeso, la prenotazione/registrazione fallisce o il provider non ha un listino configurato, la risposta non viene consegnata. I provider senza tariffa verificata sono bloccati per evitare consumi fuori budget.

È disponibile `GET /api/medora/ai-budget?organizationId=<uuid>`, riservato a titolare e amministratore dello studio con sessione attiva. Restituisce piano, stato, budget mensile, spesa, prenotazioni attive, residuo, percentuale e soglie 70/90/100. L'interfaccia non è stata modificata. Gli avvisi 70%, 90% e 100% vengono generati in modo transazionale dopo la registrazione del consumo effettivo, sono deduplicati per studio/mese/soglia e sono leggibili dai titolari/amministratori tramite lo stesso endpoint del budget. Sono eventi persistenti nel sistema, non email o notifiche push: la consegna esterna richiede ancora un servizio di invio configurato.

Verifica transazionale eseguita su entrambi i database: assegnazione dei piani standard, obbligo del budget personalizzato Enterprise, prenotazione, rifiuto oltre budget, rilascio, regolazione del costo effettivo, soglia 70%, blocco di un piano sospeso, RLS/FORCE RLS e grants server-only. Tutti i test sono stati eseguiti con ROLLBACK; nessuna organizzazione o spesa dimostrativa è rimasta nel database.


### Migrazione 0058 — cancellazione coerente delle prenotazioni AI

La migrazione `0058_sanita360_ai_reservation_cascade.sql` è stata applicata a database principale e staging. Quando una prenotazione viene eliminata, l'eventuale movimento economico collegato viene eliminato insieme; questo mantiene coerente la cancellazione dell'intera organizzazione e non lascia riferimenti orfani.


### Migrazione 0059 — avvisi automatici del budget AI

La migrazione `0059_sanita360_ai_budget_alerts.sql` è stata applicata a database principale e staging. Ogni consumo AI confermato aggiorna in modo transazionale il registro degli avvisi quando la spesa mensile effettiva raggiunge il 70%, 90% o 100%. La chiave univoca per studio, mese e soglia impedisce notifiche duplicate. L'endpoint di consultazione del budget restituisce anche gli ultimi 20 avvisi ai soli titolari e amministratori. Le righe non contengono prompt, documenti o risposte AI. Gli avvisi sono persistenti e disponibili via API; non vengono inviate email o notifiche push finché non viene configurato un servizio di consegna.


### Migrazione 0060 — soglie affidabili anche con richieste AI simultanee

La migrazione `0060_sanita360_ai_budget_alert_serialization.sql` è stata applicata a database principale e staging. Il controllo delle soglie ora blocca brevemente la riga budget dello studio durante il calcolo della spesa effettiva: due risposte AI simultanee non possono valutare il totale in modo indipendente e perdere un avviso di soglia. La deduplicazione per studio/mese/soglia resta attiva.


## WorkPilot AI — associazione immutabile del settore

La migrazione `0067_workpilot_organization_sector.sql` assegna ogni organizzazione a un settore server-side. Il browser usa le RPC `list_my_workpilot_studios` e `bootstrap_my_workpilot_studio`; il settore richiesto viene accettato soltanto quando coincide con `medora.organizations.sector_id`. I trigger sulle tabelle CRM e preventivi impediscono di scrivere righe con un settore diverso da quello dell'organizzazione, anche tramite service role.

Gli spazi legacy con dati appartenenti a più settori restano non assegnati. Il proprietario può usare `assign_my_studio_sector` solo se i record esistenti sono vuoti o appartengono a un unico settore coerente. Non assegnare manualmente uno spazio con dati misti prima di aver separato i record.


## Separazione obbligatoria per il rilascio sanitario

Il progetto con schema `medora` ha 26 tabelle con RLS e FORCE RLS, senza grants diretti di lettura/scrittura per `anon` e `authenticated`; i bucket Sanità360 osservati sono privati. Queste evidenze non compensano l'infrastruttura condivisa con altri prodotti.

La nuova istanza deve essere dedicata e ricevere soltanto migrazioni sanitarie. CRM professionale non sanitario e settori WorkPilot aggiuntivi restano fuori dal rilascio Sanità360. Il manifest delle migrazioni healthcare-only è da preparare e testare prima di creare/applicare la baseline. Non usare i progetti attuali come target di dati reali.
