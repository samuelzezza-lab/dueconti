# Radar automatico — architettura e stato

## Prodotto
Il Radar non è un semplice elenco di prezzi. L'utente definisce servizio, zona, soglia economica e data obiettivo; il sistema conserva il monitoraggio e crea eventi quando nuove osservazioni verificate soddisfano le regole.

## Flusso dati
1. Le fonti autorizzate vengono registrate in `fonti` e abilitate in `radar_fonti`.
2. Un connettore acquisisce un aggiornamento e registra un'osservazione in `osservazioni_prezzi`, `osservazioni_disponibilita` o uno slot in `radar_slot`.
3. Trigger SQL verificano che servizio, operatore e sede siano attivi e verificati.
4. Le regole dei monitoraggi vengono confrontate con il nuovo dato.
5. Il sistema crea un record idempotente in `radar_eventi` e una notifica in-app in `radar_notifiche`.

## Tabelle
- `radar_monitoraggi`: preferenze e token hash di accesso; nessun token in chiaro nel database.
- `radar_fonti`: tipo connettore, configurazione, frequenza e stato.
- `radar_controlli`: esito e conteggio di ogni esecuzione.
- `radar_eventi`: variazioni rilevate e valori precedenti/nuovi.
- `radar_notifiche`: coda e stato di consegna per canale.
- `radar_slot`: singoli appuntamenti con chiave esterna idempotente.
- `radar_api_requests`: contatore anti-abuso con fingerprint IP hash.

## API
Supabase Edge Function `radar-api`:
- `create`: crea monitoraggio anonimo e restituisce un token casuale una sola volta.
- `events`: restituisce gli eventi usando il token.
- `pause`, `resume`, `delete`: gestione del monitoraggio.
La funzione richiede il JWT anonimo Supabase, usa la service role solo lato server e applica un limite di richieste per IP. Il servizio selezionabile viene validato contro la vista dei soli operatori verificati.

## Sicurezza e qualità
- RLS attivo su tutte le tabelle Radar; nessuna policy pubblica. Accesso dati solo dal backend service role.
- La vista pubblica `v_radar_servizi_disponibili` usa `security_invoker` e mostra solo servizi con operatori e sedi verificati.
- I record dimostrativi e non verificati non generano avvisi.
- I dati devono avere fonte, data e stato di verifica.
- Un prezzo o un tempo d'attesa stimato non equivale a un'offerta o a uno slot prenotabile.

## Scheduler e connettori
- Supabase Cron richiama `radar-worker` ogni 5 minuti.
- Il worker processa soltanto fonti abilitate, con stato verificato, connettore API/JSON e doppia conferma esplicita del riuso commerciale.
- Il worker accetta solo HTTPS, host della fonte o host autorizzati, JSON e mapping dichiarato. Può acquisire prezzi, date di disponibilità e singoli slot (chiave esterna, inizio/fine e stato) da feed autorizzati. Non effettua scraping HTML.
- Le 11 fonti già registrate sono disabilitate perché il riuso commerciale non è ancora stato valutato. Nessuna fonte viene interrogata automaticamente finché non viene autorizzata.

## Limiti reali dell'MVP
- La console controlla gli eventi ogni 60 secondi mentre la pagina è aperta. Le notifiche del browser funzionano solo con pagina attiva e permesso concesso.
- Email e push in background non sono attivi: richiedono un provider e credenziali dedicate.
- Le fonti esistenti hanno riuso commerciale ancora non valutato e non sono automaticamente abilitate. Non si effettuano scraping o accessi ad agende private senza autorizzazione, API o feed concordati.
- La rilevazione di un posto liberato richiede un feed/API che esponga gli slot, non è deducibile da un semplice tempo medio d'attesa.

## Prossime fasi
1. Ottenere/validare i diritti di riuso e le modalità di accesso per ogni fonte.
2. Attivare connettori specifici per feed/API autorizzati, con mapping documentato e test di qualità.
3. Configurare notifiche email e Web Push con opt-in e gestione revoca.
4. Estendere lo stesso motore alle altre categorie mantenendo schemi e verifiche specifiche per settore.


## Fonti sanitarie iniziali: cosa consentono davvero
- **AGENAS / PNLA**: la piattaforma nazionale acquisisce dati trasmessi da Regioni e Province autonome con cadenza mensile e pubblica indicatori aggregati su prenotazioni, priorità, tempi medi e volumi. Non equivale a un calendario di singoli appuntamenti. Riferimenti: https://www.salute.gov.it/new/it/news-e-media/notizie/online-la-piattaforma-nazionale-delle-liste-di-attesa-sul-portale-della/ e https://www.agenas.gov.it/component/content/article/2637-portale-della-trasparenza?Itemid=&catid=220
- **Regione Piemonte**: i report pubblici sui tempi sono semestrali e aggregati per prestazione e azienda sanitaria; non espongono un feed pubblico di slot individuali. Riferimento: https://www.regione.piemonte.it/web/temi/sanita/accesso-ai-servizi-sanitari/tempi-attesa
- **ASL Città di Torino / ALPI**: le tariffe sono pubblicate, ma le prenotazioni passano dal CUP ALPI o dai canali aziendali indicati; il regolamento aziendale specifica che non è autorizzato usare sistemi alternativi per prenotare. Il Radar può monitorare listini e link ufficiali, non sostituire il CUP. Riferimento: https://www.aslcittaditorino.it/come-fare-per/accesso-alle-prestazioni-in-libera-professione/
- **CDS**: il sito permette prenotazioni online e cancellazioni, ma non è stata individuata documentazione pubblica di un'API o di un feed per slot. Fino a un accordo o documentazione tecnica esplicita, il connettore resta disabilitato. Riferimento: https://cds.it/faq/
- **Open Data Ministero della Salute**: alcuni dataset sono pubblicati in CSV/JSON/XML con Italian Open Data License v2.0; sono utili per anagrafiche e indicatori, non per dedurre appuntamenti in tempo reale. Riferimento: https://www.dati.salute.gov.it/

Queste differenze sono intenzionali: il Radar non deve trasformare un dato aggregato mensile/semestrale in una disponibilità immediata e non deve aggirare i sistemi di prenotazione ufficiali.
