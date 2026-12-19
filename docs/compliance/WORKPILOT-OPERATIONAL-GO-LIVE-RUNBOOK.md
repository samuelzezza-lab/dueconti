# Sanità360 — runbook operativo di chiusura e attivazione

Aggiornato: 18 dicembre 2026. Documento operativo interno. Non è una certificazione, un DPA, una DPIA o un'autorizzazione sanitaria.

## 1. Stato verificato nel codice

- Worker Cloudflare configurato nel repository: `fudget`, entrypoint OpenNext `.open-next/worker.js`, binding AI remoto in `wrangler.toml`.
- Comando di rilascio già definito: `npm run deploy`.
- Workflow GitHub manuale `.github/workflows/cloudflare-deploy.yml`: limitato al branch `main`, controlla i segreti richiesti, installa le dipendenze, esegue typecheck e test, pubblica il Worker e verifica HTTP e i controlli di sicurezza previsti dallo smoke test.
- Il workflow di deploy non è stato eseguito con credenziali reali: sul commit `3f74728d0038d6e1bb2164f349cc531bc5c8937c` il job risulta `skipped`. La raggiungibilità storica di `https://prezzospesa.it` non dimostra che il dominio sia quello definitivo né che serva il commit corrente. URL pubblico, associazione del dominio e versione Worker attiva devono essere verificati dalla dashboard Cloudflare e con uno smoke test esterno dopo il deploy.
- Ultimo commit verificato `3f74728d0038d6e1bb2164f349cc531bc5c8937c`: Sanità360 CI run `50474449657`, PostgreSQL run `50474449624` e CodeQL run `50474449681` tutti verdi. Il workflow Cloudflare Deploy run `50474449550` è stato saltato perché il commit non richiedeva il deploy e le credenziali/variabile di produzione non sono configurate. Lo smoke test verifica anche le tre pagine legali, il manifest PWA, l'URL HTTPS dell'immagine Open Graph e il confine settore-organizzazione.
- I servizi scanner/OCR e voce sono container separati, non processi eseguiti dentro Cloudflare Workers.

## 2. Attivazione pubblicazione Cloudflare

Nel repository GitHub, configurare solo tramite la sezione Actions secrets and variables:

| Tipo | Nome | Valore richiesto |
|---|---|---|
| Secret | `CLOUDFLARE_API_TOKEN` | Token dedicato con i soli permessi necessari al deploy Workers sul corretto account |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | ID dell'account Cloudflare proprietario del Worker |
| Variable | `SANITA360_PRODUCTION_URL` | URL HTTPS definitivo della homepage Sanità360 |

Non inserire mai questi valori nel repository o in chat. Verificare che il token non abbia permessi DNS/account non necessari. Avviare il workflow manualmente da GitHub Actions sul branch `main`. Il workflow deve terminare con successo e lo smoke test deve superare i controlli HTTP e di sicurezza della homepage Sanità360.

Il dominio `https://prezzospesa.it` è un riferimento storico e non è confermato come dominio definitivo Sanità360. Non dichiarare che serva la versione corrente senza una verifica esterna dopo il deploy. Mantenere `noindex, nofollow` finché il titolare non conferma il dominio definitivo. Controllare dalla dashboard Cloudflare che il Worker `fudget` e il dominio associato corrispondano alla versione attesa.

## 3. Servizi esterni che non sono inclusi nel Worker

### Scanner antivirus e OCR

Il servizio ClamAV/Tesseract/Poppler è in `infra/medora/scanner`. Richiede un host o servizio container sempre disponibile, storage temporaneo, aggiornamento firme antivirus, HTTPS privato, firewall e token dedicato. Il Worker non lo avvia. Il caricamento documenti deve restare disabilitato finché:
- il servizio è distribuito e raggiungibile solo dal backend;
- le firme ClamAV sono aggiornate;
- checksum, limiti, HEIC/HEIF/AVIF, PDF e immagini sono provati;
- gli errori e i timeout producono un rifiuto, mai un falso esito pulito;
- retention, cancellazione e logging sono verificati.

### Trascrizione vocale

Il servizio Whisper è in `infra/medora/voice`. Richiede Docker/Compose su un host CPU, download iniziale del modello fissato, volume persistente del modello, token dedicato, rete privata e proxy HTTPS. Il container di inferenza non è ospitato da Cloudflare. Non attivare la funzione finché il servizio non è distribuito, protetto e collaudato con audio sintetico/non personale.

