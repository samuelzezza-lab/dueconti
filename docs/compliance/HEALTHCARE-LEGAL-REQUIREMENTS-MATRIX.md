# Sanità360 — matrice normativa sanitaria, privacy e AI

**Aggiornata:** 18 dicembre 2026  
**Stato:** analisi preliminare tecnico-normativa e piano di adeguamento. Non è un parere legale, una DPIA approvata, una certificazione o un'autorizzazione all'uso di dati sanitari reali.

## Decisione di sicurezza

Sanità360 non deve essere usato con dati sanitari reali finché i gate di questa matrice non sono chiusi e approvati dal titolare del trattamento e dai consulenti competenti. La presenza di cifratura, RLS, audit e gateway AI predisposto non basta a dimostrare la conformità; non esiste un provider AI sanitario live approvato.

Il flusso QR di consegna al paziente è stato **ritirato dal perimetro MVP** e non deve essere riattivato. Il percorso previsto è PDF generato/approvato dal professionista e consegnato manualmente secondo procedura dello studio. Prima di trattare dati reali occorrono test browser/stampa, verifica dei permessi e dell'isolamento, approvazione del modello PDF, informativa, retention e procedura operativa. La consegna manuale non sostituisce le basi giuridiche né rende automaticamente sicuro il trattamento.

## 1. Normativa e obblighi da applicare

### Regolamento (UE) 2016/679 — GDPR

| Riferimento | Impatto sul prodotto | Evidenza / attività richiesta |
|---|---|---|
| Art. 5 | Finalità determinate, minimizzazione, esattezza, limitazione conservazione, integrità e riservatezza, accountability | Registro delle finalità, campi ammessi, retention per categoria, controlli e prove |
| Art. 6 e 9 | Servono una base ex art. 6 e una condizione distinta ex art. 9 per dati sanitari | Matrice per finalità e titolare; non assumere che un'unica casella di consenso risolva tutto |
| Artt. 12–14 | Informazioni chiare e complete agli interessati | Informativa del titolare cliente, informativa Sanità360 per i propri trattamenti, versionamento e prova di consegna |
| Artt. 24–25 | Responsabilizzazione e protezione dei dati fin dalla progettazione | Privacy by design/default, configurazioni sicure, gate e approvazioni |
| Art. 28 | Contratto responsabile/sub-responsabile e istruzioni | DPA firmato, sub-responsabili, assistenza, audit, cancellazione/restituzione, istruzioni documentate |
| Art. 30 | Registro dei trattamenti | Registro del fornitore e supporto al registro del titolare; non presumere l'esenzione per professionisti sanitari |
| Art. 32 | Misure commisurate al rischio | Cifratura, pseudonimizzazione, accessi, resilienza, ripristino, test e verifica periodica |
| Artt. 33–34 | Gestione violazioni e comunicazioni | Procedura che consenta al responsabile di avvisare tempestivamente il titolare; supporto alla valutazione e alla notifica entro 72 ore ove dovuta |
| Artt. 35–36 | DPIA preventiva per trattamenti probabilmente ad alto rischio; consultazione preventiva se rischio residuo elevato | DPIA preventiva a cura del titolare per il contesto sanitario effettivo, con consultazione del DPO se designato e assistenza documentata del fornitore |
| Artt. 44–49 | Trasferimenti fuori SEE | Mappa completa di provider, account, log, telemetria, supporto e sub-responsabili; decisioni di adeguatezza/SCC e misure supplementari ove necessarie |

La base giuridica deve essere individuata dal soggetto che decide finalità e mezzi. Per prestazioni sanitarie può rilevare l'art. 9(2)(h) e la normativa nazionale, ma non va generalizzata a qualunque uso del prodotto. I trattamenti di soggetti pubblici per compiti di interesse pubblico richiedono una base normativa appropriata e misure specifiche: il consenso non è una soluzione universale e può essere inappropriato nel rapporto con la PA.

### Normativa italiana privacy e sanitaria

