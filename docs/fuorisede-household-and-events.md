# Fuorisede: spese condivise ed eventi

## Contabilità coinquilini

Il progetto usa il Supabase dedicato a Fuorisede: `cetoufgylarhsvjbmbxb`. Non usare il database dell'app SMLQUIZ.

- Gli account personali di Casa e coinquilini e Samuel Finance usano nickname univoco e password tramite una Edge Function; non è richiesto un indirizzo email personale. Supabase Auth conserva e verifica le password e il database associa il nickname all'identità autenticata.
- Ogni casa ha un codice invito UUID e un massimo di 12 membri.
- Le foto degli scontrini sono archiviate nel bucket privato `household-receipts`, con percorso `<household_id>/<user_id>/<file>`.
- OCR eseguito nel browser con Tesseract.js; il testo riconosciuto è una bozza e deve essere corretto prima del salvataggio.
- Ogni riga dello scontrino viene ripartita tra le persone selezionate. I saldi includono acquisti e rimborsi.
- Il recupero password usa un codice casuale mostrato una sola volta e conservato nel database soltanto come hash; il codice viene ruotato dopo il recupero.
- Le tabelle di casa hanno RLS; la sincronizzazione UI usa aggiornamento periodico ogni 10 secondi.
- RPC per creare/entrare in casa: `fuorisede_create_household`, `fuorisede_join_household`.

## Casa organizzata

- L'accesso alla casa condivisa usa codice casuale e password comune; non richiede account email.
- Le operazioni passano dalla Edge Function `samuel-home-access`, che applica limiti ai tentativi e inoltra solo sette RPC autorizzati.
- Gli RPC `samuel_home_*` non sono eseguibili direttamente da `anon` o `authenticated`; solo la Edge Function usa il ruolo server-side.
- La password della casa resta hash nel database e ogni operazione verifica codice e password.

## Motore eventi città

- Catalogo iniziale: 100 città italiane.
- Funzione Edge: `fuorisede-discover-city-events`.
- Frequenza programmata: ogni 6 ore tramite `pg_cron` + `pg_net`.
- Prima fonte dati: Ticketmaster Discovery API. Gli eventi sono filtrati sulla città effettiva della sede, hanno data futura, link alla fonte e vengono aggiornati per ID evento.
- Gli eventi passati vengono marcati come scaduti.
- La copertura Ticketmaster non equivale a una ricerca completa di tutto il web e può essere disomogenea tra città e tipologie di evento. Aggiungere ulteriori fonti autorizzate prima di promettere copertura completa.

### Attivare la fonte Ticketmaster

1. Crea gratuitamente un account sviluppatore su https://developer.ticketmaster.com/ e registra un'applicazione per ottenere la Consumer Key.
2. Nel SQL Editor del progetto Supabase Fuorisede, esegui sostituendo il valore segnaposto con la chiave:
   
   ```sql
   select vault.create_secret(
     'INCOLLA_QUI_LA_CONSUMER_KEY',
     'fuorisede_ticketmaster_api_key',
     'Chiave Ticketmaster per il motore eventi Fuorisede'
   );
   ```

3. Non inserire la chiave in GitHub, nel codice frontend o in chat. La funzione Edge la legge dal Vault lato server.

La funzione è già pubblicata e il cron è già programmato; senza la Consumer Key il job risponde intenzionalmente con configurazione mancante e non pubblica dati inventati.

## Note operative

- La chiave Supabase publishable usata dal browser è pubblica per definizione; non inserire mai la service-role key nel frontend.
- Le immagini degli scontrini sono private e visibili solo ai membri della stessa casa.
- Non dichiarare completato il calendario eventi finché la chiave non è stata inserita e un ciclo di importazione non ha prodotto eventi reali.
