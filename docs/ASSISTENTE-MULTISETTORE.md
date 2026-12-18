# Assistente Lavoro: architettura multi-settore

La homepage offre una scelta di settore e poi una scelta di professione. Il profilo viene salvato nel browser per riprendere l'ambiente scelto. È possibile cambiare settore.

## Settori iniziali

- Sanitario: medico, fisioterapista, infermiere, odontoiatra, psicologo, direttore sanitario.
- Finanziario e contabile: commercialista, consulente finanziario, consulente del lavoro, amministrazione, controller.
- Elettricisti: installatore, manutentore, tecnico industriale, responsabile impianti.
- Idraulici e termoidraulici: idraulico, termoidraulico, climatizzazione, manutentore.
- Legale e consulenza: avvocato, consulente del lavoro, mediatore, paralegal.
- Edilizia e progettazione: impresa edile, geometra, architetto, ingegnere, capocantiere.
- Automotive e officine: meccanico, carrozziere, gommista, accettatore.
- Altri professionisti: freelance, agenzia, commerciante, responsabile operativo, altro.

## Funzionamento implementato

- La selezione settore/professione modifica titolo, strumenti e contesto della chat.
- Ogni settore mostra sei strumenti contestuali; selezionando uno strumento viene preparata una richiesta specifica nella chat.
- La chat usa il gateway server-side già esistente, richiede account e studio e invia il profilo professionale come contesto.
- Il settore sanitario mantiene l'esperienza Sanità360 esistente; il profilo sanitario viene selezionato prima di aprirla.
- La scelta viene memorizzata localmente nel browser, non in un nuovo archivio centrale.\n- Per i settori non sanitari è disponibile un gestionale clienti e lavori: rubrica contatti, creazione lavori, collegamento contatto-lavoro, scadenze, importo previsto, stato operativo, aggiornamento stato ed eliminazione. I dati sono separati per organizzazione e settore, con controlli server-side di sessione e membership, RLS forzata e audit degli eventi. La migrazione `0047_professional_crm.sql` è stata applicata il 18 dicembre 2026 sia al database principale sia allo staging; la presenza delle tabelle è stata verificata. I test end-to-end con account reali restano da eseguire. Il modulo non è esposto nel percorso sanitario e non deve contenere dati clinici o categorie particolari di dati personali.\n- Nel workspace multi-settore è presente un generatore di documenti con modelli distinti per settore: comunicazioni e checklist sanitarie, riepiloghi contabili, rapporti di intervento e relazioni preliminari per tecnici, rapporti di cantiere, schede veicolo e documenti per altri professionisti. I campi vengono raccolti in un modulo dedicato; la bozza può essere scaricata localmente in TXT oppure passata alla chat AI per essere completata.\n- Il generatore non inventa campi mancanti: li indica come non forniti e include avvertenze di revisione. I modelli sono strutture redazionali, non moduli ufficiali né certificazioni.\n- Nel workspace multi-settore è presente il caricamento di PDF, immagini e file di testo/RTF fino a 15 MB. Il file passa dall’endpoint documenti esistente, con verifica sessione e membership, limite di frequenza, quarantena, antivirus e OCR/estrazione testo; il documento viene poi passato al gateway AI con il settore e la professione selezionati.\n- L’analisi rifiuta i file se scanner/OCR, storage privato o flag di attivazione non sono configurati; non esiste un fallback che invii il file a un servizio non verificato. Il contenuto del documento è trattato come dato non attendibile e richiede revisione umana.

## Limiti da non confondere con funzionalità completate

Questa è la prima infrastruttura UX multi-settore, non la certificazione o il completamento operativo di tutti i mestieri. Il caricamento e l’analisi dei documenti sono collegati al backend esistente ma restano subordinati alla configurazione effettiva di storage, antivirus, OCR e AI. Gli strumenti non sanitari non sono ancora collegati a CRM, listini verificati, contabilità, calendari esterni, normative aggiornate o gestionali di settore. I modelli documentali sono bozze redazionali e non sostituiscono moduli ufficiali o verifiche professionali.

Il gateway AI resta soggetto alla configurazione del provider e delle credenziali server-side. Il fatto che la chat sia visibile non significa che il modello sia già attivo in produzione.

