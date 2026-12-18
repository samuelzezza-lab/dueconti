# Idoneità clienti e percorso di commercializzazione

Stato: valutazione preliminare tecnica e contrattuale, non certificazione e non parere legale. Nessuna categoria cliente è autorizzata automaticamente dall'uso di un modello AI europeo.

## 1. Decisione commerciale

L'architettura attuale va considerata una piattaforma SaaS multi-settore in fase di preparazione, non un prodotto già qualificato per sanità pubblica o PA.

Percorso consigliato:
1. Pilota chiuso con professionisti privati e dati sintetici o non riservati.
2. Avvio commerciale limitato a funzioni amministrative a basso rischio, dopo contratti e sicurezza.
3. Attivazione progressiva dei documenti riservati solo dopo verifica documentata di tutti i responsabili/sub-responsabili e dei flussi.
4. Percorso separato per ospedali, ASL e PA, con architettura, qualificazione, procurement e SLA verificati.

Non commercializzare né dichiarare oggi "pronto per ASL", "certificato GDPR", "conforme per dati sanitari" o "conforme per studi legali".

## 2. Matrice per segmento

| Segmento | Valutazione iniziale | Gate specifici |
|---|---|---|
| Piccole imprese e professionisti non regolamentati | Primo segmento pilota consigliato, con dati minimizzati | GDPR, DPA ove applicabile, sicurezza, separazione tenant, contratti |
| Studi medici e fisioterapia privati | Solo dopo gate sanitario | Art. 9 GDPR e condizione applicabile, DPIA se necessaria, segreto professionale, DPA, retention, accessi e approvazione umana |
| Studi legali | Solo dopo gate di riservatezza | Segreto professionale, istruzioni del cliente, autorizzazione al caricamento fascicoli, segregazione per cliente, trasferimenti e fonti legali verificabili |
| Commercialisti e consulenti fiscali | Solo dopo gate professionale | Dati fiscali/finanziari, riservatezza, ruoli e autorizzazioni, limiti su pareri e dichiarazioni |
| Edilizia, impianti e automotive | Possibile per supporto documentale, non certificativo | Non certificare sicurezza o conformità da foto; verifiche, misurazioni e firma del professionista abilitato |
| Ospedali, ASL e PA | Non includere nel primo lancio | Verifica classificazione dati/servizi, catalogo ACN e qualificazione applicabile del servizio cloud, SLA, procurement, audit, continuità operativa, interoperabilità e requisiti dell'ente |

## 3. Mistral: controlli prima dei dati riservati

Il provider Mistral EU può essere valutato per l'inferenza, ma:
- verificare il DPA vigente e i sub-responsabili;
- documentare l'opt-out dall'uso dei dati per training;
- richiedere e ottenere approvazione ZDR per l'organizzazione;
- verificare che ZDR sia effettivamente attivo nel pannello;
- verificare l'endpoint EU e il modello disponibile nell'area prima del primo test di produzione;
- non usare API stateful o Files API se si intende fare affidamento sulla copertura ZDR delle Chat Completions;
- verificare i metadati operativi e gli eventuali trasferimenti internazionali.

L'endpoint regionale non localizza automaticamente account, chiavi, fatturazione, access management e analytics.

## 4. Supabase: regione e trasferimenti

Il progetto usa Supabase per autenticazione, database e storage. Prima di trattare dati reali:
- identificare la regione effettiva del progetto dal pannello Supabase;
- scegliere una regione AWS UE specifica, non una generica area "Europe" se serve dimostrare la permanenza nell'UE;
- verificare che database primario, Auth, Storage e backup siano nella regione selezionata;
- valutare separatamente metadata, telemetry, log, supporto, sub-responsabili e CDN;
- verificare DPA e istruzioni di trattamento.

La regione del database non rende da sola conforme l'applicazione e non dimostra che ogni categoria di dato resti nella stessa regione.

## 5. Cloudflare e componenti runtime

Per Cloudflare Workers e ogni componente Cloudflare occorre raccogliere evidenze specifiche:
- contratto e DPA applicabili al piano effettivo;
- region/locality controls disponibili e attivati;
- localizzazione di log, analytics, backup e telemetria;
- sub-responsabili e trasferimenti;
- controlli di accesso e gestione segreti;
- eventuali limiti di servizio e SLA.

Non assumere che il codice eseguito su Worker, il database Supabase e il provider AI condividano la stessa regione o le stesse garanzie.

## 6. Requisiti PA e ASL

Le PA devono verificare che il servizio cloud acquistato sia qualificato/adeguato e presente nel catalogo ACN per la classe di dati e servizi applicabile. La qualificazione si riferisce allo specifico servizio cloud e al relativo perimetro, non a una generica dichiarazione del fornitore o alla sola presenza di componenti europei.

Per un'offerta SaaS a PA/ASL:
- verificare la classificazione dei dati e del servizio con l'ente;
- verificare la qualificazione ACN del servizio SaaS e dei servizi/infrastrutture sottostanti secondo il quadro applicabile;
- documentare SLA, continuità, disaster recovery, portabilità, audit e incident response;
- completare procurement e valutazioni di sicurezza dell'ente;
- non trattare dati critici o strategici finché i requisiti non sono dimostrati.

Fonti istituzionali di riferimento:
- https://cloud.italia.it/qualificazione-servizi-cloud/
- https://cloud.italia.it/qualificazione-servizi-cloud/catalogo-servizi-cloud/
- https://cloud.italia.it/catalogo-servizi-cloud/

## 7. Gate di go-live per ogni segmento

Ogni segmento deve avere una scheda approvata con:
1. funzioni abilitate e finalità dichiarate;
2. dati ammessi e vietati;
3. titolare, responsabile e sub-responsabili;
4. base giuridica e condizioni speciali applicabili;
5. DPA, trasferimenti e retention;
6. tenant isolation e test autorizzativi;
7. cifratura, log minimizzati, backup e cancellazione;
8. supervisione umana e responsabilità professionali;
9. test di sicurezza e ripristino;
10. approvazione legale/privacy e responsabile che la firma.

Se manca un'evidenza, il gate resta aperto. Non usare dati reali del cliente per colmare una verifica non completata.
