# Sanità360 — configurazione Supabase

**Stato aggiornato 19 dicembre 2026: NO-GO per dati sanitari reali.** I progetti Supabase attualmente collegati non sono ambienti dedicati a Sanità360. Il progetto `eivmktaoxyynjhhwmeri` contiene lo schema `medora`, ma anche Edge Functions e uno schema di archivio riferiti ad altri prodotti. Il progetto `cetoufgylarhsvjbmbxb` contiene anch'esso funzioni estranee. Non usare nessuno dei due per dati sanitari reali.

Il preventivo per un nuovo progetto nell'organizzazione Supabase attualmente collegata è risultato 0 USD/mese al momento della verifica; non garantisce assenza di limiti o costi variabili. La creazione non è stata eseguita: il titolare deve confermare l'organizzazione di destinazione.

La separazione dello schema `medora` e l'RLS non sostituiscono un progetto dedicato. Non spostare o cancellare funzioni/dati esistenti: predisporre un progetto pulito e applicare soltanto la baseline Sanità360 verificata.

## Credenziali

Le route server-side leggono queste variabili, che devono essere configurate come secrets del deploy:

- MEDORA_SUPABASE_URL
- MEDORA_SUPABASE_ANON_KEY
- MEDORA_SUPABASE_SERVICE_ROLE_KEY

Non inviare chiavi o password in chat, non inserirle nel browser e non committarle nel repository. La chiave service role è esclusivamente server-side.

## Documenti

Il bucket privato accetta PDF, testo e immagini comuni, con limite di 15 MB. L'endpoint di upload rimane disattivato finché non è disponibile una scansione malware isolata e non sono verificati controlli, retention e cancellazione. Non caricare dati sanitari reali.

## Blocco di attivazione ancora aperto

Le seguenti componenti applicative sono presenti nel repository e coperte da test automatici: autenticazione e sessioni attive, inviti e membership, isolamento per studio, upload in quarantena, controllo antivirus, OCR, gateway AI privato, QR monouso, approvazione professionale, revoca e API agenda. La presenza del codice non equivale alla disponibilità in produzione.

Prima di attivare il servizio con dati reali occorre ancora:

1. Scegliere formalmente un solo progetto Supabase come produzione e verificare che URL, anon key e service-role key appartengano allo stesso progetto.
2. Configurare i secrets server-side su Cloudflare e verificare che il Worker legga i valori previsti senza esporli al browser.
3. Distribuire scanner ClamAV e OCR su rete privata; verificare firme aggiornate, TLS, firewall, health check e test con file sintetici.
4. Distribuire il runtime AI privato, fissare modello/versione/checksum, verificare licenza commerciale e qualità italiana, quindi eseguire lo smoke test privato.
5. Configurare i client OAuth Google/Microsoft, redirect HTTPS, cifratura token e account di test autorizzati.
6. Eseguire test autenticati end-to-end con account e studi di prova, compresi isolamento tenant, QR, agenda, backup e ripristino.
7. Verificare monitoraggio, alert, retention, cancellazione e procedure di incident response.
8. Per ASL: valutare separatamente requisiti ACN, contratti, procurement, sicurezza, DPIA e infrastruttura. La configurazione attuale non è una qualifica o approvazione per la sanità pubblica.

Non inserire dati sanitari reali finché questi controlli tecnici, contrattuali e privacy non sono completati e approvati dal titolare.


## Runtime secrets e variabili — inventario del codice

Questa sezione descrive i nomi letti dal codice attuale. Inserire i valori esclusivamente nei secrets del runtime di produzione; non committare valori reali.

### Supabase (server)

- `MEDORA_SUPABASE_URL`: URL del progetto di produzione scelto.
- `MEDORA_SUPABASE_ANON_KEY`: chiave anon/public del medesimo progetto.
- `MEDORA_SUPABASE_SERVICE_ROLE_KEY`: chiave service-role dello stesso progetto, solo server-side.

Non mescolare URL o chiavi dei due progetti. La verifica di produzione deve dimostrare che tutte e tre le variabili puntino allo stesso progetto.

### AI privata

- `MEDORA_AI_MODE=private`
- `MEDORA_AI_BASE_URL`: endpoint HTTPS OpenAI-compatible del gateway privato.
- `MEDORA_AI_MODEL`: identificativo esatto del modello disponibile.
- `MEDORA_AI_API_KEY`: token del gateway.
- `MEDORA_AI_ALLOWED_HOSTS`: hostname esatto del gateway, senza schema o path; più host separati da virgola solo se realmente necessari.
- `MEDORA_AI_TIMEOUT_MS`: intero tra 1000 e 60000; default applicativo 25000.

Il codice rifiuta endpoint non HTTPS in produzione, URL con credenziali/query/fragment e host non presenti nell'allowlist. Il gateway deve essere sotto controllo contrattuale del titolare/responsabile, con logging minimizzato, retention definita, nessun training sui dati e localizzazione/trasferimenti verificati. Non usare dati sanitari reali prima di questi controlli.

### Documenti: antivirus e OCR

- `MEDORA_DOCUMENT_UPLOAD_ENABLED=true` abilita l'upload solo dopo il completamento dei controlli di sicurezza e privacy.
- `MEDORA_AV_SCANNER_URL`: endpoint HTTPS del servizio scanner ClamAV.
- `MEDORA_AV_SCANNER_TOKEN`: token dedicato di almeno 32 caratteri.
- `MEDORA_AV_SCANNER_ALLOWED_HOSTS`: hostname esatto consentito.