1. **D.lgs. 196/2003 (Codice Privacy), come modificato dal D.lgs. 101/2018**, in particolare artt. 2-ter, 2-sexies e 2-septies: regole nazionali per basi giuridiche di soggetti pubblici, rilevanti interessi pubblici e misure di garanzia per dati genetici, biometrici e relativi alla salute.
2. **Provvedimento Garante n. 55 del 7 marzo 2019**: chiarimenti sul trattamento dei dati relativi alla salute in ambito sanitario; il Garante ha chiarito che professionisti sanitari, MMG/PLS, strutture private e aziende sanitarie non possono presumere l'esenzione dal registro dei trattamenti ex art. 30.
3. **D.l. 179/2012, art. 12, e D.M. Salute 7 settembre 2023 (FSE 2.0)**: da considerare se il prodotto si integra o opera con il Fascicolo Sanitario Elettronico; non dichiarare interoperabilità o accesso FSE senza specifica autorizzazione, specifiche e test.
4. **D.M. 31 dicembre 2024 sull'Ecosistema Dati Sanitari (EDS)**: da valutare solo se si realizza una vera integrazione con EDS/FSE e secondo ruoli e autorizzazioni previsti.
5. Segreto professionale, norme deontologiche e regole organizzative del singolo professionista/struttura: accesso per necessità, incarichi, deleghe, comunicazioni al paziente e conservazione.
6. La disciplina di conservazione della documentazione clinica non si può sostituire con una retention SaaS arbitraria: il titolare deve stabilire tempi per tipologia documentale, obblighi professionali e normativi, e istruire il responsabile.

### Indicazioni specifiche del Garante sull'AI sanitaria

- Il Decalogo del Garante per servizi sanitari nazionali attraverso AI (2023) richiama base giuridica, valutazione d'impatto preventiva, trasparenza, sicurezza, supervisione e valutazione dei rischi concreti.
- Il comunicato del Garante del 30 luglio 2025 sui referti e AI avverte contro il caricamento indiscriminato di referti su AI generative non specificamente progettate/validate per diagnosi e richiede intermediazione umana qualificata. Il prodotto deve evitare claim diagnostici e non deve trasformare un riepilogo o una traduzione in una diagnosi automatica.

### AI Act — Regolamento (UE) 2024/1689

- Art. 4: alfabetizzazione AI per provider e deployer, secondo ruolo e contesto.
- Art. 50: obblighi di trasparenza per specifiche interazioni/contenuti AI; verificare quali si applicano ai flussi effettivi.
- Art. 14: supervisione umana per sistemi ad alto rischio.
- Art. 6 e Allegato I: un sistema AI può essere ad alto rischio se è prodotto/dispositivo o componente di sicurezza disciplinato dalla normativa armonizzata e soggetto a valutazione di conformità di terza parte. La classificazione non dipende dal nome commerciale o dal fatto che venga usato in ospedale.
- La timeline applicabile è differenziata: la versione consolidata va verificata per ciascuna categoria; per sistemi ad alto rischio collegati ad atti dell'Allegato I, le date indicate nel testo consolidato includono il 2 agosto 2028, mentre per alcune categorie dell'Allegato III il 2 dicembre 2027. Non assumere che tutte le funzioni del prodotto abbiano la stessa data o classificazione.

### Dispositivi medici — Regolamento (UE) 2017/745 (MDR)

- Il software è dispositivo medico se il fabbricante gli attribuisce una destinazione d'uso medica definita dal regolamento; il software generico o puramente amministrativo usato in sanità non diventa automaticamente dispositivo.
- La regola 11 dell'Allegato VIII può portare alla classe IIa, IIb o III a seconda delle decisioni che il software fornisce e del possibile impatto clinico.
- Applicare la guida MDCG 2019-11 rev.1, aggiornata nel giugno 2025, per qualificazione e classificazione del software.
- Prima del lancio, fissare una destinazione d'uso scritta per ogni funzione. Traduzione, formattazione e sintesi amministrativa vanno separate da diagnosi, triage, raccomandazioni terapeutiche, interpretazione clinica e decisioni sul trattamento. Se una funzione ricade nel MDR, fermare il rilascio finché non è completato il percorso dispositivo medico, gestione rischio, validazione clinica/tecnica, valutazione di conformità, marcatura e sorveglianza applicabili.

