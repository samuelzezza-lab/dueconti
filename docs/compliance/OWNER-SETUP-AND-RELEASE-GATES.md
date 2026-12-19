# Sanità360 — checklist operativa per il titolare e configurazione del rilascio

**Aggiornato:** 19 dicembre 2026  
**Stato:** PRE-LANCIO — NO-GO per dati personali/sanitari reali.

Questo documento raccoglie soltanto le configurazioni che richiedono l'accesso del titolare agli account esterni. Non inserire mai valori segreti nel repository, nei ticket, nelle chat o in file condivisi. Impostare i segreti esclusivamente nei secret store del runtime di destinazione. Le variabili non devono avere prefisso `NEXT_PUBLIC_`.

## 1. Stato verificato dell'ambiente

- Il progetto Supabase dedicato Sanità360 è attivo nella regione UE.
- Lo schema applicativo `medora` contiene 20 tabelle; tutte hanno RLS abilitata e FORCE RLS.
- I bucket `sanita360-document-quarantine` e `sanita360-private-documents` sono privati, con limite di 15 MiB e allowlist MIME.
- Non risultano policy su `storage.objects`: l'accesso diretto del client resta chiuso. Non aggiungere policy permissive per “far funzionare” gli upload; il percorso server-side deve essere collaudato con identità sintetiche.
- I bucket non contengono oggetti e lo schema non contiene dati di pazienti.
- `pg_net` non risulta installato nel progetto dedicato (verificato con `pg_extension`).
- Il codice è predisposto per OAuth Google/Microsoft, scanner ClamAV/OCR e gateway AI, ma non significa che tali servizi siano stati distribuiti o collegati.
- Nessun deploy Cloudflare è stato eseguito.

## 2. Agenda Google e Microsoft

Configurare sul runtime server-side soltanto dopo aver completato il consenso e i redirect URI nei portali dei provider.

Google:
- `GOOGLE_CALENDAR_CLIENT_ID`
- `GOOGLE_CALENDAR_CLIENT_SECRET`
- `GOOGLE_CALENDAR_REDIRECT_URI`

Microsoft:
- `MICROSOFT_CALENDAR_CLIENT_ID`
- `MICROSOFT_CALENDAR_CLIENT_SECRET`
- `MICROSOFT_CALENDAR_REDIRECT_URI`

Entrambi i redirect URI devono essere HTTPS in produzione e corrispondere esattamente all'endpoint callback Sanità360 con il parametro provider previsto dal codice. Non usare wildcard. Non dichiarare attiva l'integrazione prima di verificare consenso, callback monouso, cifratura, refresh, revoca e sincronizzazione con account di test senza dati paziente.

Chiave di cifratura:
- `MEDORA_CALENDAR_TOKEN_ENCRYPTION_KEY`: 32 byte casuali codificati Base64 canonico. Generare fuori dal repository, conservarla in un secret manager e predisporre una procedura documentata di backup/rotazione. Perdere questa chiave rende inutilizzabili i token salvati.

## 3. Scanner antivirus e OCR

Il servizio deve essere distribuito separatamente su host/container privato, con HTTPS, firewall e hostname allowlistato. Non è fornito automaticamente da Cloudflare Workers.

Configurazione server-side:
- `MEDORA_AV_SCANNER_URL`: endpoint HTTPS privato `/scan` sul servizio documentato; il codice usa lo stesso host per `/extract`.
- `MEDORA_AV_SCANNER_TOKEN`: segreto casuale di almeno 32 caratteri.
- `MEDORA_AV_SCANNER_ALLOWED_HOSTS`: hostname esatto, senza wildcard.
- `MEDORA_DOCUMENT_UPLOAD_ENABLED=true`: soltanto dopo TLS, firewall, firme ClamAV aggiornate, test di checksum, file infetto, timeout e OCR sintetico.
- `MEDORA_DOCUMENT_PROCESSING_APPROVED=true`: non impostare prima dell'approvazione privacy/contrattuale del trattamento.

Il servizio deve fallire chiuso: scanner non raggiungibile, firme non aggiornate, timeout, checksum discordante o OCR non valido non devono mai produrre un file “pulito” né promuovere il documento.

## 4. Gateway AI

Il gateway resta disabilitato finché non esistono endpoint, contratti, documentazione sulla localizzazione e prove di sicurezza/qualità. Non usare Workers AI come fallback per contenuti sanitari.

