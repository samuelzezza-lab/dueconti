# WorkPilot AI — runbook operativo di chiusura e attivazione

Aggiornato: 18 dicembre 2026. Documento operativo interno. Non è una certificazione, un DPA, una DPIA o un'autorizzazione sanitaria.

## 1. Stato verificato nel codice

- Worker Cloudflare configurato nel repository: `fudget`, entrypoint OpenNext `.open-next/worker.js`, binding AI remoto in `wrangler.toml`.
- Comando di rilascio già definito: `npm run deploy`.
- Workflow GitHub manuale `.github/workflows/cloudflare-deploy.yml`: limitato al branch `main`, controlla i segreti richiesti, installa le dipendenze, esegue typecheck e test, pubblica il Worker e verifica HTTP e la presenza del marchio WorkPilot AI sulla homepage.
- Il workflow manuale non è stato eseguito con credenziali reali. Una verifica pubblica del 18 dicembre conferma però che `https://prezzospesa.it` serve la homepage aggiornata WorkPilot AI e le pagine Privacy/Condizioni/Cookie. Non è stato possibile leggere dalla dashboard l'esatto identificativo della versione Worker.
- Ultimo commit verificato `7b5993151fdcb8a68feb69c13b39621ab04f8111`: CI, PostgreSQL migration tests e CodeQL tutti verdi. Lo smoke test verifica anche le tre pagine legali, il manifest PWA e l'URL HTTPS dell'immagine Open Graph.
- I servizi scanner/OCR e voce sono container separati, non processi eseguiti dentro Cloudflare Workers.

## 2. Attivazione pubblicazione Cloudflare

Nel repository GitHub, configurare solo tramite la sezione Actions secrets and variables:

| Tipo | Nome | Valore richiesto |
|---|---|---|
| Secret | `CLOUDFLARE_API_TOKEN` | Token dedicato con i soli permessi necessari al deploy Workers sul corretto account |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | ID dell'account Cloudflare proprietario del Worker |
| Variable | `WORKPILOT_PRODUCTION_URL` | URL HTTPS definitivo della homepage WorkPilot AI |

Non inserire mai questi valori nel repository o in chat. Verificare che il token non abbia permessi DNS/account non necessari. Avviare il workflow manualmente da GitHub Actions sul branch `main`. Il workflow deve terminare con successo e lo smoke test deve trovare il testo WorkPilot AI sulla homepage.

Il dominio `https://prezzospesa.it` è attualmente raggiungibile e serve WorkPilot AI. Prima del rilascio commerciale, confermare se resterà il dominio definitivo; finché non viene confermato, il sito resta `noindex, nofollow`. Controllare dalla dashboard Cloudflare che il Worker `fudget` e il dominio associato corrispondano alla versione attesa.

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

Il file `.env.example` indica un possibile percorso Vertex AI UE, ma il provider non è approvato per dati sanitari reali. Prima di abilitarlo servono progetto e account del soggetto corretto, IAM, endpoint regionale effettivamente supportato dal modello, configurazione dei segreti lato server, limiti di spesa, verifica log/retention e documentazione contrattuale. Non usare un provider o modello alternativo come fallback automatico. Le funzioni che possono costituire pratica clinica o consiglio medico restano fuori dal perimetro finché non è completata la valutazione legale/regolatoria.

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


## 7. Isolamento dei dati tra settori — limite attuale

La selezione di settore e professione in `src/app/workspace.tsx` viene salvata nel browser (`localStorage`) e inserita nel contesto della richiesta AI. Non esiste ancora un'associazione server-side obbligatoria tra `sector_id` e ogni record professionale. Le risorse sono attualmente isolate principalmente per organizzazione.

Di conseguenza, cambiare settore nell'interfaccia **non** crea da solo un confine di sicurezza tra documenti, clienti, preventivi, attività e agenda. Il workspace seleziona inoltre la prima organizzazione disponibile al caricamento; non esiste ancora un'associazione automatica e verificata settore-organizzazione.

Fino all'implementazione e ai test di un confine settore server-side:
- non riutilizzare la stessa organizzazione per più settori;
- usare un'organizzazione distinta per ogni attività/settore e verificare sempre quale organizzazione è attiva;
- non presentare la separazione settoriale come automatica o garantita;
- non inserire dati sanitari reali o dati di clienti di settori diversi nello stesso studio;
- prima del rilascio multi-settore completo, aggiungere una mappatura persistente settore-organizzazione, controlli server-side su tutte le route, storage, export, agenda, job e audit, più test negativi cross-settore.

Questo è un gate tecnico di prodotto, distinto dall'isolamento tra organizzazioni già presente.


## 8. Dominio pubblico e anteprime social

Una verifica pubblica del 18 dicembre 2026 ha confermato che `https://prezzospesa.it` risponde e mostra il titolo WorkPilot AI. La risposta pubblica, però, non prova quale commit sia distribuito. In quella verifica l'anteprima Open Graph/Twitter puntava ancora a `http://localhost:3000` e mostrava il vecchio marchio Portale Italia; il favicon e la PWA avevano ancora il vecchio logo. Sono state aggiornate le risorse nel repository, ma devono essere riverificate dopo il deploy effettivo.

La pagina mantiene `noindex, nofollow`: non rimuovere questa protezione finché il titolare non conferma il dominio definitivo e la versione pubblica da indicizzare. `NEXT_PUBLIC_APP_URL` è il valore di configurazione per il dominio definitivo; il fallback attuale è `https://prezzospesa.it` e va sostituito se il dominio cambia.
