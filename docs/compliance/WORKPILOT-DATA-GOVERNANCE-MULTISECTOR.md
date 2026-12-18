# WorkPilot AI — regole di protezione dei dati per tutti i settori

**Versione:** 1.0 — 18 dicembre 2026  
**Stato:** specifica interna di prodotto e lista di controlli da implementare/verificare. Non è un parere legale, una certificazione, una DPIA approvata o un'autorizzazione al trattamento.

## 1. Decisione di prodotto

WorkPilot AI è una piattaforma multi-settore. La selezione di un settore o di una struttura (inclusi ospedali, ASL, cliniche, laboratori e RSA) configura il contesto professionale e gli strumenti disponibili; **non autorizza automaticamente il trattamento dei dati dell'organizzazione o dei suoi assistiti**.

Regola di rilascio: nessun dato reale ad alto rischio o soggetto a segreto professionale deve essere caricato o inviato a un provider AI finché non sono verificati finalità, ruoli, base giuridica, istruzioni, contratto, fornitori, localizzazione, conservazione, sicurezza e approvazioni del cliente.

## 2. Regole comuni a ogni settore

1. **Finalità definite:** ogni trattamento deve avere una finalità concreta, documentata e limitata. Non riutilizzare dati per pubblicità, profilazione o addestramento dei modelli.
2. **Minimizzazione:** raccogliere solo i campi e i documenti necessari all'attività scelta. Evitare allegati completi quando basta un estratto.
3. **Separazione:** ogni cliente/organizzazione ha un perimetro separato. Gli utenti vedono solo le organizzazioni, i lavori e i documenti per cui sono autorizzati. I dati di settori diversi non si mescolano automaticamente.
4. **Accessi:** autenticazione forte, MFA per ruoli privilegiati, ruoli distinti, privilegi minimi, revoca immediata e revisione periodica degli accessi.
5. **Sicurezza:** TLS in transito, cifratura a riposo verificata per ciascun servizio, storage privato, scansione file, protezione da malware, gestione segreti e patch.
6. **AI:** il contenuto viene inviato solo al provider e alla funzione autorizzati dal cliente. Nessun prompt/documento/risposta nei log applicativi o nei dati di telemetria non necessari. Gli output sono bozze da controllare.
7. **No training:** i dati dei clienti non devono essere usati per addestrare o migliorare modelli generali. Ogni eccezione richiederebbe una finalità, base giuridica, informativa e approvazioni distinte; non è prevista nel prodotto.
8. **Conservazione:** tempi distinti per file originali, estrazioni OCR, prompt, output, chat, audit, log, backup e account. La cancellazione deve essere verificabile e rispettare gli obblighi del titolare.
9. **Diritti e incidenti:** procedure per accesso, rettifica, cancellazione, limitazione, portabilità ove applicabile, opposizione, data breach, ripristino e uscita dal servizio.
10. **Subfornitori e trasferimenti:** inventario aggiornato di provider, entità contrattuale, località, supporto, backup, log, sub-responsabili e trasferimenti fuori SEE. Una regione UE del database non prova da sola la residenza di tutti i flussi.
11. **Trasparenza:** indicare quando l'utente interagisce con AI e chiarire limiti, revisione umana e destinazione d'uso.
12. **No decisioni automatiche improprie:** WorkPilot non deve assumere decisioni cliniche, legali, fiscali, creditizie, occupazionali o di sicurezza al posto di un professionista o del soggetto competente.

## 3. Classi di dati e comportamento richiesto

| Classe | Esempi | Regola WorkPilot |
|---|---|---|
| Pubblici | Norme, manuali pubblici, cataloghi | Ammessi; verificare fonte e versione |
| Interni | Procedure, preventivi, documenti operativi | Accesso autenticato, separazione organizzativa e retention definita |
| Riservati | Contratti, dati clienti, contabilità, listini, segreti commerciali | Accesso per ruolo e organizzazione; provider AI autorizzato; minimizzazione |
| Dati personali | Nomi, recapiti, identificativi, dati dipendenti/clienti | Base giuridica, informativa, ruoli e diritti GDPR |
| Dati particolari o altamente protetti | Salute, biometria, convinzioni, dati giudiziari | Blocco predefinito finché non sono chiusi i gate specifici e la DPIA quando richiesta |
| Credenziali e segreti | Password, token, chiavi API, certificati | Non caricare in chat o documenti; secret manager e rotazione |

