# Sanità360 — servizio antivirus isolato

Questo servizio esegue ClamAV in un container separato. Non è un servizio gestito da Cloudflare e non viene avviato automaticamente dal sito. Va distribuito su un host/container privato, con HTTPS, accesso di rete limitato e contratto/ruoli privacy verificati prima di inviare dati sanitari.

## Avvio locale

```sh
docker build -t sanita360-clamav infra/medora/scanner
docker run --rm -p 127.0.0.1:8080:8080 \
  -e MEDORA_SCANNER_TOKEN="$(openssl rand -hex 32)" \
  sanita360-clamav
```

Per l'applicazione in produzione l'hostname HTTPS deve essere raggiungibile dal Cloudflare Worker; mantenere l'origine privata dietro un reverse proxy o Cloudflare Tunnel e consentire soltanto le richieste autorizzate con il bearer token. Non esporre direttamente il socket TCP di clamd (porta 3310): pubblicare solo l'API HTTP tramite TLS. Non usare il mapping localhost come configurazione di produzione.

## Contratto HTTP

- `GET /healthz`: stato del demone e freschezza dei database firme; richiede lo stesso bearer token del servizio e ritorna 503 se firme mancanti o più vecchie di 48 ore.
- `POST /scan`: riceve il file binario (massimo 15 MB), con `Authorization: Bearer <token>`, `X-Content-SHA256` e `X-Detected-Media-Type`.
- Verifica il checksum prima della scansione, usa un file temporaneo con permessi 0600 e lo elimina sempre dopo il controllo.
- Risposta `clean` o `infected` soltanto dopo ClamAV. Timeout, firme non aggiornate, errori del demone e risultati incoerenti producono un errore, mai un esito pulito.
- Non restituisce contenuti del file né il nome del file e non scrive contenuti, token o risultati dettagliati nei log HTTP.

## Configurazione Cloudflare/Sanità360

Impostare esclusivamente lato server:
- `MEDORA_AV_SCANNER_URL=https://<hostname-privato>/scan`
- `MEDORA_AV_SCANNER_TOKEN=<segreto casuale di almeno 32 caratteri>`
- `MEDORA_AV_SCANNER_ALLOWED_HOSTS=<hostname esatto>`
- `MEDORA_DOCUMENT_UPLOAD_ENABLED=true` solo dopo distribuzione, TLS, firewall e test del servizio.

L'endpoint applicativo rifiuta il caricamento se il servizio non è configurato, non raggiungibile, risponde con redirect, restituisce checksum diverso o firme più vecchie di 48 ore. Un file infetto non viene archiviato. Il file viene scritto nel bucket privato soltanto dopo il verdetto pulito; la riga documento viene marcata `clean` solo dopo la scansione.

## Limiti

ClamAV è una difesa antimalware, non una garanzia che il documento sia innocuo, corretto, autentico o privo di contenuti malevoli per parser/AI. L'OCR e l'estrazione richiedono un secondo ambiente isolato, limiti CPU/memoria/tempo, parser aggiornati e protezione da prompt injection. Non abilitare l'analisi AI né il QR solo sulla base dell'esito antivirus. La distribuzione richiede un host sempre acceso e adeguato; non è inclusa in Cloudflare Workers e può avere costi. Prima di usarlo con dati reali servono DPA, DPIA, retention, backup, accessi e verifica indipendente.