### AI e traduzione

Il file `.env.example` non seleziona alcun provider AI. La route richiede una scelta esplicita e il gate di approvazione privacy/contrattuale resta chiuso. Mistral EU è l'unico provider con tariffa e prenotazione budget implementate; prima di abilitarlo servono conferme contrattuali, training opt-out/ZDR, log/retention, sub-responsabili e configurazione dei segreti. Vertex AI UE e gateway privato non sono attivabili dalla route finché non sono implementati e verificati tariffa, budget e contratti. Non usare un provider alternativo come fallback automatico. Le funzioni che possono costituire pratica clinica o consiglio medico restano fuori dal perimetro finché non è completata la valutazione legale/regolatoria.

### Database e agenda

I progetti Supabase main e staging risultano documentati come distinti; occorre verificare nell'account i project ref effettivi, i secrets runtime e la corretta applicazione delle migrazioni prima di usare produzione. Google/Microsoft Calendar richiedono applicazioni OAuth registrate, redirect URI esatti, consenso e segreti server-side. Nessuna integrazione va dichiarata funzionante finché non viene completato un collegamento reale di prova con un account di test.

## 4. Gate di rilascio per funzione

| Funzione | Stato predefinito prudente | Evidenza prima di attivare |
|---|---|---|
| Homepage e navigazione | Testabile senza dati personali | Smoke test e revisione visuale su desktop/mobile |
| Account | Test con account di prova | Registrazione, login, reset, revoca sessione, ruoli e MFA dove richiesto |
| Documenti/OCR | Disabilitato finché scanner non disponibile | Container, antivirus, OCR, storage privato, cancellazione e test upload/download |
| AI documentale | Disabilitata per dati sanitari reali | Provider approvato, DPA, regione, retention, supervisione umana e valutazione d'uso |
| Traduzione sanitaria | Nessun invio di dati reali a provider non approvato | Provider/contratto approvati, qualità linguistica e controllo professionista |
| QR paziente | Hard-disabled nel codice | Verifica indipendente destinatario, approvazione titolare, privacy review e test end-to-end |
| Agenda | Solo account di prova | OAuth, scope minimo, revoca, sincronizzazione e gestione errori |
| Ospedali/ASL | Non abilitato | Tutti i gate tecnici, contrattuali, ACN/procurement e accettazione dell'ente applicabili |

## 5. Checklist del collaudo senza dati sanitari

- [ ] Aprire homepage da desktop e telefono; controllare menu, leggibilità, scroll e collegamenti.
- [ ] Provare ogni settore e verificare che la selezione mostri strumenti coerenti, non risposte simulate.
- [ ] Provare input testo, selezione file e richiesta di accesso a fotocamera solo in ambiente di test.
- [ ] Verificare che API non autenticate restituiscano rifiuti coerenti e non espongano contenuti.
- [ ] Verificare che QR paziente resti bloccato.
- [ ] Verificare che documenti e voce segnalino chiaramente indisponibilità quando i servizi esterni non sono configurati.
- [ ] Verificare account di test, recupero accesso e logout.
- [ ] Eseguire i collegamenti OAuth soltanto con account di test.
- [ ] Verificare che nessun dato di test appaia nei log, analytics o URL.
- [ ] Registrare commit, esito CI, esito deploy e URL effettivamente collaudato.

## 6. Divieto di dichiarazioni premature

Non dichiarare il prodotto "conforme GDPR", "certificato", "autorizzato ASL", "qualificato ACN", "pronto per ospedali" o "AI privata" sulla sola base del codice. Queste affermazioni richiedono evidenze esterne, contratti, configurazioni reali, verifiche indipendenti e decisioni dei soggetti competenti.

Per una prima prova con una professionista usare solo account e documenti fittizi, creati appositamente per il test. Nessun referto, prescrizione o dato identificabile di paziente.


## Chiarimento AI: trasporto presente non equivale a provider attivabile

Il gateway contiene trasporti per provider privato OpenAI-compatible, Vertex AI EU e Mistral EU. La route applicativa ha però attualmente una tariffa e una prenotazione budget mensile implementate solo per Mistral EU `mistral-small-2603`. Vertex AI e provider privati non-Mistral vengono bloccati dalla route con HTTP 503 prima dell'elaborazione perché non hanno una tariffa di riserva/consuntivo approvata. Il gate legale `MEDORA_AI_PROCESSING_APPROVED` resta inoltre obbligatorio e non va attivato senza approvazioni documentate. Di conseguenza `.env.example` non preseleziona più un provider: nessun modello è pronto per dati reali.