## 4. Regole aggiuntive per settore

### Sanità — ospedali, ASL, aziende ospedaliere, cliniche, poliambulatori, laboratori, RSA e professionisti
- Dati relativi alla salute sono categorie particolari ai sensi dell'art. 9 GDPR. Servono una base ex art. 6 e una condizione distinta ex art. 9, determinate dal titolare per ogni finalità.
- Ruoli e autorizzazioni per struttura, reparto, unità operativa, professione, incarico e singola risorsa; SSO/OIDC e MFA secondo i requisiti dell'ente.
- DPA art. 28, istruzioni, sub-responsabili, retention e DPIA del titolare, quando richiesta, devono essere approvati prima del trattamento.
- Non inviare dati sanitari a provider AI finché DPA, opt-out training, eventuale ZDR, sub-responsabili, supporto, telemetria, backup e trasferimenti non sono verificati per iscritto.
- Nessuna diagnosi, triage, prescrizione o raccomandazione terapeutica autonoma nel perimetro amministrativo iniziale. Traduzioni, sintesi e documenti sono bozze da approvare dal professionista.
- QR paziente e condivisione di documenti clinici restano bloccati finché verifica del destinatario, autorizzazione, informativa, revoca, accessibilità e test end-to-end non sono approvati.
- Per ospedali/ASL: verificare classificazione del servizio e dati da parte dell'ente, percorso cloud/ACN applicabile al SaaS e alla catena sottostante, capitolato, procurement, SLA/SLI, audit, continuità, RTO/RPO, test indipendenti e architettura dedicata richiesta.
- Nessuna dichiarazione di interoperabilità FSE, EDS, CUP, cartelle cliniche o sistemi regionali senza autorizzazioni, specifiche, accordi e test.
- Valutare EHDS (UE) 2025/327 e la qualificazione EHR solo se le funzioni e la destinazione d'uso rientrano nel relativo perimetro.

### Finanza e contabilità
- Separare dati fiscali, bancari, paghe, dati dei dipendenti e documenti dei clienti.
- Non chiedere credenziali bancarie o di accesso ai portali; usare integrazioni autorizzate con scope minimi.
- L'AI può estrarre e confrontare dati, ma non certifica adempimenti, invii, bilanci, dichiarazioni o consulenze riservate.
- Applicare retention fiscale/contabile definita dal titolare e controllare accesso a documenti e deleghe.

### Legale
- Proteggere segreto professionale, riservatezza, conflitti e segregazione per cliente/pratica.
- Evitare che dati di una pratica siano usati in un'altra; impedire l'accesso del supporto non autorizzato.
- L'AI prepara bozze e sintesi, non pareri definitivi, strategie processuali o decisioni del legale.
- Definire con il professionista le regole di conservazione, legal hold e cancellazione.

### Edilizia, impianti, automotive e manutenzione
- Proteggere dati dei clienti, indirizzi, immagini di abitazioni/impianti, planimetrie, accessi, targhe e informazioni di sicurezza.
- Rimuovere metadati non necessari dalle immagini; non mostrare pubblicamente indirizzi o dati di accesso.
- L'AI non certifica conformità, sicurezza degli impianti, diagnosi tecniche o idoneità strutturale.
- Preventivi e quantità devono distinguere dati forniti, calcoli, stime e prezzi confermati.

### Altri servizi professionali
- Separare CRM, dati dipendenti, clienti, fornitori e segreti commerciali.
- Non usare dati per marketing o profilazione senza una finalità e una base giuridica adeguate.
- Evitare caricamento di documenti d'identità, dati bancari o categorie particolari se non necessari.