Il servizio scanner espone il controllo malware su `POST /scan` e l'estrazione OCR su `POST /extract`, protetti dal token. Entrambe le risposte devono rispettare gli schemi JSON validati dal server e riportare lo SHA-256 del file ricevuto. Il verdetto antivirus deve essere `clean` e le firme ClamAV aggiornate entro 48 ore. L'OCR accetta massimo 30 pagine; il server verifica numero e contenuto delle pagine. Un errore o una risposta non valida deve bloccare il caricamento (fail closed).

### Trascrizione vocale

- `MEDORA_VOICE_TRANSCRIBER_URL`: origine HTTPS del servizio faster-whisper.
- `MEDORA_VOICE_TRANSCRIBER_TOKEN`: token dedicato di almeno 32 caratteri.
- `MEDORA_VOICE_TRANSCRIBER_ALLOWED_HOSTS`: hostname esatto consentito.

Il servizio espone `POST /transcribe`, riceve il file audio come byte grezzi e gli header `X-Content-SHA256` e `X-Detected-Media-Type`. Deve restituire JSON con `status=transcribed`, `engine=faster-whisper`, lingua, durata (massimo 300 secondi), SHA-256 corrispondente e testo (massimo 30000 caratteri). Il server non conserva l'audio e richiede revisione professionale della trascrizione.

### Agenda: OAuth e cifratura

Google:
- `GOOGLE_CALENDAR_CLIENT_ID`
- `GOOGLE_CALENDAR_CLIENT_SECRET`
- `GOOGLE_CALENDAR_REDIRECT_URI`

Microsoft:
- `MICROSOFT_CALENDAR_CLIENT_ID`
- `MICROSOFT_CALENDAR_CLIENT_SECRET`
- `MICROSOFT_CALENDAR_REDIRECT_URI`

Entrambi i redirect devono puntare all'endpoint callback pubblico HTTPS del dominio Sanità360, con path `/api/medora/calendar/callback`. L'applicazione aggiunge il parametro `provider` al redirect. Registrare esattamente il medesimo URL nei pannelli OAuth dei provider. Il codice richiede permessi limitati agli eventi/calendari e rifiuta scope mancanti.

- `MEDORA_CALENDAR_TOKEN_ENCRYPTION_KEY`: 32 byte casuali codificati in Base64 canonico. È usata per AES-256-GCM delle credenziali OAuth salvate. Conservare una copia di ripristino in un secret manager distinto e predisporre una procedura di rotazione; la perdita della chiave rende illeggibili i token già salvati.

### Verifica prima di abilitare l'upload

1. Eseguire i container scanner/OCR e voice in un ambiente isolato, senza rete in uscita non necessaria.
2. Verificare autenticazione del servizio, TLS, limiti di memoria/CPU, timeout e limiti di dimensione.
3. Eseguire test con file benigni, file infetti di test standard (EICAR solo in ambiente isolato), PDF corrotti, immagini grandi e risposte malformate.
4. Verificare che file in quarantena non siano mai scaricabili o accessibili da URL pubblici.
5. Verificare cancellazione, retention, backup cifrati, log senza contenuto clinico e audit degli accessi.
6. Solo dopo esito positivo, impostare `MEDORA_DOCUMENT_UPLOAD_ENABLED=true` nel runtime e ripetere i test end-to-end con account professionali autorizzati.

### Stato e criterio di attivazione

La presenza di bucket privati o il successo della build dei container non prova che i servizi siano online o sicuri in produzione. Non abilitare documenti, AI, voce o calendario finché ogni servizio non è raggiungibile, autenticato, contrattualizzato e verificato sul progetto Supabase e sul dominio di produzione corretti.


## Ambito sanitario esclusivo — migrazioni da escludere dalla nuova baseline

La nuova istanza deve includere esclusivamente il perimetro sanitario. Le migrazioni `0047_professional_crm.sql`, `0048_professional_quotes.sql`, `0049_professional_quote_versions.sql`, `0050_professional_quote_version_trigger_grant.sql`, `0051_professional_job_calendar_events.sql`, `0052_professional_job_calendar_tenant_foreign_keys.sql`, `0070_professional_job_foreign_key_indexes.sql` e `0071_workpilot_additional_sectors.sql` sono componenti CRM/WorkPilot non sanitari o multi-settore e non devono essere applicate alla baseline healthcare-only senza una revisione e un piano di dipendenze.

La migrazione `0067_workpilot_organization_sector.sql` non va copiata automaticamente: contiene logica di settore e riferimenti alle tabelle CRM. Per il nuovo progetto occorre una migrazione dedicata che consenta soltanto `health` e mantenga le RPC account necessarie (`list_my_workpilot_studios`, `bootstrap_my_workpilot_studio`, e compatibilità client) senza dipendenze CRM. Anche le migrazioni successive devono essere verificate per dipendenze prima di creare il manifest sanitario. Il workflow CI corrente applica tutte le migrazioni e continuerà a testare la suite completa; va aggiunto un secondo workflow di test healthcare-only prima di dichiarare pronta la nuova baseline.

Non eseguire un ciclo di migrazioni su un progetto vuoto finché il manifest healthcare-only e il suo test CI non sono completati.
