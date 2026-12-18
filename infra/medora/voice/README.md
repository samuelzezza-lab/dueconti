# WorkPilot AI — trascrizione vocale privata

Il servizio esegue Whisper localmente in un container CPU senza accesso Internet. Un container separato scarica una sola volta il modello con revisione fissata; il trascrittore usa poi la cache offline. L'audio viene scritto in una directory temporanea con permessi restrittivi e cancellato alla fine della richiesta. Non viene usata la dettatura del browser né un'API di trascrizione pubblica.

## Requisiti di distribuzione

- Host Linux con Docker Compose, CPU e memoria sufficienti; il modello small è il punto di partenza.
- Modello predefinito Systran/faster-whisper-small, revisione immutabile 536b0662742c02347bc0e980a01041f333bce120; la scheda pubblica dichiara licenza MIT e supporto multilingue. Verificare comunque licenza e provenienza nel processo di approvazione del titolare.
- Variabile server-side obbligatoria: MEDORA_WHISPER_TOKEN (almeno 32 caratteri). Modello e revisione hanno un default fissato; possono essere sovrascritti solo con un modello approvato e una revisione immutabile.
- Proxy HTTPS privato e firewall: la porta 8090 resta su loopback.

## Avvio

Da questa directory, impostare le tre variabili nel deployment e avviare:

```sh
docker compose -f infra/medora/voice/compose.yaml up -d --build
```

L'applicazione WorkPilot AI deve chiamare il servizio solo dal server tramite MEDORA_VOICE_TRANSCRIBER_URL, MEDORA_VOICE_TRANSCRIBER_TOKEN e MEDORA_VOICE_TRANSCRIBER_ALLOWED_HOSTS.

## Limiti

- Audio massimo 25 MB e 5 minuti; un'elaborazione alla volta per container.
- Formati: WebM, Ogg, MP4/M4A, MP3, WAV, AAC e FLAC.
- Trascrizione automatica con rilevamento lingua; massimo 30.000 caratteri.
- Audio temporaneo non archiviato. Il testo viene restituito al professionista e non salvato automaticamente.
- Il risultato deve essere corretto dal professionista; nomi, date, numeri e termini medici possono essere trascritti male.

Il container non è distribuito automaticamente da Cloudflare. Il container di download deve poter raggiungere Hugging Face soltanto per recuperare il modello fissato; il container che riceve audio è sulla rete interna e non ha egress. Prima di dati reali servono verifica del modello/licenza, DPA/DPIA, retention, test su accenti e terminologia italiana, sicurezza, logging senza audio/testo e approvazione del titolare. L'esecuzione locale non costituisce da sola conformità GDPR o idoneità ASL.
