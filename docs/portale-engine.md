# Motore Portale Italia

## Componenti attivi
- `pi_engine_sources`: registro delle fonti, licenza/termini, stato di autorizzazione, intervallo e ultima esecuzione.
- `pi_engine_monitors`: monitoraggi persistenti. Il browser conserva solo il token di recupero; nel database è conservato il suo hash.
- `pi_engine_observations`: osservazioni minimizzate, con fonte, URL originale, data, validità, checksum e stato di verifica.
- `pi_engine_events`: eventi idempotenti associati al monitoraggio.
- `pi_engine_notifications`: coda canali in-app e push.
- `pi_engine_push_subscriptions` e `pi_engine_push_deliveries`: sottoscrizioni browser e coda di consegna per singolo dispositivo, con retry e rimozione automatica degli endpoint scaduti.
- `pi_engine_runs`: storico esecuzioni e diagnostica.
- `portale-engine-api`: creazione, recupero, pausa, riattivazione ed eliminazione dei monitoraggi.
- `portale-engine-worker`: acquisizione programmata delle offerte e generazione degli eventi.
- `portale-engine-notify-worker`: invio Web Push con VAPID, cifratura del payload, retry progressivi e rimozione delle sottoscrizioni scadute.
- Web Push non richiede un account Firebase/Expo o un provider commerciale: ogni browser usa il proprio servizio push. L'utente deve concedere il permesso e può revocarlo dal sito o dal browser.
- Supabase Cron richiama il worker ogni cinque minuti. Il worker è protetto da un segreto casuale custodito in Vault e verificato lato server; non accetta chiamate anonime. Ogni singolo monitoraggio viene interrogato con intervallo minimo di un'ora.
- Un secondo job giornaliero elimina monitoraggi scaduti e diagnostica più vecchia di 90 giorni; le osservazioni senza eventi collegati vengono eliminate dopo 90 giorni.
- Un terzo job richiama il dispatcher push ogni minuto. Il worker principale accoda una consegna per ciascun dispositivo iscritto.

## Fonti e limiti
### Prezzi in Vista
La fonte attiva è l'API pubblica `https://www.prezzinvista.it/api/v1/offers`. Il motore:
- cerca soltanto le offerte dei volantini indicizzati;
- limita le richieste a dieci risultati per controllo;
- filtra i risultati usando i termini del prodotto richiesto prima di salvarli;
- conserva solo i dati minimi necessari a generare l'avviso;
- richiede collegamento alla fonte originale e attribuzione;
- non importa né ripubblica l'intero archivio.

Non è un monitor universale di tutti gli e-commerce, hotel, voli o abbonamenti. Il prezzo e la validità devono sempre essere controllati nella pagina del volantino o nel punto vendita.

### Appuntamenti — copertura nazionale
Il registro `pi_engine_sources` contiene 21 voci directory per le 20 Regioni e i due sistemi provinciali autonomi di Trento e Bolzano:
- Abruzzo, Basilicata, Calabria, Campania, Emilia-Romagna, Friuli Venezia Giulia, Lazio, Liguria, Lombardia, Marche, Molise, Piemonte, Puglia, Sardegna, Sicilia, Toscana, Umbria, Valle d'Aosta, Veneto;
- Provincia autonoma di Trento (TreC+) e Provincia autonoma di Bolzano (SaniBook).

La ricerca appuntamenti riconosce le Regioni, le due Province autonome e numerose città capoluogo/provinciali, quindi mette in evidenza il portale o la pagina sanitaria istituzionale corrispondente prima dei risultati generici. Per le regioni con un sistema distribuito tra aziende sanitarie, la pagina ufficiale rimanda anche ai CUP locali. Le fonti sono link diretti e directory pubbliche, non integrazioni di agende. I collegamenti di Abruzzo (Abruzzo Sanità Online), Lazio (Prenota Smart), Liguria (Prenoto Salute), Marche (MyCupMarche) e Umbria (CUP Online) puntano direttamente ai rispettivi servizi; dove il sistema è articolato per ASL o non offre prenotazione web generale, la directory rimanda alla pagina ufficiale informativa o al canale telefonico.

Le voci sono contrassegnate `pending_review` per l'accesso automatizzato: `enabled=true` significa che la voce è disponibile come riferimento pubblico nella directory, non che il motore possa interrogare o estrarre dati dal portale. Il campo `config.slot_data` resta `not_accessed` e `config.automated_access` è `false`. La fonte viene mantenuta solo per orientare l'utente verso il canale ufficiale e i requisiti di accesso; i link possono cambiare e vanno verificati direttamente dal cittadino.

**Nota importante sul Trentino:** il vecchio CUP online è stato dismesso dal 1° dicembre 2025; il canale digitale corrente è TreC+. Per l'Alto Adige il portale è SaniBook. Il Molise espone il Call Center Sanitario come canale ufficiale generale; non viene presentato come un portale web di prenotazione.

Il Piano Nazionale Governo Liste di Attesa 2026–2028 prevede l'interoperabilità tra piattaforma nazionale, CUP e sistemi regionali; non equivale però a un'API pubblica che Portale Italia possa usare liberamente per leggere singoli slot. Portale Italia non chiede né conserva SPID, CIE, codice fiscale, NRE o informazioni cliniche e non effettua prenotazioni al posto dell'utente. Nessuna agenda privata viene interrogata senza API/feed e autorizzazione del titolare; nessun dato aggregato sui tempi d'attesa viene trasformato in uno slot.