### Legge italiana 23 settembre 2025, n. 132 sull'AI

Entrata in vigore il 10 ottobre 2025. Gli artt. 7 e seguenti introducono principi e disposizioni settoriali, compreso l'ambito sanitario e della disabilità. In particolare, l'uso sanitario deve rispettare diritti e protezione dei dati; l'interessato ha diritto di essere informato sull'impiego di AI. Va coordinata con AI Act e GDPR, non trattata come sostituto di essi. Verificare decreti attuativi e aggiornamenti prima del go-live.

### NIS2 e cybersicurezza

- Direttiva (UE) 2022/2555, recepita in Italia dal **D.lgs. 138/2024**.
- Il Ministero della Salute è autorità di settore NIS per il settore sanitario. L'assoggettamento dipende da tipologia del soggetto, dimensione, eventuale identificazione e condizioni del decreto: non tutti i medici o tutti i fornitori SaaS sono automaticamente soggetti NIS2.
- Sanità360 deve comunque supportare clienti soggetti a NIS2 con gestione rischio, incidenti, continuità, sicurezza supply-chain, controllo accessi e audit. Il fornitore deve verificare se rientra direttamente nel perimetro in base alla propria attività e dimensione.
- Gli incidenti NIS e i data breach GDPR sono obblighi distinti: un solo evento può attivare entrambi i percorsi per soggetti diversi.

### Spazio europeo dei dati sanitari (EHDS) — Regolamento (UE) 2025/327

Il regolamento è entrato in vigore il 26 marzo 2025 e si applica dal 26 marzo 2027, con obblighi scaglionati. Alcuni obblighi prioritari per categorie di dati e sistemi EHR decorrono dal 2029 e 2031. Non è corretto dichiarare che ogni SaaS sanitario è automaticamente un EHR o che tutte le sue disposizioni si applicano oggi. Prima di progettare integrazioni o funzioni da cartella clinica, effettuare una valutazione di perimetro EHDS e degli standard di interoperabilità/logging.

## 2. Ruoli privacy da definire per ogni cliente

Configurazione ordinaria da validare caso per caso:
- Studio, medico o struttura: titolare dei dati paziente per le finalità cliniche e organizzative che determina.
- Sanità360: responsabile ex art. 28 quando tratta dati soltanto su istruzioni del cliente.
- Sanità360: titolare autonomo per account propri, fatturazione, sicurezza e gestione commerciale, limitatamente a quei dati e finalità.
- Mistral, Supabase, Cloudflare, email/SMS, calendari e altri fornitori: qualificazione come responsabili/sub-responsabili o titolari autonomi in base ai contratti e ai flussi reali. Non assegnare i ruoli soltanto per contratto.
- Se Sanità360 decide autonomamente finalità o riutilizza dati clinici per addestramento, profilazione o finalità proprie, la qualificazione cambia e va riesaminata. Il riuso dei dati paziente per training è escluso dal progetto.

Per ogni organizzazione servono istruzioni documentate, categorie dati, finalità, persone autorizzate, sub-responsabili, tempi, procedure di cancellazione/restituzione, assistenza agli interessati e audit.

## 3. Mappa dei flussi da chiudere

