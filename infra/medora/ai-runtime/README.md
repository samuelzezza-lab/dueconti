# Medora — runtime AI privato

Questo pacchetto avvia un endpoint OpenAI-compatible locale per sviluppo e validazione tecnica. Non è una certificazione ACN, una configurazione pronta per un ospedale o un'autorizzazione al trattamento di dati sanitari.

## Requisiti

- Host Linux con Docker Compose e driver NVIDIA Container Toolkit compatibile.
- GPU NVIDIA con VRAM sufficiente per il modello scelto. Qwen3-8B è soltanto un candidato iniziale (8,2B parametri), non un modello già approvato; la VRAM effettiva dipende da precisione, contesto e concorrenza.
- Accesso al modello Hugging Face e verifica preventiva della licenza/versione e dei termini applicabili.
- Una chiave casuale dedicata generata fuori dal repository.

## Avvio

Impostare le variabili nell'ambiente del server (non committare file .env):

- MEDORA_AI_API_KEY: segreto casuale lungo, diverso per ogni ambiente.
- MEDORA_MODEL_ID: ID e versione immutabile del modello approvato dopo verifica della licenza.

Avviare con `docker compose -f infra/medora/ai-runtime/compose.yaml up -d`.

vLLM non pubblica porte sull'host: è raggiungibile soltanto sulla rete Docker privata. Caddy espone `127.0.0.1:8080` e inoltra esclusivamente i percorsi `/v1/*`; tutti gli altri percorsi, incluso `/invocations`, ricevono 404. Non pubblicare direttamente vLLM su Internet.

Per collegare un Worker Cloudflare remoto, configura un Cloudflare Tunnel verso `http://localhost:8080`, associa un hostname dedicato e applica una policy Cloudflare Access di tipo Service Auth. Configura sul Worker i due secrets `MEDORA_AI_ACCESS_CLIENT_ID` e `MEDORA_AI_ACCESS_CLIENT_SECRET`. Il gateway invierà questi header insieme alla chiave API vLLM. Mantieni TLS sul tratto pubblico del tunnel e non creare route alternative che bypassino Caddy.

## Collegamento al gateway Medora

Configurare sul server applicativo, esclusivamente come variabili server-side:

- MEDORA_AI_MODE=private
- MEDORA_AI_BASE_URL=https://hostname-privato
- MEDORA_AI_ALLOWED_HOSTS=hostname-privato
- MEDORA_AI_MODEL=medora-approved-model
- MEDORA_AI_API_KEY=<stesso segreto del runtime>
- MEDORA_AI_TIMEOUT_MS=25000
- MEDORA_AI_ACCESS_CLIENT_ID e MEDORA_AI_ACCESS_CLIENT_SECRET: entrambi obbligatori se il runtime è pubblicato tramite Cloudflare Tunnel protetto da Access; non impostarne uno solo.

Nota: il gateway applicativo aggiunge già il percorso `/v1/chat/completions`. Quindi MEDORA_AI_BASE_URL deve essere l'URL base senza il suffisso `/v1`, ad esempio `https://hostname-privato`.

### Pubblicazione tramite Cloudflare Tunnel (opzionale)

Non esporre direttamente la porta vLLM su Internet. Se il nodo AI è separato dal Worker:
1. Mantieni vLLM su loopback e dietro un reverse proxy che inoltri esclusivamente `/v1/*`; blocca tutti gli altri percorsi, incluso `/invocations`.
2. Pubblica il reverse proxy tramite Cloudflare Tunnel e applica una policy Cloudflare Access con Service Auth.
3. Crea un Service Token e configura `MEDORA_AI_ACCESS_CLIENT_ID` e `MEDORA_AI_ACCESS_CLIENT_SECRET` come secrets server-side del Worker.
4. Mantieni anche la chiave API vLLM (`MEDORA_AI_API_KEY`): il token Access protegge il tunnel, la chiave protegge l'API di inferenza.
5. Verifica che il tunnel non renda raggiungibili endpoint amministrativi, metriche o API non necessarie.

Il gateway invia gli header Access soltanto quando entrambi i secrets sono presenti; se ne manca uno, la configurazione viene rifiutata.

### Verifica tecnica

Dopo aver avviato il runtime e configurato le variabili sul nodo applicativo, esegui:

```sh
node infra/medora/ai-runtime/smoke-test.mjs
```

Il test invia soltanto una richiesta sintetica, verifica HTTPS, allowlist, autenticazione e risposta OpenAI-compatible; non stampa chiavi, prompt o output. Un esito positivo dimostra la raggiungibilità tecnica, non la qualità clinica o l'idoneità al trattamento di dati sanitari.

## Prima di qualsiasi uso reale

1. Bloccare e registrare versione e checksum del modello.
2. Verificare licenza commerciale, termini, restrizioni e obblighi di attribuzione.
3. Eseguire test linguistici e di sicurezza con dati sintetici.
4. Applicare autenticazione del runtime, firewall, TLS, patching, monitoraggio e backup.
5. Per ASL, verificare classificazione del servizio e qualificazione ACN dell'intera soluzione infrastrutturale; predisporre contratti, DPIA, DPA, SLA, audit e continuità operativa.
6. Non inviare dati sanitari reali finché responsabili privacy/sicurezza dell'ente e consulenti competenti non hanno approvato il trattamento.

Il modello locale evita l'invio a un'API AI pubblica soltanto se l'intero percorso è effettivamente self-hosted, ma non rende da solo conforme il trattamento e non garantisce accuratezza clinica. Il gateway espone sia workflow amministrativi/documentali sia task che possono trattare informazioni cliniche individuali: la loro qualificazione MDR/AI Act è ancora da verificare funzione per funzione. Ogni risultato richiede revisione umana, che non sostituisce la valutazione regolatoria. Il gate per dati sanitari reali deve restare chiuso fino alle approvazioni tecniche, contrattuali, privacy e regolatorie.
