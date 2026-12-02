# Sbrigo — Fase 1

Pagina di prova e lista d'attesa, realizzata con HTML, CSS e JavaScript semplice, Cloudflare Pages Functions e D1.

## Struttura del progetto

- `public/`: sorgenti SVG del logo, delle favicon e dell'immagine social.
- `src/index.html`: pagina unica in italiano.
- `src/public/`: copie pubblicate degli asset SVG.
- `src/style.css`: grafica responsive, colori, misure e accessibilità.
- `src/app.js`: test A/B, fonte di provenienza, FAQ, Turnstile e invio dei moduli.
- `src/privacy.html`: bozza dell'informativa privacy.
- `src/termini.html`: bozza dei termini.
- `src/_redirects`: indirizzi brevi `/privacy` e `/termini`.
- `functions/api/waitlist.js`: endpoint POST, controllo Turnstile, limite richieste e salvataggio D1.
- `migrations/0001_waitlist.sql`: tabelle della lista d'attesa e del limite anti-abuso.
- `wrangler.toml`: configurazione del progetto Pages.

## Pubblicazione su Cloudflare Pages

1. Apri Cloudflare e vai in **Workers & Pages**.
2. Crea un progetto Pages collegando il repository GitHub `samuelzezza-lab/dueconti`, oppure apri il progetto già collegato.
3. Nelle impostazioni di build imposta:
   - **Build command:** `exit 0`
   - **Build output directory:** `src`
   - **Root directory:** lascia vuoto.
4. Salva. La cartella `functions/` deve rimanere nella radice del repository, allo stesso livello di `src/`: non spostarla dentro `src/`.
5. Crea il database D1:
   - apri **Workers & Pages → D1 SQL Database**;
   - seleziona **Create database**;
   - assegna il nome `sbrigo-waitlist`;
   - se compare l'opzione **Data location**, scegli **Specify jurisdiction → EU** per limitare la posizione del database all'Unione europea. Questo non sostituisce gli obblighi GDPR;
   - apri il database e vai in **Console**;
   - copia tutto il contenuto di `migrations/0001_waitlist.sql`, incollalo e premi **Execute**.
6. Collega D1 al progetto Pages:
   - apri il progetto Sbrigo e vai in **Settings → Bindings**;
   - seleziona **Add → D1 database**;
   - come nome variabile scrivi esattamente `DB`;
   - seleziona il database `sbrigo-waitlist` e salva;
   - configura la binding nell'ambiente **Production**. Se vuoi provare anche gli URL Preview, aggiungi la stessa binding anche a **Preview**.
7. Crea un widget Cloudflare Turnstile per il dominio del sito. La **site key** è pubblica: sostituisci in `src/index.html` il testo `INSERISCI_LA_SITE_KEY` con la site key ricevuta.
8. Apri **Settings → Variables and Secrets** del progetto Pages e aggiungi nell'ambiente **Production** questi due valori come **Secrets**:
   - `TURNSTILE_SECRET`: la secret key di Turnstile;
   - `IP_HASH_SECRET`: una stringa casuale lunga, privata e generata appositamente.
   Per ciascun valore scegli l'opzione **Encrypt** prima di salvare. Non incollare mai questi due valori in GitHub o nei file del progetto.
9. Salva le impostazioni e avvia un nuovo deploy. La lista d'attesa potrà ricevere iscrizioni solo quando database, binding, site key e Secrets saranno configurati correttamente.

## Verifica della Fase 1

1. Apri il sito da desktop e da telefono: deve comparire una sola pagina con intestazione, hero, problema, come funziona, trasparenza, domande frequenti, invito finale e piè di pagina, in quest'ordine.
2. Ricarica più volte: sullo stesso browser il titolo A/B deve restare sempre uguale.
3. Apri il sito con `?fonte=reddit`, poi torna alla pagina e iscriviti: nella tabella D1 la fonte deve essere `reddit`. Senza parametro, la fonte deve essere `diretto`.
4. Prova una email non valida: deve apparire `Inserisci un'email valida.`.
5. Prova senza selezionare il consenso: deve apparire `Per iscriverti devi accettare l'informativa privacy.`.
6. Completa Turnstile e invia una email valida: il modulo deve essere sostituito dal messaggio `Fatto! Ti avvisiamo appena Sbrigo parte.`.
7. Ripeti con la stessa email: il messaggio deve essere identico e non deve rivelare che l'indirizzo era già presente.
8. Verifica in D1 che l'email sia minuscola, la variante sia A o B, la fonte sia valorizzata e l'IP non sia presente in chiaro.
9. Prova a inviare senza token Turnstile: il server deve rifiutare la richiesta.
10. Apri `/privacy` e `/termini`: entrambe le pagine devono caricarsi.