| Flusso | Rischio | Stato noto / attività bloccante |
|---|---|---|
| Caricamento foto/file | Identificativi, referti, malware, metadati EXIF | Quarantena, scansione malware e bucket privato presenti; completare test di accesso, cifratura, metadati e retention |
| OCR/estrazione testo | Il testo estratto può contenere dati clinici e identificativi | Storage privato presente; verificare ogni processo OCR, localizzazione, log e cancellazione |
| AI Mistral EU | Invio a sub-responsabile esterno, retention, training, trasferimenti e output errato | Endpoint EU predisposto; DPA/opt-out/ZDR e sub-responsabili non ancora verificati per iscritto nel tenant operativo; bloccare dati reali finché non documentati |
| Database e Storage Supabase | Accessi non autorizzati, region, backup, metadata | RLS, ruoli e bucket privati presenti; i progetti Supabase principale e staging risultano entrambi nella regione `eu-west-1` (Irlanda). Questo dato identifica la regione del progetto/database, ma non prova da solo la localizzazione di backup, Auth, Storage, supporto, telemetria e log: tali componenti e i relativi sub-responsabili vanno ancora verificati, così come i test di restore |
| Cloudflare Worker | Log, telemetria, esecuzione e sub-responsabili | Verificare piano, DPA, località/region controls, retention log e sub-responsabili effettivi |
| Consegna PDF | Accesso non autorizzato, stampa o consegna alla persona errata, copie non controllate | QR ritirato; PDF approvato dal professionista e consegnato manualmente. Test browser/stampa e procedura dello studio ancora da completare |
| Traduzione/sintesi | Alterazione clinica, omissioni, errori, lingua non compresa | Approvazione professionista presente nel flusso; servono test clinico-linguistici, disclaimer, versioning e audit |
| Calendari | Dati appuntamenti e accesso provider terzi | OAuth e revoca presenti; definire scope minimi, contenuto inviato, retention e accordi provider |
| Log/audit | Ricostruzione accessi senza accumulare contenuti clinici | Audit presente; completare retention, accesso ristretto, integrità, esportazione e monitoraggio |
| Backup/restore | Esposizione o perdita definitiva | Backup cifrati previsti; test di restore, RPO/RTO, segregazione e cancellazione da backup ancora da dimostrare |

## 4. Controlli tecnici obbligatori per i dati sanitari

### Identità e accesso
- MFA obbligatoria per owner/admin e preferibile per tutti gli operatori.
- Ruoli distinti per titolare, amministratore, medico, personale autorizzato e supporto tecnico.
- Accesso ai documenti per necessità e per paziente/pratica; niente accesso globale al tenant per impostazione predefinita.
- Sessioni revocabili, scadenze, protezione da furto cookie, reautenticazione per esportazione e condivisione.
- Accesso di assistenza eccezionale con approvazione, scadenza e audit.

### Dati e crittografia
- HTTPS/TLS per ogni collegamento.
- Cifratura at-rest documentata per DB, object storage, backup e provider.
- Valutare cifratura applicativa per i documenti clinici con chiavi separate per organizzazione e gestione/rotazione sicura.
- Non mettere dati sanitari in URL, query string, log, analytics, notifiche, nomi file o identificatori visibili.
- Pseudonimizzare gli identificativi verso provider AI quando la funzione lo consente; rimuovere EXIF e metadati non necessari dalle immagini.
- Nessun prompt, documento o risposta clinica nei log di costo o monitoraggio.

### AI e qualità
- Nessuna diagnosi, triage, prescrizione o raccomandazione terapeutica autonoma nel perimetro iniziale.
- Output sempre marcato come bozza/supporto e approvato da un professionista prima della consegna.
- Fonti, limiti, versione del modello, versione prompt e data devono essere tracciabili senza conservare contenuti superflui.
- Test con dati sintetici per errori, omissioni, bias, prompt injection, allucinazioni e traduzioni critiche.
- Il professionista deve poter correggere, rifiutare e rigenerare il risultato; l'AI non deve decidere la cura.

### PDF e consegna al paziente
- Il QR è ritirato e non fa parte dell'MVP: non creare token, link paziente o resolver QR.
- Generare la copia soltanto da una versione immutabile revisionata e approvata dal professionista.
- Verificare che il documento originale sia clean, che il professionista abbia accesso allo studio/reparto e che ogni export sia registrato in audit.
- Usare la stampa browser senza risorse esterne; testare lingue, caratteri, RTL, intestazioni, paginazione e metadati su desktop e mobile.
- La consegna è manuale secondo una procedura approvata dallo studio; non abilitare invio automatico email/WhatsApp.
- Informativa, base giuridica e autorizzazione alla consegna sono concetti distinti. Il PDF non sostituisce nessuno di essi.
- Predisporre alternativa accessibile e canale assistito per pazienti senza strumenti digitali o con disabilità.