## 7. Isolamento dei dati tra settori — nuovo confine server-side

La migrazione `0067_workpilot_organization_sector.sql` aggiunge `medora.organizations.sector_id`. Il settore è registrato nel database, non viene deciso dal browser e non può essere cambiato dopo l'assegnazione. La schermata account carica solo gli spazi del settore attivo e crea nuovi spazi con il settore esplicito tramite le RPC dedicate.

Il gateway AI, il caricamento documenti, il CRM e i preventivi confrontano il settore richiesto con quello registrato nell'organizzazione. I trigger PostgreSQL impediscono inoltre a qualsiasi scrittura sulle tabelle CRM/preventivi di associare un record a un settore diverso, anche se la scrittura usa `service_role`.

Le organizzazioni legacy vengono classificate solo se i record esistenti indicano un unico settore; gli spazi con dati misti restano senza settore e vengono bloccati. L'RPC di assegnazione può completare solo uno spazio vuoto o con dati coerenti, non può correggere automaticamente uno spazio misto.

**Stato del rilascio:** migrazioni 0061–0069 applicate e verificate su entrambi i progetti Supabase collegati. I test transazionali remoti della RPC di creazione spazio, del blocco CRM cross-settore e della visibilità tra due account distinti sono superati; tutte le transazioni di prova sono state annullate.

Le 23 route API Medora hanno ora un controllo server-side del settore: ogni route verifica il settore assegnato oppure è limitata al settore sanitario. Le route generiche che prima non controllavano il settore ora rifiutano organizzazioni senza settore assegnato. Il test automatico di copertura è incluso nel repository.

I tre workflow sono verdi sul commit `d363189ed082cc54be023dfea0df3b3c248d4406`: CI run `50371264662`, PostgreSQL run `50371264714`, CodeQL run `50371264723`.

**Verifica database:** 11 tabelle critiche hanno RLS attivo e forzato. Il ruolo anon non può accedere allo schema `medora`; il ruolo authenticated non dispone di lettura diretta delle tabelle organizzative. Un test di isolamento tra due account ha restituito zero spazi esterni visibili.

**Storage verificato:** entrambi i progetti hanno i tre bucket richiesti con `public=false`; RLS è attivo su `storage.objects` e non esistono policy che autorizzino accesso diretto ad anon/authenticated. Le letture di prova con entrambi i ruoli hanno restituito zero oggetti visibili. Restore, cifratura, accesso amministrativo e flusso completo con file sintetici restano da verificare.

**Avviso Supabase:** il progetto `eivmktaoxyynjhhwmeri` mantiene il warning relativo a `pg_net` nello schema `public`. L'estensione risulta non rilocabile e non sono stati trovati job cron che la chiamino; non va rimossa/spostata senza verifica ulteriore delle funzioni e delle integrazioni.

Restano aperti:
- mapping tra i due progetti Supabase e gli ambienti runtime main/staging;
- deploy Cloudflare del commit corrente e verifica della versione effettivamente pubblicata;
- distribuzione privata dello scanner antivirus e del servizio voce;
- configurazione contrattuale del provider AI, con gate ancora chiuso;
- QR paziente, ancora disabilitato;
- test di restore, penetration test indipendente, verifiche ACN/PA e collaudo dell'ente.

Per ora:
- non riutilizzare uno spazio tra settori diversi;
- usare uno spazio dedicato per ogni settore;
- non usare dati sanitari reali;
- non abilitare la modalità department finché non è completato il collaudo end-to-end.

## 8. Dominio pubblico e anteprime social

Una verifica pubblica precedente ha confermato che `https://prezzospesa.it` risponde. Il repository ha poi aggiornato anteprima Open Graph/Twitter, favicon e PWA; il commit corrente non è ancora stato distribuito, quindi tali risorse vanno riverificate dopo il deploy effettivo.

La pagina mantiene `noindex, nofollow`: non rimuovere questa protezione finché il titolare non conferma il dominio definitivo e la versione pubblica da indicizzare. `NEXT_PUBLIC_APP_URL` è il valore di configurazione per il dominio definitivo; il fallback attuale è `https://prezzospesa.it` e va sostituito se il dominio cambia.