Per runtime OpenAI-compatible privato:
- `MEDORA_AI_MODE=private`
- `MEDORA_AI_PROVIDER=private_openai_compatible`
- `MEDORA_AI_BASE_URL`: URL HTTPS base, senza `/v1`, host esatto allowlistato
- `MEDORA_AI_ALLOWED_HOSTS`: hostname esatto
- `MEDORA_AI_MODEL`: ID/versione immutabile del modello approvato
- `MEDORA_AI_API_KEY`: segreto dedicato
- `MEDORA_AI_TIMEOUT_MS=25000`
- `MEDORA_AI_ACCESS_CLIENT_ID` e `MEDORA_AI_ACCESS_CLIENT_SECRET`: entrambi obbligatori se il tunnel usa Cloudflare Access Service Auth.

Gate applicativo indipendente:
- `MEDORA_AI_PROCESSING_APPROVED` deve restare diverso da `true` fino all'approvazione documentata.
- `MEDORA_AI_APPROVED_SECTORS` deve elencare esclusivamente i settori approvati. Nessun settore va approvato per default.
- Per Mistral EU, i flag di training opt-out e ZDR sono accettabili solo dopo aver acquisito prove contrattuali specifiche: non impostarli sulla base di dichiarazioni non verificate.
- Per Google Vertex EU occorrono progetto, account di servizio, ruolo minimo, regione UE e conferma contrattuale del trattamento.

La configurazione del provider non sostituisce DPA, DPIA, analisi MDR/AI Act, test di modello, controllo umano e approvazione del titolare.

## 5. Supabase e Cloudflare

Configurare soltanto nell'ambiente runtime previsto:
- `MEDORA_SUPABASE_URL`
- `MEDORA_SUPABASE_ANON_KEY`
- `MEDORA_SUPABASE_SERVICE_ROLE_KEY`

La chiave service-role deve essere solo server-side e mai inviata al browser. Il project ref deve corrispondere all'ambiente Sanità360 dedicato. Non riutilizzare i valori di altri progetti o prodotti.

Prima del deploy:
1. Verificare che ogni binding/secret sia associato al Worker e all'ambiente corretti.
2. Verificare che produzione e staging usino progetti e credenziali distinti.
3. Controllare che osservabilità e log non raccolgano prompt, documenti, token o dati personali.
4. Eseguire smoke test autenticazione, MFA, tenant, reparto, upload sintetico, agenda sintetica e route AI bloccata.
5. Tenere disabilitati upload e AI finché i relativi gate non sono approvati.
6. Pubblicare solo dopo revisione del titolare e approvazione del rilascio.

## 6. Backup e disaster recovery

Il repository contiene script per dump database, export Storage, cifratura AGE, checksum e restore isolato. Non è stato eseguito un backup/restore live in questa sessione.

Requisiti per il test:
- host con disco cifrato/effimero e accesso ristretto: gli script usano directory temporanee in chiaro prima/durante cifratura e restore;
- chiave AGE recipient e identity custodite separatamente;
- credenziali database e service-role del solo progetto di test;
- scritture documenti/agenda sospese durante il backup;
- progetto di destinazione distinto e isolato, inizialmente vuoto;
- prova di checksum, restore, Storage, tombstone cancellazioni e misurazione tempi;
- cancellazione dell'ambiente di prova e delle copie secondo procedura.

Non creare un nuovo progetto o sostenere costi senza confermare prima prezzo e destinazione. Non eseguire restore sul progetto corrente.

## 7. Approvazioni non delegabili al codice

Prima di qualsiasi uso reale servono almeno:
- identificazione del soggetto giuridico che offre il servizio e dei ruoli titolare/responsabile;
- DPA art. 28 e inventario dei sub-responsabili;
- basi giuridiche e condizioni art. 9 per ogni trattamento;
- DPIA quando richiesta e approvazione del titolare/DPO;
- retention per originali, OCR, output, log, backup e fornitori;
- analisi MDR/IVDR e AI Act per destinazione d'uso di ciascuna funzione;
- procedura incidenti, supporto, continuità, RPO/RTO;
- penetration test indipendente e test di isolamento multi-tenant;
- approvazione scritta del titolare e dei referenti privacy/sicurezza.

**Decisione:** finché questi controlli non sono documentati e approvati, Sanità360 resta in pre-lancio. Usare esclusivamente dati sintetici.