### Incidenti e conservazione
- Il responsabile avvisa il titolare senza ingiustificato ritardo; il titolare valuta notifica al Garante entro 72 ore se dovuta e comunicazione agli interessati in caso di rischio elevato.
- Registro incidenti e playbook con reperibilità, escalation, contenimento, conservazione prove, ripristino e comunicazioni.
- Retention distinta per documenti clinici, estratti OCR, output AI, versioni PDF, sessioni, audit, log, backup, account e fatture.
- Non applicare una scadenza uniforme ai documenti clinici. Tempi e cancellazione devono essere istruiti dal titolare in base a obblighi sanitari e professionali.
- Testare cancellazione completa da DB, storage, copie, cache, provider, log e backup secondo i tempi contrattuali e tecnici.

## 5. Stato delle protezioni già presenti nel repository

Le seguenti implementazioni sono state individuate nel codice/documentazione del progetto, ma devono comunque essere verificate in test e nell'ambiente effettivo:
- sessioni attive e revoca;
- ruoli e membership per organizzazione;
- Row Level Security e privilegi separati;
- storage privato, quarantena e scansione malware;
- QR ritirato; API legacy chiuse e resolver privilegiato rimosso;
- approvazione umana della versione del messaggio e lingua scelta dal professionista;
- informativa del titolare configurata per organizzazione e verifica versione;
- audit di creazione, claim e lettura;
- pulizia automatica di record effimeri OAuth;
- gateway AI server-side, limiti e budget AI;
- test automatici e migrazioni SQL.

Queste protezioni non equivalgono a una verifica indipendente, a una DPIA o alla conformità legale del trattamento. Il PDF resta soggetto a test end-to-end, approvazione del titolare e procedura di consegna dello studio. L'AI non deve ricevere documenti sanitari reali finché il perimetro contrattuale/tecnico di tutti i sub-responsabili non è verificato e approvato.

## 6. Gate di rilascio — nessuna deroga

| Gate | Condizione per chiuderlo | Responsabile approvazione |
|---|---|---|
| G1 — Ruoli e basi giuridiche | Mappa finalità, art. 6/9, titolari/responsabili e istruzioni per ogni cliente | Titolare + legale privacy |
| G2 — DPIA | Screening e DPIA completa se richiesta/indicata dal rischio; rischio residuo valutato | Titolare + DPO/consulente |
| G3 — Contratti | DPA art. 28, sub-responsabili, trasferimenti, retention e audit | Titolare + legale |
| G4 — Provider AI | DPA Mistral, opt-out training, ZDR approvato, scope endpoint e località documentati | Sanità360 + titolare |
| G5 — Cloud | Regione DB/Auth/Storage/backup, Cloudflare logs, sub-responsabili e trasferimenti documentati | Sanità360 + fornitore |
| G6 — Sicurezza | Test indipendenti, pentest, accesso cross-tenant, MFA, cifratura, backup e restore | Security reviewer |
| G7 — PDF e consegna | Test browser/stampa, accesso, audit, procedura manuale, informativa e retention approvati | Titolare + professionista + DPO/consulente |
| G8 — Uso AI sanitario | Intended purpose, MDR/AI Act classification, test qualità, supervisione umana e formazione | Legale regolatorio + professionista sanitario |
| G9 — Operatività | Incident response, reperibilità, SLA, retention, cancellazione e supporto interessati | Sanità360 + titolare |
| G10 — PA/ASL | Verifica perimetro, qualificazione cloud ACN applicabile, procurement, interoperabilità, audit e continuità | Ente + consulenti |

## 7. Informazioni aziendali e decisioni che non possono essere inventate

Per completare documenti contrattuali e informative servono dati reali del soggetto che venderà Sanità360: ragione sociale, forma giuridica, sede, P.IVA, contatto privacy, eventuale DPO, contatto per richieste interessati, sub-responsabili effettivi, tempi approvati e descrizione esatta dei servizi. Questi elementi non vanno inventati nel repository.

Il titolare cliente deve inoltre approvare finalità, basi giuridiche, persone autorizzate, informative, retention e uso dei canali paziente. Il fornitore non può sostituirsi al medico o alla struttura nel decidere tali aspetti.

## 8. Fonti ufficiali da tenere sotto monitoraggio

