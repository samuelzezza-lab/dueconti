# WorkPilot AI — valutazione preliminare dei servizi Google Gemini

**Data verifica: 16 dicembre 2026. Stato: NON APPROVATO per documenti o dati sanitari reali.**

Questa scheda confronta le opzioni tecniche, non costituisce parere legale e non sostituisce la verifica dei contratti effettivamente sottoscritti.

## 1. Google AI Studio e Gemini API diretta

- I termini aggiuntivi Gemini API (efficaci dal 23 marzo 2026) impongono l'uso di soli Paid Services quando si rende disponibile un API Client a utenti nello Spazio economico europeo, in Svizzera o nel Regno Unito. Per l'EEA i termini sul trattamento dati dei Paid Services si applicano anche ad AI Studio e alla quota API non pagata, ma ciò non elimina l'obbligo di usare Paid Services per un API Client rivolto a utenti EEA.
- Nei Paid Services Google dichiara che prompt e risposte non vengono usati per migliorare i prodotti e sono trattati secondo il DPA Google per i servizi in cui Google è responsabile. Restano però log limitati per sicurezza/abusi e possibili trattamenti transitori o cache in qualsiasi paese in cui Google o i suoi agenti operano.
- Le condizioni vietano espressamente l'uso dei servizi nella pratica clinica, per fornire consigli medici o in modalità sottoposte a o bisognose di autorizzazione da un'autorità regolatoria dei dispositivi medici. Questo vincolo è separato dal tema privacy e va valutato rispetto alla destinazione d'uso concreta di WorkPilot AI.
- Per i progetti Gemini API creati dal 26 ottobre 2026, la registrazione delle richieste Generate Content è attiva per impostazione predefinita; la conservazione standard dei log di progetto è fino a 55 giorni, salvo impostazioni diverse. Questi log di progetto sono distinti dai log di abuse monitoring.
- Per il Gemini platform su Google Cloud, i prompt possono essere registrati per abuse monitoring fino a 90 giorni quando necessari a investigare possibili violazioni; alcune famiglie/feature Advanced AI hanno regole differenti e fino a 30 giorni di prompt/risposte.
- La presenza di un'opzione di logging disattivabile non equivale a zero data retention e non risolve da sola localizzazione, accessi di supporto, trasferimenti o obblighi contrattuali.

**Decisione:** Gemini API diretta non è approvata per funzioni cliniche. Per Vertex AI su Google Cloud, le Service Specific Terms chiariscono che scheduling e altre attività amministrative non cliniche non sono ristrette, mentre gli usi clinici restano vietati. Quindi un modulo esclusivamente amministrativo può essere valutato con Vertex AI; non usare Gemini per interpretare referti, formulare indicazioni cliniche, suggerire diagnosi/terapie o produrre consigli medici. Per la traduzione di comunicazioni cliniche serve una valutazione scritta specifica: non assumere che sia automaticamente un'attività amministrativa.

## 2. Vertex AI / Gemini platform su Google Cloud

È l'unica opzione Google da valutare per un eventuale uso professionale, ma non è automaticamente conforme.

Condizioni tecniche da verificare prima di un test con dati reali:
1. progetto Google Cloud intestato al soggetto contrattuale corretto e fatturazione attiva;
2. modello scelto esplicitamente presente nella tabella ufficiale di supporto alla residenza UE;
3. chiamate all'endpoint regionale EU o a un endpoint europeo supportato per quel modello; mai usare l'endpoint globale se è richiesta residenza UE;
4. verifica separata della residenza dei dati a riposo e dell'elaborazione del modello;
5. verifica della registrazione per abuse monitoring: per i modelli Google possono esserci log di prompt fino a 90 giorni quando attivati per investigazioni di sicurezza; alcuni modelli/feature Advanced AI hanno regole differenti e fino a 30 giorni di prompt/risposte;
6. eventuale zero-data-retention solo se la specifica famiglia di modelli e il progetto sono esplicitamente idonei e l'approvazione è stata ottenuta; non presumere che sia disponibile per Gemini;
7. DPA art. 28, lista sub-responsabili, trasferimenti, retention, cancellazione e supporto approvati dal titolare e dal DPO.