## 5. Requisiti rafforzati per ospedali e PA

Un profilo “Ospedale pubblico”, “ASL” o “Azienda ospedaliero-universitaria” è una scelta organizzativa, non un badge di idoneità. Prima di un pilota con dati reali devono essere soddisfatti e documentati almeno:

- ambiente e identità separati per ente; isolamento di database/storage/chiavi/log se richiesto dalla classificazione;
- SSO/OIDC, MFA, provisioning/deprovisioning, ruoli granulari, accesso privilegiato JIT/PAM e revoca immediata;
- autorizzazione server-side per ogni API e test negativi cross-tenant/cross-reparto/cross-ruolo;
- DPA, elenco sub-responsabili, localizzazione, trasferimenti, retention, supporto e accessi amministrativi approvati;
- DPIA e registro del titolare, istruzioni documentate, informativa e processo per diritti degli interessati;
- cifratura, gestione chiavi, audit log protetti e privi di contenuti clinici, vulnerability management, SBOM e secure SDLC;
- penetration test indipendente, test di restore, BCP/DR, RTO/RPO, incident response e notifiche contrattuali;
- classificazione cloud/servizio secondo regole ACN e requisiti del capitolato applicabile; verifica se e quale qualificazione SaaS sia necessaria;
- valutazione MDR/IVDR e AI Act per destinazione d'uso e singola funzione;
- autorizzazione formale dell'ente, collaudo e approvazione al go-live.

## 6. Stato verificato del progetto al 18 dicembre 2026

- Il repository contiene già una matrice normativa sanitaria, una bozza DPIA, checklist DPA art. 28, registro fornitori, playbook incidenti, valutazione MDR/AI Act e percorso ospedali/ASL. Sono documenti di lavoro, non approvazioni.
- Il registro di rilascio sanitario mantiene **NO-GO per dati sanitari reali** e il gateway AI resta bloccato per default fino alla chiusura dei gate.
- Il QR paziente resta bloccato: l'autodichiarazione del destinatario non equivale a verifica indipendente.
- Le impostazioni Mistral tenant per opt-out training e ZDR non risultano verificate per iscritto; l'endpoint EU non basta.
- La configurazione Cloudflare e i relativi flussi di log/telemetria devono essere verificati nell'account e nell'ambiente distribuito; una modifica nel repository non prova la configurazione effettiva.
- Ultimo controllo Supabase: nessun finding critico su entrambi i progetti. Resta un warning sul solo progetto `eivmktaoxyynjhhwmeri` per l'estensione `pg_net` nello schema `public`, non rilocabile; non sono stati trovati job cron che la chiamino e non è stata modificata.
- Migrazioni 0061–0069 applicate su entrambi i progetti collegati. I test transazionali remoti hanno verificato creazione spazio, rifiuto CRM cross-settore e invisibilità dello spazio di un account a un secondo account; tutte le transazioni sono state annullate.
- Le 23 route API Medora verificano ora il settore server-side oppure sono limitate al settore sanitario. Il repository contiene un test automatico che impedisce di aggiungere una route senza tale controllo.
- Undici tabelle critiche hanno RLS attivo e forzato. Il ruolo anon non ha accesso allo schema `medora`; il ruolo authenticated non ha grant diretti sulle tabelle dello schema. I bucket Storage sono privati e senza policy di accesso diretto.
- CI, test PostgreSQL e CodeQL sono verdi sul commit `d363189ed082cc54be023dfea0df3b3c248d4406` (run `50371264662`, `50371264714`, `50371264723`).
- I due progetti Supabase non sono ancora associati con certezza ai runtime main/staging. Il deploy Cloudflare del commit corrente non è stato eseguito.

## 7. Fonti ufficiali da usare nel controllo di rilascio

