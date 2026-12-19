# Sanità360 — distribuzione AI per studi privati e sanità pubblica

Aggiornato: 17 dicembre 2026.

## Decisione tecnica

Sanità360 dispone di un gateway server-side con tre adapter selezionabili: `private_openai_compatible`, `google_vertex_eu` e `mistral_eu`. **Soltanto `private_openai_compatible`, se punta a un runtime realmente gestito e isolato dal titolare o dal suo fornitore autorizzato, è inferenza self-hosted.** Vertex AI e Mistral sono servizi esterni e richiedono una valutazione separata del fornitore, dei trasferimenti, dei contratti e delle garanzie applicabili.

`MEDORA_AI_MODE=private` è un interruttore applicativo e non dimostra, da solo, che il modello sia self-hosted, che esista una garanzia zero-retention o che i dati non siano trattati da terzi. Il protocollo OpenAI-compatible consente di sostituire il runtime senza modificare le funzioni Sanità360; non costituisce una certificazione né un'approvazione per uso sanitario.

## Cosa è stato aggiunto nel codice

- `src/server/medora/ai-policy.ts`: elenco chiuso delle attività abilitate.
- `src/server/medora/ai-gateway.ts`: gateway server-side, autorizzazione tenant, endpoint privato allowlisted, timeout, nessun log di prompt/risposte e revisione umana obbligatoria.
- Test di policy, identità, separazione organizzazioni, allowlist e risposta del provider.

Il gateway è collegato alla Route Handler `/api/medora/ai`. La Route Handler verifica token, sessione attiva, membership, settore, MFA, limiti e budget dello studio. Il provider non è operativo finché non viene configurato e validato; non va mai invocato direttamente dal browser. La route API richiede `MEDORA_AI_PROCESSING_APPROVED=true` e che il settore verificato sia presente in `MEDORA_AI_APPROVED_SECTORS` (lista separata da virgole). Il settore non viene considerato approvato perché compare nell'interfaccia: l'approvazione è una decisione operativa separata e resta obbligatoria per ogni verticale.

## Workflow esposti dal backend e stato regolatorio

Il backend espone task documentali, amministrativi e alcuni task che possono trattare informazioni cliniche individuali. L'elenco tecnico aggiornato e la valutazione preliminare funzione per funzione sono mantenuti in `docs/compliance/AI-INTENDED-PURPOSE-MDR-AI-ACT-ASSESSMENT.md`.

Tra i task esistenti ci sono OCR/document assistance, sintesi della storia del paziente, report fisioterapici, bozze di lettere tra professionisti, fogli di istruzioni per il paziente, traduzione sanitaria, controlli documentali e controlli formali di prescrizioni. Non è corretto descrivere l'intero insieme come puramente amministrativo: alcuni task richiedono una specifica valutazione MDR/AI Act in base alla destinazione d'uso e al modo in cui l'output è utilizzato nella cura del singolo paziente.

Il gateway rifiuta task espliciti di diagnosi, triage, trattamento e decisione clinica automatica. I prompt richiedono revisione umana, ma tale revisione non esclude da sola la qualificazione come dispositivo medico.

**Stato di rilascio:** i task sono presenti nel codice per sviluppo e test sintetici. Il gate `MEDORA_AI_PROCESSING_APPROVED` e l'allowlist settoriale devono restare disabilitati per dati sanitari reali finché non sono completate la valutazione regolatoria, la verifica dei fornitori e le approvazioni privacy/contrattuali. Non dichiarare i task clinici autorizzati o pronti per l'uso reale.

## Verifica del runtime prima dell'attivazione

Dopo aver distribuito i tre servizi privati e configurato gli endpoint lato server, eseguire dal nodo applicativo:

```sh
# Verifica isolata del runtime AI (usa solo dati sintetici)
node infra/medora/ai-runtime/smoke-test.mjs

# Verifica integrata AI + antivirus/OCR + voce, quando anche quei servizi sono attivi
node infra/medora/runtime/smoke-test.mjs
```

Lo smoke test verifica HTTPS e hostname allowlistati, ClamAV con firme aggiornate, scansione di un file di testo sintetico, OCR italiano su testo sintetico, health del trascrittore Whisper e una richiesta AI sintetica senza dati sanitari. Non stampa token, prompt o risposta del modello. Un esito positivo è un controllo tecnico iniziale, non sostituisce test di carico, qualità linguistica, penetration test, DPA/DPIA o approvazione del titolare. Lo script non viene eseguito dalla CI perché richiede i runtime e i segreti privati reali.

## Configurazione

Variabili server-side, mai con prefisso `NEXT_PUBLIC_`:

- `MEDORA_AI_MODE=private`
- `MEDORA_AI_PROVIDER=private_openai_compatible` per inferenza self-hosted; `google_vertex_eu` o `mistral_eu` soltanto dopo la rispettiva valutazione contrattuale e tecnica.
- Per `private_openai_compatible`: `MEDORA_AI_BASE_URL=https://<hostname-privato>`, `MEDORA_AI_ALLOWED_HOSTS=<hostname-privato>`, `MEDORA_AI_MODEL=<id-modello-validato>` e `MEDORA_AI_API_KEY=<segreto-generato-per-il-runtime>`.
- `MEDORA_AI_PROCESSING_APPROVED=true` e `MEDORA_AI_APPROVED_SECTORS=health`: non inserirli nel deployment finché il titolare non ha completato e documentato le verifiche applicabili. La seconda variabile è una allowlist di settori approvati, separati da virgole. Ogni voce deve essere un identificatore minuscolo valido; voci vuote, malformate o duplicate bloccano l'intera configurazione (fail closed). Non usare spazi interni agli identificatori e non copiare l'elenco dei settori mostrati nell'interfaccia: inserire soltanto quelli effettivamente approvati.
- Per Mistral EU, `MEDORA_MISTRAL_TRAINING_OPTOUT_CONFIRMED=true` e `MEDORA_MISTRAL_ZDR_CONFIRMED=true` possono essere impostati soltanto dopo conferma documentale sullo specifico account/contratto: il codice non può dedurre queste garanzie dalla regione dell'endpoint.
- `MEDORA_AI_TIMEOUT_MS=25000`
- For `private_openai_compatible` and `google_vertex_eu`, configure `MEDORA_AI_INPUT_COST_USD_MICROS_PER_MILLION_TOKENS`, `MEDORA_AI_OUTPUT_COST_USD_MICROS_PER_MILLION_TOKENS` and `MEDORA_AI_PRICING_VERSION`. Rates are internal cost estimates in USD micro-units per million tokens, not provider quotations. For self-hosted models, calculate them from measured infrastructure cost and expected utilization; missing, zero, malformed or excessive rates block AI requests. Mistral EU retains its versioned rate card.
- `MEDORA_AI_ACCESS_CLIENT_ID` e `MEDORA_AI_ACCESS_CLIENT_SECRET`: opzionali, ma da configurare entrambi quando si usa Cloudflare Access Service Token davanti al tunnel AI.

Se la modalità, il segreto, il modello o la allowlist mancano, il gateway resta disattivato. In produzione è obbligatorio HTTPS. L'endpoint deve essere raggiungibile soltanto dalla rete applicativa autorizzata; la allowlist hostname non sostituisce firewall, autenticazione del runtime e segmentazione di rete.

## Scelta del modello e licenza

**Candidato per i soli test sintetici: `Qwen/Qwen3-8B`.** La scheda ufficiale dichiara licenza Apache-2.0, 8,2 miliardi di parametri e supporto multilingue per oltre 100 lingue. vLLM documenta il supporto Qwen3 e l'API OpenAI-compatible. Non è una validazione per l'italiano sanitario e non è approvato per dati reali: prima di un test tecnico occorre verificare la GPU/VRAM disponibile, fissare una revisione immutabile del repository e registrare il checksum dei pesi.

Fonti tecniche:
- Modello e licenza: https://huggingface.co/Qwen/Qwen3-8B
- Servizio OpenAI-compatible vLLM: https://docs.vllm.ai/en/latest/serving/online_serving/openai_compatible_server/

Prima di distribuirlo occorre archiviare per ogni versione:
- nome, versione e checksum del modello;
- licenza esatta e diritto di uso commerciale, modifica e redistribuzione;
- condizioni per uso sanitario e da parte della PA;
- scheda tecnica, lingue supportate e limiti noti;
- valutazioni su accuratezza, bias, robustezza, prompt injection e sicurezza;
- esiti di test su casi italiani rappresentativi, con dati sintetici o adeguatamente anonimizzati.

Non scaricare un modello soltanto perché è definito open-weight: alcune licenze hanno soglie, obblighi o restrizioni commerciali.

## Requisiti per Sanità360 Public

Il deployment per enti pubblici deve essere un ambiente separato da Sanità360 Studio:
- infrastruttura e servizio cloud verificati nel catalogo ACN rispetto alla classificazione dell'ente;
- database, storage, backup, chiavi, log e credenziali separati;
- identità federata dell'ente, MFA e ruoli;
- cifratura in transito e a riposo, gestione chiavi e rotazione;
- logging di audit con protezione da manomissione e retention definita;
- vulnerability management, penetration test, incident response e continuità operativa;
- DPA, sub-responsabili, localizzazione, accessi di supporto e trasferimenti documentati;
- esportazione, cancellazione e restituzione dei dati a fine contratto;
- DPIA e documentazione del trattamento definite con l'ente;
- requisiti di gara, SLA, supporto e livelli di servizio verificati.

Un modello self-hosted non rende automaticamente Medora conforme, né rende automaticamente qualificato il cloud. La qualificazione si verifica per il servizio concreto e per la classificazione dei dati e dei servizi dell'ente.

## Stato

Fondazioni di codice e test: aggiunte nel repository.
Provider, modello, licenza, infrastruttura, autenticazione, database, storage, integrazione UI, test di sicurezza e qualificazione ACN: non ancora configurati o verificati. La CI verde verifica il codice e le migrazioni, non la presenza di questi servizi o delle approvazioni.
Non inserire dati sanitari reali finché questi requisiti non sono completati e verificati.
