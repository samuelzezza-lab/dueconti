# Sbrigo — Fase 1

Pagina di presentazione e lista d'attesa, realizzata con HTML, CSS e JavaScript semplice e Cloudflare Pages Functions.

## Struttura

- `src/index.html`: pagina unica e contenuti.
- `src/style.css`: grafica responsive e accessibile.
- `src/app.js`: test A/B, fonte di provenienza, FAQ e invio lista.
- `src/privacy.html`, `src/termini.html`: bozze da completare e verificare.
- `functions/api/waitlist.js`: endpoint POST, Turnstile, limite richieste e salvataggio D1.
- `migrations/0001_waitlist.sql`: tabelle lista e limiti anti-abuso.
- `public/`: file sorgente per logo, favicon e anteprima social; le copie in `src/public/` sono quelle pubblicate da Pages.

## Pubblicazione su Cloudflare Pages

1. Collega questo repository a Cloudflare Pages.
2. Imposta il comando di build su `exit 0` e la cartella di output su `src`. Cloudflare lo consiglia per rendere disponibili le Pages Functions anche per un sito statico.
3. La cartella `functions/` si trova alla radice del repository: Pages la riconosce come Pages Functions.
4. Crea il database: nel pannello Cloudflare apri **Workers & Pages → D1 SQL Database → Create database** e chiamalo `sbrigo-waitlist`.
5. Apri il database, entra in **Console**, incolla tutto il contenuto di `migrations/0001_waitlist.sql` e premi **Execute**. Devono comparire le tabelle `waitlist` e `waitlist_rate_limits`.
6. Apri **Workers & Pages → progetto Sbrigo → Settings → Bindings → Add → D1 database**. Scrivi `DB` come nome variabile, seleziona `sbrigo-waitlist` e salva. Configura l'ambiente Production; per testare anche le anteprime, aggiungi la stessa binding a Preview. Fai un nuovo deploy.
7. In **Settings → Variables and Secrets** aggiungi questi due valori come **Secrets** per Production:
   - `TURNSTILE_SECRET`: chiave segreta del widget Turnstile.
   - `IP_HASH_SECRET`: stringa casuale lunga e privata per creare l'impronta dell'IP.
8. Crea un widget Turnstile per il dominio. La **site key** è pubblica: sostituisci `INSERISCI_LA_SITE_KEY` nel file `src/index.html` con la site key. Non inserire mai la secret key nel repository.
9. Salva e fai un nuovo deploy. La funzione di iscrizione risponderà correttamente solo quando D1, binding e i due Secrets saranno configurati.

## Verifica

- Apri la pagina da telefono e desktop.
- Verifica che il titolo A/B rimanga uguale al ricaricamento sullo stesso dispositivo.
- Prova entrambi i moduli con una email valida, consenso selezionato e controllo Turnstile superato.
- Verifica in D1 che l'email sia minuscola, la variante e la fonte siano presenti e che l'IP non sia salvato in chiaro.
- Prova a inviare senza consenso e senza token: il server deve rifiutare.
- La query per confrontare le varianti è:

  ```sql
  SELECT variante, COUNT(*) AS iscrizioni
  FROM waitlist
  GROUP BY variante
  ORDER BY variante;
  ```

## Variabili e dati sensibili

Non committare mai `TURNSTILE_SECRET`, `IP_HASH_SECRET`, chiavi Stripe o chiavi di servizi email. Inseriscile solo in Cloudflare come Secrets.

## Scelte e cose ancora da completare

- I font Sora e Inter vengono caricati da Google Fonts con `display=swap`; se si vuole evitare la richiesta a Google, posso ospitare i file font localmente in un passaggio successivo.
- La privacy e i termini sono bozze, non documenti legali definitivi. Inserire identità e recapiti del titolare, fornitori effettivi e tempi di conservazione; revisione professionale prima della pubblicazione.
- L'invio di email di conferma non è ancora attivato. Per la doppia conferma propongo **Resend**: il piano gratuito indica 3.000 email al mese, massimo 100 al giorno e fino a 3 domini. Per attivarlo occorrono un dominio mittente verificato, una chiave API salvata come Secret `RESEND_API_KEY` su Cloudflare e una modifica al database per generare e verificare un token di conferma. Non inviamo email finché il mittente non è verificato e il flusso non è implementato e testato.
- Cloudflare Web Analytics: nel pannello vai su **Workers & Pages → progetto Sbrigo → Metrics → Web Analytics → Enable**. Per leggere le statistiche apri **Web Analytics** dal menu Cloudflare e seleziona il sito: troverai visite, visitatori, pagine e metriche di performance. Le iscrizioni si contano invece in D1 con la query qui sopra. Non viene aggiunto uno script di analytics di terze parti.
- Il sito non deve essere considerato pronto a raccogliere iscrizioni finché D1, binding, segreti e site key Turnstile non sono configurati.
