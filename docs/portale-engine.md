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

### Appuntamenti
La prima fonte directory attiva è il CUP Piemonte:
- Portale ufficiale: https://cup.sistemapiemonte.it/web/guest/consultazione-offerta
- Canale telefonico indicato dalla Regione: 800 000 500.
- La ricerca per città piemontesi mette in evidenza il CUP regionale e ricerca le pagine ufficiali della struttura.
- Il registro identifica esplicitamente la fonte come directory pubblica, non come feed di disponibilità.

Il CUP regionale integra le agende degli erogatori pubblici e privati accreditati. Il portale consente di consultare l'offerta e cercare la prima disponibilità; alcune operazioni richiedono dati della ricetta o autenticazione. Portale Italia non chiede né conserva SPID, CIE, codice fiscale, NRE o informazioni cliniche e non effettua prenotazioni al posto dell'utente.

Non esiste un feed pubblico di singoli slot utilizzabile per tutte le strutture. Nessuna agenda privata viene interrogata senza API/feed e autorizzazione del titolare. Nessun dato aggregato sui tempi d'attesa viene trasformato in uno slot. Le altre regioni vengono aggiunte soltanto dopo aver verificato il portale e i canali ufficiali.

## Sicurezza
- RLS abilitato su tutte le tabelle `pi_engine_*`; accesso diretto anonimo/autenticato revocato.
- Le funzioni server usano la service role esclusivamente lato backend.
- I token monitor sono casuali, restituiti una sola volta e memorizzati come SHA-256.
- Ogni monitoraggio scade dopo 365 giorni; le osservazioni non collegate a eventi e i log di esecuzione hanno una retention di 90 giorni.
- Il worker non usa la chiave anonima come autorizzazione: il cron invia un segreto Vault verificato da una funzione SQL eseguibile soltanto da `service_role`.
- Massimo cinque monitoraggi attivi per IP; intervallo minimo 60 minuti; scadenza a 365 giorni.
- Il worker usa una funzione atomica con `FOR UPDATE SKIP LOCKED` per evitare che due esecuzioni prendano lo stesso monitoraggio.
- Gli eventi hanno chiavi idempotenti per evitare notifiche duplicate.

## Da completare
- Test reale end-to-end delle notifiche push su Chrome, Firefox e Safari; il backend è già attivo, ma la consegna su un dispositivo reale non è ancora stata verificata.
- Connettori per agende di prenotazione soltanto dopo accordi o documentazione API/feed autorizzati.
- Connettori e fonti specifiche per rimborsi e prezzi di altri settori.
- Test automatici d'integrazione e monitoraggio degli errori del worker.
