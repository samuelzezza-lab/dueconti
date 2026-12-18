# Validazione date e importi del gestionale professionale

Queste regole descrivono i controlli lato server. La UI non è considerata una
barriera di sicurezza: ogni valore viene verificato nuovamente dall'API.

## Scadenze

- Le scadenze giornaliere accettano esclusivamente il formato `YYYY-MM-DD`.
- Il calendario è verificato realmente: non basta che la stringa abbia la forma
  corretta. Giorni inesistenti e anni bisestili errati vengono rifiutati.
- L'anno `0000` non è ammesso; gli anni da `0001` a `9999` sono gestiti senza
  le particolarità di `Date.UTC` per gli anni inferiori a 100.

## Appuntamenti

- Inizio e fine devono essere entrambi presenti oppure entrambi assenti.
- I timestamp accettati sono istanti UTC canonici nel formato prodotto da
  `Date.prototype.toISOString()`.
- La fine deve essere successiva all'inizio e la durata non può superare 24 ore.
- I controlli sono condivisi nelle funzioni `src/lib/iso-date.ts`,
  `src/lib/iso-instant.ts` e `src/lib/appointment-window.ts`.

## Preventivi

- Quantità e prezzi hanno limiti massimi applicati anche dal calcolatore.
- Le righe vengono arrotondate ai centesimi prima del totale imponibile.
- Il totale deve rimanere entro il limite numerico previsto; i valori non finiti
  o eccessivi vengono rifiutati.
- L'IVA è un dato inserito dall'operatore, non viene dedotta dall'AI. Il preventivo
  resta una bozza da verificare prima dell'invio.

Questi controlli migliorano la validazione applicativa, ma non costituiscono
consulenza fiscale, certificazione o attestazione di conformità normativa.
