# Provider AI Mistral EU

## Scelta tecnica

Il gateway server-side supporta il provider dedicato `mistral_eu`, che invia richieste Chat Completions all'endpoint europeo `https://api.eu.mistral.ai/v1/chat/completions`.

Configurazione richiesta nel runtime server (mai nel browser e mai nei file pubblici):

- `MEDORA_AI_MODE=private`
- `MEDORA_AI_PROVIDER=mistral_eu`
- `MEDORA_AI_MODEL=mistral-small-2603`
- `MEDORA_MISTRAL_API_KEY=<secret>`
- `MEDORA_AI_TIMEOUT_MS=25000`

Il modello identificato è Mistral Small 4, versione `mistral-small-2603`. L'endpoint EU seleziona l'inferenza regionale; non significa che ogni metadato di account, fatturazione o controllo sia trattato esclusivamente nell'UE.

## Sicurezza e comportamento

- La chiave è letta esclusivamente dal backend.
- Il gateway mantiene autenticazione, membership dello studio, policy per task, rate limit, timeout, limite dimensione risposta e audit senza registrare prompt o output.
- Le risposte richiedono revisione umana.
- Non è previsto fallback automatico verso endpoint globali o provider non autorizzati.
- Se il segreto manca o la configurazione non corrisponde al modello previsto, il gateway resta chiuso e restituisce servizio AI non configurato.

## Attivazione operativa

1. Creare un account/organizzazione Mistral e un API key con scadenza.
2. Verificare DPA, sub-responsabili, retention, trasferimenti e opzioni regionali per il piano scelto.
3. Inserire i valori sopra come secrets del runtime Cloudflare, senza inviarli in chat o inserirli nel repository.
4. Eseguire una richiesta di test con dati inventati e controllare risposta, audit e assenza di contenuti sensibili nei log.
5. Ripetere i test per ciascun settore e per i documenti; non abilitare dati sanitari, giudiziari o finanziari reali prima della verifica legale e tecnica.

## Costi

Il consumo API è a pagamento e dipende dai token effettivamente elaborati, dal modello e dall'endpoint regionale. Impostare limiti di spesa e monitoraggio nel pannello del provider. Non promettere un costo fisso per utente.