Google pubblica una lista di servizi inclusi nel proprio BAA HIPAA, fra cui Generative AI on Agent Platform. Il BAA riguarda il quadro statunitense HIPAA: non sostituisce il DPA GDPR, la valutazione del trasferimento, la DPIA, i requisiti italiani o la valutazione MDR/AI Act. Anche le condizioni Google Cloud per i servizi generativi contengono una restrizione contro l'uso nella pratica clinica, per consigli medici o in modalità che richiedono approvazione regolatoria.

**Decisione:** Vertex AI con endpoint UE resta un candidato per attività esclusivamente amministrative, non un provider già approvato. Le condizioni GCP escludono gli usi clinici ma chiariscono che ricerca non clinica, scheduling e altre attività amministrative non sono ristrette. La copertura regionale va verificata per il singolo modello, perché non tutti i modelli supportano tutti gli endpoint.

## 3. Alternativa più adatta: OCR e traduzione non generativi

Per le funzioni strettamente documentali e linguistiche è preferibile valutare servizi specializzati, non un modello generativo generalista.

### Cloud Translation Advanced — endpoint UE

- Google dichiara che il testo inviato a Cloud Translation non viene usato per addestrare o migliorare i modelli e viene mantenuto brevemente in memoria per eseguire la traduzione.
- Cloud Translation Advanced dispone di endpoint multiregionali UE; usando translate-eu.googleapis.com e una location europea supportata, i dati a riposo e l'elaborazione restano nel perimetro UE. L'endpoint globale è quello predefinito e non garantisce residenza UE: non deve essere usato per questo progetto.
- Il listino pubblica 500.000 caratteri/mese gratuiti per la traduzione NMT, con prezzo a consumo oltre la soglia. Il piano richiede comunque un progetto Cloud e configurazione di fatturazione; serve un limite applicativo mensile per impedire spese oltre soglia.

### Document AI — OCR UE

- Google dichiara che i contenuti dei documenti e le predizioni non sono usati per addestrare i modelli.
- Le richieste sincrone sono elaborate in memoria e cifrate in transito; possono essere registrati metadati tecnici per sicurezza e contrasto agli abusi.
- Document AI richiede una località esplicita e supporta la multi-regione UE. Per il primo rilascio valutare solo il processore OCR, non estrattori generativi o riepilogatori.
- Il listino pubblica una quota gratuita iniziale per OCR; verificare unità di fatturazione, limiti e condizioni prima di abilitare la fatturazione.

### Cloudflare Workers AI — solo dimostrazioni senza dati reali

Il Worker Cloudflare ha già un binding AI e il catalogo offre il modello di traduzione Meta M2M100. Cloudflare dichiara zero retention per richieste standard stateless e nessun uso dei contenuti per addestrare modelli. Tuttavia l'inferenza avviene sulla rete globale e non è una garanzia di residenza UE; inoltre vanno verificati i termini/licenze del singolo modello e i sub-responsabili. Per questo resta limitato a prove con testi inventati, non a referti o comunicazioni reali di pazienti.

Fonti: https://developers.cloudflare.com/workers-ai/platform/data-usage/ — https://developers.cloudflare.com/workers-ai/models/m2m100-1.2b/

### Decisione

Cloud Translation Advanced UE è il candidato preferito per tradurre testo già approvato dal professionista. Document AI OCR UE è il candidato preferito per estrarre testo da documenti. Nessuno dei due è ancora collegato o approvato: prima servono progetto, credenziali server-side, DPA, regione effettiva, retention, test qualità, limiti di costo, DPIA e approvazione del titolare.

Questi servizi non devono interpretare clinicamente i documenti. Il traduttore deve mostrare il testo originale e quello tradotto, richiedere revisione del medico e non inviare nulla al paziente automaticamente.

## 4. Scelta per WorkPilot AI

