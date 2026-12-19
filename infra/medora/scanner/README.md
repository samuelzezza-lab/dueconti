# Sanità360 — servizio antivirus isolato

Questo servizio esegue ClamAV in un container separato. Non è un servizio gestito da Cloudflare e non viene avviato automaticamente dal sito. Va distribuito su un host/container privato, con HTTPS, accesso di rete limitato e contratto/ruoli privacy verificati prima di inviare dati sanitari.

## Avvio con Compose (host di test o staging isolato)

Dalla root del repository, impostare un token casuale in un secret manager o in un file `.env` locale non versionato, quindi avviare:

```sh
export MEDORA_SCANNER_TOKEN="$(openssl rand -hex 32)"
docker compose -f infra/medora/scanner/compose.yaml up -d --build
```

Il Compose limita memoria a 3 GiB, CPU a 2 core, processi a 128, filesystem root in sola lettura e temporanei in tmpfs; persiste soltanto il database firme ClamAV. La porta è pubblicata su loopback (`127.0.0.1:8080`), non su interfacce pubbliche. Il container richiede uscita di rete per il download/aggiornamento delle firme ClamAV: applicare firewall/egress allowlist verso i server ufficiali di aggiornamento e non aprire ingress pubblico. Un reverse proxy HTTPS privato deve essere configurato separatamente e accettare richieste soltanto dal runtime server Sanità360.

Per arrestare il servizio: `docker compose -f infra/medora/scanner/compose.yaml down`. Non rimuovere il volume firme se non si intende scaricarle nuovamente.

## Contratto HTTP

- `GET /healthz`: stato del demone e freschezza dei database firme. Ritorna 503 se firme mancanti o più vecchie di 48 ore.
- `POST /scan`: riceve il file binario (massimo 15 MB), con `Authorization: Bearer <token>`, `X-Content-SHA256` e `X-Detected-Media-Type`; verifica il checksum e restituisce il verdetto ClamAV.
- `POST /extract`: riceve lo stesso file, verifica il checksum e restituisce testo con riferimenti pagina. Per PDF digitali usa Poppler; per PDF scansionati e immagini usa Tesseract italiano/inglese. HEIC/HEIF/AVIF vengono convertiti in PNG in area temporanea isolata prima dell’OCR. Massimo 30 pagine e 120.000 caratteri estratti.
- Verifica il checksum prima della scansione, usa un file temporaneo con permessi 0600 e lo elimina sempre dopo il controllo.
- Risposta `clean` o `infected` soltanto dopo ClamAV. Timeout, firme non aggiornate, errori del demone e risultati incoerenti producono un errore, mai un esito pulito.
- Non restituisce contenuti del file né il nome del file e non scrive contenuti, token o risultati dettagliati nei log HTTP.

## Configurazione Cloudflare/Sanità360

Impostare esclusivamente lato server:
- `MEDORA_AV_SCANNER_URL=https://<hostname-privato>/scan` (l’applicazione usa lo stesso host per `/extract`)
- `MEDORA_AV_SCANNER_TOKEN=<segreto casuale di almeno 32 caratteri>`
- `MEDORA_AV_SCANNER_ALLOWED_HOSTS=<hostname esatto>`
- `MEDORA_DOCUMENT_UPLOAD_ENABLED=true` solo dopo distribuzione, TLS, firewall e test del servizio.

L'endpoint applicativo rifiuta il caricamento se il servizio non è configurato, non raggiungibile, risponde con redirect, restituisce checksum diverso o firme più vecchie di 48 ore. Un file infetto non viene archiviato. Il file viene scritto nel bucket privato soltanto dopo il verdetto pulito; la riga documento viene marcata `clean` solo dopo la scansione.

## Limiti

ClamAV è una difesa antimalware, non una garanzia che il documento sia innocuo, corretto, autentico o privo di contenuti malevoli per parser/AI. L’OCR gira nello stesso container isolato e usa limiti CPU/memoria/tempo, parser aggiornati e protezione da prompt injection. Non abilitare l'analisi AI né il QR solo sulla base dell'esito antivirus. La distribuzione richiede un host sempre acceso e adeguato; non è inclusa in Cloudflare Workers e può avere costi. Prima di usarlo con dati reali servono DPA, DPIA, retention, backup, accessi e verifica indipendente.
