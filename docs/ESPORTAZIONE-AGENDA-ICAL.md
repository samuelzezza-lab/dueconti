# Esportazione agenda in formato iCalendar

Il CRM genera un file `.ics` locale per importare gli appuntamenti in Apple Calendar
ed in altri programmi compatibili con RFC 5545. L'esportazione non equivale a una
sincronizzazione OAuth: le modifiche successive non aggiornano automaticamente il file.

## Dati inclusi

- Identificativo tecnico del lavoro, titolo, descrizione inserita dall'operatore,
  inizio e fine dell'appuntamento.
- Gli orari vengono normalizzati in UTC e scritti con il suffisso `Z`.
- Il nome, l'email e il telefono del cliente non vengono aggiunti automaticamente.

## Protezioni del formato

- Virgole, punti e virgola, barre inverse e interruzioni di riga sono codificati
  secondo le regole del testo iCalendar.
- I caratteri di controllo non ammessi vengono rimossi.
- Le righe vengono ripiegate a un massimo di 75 ottetti UTF-8 senza spezzare
  caratteri Unicode.
- Gli appuntamenti incompleti o con fine non successiva all'inizio vengono rifiutati.

Il file viene creato nel browser e non viene caricato sul server. L'utente deve
comunque controllare il contenuto prima di condividerlo o importarlo in un account
esterno.