Query SQL per confrontare le iscrizioni delle due varianti:

```sql
SELECT variante, COUNT(*) AS iscrizioni
FROM waitlist
GROUP BY variante
ORDER BY variante;
```

Per controllare anche la provenienza:

```sql
SELECT fonte, COUNT(*) AS iscrizioni
FROM waitlist
GROUP BY fonte
ORDER BY iscrizioni DESC;
```

## Doppia conferma via email: scelta consigliata

Per inviare un link **Conferma la tua iscrizione** si può usare Resend, collegato alla Pages Function. Prima di attivarlo occorre:

1. creare un account Resend e verificare un dominio mittente;
2. creare una API key e salvarla su Cloudflare come Secret `RESEND_API_KEY`;
3. aggiungere alla tabella una colonna o tabella con token di conferma, scadenza e stato;
4. modificare la funzione affinché salvi l'iscrizione come non confermata e invii l'email;
5. creare una seconda funzione che verifica il token e conferma l'iscrizione.

Questa doppia conferma non è ancora attiva nel codice. Non vengono inviate email finché il dominio mittente e il flusso non sono configurati e testati. Il piano gratuito di Resend indica 3.000 email al mese, limite di 100 al giorno e fino a 3 domini: ricontrolla i limiti prima di attivarlo.

## Statistiche

Per questo progetto Pages: apri **Workers & Pages → progetto Sbrigo → Metrics → Web Analytics → Enable**. Cloudflare aggiunge automaticamente il codice di rilevamento al successivo deploy. Per leggere le statistiche apri **Web Analytics** dal menu Cloudflare e seleziona il sito. Vedrai visite, visitatori, pagine e metriche di performance senza aggiungere una libreria di analytics al sito.

Le iscrizioni non si leggono da Web Analytics: si leggono da D1 usando le query SQL sopra. La variante A/B e la fonte sono salvate insieme a ogni iscrizione.

## Scelte che ho fatto

- Ho mantenuto Sbrigo come nome provvisorio, senza bloccare il lavoro sulla scelta del dominio o del marchio.
- Ho usato HTML, CSS e JavaScript semplice: nessuna libreria pesante.
- Ho mantenuto i font Sora e Inter da Google Fonts con `display=swap`. Il brief preferisce ospitarli localmente se possibile; per questa prima consegna non ho aggiunto richieste di download di font o file non verificati.
- Ho scelto D1 per la lista d'attesa e una Pages Function per l'invio, così il browser non può accedere direttamente al database.
- Il limite di 5 richieste per ora è applicato con un inserimento condizionale atomico in D1; l'indirizzo IP viene trasformato con HMAC-SHA-256 e non è salvato in chiaro.
- La doppia conferma email è descritta ma non attivata: richiede un mittente verificato e un flusso separato di conferma.
- Privacy e Termini sono bozze con segnaposto. Non sono documenti legali definitivi.

## Cosa deve essere completato prima di raccogliere iscrizioni reali

- Inserire la site key pubblica di Turnstile nel file `src/index.html`.
- Creare D1, eseguire la migrazione e aggiungere la binding `DB`.
- Aggiungere i Secrets `TURNSTILE_SECRET` e `IP_HASH_SECRET` in Cloudflare.
- Completare i dati del titolare e l'email di contatto nelle pagine legali e sottoporle a verifica professionale.
- Eseguire i test da desktop e telefono e controllare il deploy Cloudflare.
- Lighthouse mobile: obiettivo almeno 95 in prestazioni, accessibilità e SEO. Il punteggio deve essere misurato sul sito pubblicato e non viene dichiarato raggiunto senza una prova.
