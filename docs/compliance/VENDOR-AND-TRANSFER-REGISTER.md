# Sanità360 — registro fornitori, sub-responsabili e trasferimenti

**Stato: nessun fornitore è approvato per dati sanitari finché la riga non è completata e approvata.**

## 1. Criteri minimi di due diligence
Per ogni servizio raccogliere:
- Ragione sociale e gruppo societario.
- Servizio e SKU/region effettivamente acquistati.
- Ruolo privacy e finalità.
- DPA art. 28 e lista aggiornata sub-responsabili.
- Localizzazione contenuti, metadati, log, backup, supporto e accessi amministrativi.
- Trasferimenti e accessi da paesi terzi; SCC, TIA e misure supplementari se pertinenti.
- Retention, cancellazione e uso per training/analytics.
- Cifratura, gestione chiavi, MFA, audit, incident response e certificazioni con ambito e scadenza.
- SLA, backup, restore, RPO/RTO e supporto.
- Notifica cambiamenti, diritto di audit, uscita e portabilità.
- Costi ricorrenti e costi per volumi/egress.

## 2. Registro iniziale
| Fornitore | Uso previsto | Stato | Blocco |
|---|---|---|---|
| Cloudflare Worker fudget | Attuale hosting frontend/build | NON APPROVATO per dati sanitari | Verificare piano, servizio, regioni, log, sub-responsabili, accessi e DPA; non inviare dati salute |
| Seeweb | Candidato hosting/ambiente SEE e possibile percorso PA | NON SELEZIONATO | Verificare prodotto esatto, scheda ACN, livello, DPA, regioni, supporto, backup, log e costi |
| Mistral AI EU endpoint | Candidato elaborazione AI | NON APPROVATO | Verificare endpoint/region effettiva, DPA, sub-responsabili, retention, ZDR applicabile, metadati, training, log e trasferimenti |
| Google Cloud Translation Advanced EU | Traduzione di testo approvato dal professionista | CANDIDATO — NON ATTIVO | Usare solo endpoint translate-eu.googleapis.com e location UE; Google dichiara no training e processing in-memory. DPA, billing, logging, region e quota di spesa da verificare |
| Google Document AI OCR EU | OCR ed estrazione testo documentale | CANDIDATO — NON ATTIVO | Usare solo location EU e processore OCR non generativo; Google dichiara no training e processing sincrono in memoria. DPA, metadati, quota gratuita, fatturazione e retention da verificare |
| Cloudflare Workers AI | Prototipi con dati inventati | NON APPROVATO per dati sanitari | ZDR e no-training per inference stateless, ma inferenza sulla rete globale e nessuna garanzia UE documentata; verificare sub-processori, trasferimenti e modello specifico |
| Google AI Studio / Gemini API gratuita | Nessun API Client gratuito per utenti EEA; demo non cliniche da valutare | NON APPROVATO | In EEA gli API Client devono usare Paid Services; le condizioni vietano pratica clinica/consigli medici/usi soggetti ad approvazione regolatoria. Verificare destinazione d'uso e log; non inviare dati sanitari |
| Gemini API a pagamento | Non clinico solo dopo valutazione scritta | NON APPROVATO | Paid Services no training dichiarato, ma restano log di sicurezza e cache/trasferimenti; i termini API vietano pratica clinica e consigli medici. In EEA l'API Client deve usare Paid Services |
| Vertex AI / Gemini platform EU endpoint | Attività amministrative non cliniche soltanto | CANDIDATO — NON ATTIVO | Le condizioni GCP non restringono scheduling e altre attività amministrative non cliniche, ma vietano usi clinici. Verificare modello/endpoint UE, abuse monitoring, retention, DPA, sub-responsabili e trasferimenti; endpoint global non garantisce residenza UE |
| Google Calendar | Sincronizzazione facoltativa | NON COLLEGATO | OAuth, scope minimo, DPA/termini, regioni/accessi e minimizzazione eventi |
| Microsoft Outlook / Graph | Sincronizzazione facoltativa | NON COLLEGATO | App registration, OAuth, scope minimo, DPA/termini e minimizzazione |
| GipoNext | Agenda gestionale | NON COLLEGATO | App OAuth/API, autorizzazione fornitore, DPA e condizioni contrattuali |
| AlfaDocs | Agenda/gestionale | NON COLLEGATO | API key/OAuth, limiti/costi, autorizzazione fornitore e DPA |

