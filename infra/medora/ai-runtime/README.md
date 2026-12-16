# Medora — runtime AI privato

Questo pacchetto avvia un endpoint OpenAI-compatible locale per sviluppo e validazione tecnica. Non è una certificazione ACN, una configurazione pronta per un ospedale o un'autorizzazione al trattamento di dati sanitari.

## Requisiti

- Host Linux con Docker Compose e driver NVIDIA Container Toolkit compatibile.
- GPU con memoria sufficiente per il modello scelto; il modello predefinito è da 24B parametri e richiede hardware significativo.
- Accesso al modello Hugging Face e verifica preventiva della licenza/versione e dei termini applicabili.
- Una chiave casuale dedicata generata fuori dal repository.

## Avvio

Impostare le variabili nell'ambiente del server (non committare file .env):

- MEDORA_AI_API_KEY: segreto casuale lungo, diverso per ogni ambiente.
- MEDORA_MODEL_ID: ID e versione immutabile del modello approvato dopo verifica della licenza.

Avviare con `docker compose -f infra/medora/ai-runtime/compose.yaml up -d`.

Il servizio espone la porta 8000 solo su loopback dell'host. Non pubblicarla su Internet. Il gateway Medora deve raggiungerla tramite rete privata, VPN o proxy autenticato e configurare la propria allowlist. Non disabilitare TLS fuori da loopback.

## Collegamento al gateway Medora

Configurare sul server applicativo, esclusivamente come variabili server-side:

- MEDORA_AI_MODE=private
- MEDORA_AI_BASE_URL=https://hostname-privato/v1
- MEDORA_AI_ALLOWED_HOSTS=hostname-privato
- MEDORA_AI_MODEL=medora-approved-model
- MEDORA_AI_API_KEY=<stesso segreto del runtime>
- MEDORA_AI_TIMEOUT_MS=25000

Nota: il gateway applicativo aggiunge già il percorso `/v1/chat/completions`. Quindi MEDORA_AI_BASE_URL deve essere l'URL base senza il suffisso `/v1`, ad esempio `https://hostname-privato`.

## Prima di qualsiasi uso reale

1. Bloccare e registrare versione e checksum del modello.
2. Verificare licenza commerciale, termini, restrizioni e obblighi di attribuzione.
3. Eseguire test linguistici e di sicurezza con dati sintetici.
4. Applicare autenticazione del runtime, firewall, TLS, patching, monitoraggio e backup.
5. Per ASL, verificare classificazione del servizio e qualificazione ACN dell'intera soluzione infrastrutturale; predisporre contratti, DPIA, DPA, SLA, audit e continuità operativa.
6. Non inviare dati sanitari reali finché responsabili privacy/sicurezza dell'ente e consulenti competenti non hanno approvato il trattamento.

Il modello locale evita l'invio a un'API AI pubblica, ma non rende da solo conforme il trattamento e non garantisce accuratezza clinica. Medora resta limitato alle attività amministrative abilitate dal gateway; ogni risultato richiede revisione umana.
