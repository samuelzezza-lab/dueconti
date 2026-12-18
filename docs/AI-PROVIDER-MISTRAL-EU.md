# Provider AI Mistral EU

## Scelta tecnica e modello

Il gateway server-side supporta il provider dedicato `mistral_eu`, che invia richieste Chat Completions all'endpoint europeo `https://api.eu.mistral.ai/v1/chat/completions`.

Il modello configurato è **Mistral Small 4**, ID `mistral-small-2603`. La documentazione ufficiale Mistral lo identifica come modello GA e indica Chat Completions, finestra di contesto da 256K e prezzi standard di 0,15 USD/milione di token in input e 0,60 USD/milione in output. L'inferenza regionale costa 1,1× il listino standard: ai fini delle stime usare quindi 0,165 USD/M input e 0,66 USD/M output. Verificare sempre il listino prima di definire prezzi commerciali.

Fonti ufficiali:
- Modello e ID: https://docs.mistral.ai/models/mistral-small-4-0-26-03
- Prezzi: https://docs.mistral.ai/inference/pricing
- Inferenza regionale: https://docs.mistral.ai/inference/regional-inference

## Configurazione richiesta

Configurazione nel runtime server (mai nel browser e mai nei file pubblici):

- `MEDORA_AI_MODE=private`
- `MEDORA_AI_PROCESSING_APPROVED=true` — **rilascio legale esplicito**, non impostare finché non sono chiusi i gate in `docs/compliance/HEALTHCARE-GO-LIVE-REGISTER.md`
- `MEDORA_MISTRAL_TRAINING_OPTOUT_CONFIRMED=true` — impostare solo dopo aver verificato nel pannello/contratto Mistral che l'opt-out training sia effettivamente attivo per l'organizzazione API
- `MEDORA_MISTRAL_ZDR_CONFIRMED=true` — impostare solo dopo approvazione Mistral e verifica che ZDR risulti attivo per l'organizzazione e per l'endpoint stateless usato
- `MEDORA_AI_PROVIDER=mistral_eu`
- `MEDORA_AI_MODEL=mistral-small-2603`
- `MEDORA_MISTRAL_API_KEY=<secret>`
- `MEDORA_AI_TIMEOUT_MS=25000`

La chiave deve essere conservata esclusivamente come secret del runtime. Non inserirla nel repository, nei log o nelle richieste del browser.

## Localizzazione e limiti della garanzia regionale

L'endpoint EU instrada l'elaborazione/inferenza verso infrastrutture situate nell'UE e nei paesi EFTA. **Non equivale a residenza europea di tutti i dati e sistemi Mistral**: configurazione account, API key, fatturazione, gestione accessi, analytics e altri metadati operativi possono essere trattati al di fuori della regione. Anche gli altri fornitori della piattaforma (hosting, database, storage, backup, email, calendario e monitoraggio) devono essere valutati separatamente.

## DPA, addestramento e Zero Data Retention

Questi controlli sono distinti e non vanno confusi:

1. **Opt-out training:** il DPA Mistral prevede il trattamento di dati per l'addestramento salvo opt-out del cliente. Prima di trattare dati personali o riservati, verificare e documentare che l'organizzazione abbia effettivamente disattivato l'uso per training e che l'opzione copra il servizio API utilizzato.
2. **Zero Data Retention (ZDR):** per le API stateless supportate, ZDR evita la conservazione di input e output oltre il tempo necessario a generare la risposta. È separato dall'opt-out training.
3. **Attivazione ZDR:** la documentazione Mistral indica che ZDR è disponibile per organizzazioni pay-as-you-go e richiede una richiesta/approvazione. Non presumere che sia attivo: verificarne lo stato nel pannello amministrativo. Il gateway richiede ora un'attestazione runtime separata dall'opt-out training.
4. **Perimetro ZDR:** la documentazione include `/v1/chat/completions` tra gli endpoint supportati; non estendere automaticamente la garanzia a prodotti stateful, Files API, batch, agenti o altri servizi non elencati.
5. **Disponibilità regionale del modello:** prima dell'attivazione, chiamare `GET https://api.eu.mistral.ai/v1/models` con la chiave conservata lato server e verificare che la risposta contenga esattamente `mistral-small-2603`. La disponibilità globale del modello non prova automaticamente la disponibilità sull'endpoint EU.