## Sicurezza
- RLS abilitato su tutte le tabelle `pi_engine_*`; accesso diretto anonimo/autenticato revocato.
- Le funzioni server usano la service role esclusivamente lato backend.
- I token monitor sono casuali, restituiti una sola volta e memorizzati come SHA-256.
- Ogni monitoraggio scade dopo 365 giorni; le osservazioni non collegate a eventi e i log di esecuzione hanno una retention di 90 giorni.
- Il worker non usa la chiave anonima come autorizzazione: il cron invia un segreto Vault verificato da una funzione SQL eseguibile soltanto da `service_role`.
- Massimo cinque monitoraggi attivi per IP; intervallo minimo 60 minuti; scadenza a 365 giorni.
- Il worker usa una funzione atomica con `FOR UPDATE SKIP LOCKED` per evitare che due esecuzioni prendano lo stesso monitoraggio.
- Gli eventi hanno chiavi idempotenti per evitare notifiche duplicate.

## Monitoraggio prezzi di prodotti (nuovo schema)

Il catalogo commerciale è separato dal motore esistente per le offerte dei volantini e per le directory di appuntamenti.

### Tabelle
- `pi_products`: identità canonica del prodotto, titolo, marca, modello, categoria e attributi/varianti.
- `pi_product_identifiers`: GTIN/EAN/UPC, ASIN, MPN e EPID normalizzati; identificatori univoci per schema.
- `pi_product_offers`: offerta corrente per singolo negozio/listing, con prezzo, spedizione, prezzo di listino opzionale, condizione, disponibilità e link originale/affiliato.
- `pi_product_price_history`: serie storica per singola offerta. Un trigger aggiunge una riga all'inserimento iniziale e solo quando cambiano prezzo, spedizione, prezzo di listino, valuta o condizione; aggiornare soltanto last_seen non crea punti inutili.
- `pi_product_feed_imports`: esito e contatori degli import.
- `pi_product_watch_rules`: prezzo obiettivo, soglia percentuale, condizioni ammesse e cooldown, collegati al monitoraggio esistente.
- `pi_product_refresh_schedule`: aggiornamenti pianificati per coppia prodotto/fonte.

### Code e alert
- Estensione Supabase Queues/pgmq installata con code durevoli `pi_product_refresh`, `pi_product_alerts` e `pi_product_feeds`.
- `pi-product-price-worker` è distribuito e richiamato ogni 5 minuti: contiene adapter API per eBay Browse, Keepa e Kelkoo Search. Richiede credenziali in Vault e sorgenti abilitate con stato `approved_limited`.
- `pi-product-alert-worker` è distribuito e richiamato ogni minuto con il segreto già custodito in Vault.
- I cambi prezzo accodano un job alert tramite trigger; lo storico registra solo variazioni, distinguendo anche quando il costo di spedizione è sconosciuto. Il worker delega il fan-out a una singola funzione SQL set-based: confronta prezzo obiettivo e calo percentuale per tutti gli utenti che seguono il prodotto, crea eventi idempotenti in `pi_engine_events`, notifiche in-app e consegne Web Push riutilizzando il dispatcher già presente. Il test DB ha verificato un evento e una notifica in-app per un monitor di prova, poi ha rimosso i dati di test.
- La creazione backend di un monitoraggio con EAN/GTIN o marca+MPN crea un'identità prodotto condivisibile e una regola utente. Le richieste esistenti senza codici continuano a usare il percorso storico delle offerte: non vengono spostate silenziosamente sul nuovo catalogo.
- La coda e la tabella import sono predisposte per feed bulk; il worker di importazione Awin/TradeTracker/Kelkoo Feeds non è ancora distribuito. I feed non vengono scaricati finché non esistono credenziali e mapping verificati.
- Tutte le nuove tabelle hanno RLS attivo e nessun accesso diretto anon/authenticated; le operazioni passano dal backend con service role.

### Connettori registrati ma non attivati
Sono stati registrati e lasciati intenzionalmente `enabled=false` e `pending_review`: eBay Browse, Keepa, Awin Product Feeds, TradeTracker Web Services, Kelkoo Shopping Search e Kelkoo Shopping Feeds. Non sono presenti credenziali provider nel Vault e non è stata avviata alcuna importazione da questi servizi. L'attivazione richiede account/approvazioni, chiavi in Vault e verifica dei diritti di memorizzazione e visualizzazione dei prezzi.

Il progetto non usa Redis/BullMQ: pgmq offre una coda durevole integrata in Postgres, evitando un servizio separato. TimescaleDB non è stato attivato; la tabella storica usa indici temporali e registra solo variazioni. La partizione nativa per mese può essere introdotta quando il volume misurato lo richiederà.

## Da completare
- Test reale end-to-end delle notifiche push su Chrome, Firefox e Safari; il backend è già attivo, ma la consegna su un dispositivo reale non è ancora stata verificata.
- Connettori per agende di prenotazione soltanto dopo accordi o documentazione API/feed autorizzati.
- Connettori e fonti specifiche per rimborsi e prezzi di altri settori.
- Test automatici d'integrazione e monitoraggio degli errori del worker.
