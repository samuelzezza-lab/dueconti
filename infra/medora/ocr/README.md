# Sanità360 — estrazione testo e OCR isolati

Servizio separato per estrarre testo da PDF e immagini dopo che il file ha superato ClamAV. Non usa AI generativa e non formula valutazioni cliniche.

## Funzioni e limiti

- PDF: estrae il testo digitale con Poppler e applica OCR Tesseract alle pagine senza testo.
- RTF e TXT: estrazione testuale senza modello generativo.
- Immagini: OCR Tesseract con italiano e inglese; conversione isolata per WebP, HEIC/HEIF e AVIF.
- Massimo 15 MB, 5 pagine PDF e 28.000 caratteri estratti per richiesta.
- Una sola elaborazione contemporanea; timeout e file temporanei con permessi 0600.
- Ogni file temporaneo viene eliminato al termine. Il servizio non conserva documenti né risultati.
- La risposta include riferimenti di pagina e richiede sempre revisione umana. L'OCR può omettere o leggere male numeri, date, nomi e simboli.

## Avvio locale

```sh
docker build -t sanita360-ocr infra/medora/ocr
docker run --rm -p 127.0.0.1:8081:8081 \
  -e MEDORA_OCR_TOKEN="$(openssl rand -hex 32)" \
  sanita360-ocr
```

In produzione l'hostname HTTPS deve essere raggiungibile dal Cloudflare Worker tramite reverse proxy o Cloudflare Tunnel con origine privata. Non esporre direttamente la porta applicativa a Internet. Impostare limiti CPU/memoria, filesystem temporaneo e regole di rete che blocchino l'uscita Internet; il container gira come utente non-root e non necessita di accesso esterno per elaborare i file.

## Configurazione Sanità360

Secrets server-side:
- `MEDORA_DOCUMENT_OCR_ENABLED=true`
- `MEDORA_OCR_URL=https://<hostname-raggiungibile-dal-worker>/extract`
- `MEDORA_OCR_TOKEN=<segreto casuale di almeno 32 caratteri>`
- `MEDORA_OCR_ALLOWED_HOSTS=<hostname esatto>`

Non attivare con dati sanitari reali finché titolare/DPO, DPA, DPIA, retention e misure tecniche non sono approvati. L'estrazione non certifica l'autenticità o la completezza del documento.