Fonti ufficiali:
- DPA: https://legal.mistral.ai/terms/data-processing-addendum/
- ZDR: https://docs.mistral.ai/admin/monitor-comply/zero-data-retention/
- Guida ZDR: https://help.mistral.ai/en/articles/347612-can-i-activate-zero-data-retention-zdr

**Regola go-live:** nessun dato sanitario, giudiziario, finanziario o comunque riservato deve essere inviato al provider finché DPA, opt-out training, stato ZDR, sub-responsabili, trasferimenti e istruzioni documentate del cliente non sono stati verificati per iscritto. L'endpoint EU da solo non basta.

## Sicurezza e comportamento del gateway

- La chiave è letta esclusivamente dal backend.
- Il gateway mantiene autenticazione, membership dello studio, policy per task, rate limit, timeout, limite dimensione risposta e audit senza registrare prompt o output.
- Le risposte richiedono revisione umana.
- Non è previsto fallback automatico verso endpoint globali o provider non autorizzati.
- Se il segreto manca, la configurazione non corrisponde al modello previsto o `MEDORA_AI_PROCESSING_APPROVED` non è esattamente `true`, il gateway resta chiuso e non invia dati al provider.
- I test automatici verificano chiave mancante, modello non autorizzato, endpoint EU, autenticazione, isolamento organizzativo e gestione degli errori.

## Costi di riferimento e limiti

Per una richiesta ipotetica con 4.000 token input e 1.000 output:
- input: 4.000 × 0,165 USD/M = 0,00066 USD;
- output: 1.000 × 0,66 USD/M = 0,00066 USD;
- totale stimato: **0,00132 USD per richiesta**.

Stime illustrative:
- 1.000 richieste: 1,32 USD;
- 10.000 richieste: 13,20 USD;
- 100.000 richieste: 132 USD.

Non sono preventivi né costi complessivi del prodotto: documenti lunghi, cronologia, prompt, output e OCR possono aumentare il consumo. L'OCR ha un listino separato. Aggiungere hosting, database, storage, backup, sicurezza, assistenza, imposte e costi aziendali. Implementare quote per token/costo e limiti di spesa prima della vendita; non promettere AI illimitata.

## Attivazione operativa — ultima fase

1. Completare tutti i gate di `docs/compliance/HEALTHCARE-GO-LIVE-REGISTER.md` e ottenere approvazione documentata del titolare e dei consulenti competenti.
2. Confermare in modo documentato opt-out training e ZDR attivo per l'organizzazione e per gli endpoint effettivamente usati.
3. Solo dopo tale verifica, impostare separatamente `MEDORA_MISTRAL_TRAINING_OPTOUT_CONFIRMED=true` e `MEDORA_MISTRAL_ZDR_CONFIRMED=true` nei secrets del runtime. Queste variabili non attivano i controlli presso Mistral: registrano una verifica già compiuta e consentono al gateway di proseguire.
4. Definire limiti di spesa e quote per piano.
5. Inserire gli altri valori come secrets del runtime Cloudflare, senza inviarli in chat o inserirli nel repository.
6. Eseguire richieste di test con dati inventati e controllare risposta, audit e assenza di contenuti sensibili nei log.
7. Ripetere i test per ciascun settore e per i documenti.
8. Autorizzare l'uso con dati reali solo dopo approvazione legale e tecnica del titolare del trattamento.

La configurazione del provider non costituisce certificazione GDPR, autorizzazione sanitaria, qualificazione ACN o idoneità per ospedali e ASL.