Prima di usare il prodotto in attività reali:
1. Attivare e verificare il provider AI nel runtime Cloudflare.
2. Creare policy AI distinte per settore, professione e rischio; non riutilizzare automaticamente policy cliniche o amministrative.
3. Configurare e collaudare in un ambiente reale il flusso di upload e analisi file: scanner antivirus, OCR, storage privato, isolamento tenant, retention e test di accesso incrociato.
4. Implementare strumenti che producano artefatti verificabili (preventivi, rapporti, checklist, esportazioni) e integrazioni autorizzate.
5. Validare norme, fonti, formule, responsabilità professionali e contratti per ciascun ambito.
6. Eseguire test automatici, test d'isolamento e collaudi con professionisti di ogni categoria.

Non inserire dati sanitari, finanziari, legali o altri dati riservati in ambienti non verificati. Ogni output AI è una bozza da controllare; non costituisce certificazione, parere professionale, diagnosi o garanzia di sicurezza.

## Documenti scaricabili e stampa

Dopo ogni risposta AI nel workspace multi-settore sono disponibili due azioni locali:
- **Scarica documento (.txt)**: crea un file di testo con titolo, settore, professione, data, contenuto e avvertenza di revisione.
- **Stampa / Salva PDF**: apre una pagina A4 dedicata, con intestazione professionale e contenuto escapato per evitare che testo generato venga interpretato come HTML. Dal pannello di stampa del browser l'utente può scegliere una stampante o "Salva come PDF".

I contenuti vengono preparati nel browser al momento dell'azione: non viene creato un archivio aggiuntivo e non viene inviata una seconda copia al server. Il PDF dipende dalla funzione di stampa del browser/dispositivo. Se il browser blocca le finestre popup, occorre consentirle per il sito. Il documento resta una bozza: il layout non valida automaticamente formule, importi, norme o dati professionali.


## Scadenziario del gestionale (18 dicembre 2026)

La vista **Scadenze** del gestionale professionale ricava le attività aperte con data di scadenza e le ordina cronologicamente. Evidenzia separatamente le attività scadute, quelle in scadenza oggi e quelle previste nei sette giorni successivi; consente inoltre di aggiornare lo stato del lavoro direttamente dalla vista. Le date sono lette dai lavori già archiviati, senza creare record dimostrativi o duplicare i dati.

I promemoria sono attualmente **in-app** e vengono ricalcolati quando il gestionale viene aperto o aggiornato. Non sono ancora notifiche push, email, SMS o processi pianificati in background. Per aggiungere invii automatici serviranno preferenze esplicite dell'utente, un canale verificato, gestione del consenso e un job schedulato con controlli anti-duplicazione.


## Archivio preventivi collegato al CRM (18 dicembre 2026)

Il generatore di preventivi è collegato al gestionale per i settori non sanitari:
- un preventivo può essere associato a un contatto già presente in rubrica oppure salvato senza cliente collegato;
- il server ricalcola imponibile, IVA e totale con la funzione deterministica condivisa, senza fidarsi degli importi inviati dal browser;
- i preventivi salvati sono consultabili nell'archivio del gestionale, con dettaglio delle voci e stato bozza/inviato/accettato/rifiutato;
- un preventivo può essere riaperto nel generatore, modificato e salvato nuovamente; la modifica riporta lo stato a bozza;
- eliminare un contatto conserva il preventivo, scollegando soltanto il riferimento al contatto;
- i dati sono isolati per organizzazione e settore. L'endpoint richiede sessione attiva e membership nello studio; la tabella usa RLS forzata e non concede lettura diretta ad anon/authenticated.

La migrazione `0048_professional_quotes.sql` è stata applicata ai database principale e staging il 18 dicembre 2026. La verifica SQL ha confermato tabella presente, RLS e FORCE RLS attivi, CRUD al solo service role, SELECT disponibile a medora_app per le policy tenant e assenza di SELECT per anon/authenticated. Entrambi gli archivi sono vuoti: nessun dato dimostrativo è stato inserito.

I preventivi restano bozze commerciali: non emettono fatture, non validano aliquote o regimi fiscali e non sostituiscono controlli del professionista. L'invio al cliente non è automatizzato.