- GDPR (UE) 2016/679: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- EDPB — guida GDPR per PMI e DPIA: https://www.edpb.europa.eu/sme/be-compliant/be-compliant_en
- Commissione europea — basi giuridiche e dati particolari: https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/legal-grounds-processing-data_en
- AI Act (UE) 2024/1689: https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- MDR (UE) 2017/745: https://eur-lex.europa.eu/eli/reg/2017/745/oj
- EHDS (UE) 2025/327: https://eur-lex.europa.eu/eli/reg/2025/327/oj
- Commissione europea — EHDS: https://health.ec.europa.eu/ehealth-digital-health-and-care/european-health-data-space-regulation-ehds_en
- ACN — catalogo cloud qualificati: https://catalogocloud.acn.gov.it/

## 8. Condizione per cambiare lo stato NO-GO

Lo stato può cambiare soltanto con evidenze documentali e test superati, non con una modifica dell'interfaccia o una dichiarazione commerciale. Occorrono almeno: contratti e DPA firmati, sub-responsabili verificati, impostazioni provider provate, DPIA approvata dal titolare ove richiesta, test di sicurezza e isolamento, test di restore, revisione MDR/AI Act, verifica ACN/PA ove applicabile e approvazione formale del cliente. Fino ad allora: usare solo dati sintetici o non personali autorizzati per test e tenere chiusi i gate di produzione.


## Confine settore-organizzazione lato server

Ogni organizzazione WorkPilot deve avere un `sector_id` registrato nel database: `health`, `finance`, `electric`, `plumbing`, `legal`, `construction`, `automotive` oppure `other`. Il valore non viene deciso dal browser o dal testo del prompt: il server lo legge dall'organizzazione autenticata e confronta le richieste che dichiarano il settore.

Un'organizzazione non può essere riutilizzata per settori diversi. Il settore assegnato è immutabile; gli endpoint AI, CRM e preventivi confrontano il settore richiesto con quello registrato. I trigger PostgreSQL impediscono anche alle scritture con service role di inserire contatti, lavori o preventivi con un settore diverso da quello dell'organizzazione.

Le organizzazioni legacy vengono classificate solo quando i record esistenti indicano un unico settore. Gli spazi con dati misti restano senza settore e sono bloccati fino alla separazione dei dati; non vengono assegnati automaticamente a un settore arbitrario. Le migrazioni sono state applicate e verificate su entrambi i progetti Supabase collegati; resta da confermare quale progetto sia collegato al runtime di produzione.


Le funzioni esclusivamente sanitarie sono riservate a organizzazioni con `sector_id=health`: task AI clinico-amministrativi, QR paziente, trascrizione vocale sanitaria, agenda sanitaria, gestione reparti e informativa paziente. Le funzioni AI generiche e il CRM/preventivi non sanitari hanno controlli distinti e non possono dichiarare un settore diverso da quello registrato nell'organizzazione. Il registro audit resta accessibile secondo i ruoli dell'organizzazione e non è limitato al settore health.


## Estensione dei settori — 18 dicembre 2026

I settori professionali supportati dall'interfaccia e dai servizi sono stati estesi a immobiliare, logistica/trasporti, alberghi/ristorazione e risorse umane, oltre ai settori già presenti. I nuovi identificativi (real_estate, logistics, hospitality, hr) sono validati lato server e vincolati nel database; contatti, lavori, preventivi e versioni mantengono lo stesso settore immutabile dello spazio organizzativo.

Le regole specifiche sono: minimizzare dati di proprietari/inquilini e indirizzi immobiliari; limitare tracking, dati di consegna e percorsi in logistica; minimizzare dati degli ospiti, documenti e pagamenti in hospitality; proteggere candidature e dati del personale in HR. In HR l'AI supporta organizzazione e bozze, ma non classifica, scarta o seleziona automaticamente persone. In hospitality non deve inventare allergeni, disponibilità o conferme; in immobiliare non certifica conformità; in logistica non certifica sicurezza o idoneità.

Questi controlli di prodotto non sostituiscono le valutazioni legali, le istruzioni dei titolari, i contratti e le approvazioni dei clienti. L'AI rimane bloccata finché il gate privacy/contrattuale non è approvato.
