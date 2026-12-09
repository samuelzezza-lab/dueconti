# Template tariffe private, ALPI e ticket

Compilare `listino_sanitario.csv` una riga per tariffa. Usare codici prestazione quando presenti, regime (SSN/ALPI/privato), prezzo numerico in EUR, unità di prezzo, intervallo di validità e URL del PDF ufficiale. Conservare SHA-256 e pagina del documento.

Per estrarre candidati da un PDF:
```bash
python scripts/import/estrai-pdf-listino.py tariffario-ufficiale.pdf
```
Richiede Poppler (`pdftotext`). L'output è una coda di revisione, non un listino importabile: il riconoscimento del prezzo non associa in modo affidabile la riga alla prestazione o al regime. Solo dopo il controllo umano compilare il template, impostare `affidabilita=ufficiale` e usare la fonte ufficiale registrata/verificata. Nessun prezzo mancante va convertito in 0.
