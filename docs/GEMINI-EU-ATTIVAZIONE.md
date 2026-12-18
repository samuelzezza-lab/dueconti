# Attivazione Gemini per Sanità360 — percorso UE

## Obiettivo e architettura

Il browser non chiama Google direttamente. Il flusso previsto è:

1. Il professionista autenticato invia una richiesta all'API Sanità360.
2. Sanità360 verifica sessione, appartenenza allo studio, permessi, limiti e stato del documento.
3. Il Worker firma lato server un assertion JWT con la chiave privata del service account e lo scambia con un OAuth access token Google a breve durata.
4. Sanità360 chiama l'endpoint OpenAI-compatible del Gemini platform nella multi-regione UE.
5. Il risultato torna al professionista come bozza da controllare; prompt, testo del paziente e risposta non vengono inseriti nei log applicativi.

Il PC dell'utente non deve rimanere acceso. Non viene ospitato alcun modello sul computer del titolare.

## Scelta del modello e della regione

Configurazione iniziale prevista:
- Provider: Google Cloud Gemini platform (non AI Studio consumer).
- Modello: `google/gemini-3.5-flash`.
- Location: `eu`.
- Host: `aiplatform.eu.rep.googleapis.com`.
- API: endpoint OpenAI-compatible Chat Completions.
- Modello consentito dal gateway: allowlist esatta, non valore libero.

Google documenta gli endpoint multi-regione UE e la disponibilità di Gemini 3.5 Flash. La scelta UE è un confine geografico di elaborazione ML; non significa automaticamente conformità GDPR né trattamento esclusivamente in Italia. Verificare sempre la matrice aggiornata di modello, funzionalità ed endpoint prima di cambiare versione.

Riferimenti ufficiali:
- https://docs.cloud.google.com/gemini/platform/resources/locations
- https://docs.cloud.google.com/gemini/platform/models/start/openai
- https://docs.cloud.google.com/gemini/platform/resources/data-residency

## Configurazione Google Cloud richiesta

Da eseguire nel progetto Google Cloud dedicato a Sanità360:

1. Attivare billing e l'API Gemini platform / Vertex AI richiesta dalla documentazione Google.
2. Verificare che il modello selezionato sia disponibile nella location `eu`.
3. Creare un service account dedicato esclusivamente all'invocazione del modello.
4. Concedere solo i permessi strettamente necessari per l'inferenza. La documentazione usa il ruolo predefinito `roles/aiplatform.user`; prima del go-live valutare un ruolo personalizzato più ristretto se tutte le autorizzazioni necessarie sono identificabili.
5. Generare una chiave JSON solo se non è disponibile un meccanismo di federazione identità supportato per il runtime. La chiave privata non deve essere inviata in chat, committata su GitHub, inserita nel frontend o salvata in file pubblici.
6. Conservare il JSON completo come Cloudflare Worker secret `MEDORA_GOOGLE_SERVICE_ACCOUNT_JSON`. Limitare l'accesso amministrativo al secret e predisporre rotazione/revoca.
7. Impostare le variabili:
   - `MEDORA_AI_MODE=private`
   - `MEDORA_AI_PROVIDER=google_vertex_eu`
   - `MEDORA_AI_MODEL=google/gemini-3.5-flash`
   - `MEDORA_GOOGLE_CLOUD_PROJECT=<project-id>`
   - `MEDORA_GOOGLE_CLOUD_LOCATION=eu`
   - `MEDORA_AI_TIMEOUT_MS=25000`
8. Pubblicare il Worker e verificare un test con soli dati sintetici.

Comando per aggiungere il secret dal proprio terminale autenticato:
```bash
npx wrangler secret put MEDORA_GOOGLE_SERVICE_ACCOUNT_JSON
```
Incollare il contenuto del JSON solo nel prompt locale del terminale attendibile, mai in ChatGPT o in un issue/commit.

## Sicurezza implementata nel gateway

- Le credenziali sono lette solo lato server.
- Il gateway rifiuta configurazioni non complete, provider non riconosciuti, modelli non allowlisted e location diversa da `eu`.
- L'assertion JWT è firmato in runtime; l'access token Google è temporaneo e viene riutilizzato solo in memoria dell'istanza fino alla scadenza.
- Le chiamate usano HTTPS, timeout, cache disabilitata e redirect rifiutati.
- Nessun prompt, risposta, token o chiave viene scritto nei log applicativi.
- Il risultato richiede revisione umana.
- I limiti e i controlli di autorizzazione esistenti restano attivi.

## Privacy: condizioni da verificare prima di dati sanitari reali

La documentazione Google descrive restrizioni all'uso dei dati cliente per addestramento e specifiche regole di monitoraggio abusi. Non va promesso uno zero-data-retention assoluto senza verificare il prodotto, il modello, il contratto e le condizioni applicabili: per alcune richieste sospette i prompt possono essere conservati per un periodo limitato per indagini sull'abuso. Consultare:
- https://docs.cloud.google.com/gemini/platform/resources/zero-data-retention
- https://docs.cloud.google.com/gemini/platform/models/safety/abuse-monitoring
- https://cloud.google.com/terms/data-processing-addendum

Prima del go-live con dati sanitari occorre documentare almeno:
- ruolo di titolare/responsabile e istruzioni documentate;
- DPA/CDPA e sub-responsabili applicabili;
- base giuridica e condizione applicabile per dati sanitari ex art. 9 GDPR;
- informativa, minimizzazione, retention e cancellazione;
- DPIA quando richiesta e valutazione dei trasferimenti/accessi;
- configurazione effettiva di regione, logging, abuse monitoring e supporto;
- controllo accessi, gestione incidenti, backup, audit e test indipendenti.

La selezione dell'endpoint UE non sostituisce queste verifiche. Nessuna dichiarazione di conformità, certificazione, approvazione ASL o idoneità clinica è implicita nel codice.

## Test obbligatori

- Configurazione mancante o errata: il gateway deve rimanere disattivato.
- Service account non valido o token OAuth rifiutato: risposta generica, senza dettagli sensibili.
- Endpoint Google non disponibile / timeout / quota esaurita: nessun fallback verso endpoint globali o API consumer.
- Verificare che nessuna chiamata venga inviata a host diversi da `aiplatform.eu.rep.googleapis.com` e `oauth2.googleapis.com`.
- Testare autorizzazione e isolamento tra due studi con account sintetici.
- Verificare audit senza contenuti, rate limit, output e revisione umana.
- Eseguire test con documenti sintetici, inclusi tentativi di prompt injection.
- Verificare la fatturazione e configurare budget alert e quote. Gli alert non sono un tetto rigido alla spesa.

## Stato

Il gateway contiene il supporto tecnico per il provider Google Vertex AI UE, ma non è attivo finché il titolare non configura il progetto Google Cloud e il secret Cloudflare. Il codice non prova da solo il corretto trattamento dei dati, la conformità GDPR o la disponibilità del servizio in produzione.
