# Sbrigo — Fase 1

Pagina di presentazione e lista d'attesa, realizzata con HTML, CSS e JavaScript semplice e Cloudflare Pages Functions.

## Struttura

- `src/index.html`: pagina unica e contenuti.
- `src/style.css`: grafica responsive e accessibile.
- `src/app.js`: test A/B, fonte di provenienza, FAQ e invio lista.
- `src/privacy.html`, `src/termini.html`: bozze da completare e verificare.
- `functions/api/waitlist.js`: endpoint POST, Turnstile, limite richieste e salvataggio D1.
- `migrations/0001_waitlist.sql`: tabelle lista e limiti anti-abuso.
- `public/`: logo, favicon e anteprima social in SVG.

## Pubblicazione su Cloudflare Pages

1. Collega questo repository a Cloudflare Pages.
2. Imposta il comando di build su `exit 0` e la cartella di output su `src`. Cloudflare lo consiglia per rendere disponibili le Pages Functions anche per un sito statico.
3. Il progetto usa la cartella `functions/` alla radice: Pages la riconosce come Pages Functions.
4. Crea un database D1 chiamato `sbrigo-waitlist` e copia il suo ID nel campo `database_id` di `wrangler.toml`.
5. Applica la migrazione:
   ```bash
   npx wrangler d1 migrations apply sbrigo-waitlist --remote
   ```
6. Nel progetto Pages aggiungi la binding D1 con nome variabile **DB** e seleziona il database creato.
7. In **Settings → Variables and Secrets** aggiungi come segreti:
   - `TURNSTILE_SECRET`: chiave segreta Turnstile.
   - `IP_HASH_SECRET`: stringa casuale lunga, privata, usata per creare l'impronta IP.
8. Crea un widget Turnstile per il dominio. La **site key** è pubblica: sostituisci `INSERISCI_LA_SITE_KEY` in `src/index.html` con la site key. Non inserire mai la secret key nel repository.
9. Salva e fai un nuovo deploy.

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

- La pagina usa Google Fonts (Sora e Inter) tramite CDN; per una versione senza richieste a Google, ospitare i font localmente.
- La privacy e i termini sono bozze, non documenti legali definitivi. Inserire identità e recapiti del titolare, fornitori effettivi e tempi di conservazione; revisione professionale prima della pubblicazione.
- L'invio di email di conferma non è ancora attivato. Resend è una possibile scelta semplice, ma prima servono dominio mittente verificato, configurazione e verifica del flusso di conferma.
- Cloudflare Web Analytics: nel pannello vai su **Workers & Pages → progetto Sbrigo → Metrics → Web Analytics → Enable**. Per leggere le statistiche apri **Web Analytics** dal menu Cloudflare e seleziona il sito: troverai visite, visitatori, pagine e metriche di performance. Le iscrizioni si contano invece in D1 con la query qui sopra. Non viene aggiunto uno script di analytics di terze parti.
- Il sito non deve essere considerato pronto a raccogliere iscrizioni finché D1, binding, segreti e site key Turnstile non sono configurati.