- GDPR (UE) 2016/679: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- Codice Privacy D.lgs. 196/2003: https://www.normattiva.it/
- Garante — Provvedimento n. 55/2019: https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/9091942
- Garante — DPIA: https://www.garanteprivacy.it/web/guest/valutazione-d-impatto-della-protezione-dei-dati-dpia-
- Garante — data breach: https://www.garanteprivacy.it/data-breach
- Garante — Decalogo AI servizi sanitari: https://www.garanteprivacy.it/
- Garante — referti medici e AI, 30 luglio 2025: https://www.garanteprivacy.it/home/docweb/-/docweb-display/docweb/10154670
- AI Act (UE) 2024/1689: https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- Legge italiana 132/2025: https://www.normattiva.it/eli/id/2025/09/25/25G00143
- MDR (UE) 2017/745: https://eur-lex.europa.eu/eli/reg/2017/745/oj
- MDCG 2019-11 rev.1, giugno 2025: https://health.ec.europa.eu/latest-updates/update-mdcg-2019-11-rev1-qualification-and-classification-software-regulation-eu-2017745-and-2025-06-17_en
- NIS2, D.lgs. 138/2024: https://www.normattiva.it/eli/stato/DECRETO_LEGISLATIVO/2024/09/04/138/ORIGINAL
- Ministero della Salute — Autorità di settore NIS: https://www.salute.gov.it/new/it/ministero/autorita-nis/
- EHDS (UE) 2025/327: https://eur-lex.europa.eu/eli/reg/2025/327/oj

**Nota di aggiornamento:** le norme e i provvedimenti devono essere ricontrollati alla data di ogni rilascio, incluse modifiche, atti delegati, linee guida, provvedimenti del Garante e condizioni dei fornitori.

## 9. Documenti di lavoro collegati

- `docs/compliance/HEALTHCARE-DPIA-WORKING-DRAFT.md`: bozza DPIA sanitaria con flussi, rischi, misure e gate di approvazione; da completare e approvare dal titolare/DPO.
- `docs/compliance/ARTICLE-28-DPA-IMPLEMENTATION-CHECKLIST.md`: checklist per l'accordo ex art. 28 e allegato sub-responsabili; non è un contratto firmabile.
- `docs/compliance/GO-LIVE-EVIDENCE-REGISTER.md`: evidenze correnti del PDF manuale e ritiro QR; il vecchio documento QR è storico e non descrive un flusso attivo.
- `docs/compliance/INCIDENT-RESPONSE-AND-RETENTION.md`: gestione incidenti, retention e continuità; i campi organizzativi e RPO/RTO sono ancora da completare e testare.

## 10. Repository validation record

- Il flusso QR è ritirato; gli endpoint legacy rispondono 410/404 e il resolver privilegiato è stato rimosso. I controlli automatici verificano che il QR non venga riattivato.
- Automated validation for the latest code changes must complete successfully before considering this implementation verified; a green documentation commit alone is not evidence of code correctness.
## 10. Fascicolo contrattuale e informativo — 18 dicembre 2026

Sono disponibili modelli di lavoro separati per informativa privacy del gestore, DPA esteso ex art. 28 con allegati, condizioni B2B, informativa pazienti da personalizzare per il titolare, politica AI/trasparenza, retention e audit cookie/SDK. L'indice e la sequenza di chiusura sono in `LEGAL-PACKAGE-INDEX.md`.

Nessuno di questi modelli deve essere pubblicato o firmato senza completare identità del gestore, contatti, destinatari e fornitori reali, istruzioni del titolare, basi giuridiche, retention, prezzi/SLA e revisione legale. Il registro fornitori e trasferimenti resta il riferimento per l'approvazione dei sub-responsabili.

## 11. Aggiornamento fonti italiane ed europee consultate — 18 dicembre 2026

### Legge italiana 23 settembre 2025, n. 132

Il testo vigente consultato conferma:
- **Art. 13 — professioni intellettuali:** l'AI è utilizzata per attività strumentali e di supporto, con prevalenza del lavoro intellettuale del professionista; il destinatario della prestazione deve ricevere informazioni chiare, semplici ed esaustive sui sistemi AI utilizzati.
- **Art. 14 — pubblica amministrazione:** l'uso AI deve essere conoscibile e tracciabile, strumentale e di supporto all'attività provvedimentale; l'autonomia e la responsabilità decisionale restano alla persona. Sono previste misure tecniche, organizzative e formative.