## 3. Criterio di approvazione
Un fornitore passa ad APPROVATO solo dopo:
1. raccolta documenti ufficiali e contratto;
2. verifica del servizio esatto e di tutte le regioni;
3. mappatura sub-responsabili e accessi di supporto;
4. valutazione trasferimenti e retention;
5. test tecnici e cancellazione;
6. approvazione privacy e sicurezza;
7. registrazione data, responsabile della decisione e prossima revisione.

La dichiarazione "server in Europa", una certificazione generica o una pagina marketing non bastano da sole.

## 4. Evidenze specifiche e condizioni del provider — 18 dicembre 2026

### Supabase

- Progetti controllati: principale `eivmktaoxyynjhhwmeri` e staging `cetoufgylarhsvjbmbxb`; entrambi risultano `ACTIVE_HEALTHY`, regione `eu-west-1` (Irlanda), PostgreSQL 17.
- La regione verificata riguarda il progetto e i servizi core nella regione selezionata; non prova che account, billing, supporto, telemetria, log, CDN e accessi amministrativi siano tutti nel SEE.
- Prima di autorizzare dati sanitari: archiviare DPA effettivamente applicabile, subprocessor list, impostazioni backup/log/retention, support access, eventuali trasferimenti e misure supplementari.
- Fonte da riesaminare: https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq e https://supabase.com/legal/customer-resources/data-processing-addendum.

### Mistral AI

- Il gateway è configurato per endpoint Mistral EU, ma questo non costituisce da solo approvazione del provider.
- Il DPA Mistral consultato (efficace 27 luglio 2026) prevede trattamenti per finalità di training secondo la Privacy Policy salvo opt-out; i feedback possono includere input/output associati.
- Training opt-out e ZDR sono controlli separati. ZDR deve essere richiesto e approvato da Mistral, è limitato alle API stateless e non copre servizi stateful, file, conversations, libraries, agents o batch.
- Le attestazioni runtime `MEDORA_MISTRAL_TRAINING_OPTOUT_CONFIRMED` e `MEDORA_MISTRAL_ZDR_CONFIRMED` restano non impostate finché un amministratore non conserva prove datate dal tenant. Le variabili non attivano i controlli del provider.
- Fonti da archiviare e riesaminare: https://legal.mistral.ai/terms/data-processing-addendum/ ; https://docs.mistral.ai/admin/monitor-comply/zero-data-retention ; https://help.mistral.ai/en/articles/455207-can-i-opt-out-of-my-input-or-output-data-being-used-for-training.

### Cloudflare

- Il runtime Worker è utilizzato per l'applicazione, ma non è stata verificata in questa sessione l'entità contrattuale, il piano, i prodotti attivi, le impostazioni log, le retention e l'eventuale localizzazione.
- Cloudflare pubblica il Customer DPA versione 6.4 con efficacia 3 aprile 2026. La pubblicazione del documento non dimostra l'accettazione né l'applicabilità al piano e ai prodotti effettivi dell'account.
- Prima dell'uso sanitario: verificare contratto/piano, DPA, subprocessor list, regioni, log, accesso supporto, retention e trasferimenti.
- Fonte: https://www.cloudflare.com/cloudflare-customer-dpa/.

### OCR e antimalware

- Il repository include un container scanner isolato e i test CI ne verificano la build; la build non prova che il servizio sia distribuito, raggiungibile solo dal backend, aggiornato con firme recenti o coperto da un DPA separato.
- Verificare se il servizio è interamente gestito dal fornitore Sanità360 o se usa un ulteriore provider; documentare hosting, immagini base, aggiornamenti, log, file temporanei e cancellazione.

### Calendari, email e messaggistica

- Google Calendar e Microsoft Outlook/Graph sono integrazioni opzionali; GipoNext e AlfaDocs non sono collegati secondo lo stato registrato.
- Non attivare nuovi connettori finché non sono verificati OAuth scopes, dati trasferiti, sub-responsabili, retention e autorizzazione del titolare.
- Per notifiche email/SMS non risultano provider autorizzati in questo registro: non presumere che siano attivi o inclusi.

**Esito:** nessun sub-responsabile risulta approvato per trattare dati sanitari reali. L'attivazione di un endpoint EU, la presenza di un DPA pubblico o il fatto che una build CI sia verde non sostituiscono la due diligence dell'account e del servizio contrattuale effettivo.