La migrazione `0049_professional_quote_versions.sql` aggiunge uno storico immutabile delle revisioni: ogni creazione o modifica di un preventivo genera automaticamente uno snapshot numerato lato database. L'archivio mostra le versioni e permette di riaprirne una nel generatore; salvandola si crea una nuova revisione, senza sovrascrivere quelle precedenti. Lo storico è tenant-scoped, leggibile tramite endpoint autenticato e non direttamente dai ruoli anon/authenticated. Le revisioni vengono eliminate solo insieme al preventivo padre.


La migrazione `0050_professional_quote_version_trigger_grant.sql` abilita esplicitamente l'esecuzione del trigger al solo ruolo server `service_role`; i ruoli pubblici e gli utenti autenticati non possono invocare direttamente la funzione.


## Agenda professionale e calendari esterni

Il gestionale non sanitario include ora:
- appuntamenti con data e orario di inizio/fine associati ai lavori e ai contatti;
- collegamento OAuth individuale a Google Calendar e Microsoft Outlook;
- creazione/aggiornamento dell'evento esterno quando si registra un lavoro scegliendo un calendario collegato;
- sincronizzazione delle fasce occupate per i successivi 60 giorni;
- disconnessione dell'account e gestione della richiesta di nuova autorizzazione;
- esportazione dell'agenda in formato `.ics`, importabile in Apple Calendar e in altri calendari compatibili.

Le credenziali OAuth sono cifrate lato server con AES-256-GCM. Il collegamento richiede le credenziali OAuth del gestore, i redirect URI corretti e la chiave `MEDORA_CALENDAR_TOKEN_ENCRYPTION_KEY`. Variabili richieste:
`GOOGLE_CALENDAR_CLIENT_ID`, `GOOGLE_CALENDAR_CLIENT_SECRET`, `GOOGLE_CALENDAR_REDIRECT_URI`,
`MICROSOFT_CALENDAR_CLIENT_ID`, `MICROSOFT_CALENDAR_CLIENT_SECRET`, `MICROSOFT_CALENDAR_REDIRECT_URI`,
`MEDORA_CALENDAR_TOKEN_ENCRYPTION_KEY`.

L'export `.ics` è un'importazione file, non una sincronizzazione continua. Le sincronizzazioni OAuth sono attualmente Google Calendar e Microsoft Outlook; Apple Calendar e gli altri client compatibili possono importare il file `.ics`. Non dichiarare attivi i collegamenti OAuth finché le credenziali non sono state configurate nel runtime Cloudflare e provate con account autorizzati.


La migrazione `0053_calendar_oauth_return_context.sql` conserva nel record OAuth l'origine della richiesta: dopo il collegamento avviato dal gestionale multi-settore si riapre il CRM, mentre il flusso agenda sanitario continua a tornare alla propria schermata senza aprire il gestionale.


## Scheda cliente unificata
Nel CRM multi-settore la rubrica contatti include una scheda cliente espandibile che riunisce, senza duplicare i dati, i lavori e gli appuntamenti collegati tramite `contact_id`, i preventivi collegati e le relative versioni. La vista è in sola lettura per lo storico operativo; le modifiche a lavori e preventivi continuano a usare i flussi già esistenti. La scheda eredita l'isolamento organizzazione/settore delle API CRM e preventivi. Non usare il CRM non sanitario per dati sanitari o categorie particolari di dati personali.


## Apertura contestuale degli strumenti

La selezione degli strumenti professionali apre direttamente la sezione operativa corrispondente:
- **Agenda, scadenziario e manutenzioni** aprono il gestionale direttamente nella scheda agenda.
- **Clienti, contatti e scheda cliente** aprono il gestionale nella rubrica contatti.
- **Preventivi** aprono il generatore dedicato.
- **Documenti, rapporti, relazioni, report e checklist** aprono il generatore documentale.
- Gli altri strumenti preparano la richiesta nella chat con il contesto della professione selezionata.

Il pulsante generale del gestionale continua ad aprire la panoramica dei lavori. Le viste agenda e contatti sono le stesse del gestionale, non copie separate dei dati.