La legge va letta insieme all'AI Act e al GDPR. Il testo Normattiva consultato risulta vigente al 17 dicembre 2026. Fonti: [Normattiva, art. 13](https://www.normattiva.it/atto/caricaDettaglioAtto?atto.articolo.numero=13&atto.articolo.sottoArticolo=1&atto.codiceRedazionale=25G00143&atto.dataPubblicazioneGazzetta=2025-09-25); [art. 14](https://www.normattiva.it/atto/caricaDettaglioAtto?atto.articolo.numero=14&atto.articolo.sottoArticolo=1&atto.codiceRedazionale=25G00143&atto.dataPubblicazioneGazzetta=2025-09-25).

### EHDS — date applicative

Il Regolamento (UE) 2025/327 si applica dal **26 marzo 2027**, ma molte disposizioni sono scaglionate: categorie prioritarie e sistemi EHR dal 2029 e ulteriori categorie dal 2031; alcune disposizioni di governance e uso secondario hanno date specifiche fino al 2035. La valutazione va fatta per funzione e categoria di dato, non assumendo che ogni SaaS sia automaticamente un sistema EHR. Fonte: [EUR-Lex, art. 105](https://eur-lex.europa.eu/eli/reg/2025/327/oj/eng).

### Cloud per la PA

Per offrire un servizio SaaS alla PA, la verifica non si esaurisce nella qualificazione del datacenter o del provider infrastrutturale. Occorre verificare la scheda del **servizio cloud esatto** nel catalogo ACN, il livello, la catena sottostante, gli SLI e la validità della qualificazione per la durata del contratto. Non dichiarare Sanità360 qualificato ACN finché la sua offerta SaaS e la catena cloud non sono state verificate nel catalogo e secondo il regolamento vigente. Fonti: [Cloud Italia — qualificazione](https://cloud.italia.it/qualificazione-servizi-cloud/); [catalogo servizi cloud](https://cloud.italia.it/catalogo-servizi-cloud/).

### Cookie e tracciamento

Le Linee guida del Garante del 10 giugno 2021 si applicano anche a strumenti di tracciamento diversi dai cookie, incluso fingerprinting. Gli strumenti non tecnici richiedono consenso preventivo quando previsto; il rifiuto deve essere effettivo e non devono partire prima del consenso. L'audit tecnico di Sanità360 non è ancora stato eseguito: non pubblicare una dichiarazione sui soli cookie tecnici fino a verifica browser. Fonti: [Garante — Linee guida cookie](https://www.garanteprivacy.it/web/guest/home/docweb/-/docweb-display/docweb/9677876); [FAQ cookie](https://www.garanteprivacy.it/faq/Cookie).


## 12. Registro ufficiale di verifica e correzioni

Per la versione aggiornata delle fonti normative, delle date AI Act/EHDS e delle precisazioni su consenso, DPIA, DPO, MDR e clausole negoziali, consultare obbligatoriamente `LEGAL-SOURCE-VERIFICATION-REGISTER.md`. In caso di differenza tra una sintesi storica di questa matrice e il registro fonti, la matrice deve essere aggiornata prima di ogni pubblicazione; non considerare automaticamente superate le sezioni storiche senza revisione legale.


### Errata corrige — precisione DPIA ed EHDS (18 dicembre 2026)

- La DPIA è responsabilità del titolare; il DPO è consultato **se designato**. Il fornitore supporta con informazioni e misure tecniche, ma non approva la DPIA al posto del titolare.
- Il Regolamento EHDS (UE) 2025/327 è entrato in vigore nel marzo 2025; la data generale di applicazione è il 26 marzo 2027, con disposizioni differite e scaglionate. Non confondere entrata in vigore e applicazione.
- Per date e fonti consolidate usare `LEGAL-SOURCE-VERIFICATION-REGISTER.md` come registro di controllo.