- Demo e test: usare esclusivamente documenti inventati, senza dati personali o sanitari.
- Produzione: nessuna chiamata AI a Google è attiva.
- Gemini/Vertex AI: valutabile soltanto per funzioni non cliniche e amministrative. Le funzioni che toccano contenuto clinico o comunicazioni mediche richiedono una valutazione legale scritta e non devono essere abilitate sulla sola base della clausola amministrativa.
- Prima dell'attivazione: ottenere il contratto/DPA, verificare modello e regione, retention e logging, sub-responsabili, trasferimenti, cancellazione e accessi; completare DPIA e valutazione del rischio.
- Il professionista deve sempre poter rivedere e approvare l'output. Nessuna traduzione o sintesi deve essere inviata al paziente automaticamente.
- Non inviare dati reali a Google AI Studio, Gemini API o Vertex AI finché il titolare non ha approvato il fornitore e il flusso. Non usare mai Gemini per diagnosi, terapia, triage, interpretazione clinica o consigli medici.

## 5. Fonti ufficiali verificate

- Gemini API — termini aggiuntivi: https://ai.google.dev/gemini-api/terms
- Gemini API — logging e condivisione: https://ai.google.dev/gemini-api/docs/logs-policy
- Gemini API — log e dataset: https://ai.google.dev/gemini-api/docs/logs-datasets
- Gemini platform — residenza dei dati: https://docs.cloud.google.com/gemini/platform/resources/data-residency
- Gemini platform — abuse monitoring: https://docs.cloud.google.com/gemini/platform/models/safety/abuse-monitoring
- Gemini platform — zero data retention: https://docs.cloud.google.com/gemini/platform/resources/zero-data-retention
- Google Cloud — servizi inclusi nel BAA HIPAA: https://docs.cloud.google.com/docs/security/compliance/hipaa
- Cloud Translation — uso dei dati: https://docs.cloud.google.com/translate/data-usage
- Cloud Translation — endpoint regionali: https://docs.cloud.google.com/translate/docs/advanced/endpoints
- Document AI — sicurezza e uso dei dati: https://docs.cloud.google.com/document-ai/docs/security
- Document AI — regioni: https://docs.cloud.google.com/document-ai/docs/regions
- Document AI — prezzi: https://cloud.google.com/products/document-ai/pricing
- Cloud Translation — prezzi: https://cloud.google.com/products/translate/pricing

Le condizioni, le tabelle di modello, i log e le opzioni di retention possono cambiare. Ripetere la verifica prima di ogni attivazione o cambio di modello.


## Stato effettivo dell'integrazione nel codice — 18 dicembre 2026

Il gateway server-side contiene trasporti per endpoint privato OpenAI-compatible, Google Vertex AI EU e Mistral EU. Questo non significa che tutti e tre siano attivabili dalla route applicativa:

- La route `/api/medora/ai` applica un gate di approvazione privacy/contrattuale prima di qualsiasi chiamata.
- La prenotazione del budget mensile e la contabilizzazione dei costi sono attualmente implementate solo per la tariffa Mistral EU del modello `mistral-small-2603`.
- I provider diversi da `mistral_eu`, incluso `google_vertex_eu`, vengono rifiutati dalla route con HTTP 503 perché non esiste ancora una tariffa verificata e una logica di prenotazione/consuntivazione per quei provider. Il solo trasporto presente nel gateway non basta.
- Mistral richiede inoltre conferme runtime esplicite e verificate separatamente per training opt-out e ZDR. Non impostare tali flag sulla base di una supposizione.
- Google Vertex EU resta un candidato tecnico per attività esclusivamente amministrative, ma non è ancora operativo attraverso la route e non è approvato per dati sanitari reali.

**Decisione di rilascio:** lasciare il provider non selezionato e `MEDORA_AI_PROCESSING_APPROVED` non impostato. Prima di attivare un provider diverso da Mistral occorre implementare e testare la relativa tariffa, la prenotazione preventiva, il consuntivo su usage effettivo, i limiti di budget e i casi di errore/rimborso. Nessun fallback automatico tra provider.


Il gateway richiede ora una selezione esplicita di `MEDORA_AI_PROVIDER`: non esiste un provider predefinito. Se la variabile manca, la richiesta fallisce con `ai_not_configured` senza effettuare chiamate di rete. La configurazione di esempio lascia provider e chiavi non impostati.
