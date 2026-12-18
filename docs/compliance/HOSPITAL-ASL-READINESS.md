# Sanità360 — percorso di preparazione per ospedali, cliniche e ASL

**Data di riesame normativo: 16 dicembre 2026. Stato: piano di adeguamento, non attestazione di idoneità o approvazione.**

## 1. Obiettivo e limite

Questo documento definisce il percorso per sottoporre Sanità360 a valutazione da parte di strutture sanitarie pubbliche e private. Non esiste un'approvazione unica e automatica valida per tutte le ASL o tutti gli ospedali: ciascun ente può avere classificazione dei dati, policy, capitolati, requisiti tecnici, procedure di acquisto e verifiche proprie.

Sanità360 non può essere dichiarato pronto per un ospedale sulla sola base del GDPR o della collocazione dei server nel SEE. Occorrono evidenze tecniche, contrattuali, organizzative e regolatorie relative alla versione e al servizio effettivamente offerti.

## 2. Regole di progettazione per uso sanitario

1. **Nessun dato reale nella demo.** Bloccare tecnicamente ogni percorso di produzione che non abbia superato i gate del documento GO-LIVE.
2. **Minimizzazione.** Raccogliere solo dati necessari alla funzione; non usare cartelle cliniche complete quando basta un documento specifico.
3. **Separazione.** Sanità360 Studio e Sanità360 Public devono essere ambienti distinti, non semplici etichette o tenant dello stesso database.
4. **Identità forte.** OIDC/SSO, MFA, ciclo di vita utenti, provisioning/deprovisioning, ruoli e revoca immediata; valutare federazione con identity provider dell'ente.
5. **Autorizzazione server-side.** Ogni API verifica identità, organizzazione, ruolo, risorsa e azione; test automatici cross-tenant e cross-ruolo.
6. **Tracciabilità.** Audit di accessi, consultazioni, modifiche, esportazioni, condivisioni QR e operazioni amministrative; niente contenuto clinico nei log.
7. **Resilienza.** Backup cifrati, copie separate, restore testato, piani di continuità, RPO/RTO contrattuali e monitoraggio.
8. **Sicurezza supply chain.** Inventario componenti/SBOM, scansione dipendenze, patching, gestione vulnerabilità, secure SDLC e processo disclosure.
9. **Portabilità e uscita.** Export in formati documentati, restituzione dati, cancellazione verificabile e assistenza alla migrazione alla cessazione.
10. **Supervisione professionale.** Output AI come bozze; nessuna decisione clinica automatica o invio autonomo a pazienti.

## 3. Percorso specifico per la PA/ASL

### 3.1 Classificazione del servizio e del cloud

La PA cliente deve classificare dati e servizi secondo il modello e le regole ACN applicabili. Sanità360 deve fornire le informazioni tecniche necessarie: tipologie di dati, impatti su riservatezza/integrità/disponibilità, dipendenze, localizzazione, subfornitori, continuità, accessi amministrativi e modalità di trattamento.

Prima di proporre il servizio:
- identificare il servizio IaaS/PaaS sottostante e verificare la sua scheda esatta nel catalogo ACN;
- verificare livello e perimetro di qualificazione, regioni, servizi inclusi, subfornitori e SLI;
- stabilire se Sanità360, offerto come SaaS alla PA, deve ottenere una propria qualificazione ACN e avviare il relativo percorso;
- non confondere la qualifica del data center o dell'IaaS con quella del SaaS Sanità360;
- verificare il regolamento ACN e le determinazioni vigenti alla data della gara/contratto;
- contrattualizzare gli SLI/SLA richiesti e i livelli di servizio del catalogo.

La selezione del provider non può basarsi soltanto sul fatto che dichiari di essere europeo o di avere una certificazione ISO.

### 3.2 Procurement e contratti

Per ogni ente verificare con ufficio acquisti, ICT, DPO e sicurezza:
- procedura di affidamento applicabile e documenti di gara/capitolato;
- qualificazione del servizio cloud richiesta;
- requisiti minimi e migliorativi, SLA, penali e continuità;
- DPA art. 28 GDPR, allegato sicurezza e lista sub-responsabili;
- localizzazione e trasferimenti, accesso del supporto, audit e ispezioni;
- incident notification, cooperazione e prove di esercitazione;
- exit plan, export, cancellazione e restituzione;
- responsabilità, assicurazione, proprietà intellettuale e gestione dei fornitori;
- requisiti specifici della Regione, Azienda sanitaria e infrastruttura informatica.

Non promettere che un contratto standard Sanità360 sostituisca il capitolato dell'ente.

### 3.3 Interoperabilità

Prima di collegare Sanità360 a sistemi ospedalieri o regionali:
- ottenere specifiche e autorizzazioni formali del titolare/ente;
- adottare API documentate, autenticazione forte, autorizzazione, integrità e tracciabilità coerenti con le Linee guida AgID applicabili;
- definire accordi di interoperabilità, responsabilità e modello dati;
- valutare gli standard richiesti dal sistema destinatario (ad esempio HL7 FHIR, profili nazionali/regionali, terminologie e codifiche) solo sulla base delle specifiche ufficiali del progetto;
- non accedere a FSE, anagrafi, CUP, cartelle cliniche o sistemi regionali senza canale, base giuridica, autorizzazione e accreditamento richiesti;
- mantenere un registro delle API, versioni, scopes, certificati, endpoint e test di conformità.

Le quattro integrazioni di agenda già individuate (Google Calendar, Outlook, GipoNext, AlfaDocs) non costituiscono integrazione con i sistemi regionali o ospedalieri.

## 4. Sanità360 Public — architettura minima separata

Sanità360 Public deve avere:
- account e directory identità separati;
- progetto cloud, rete e account di fatturazione dedicati;
- database e storage dedicati;
- chiavi KMS e secrets dedicati;
- log, SIEM, backup e copie di disaster recovery dedicati;
- pipeline CI/CD, artefatti firmati e approvazioni di rilascio separati;
- accesso supporto con approvazione dell'ente, durata limitata e audit;
- configurazioni, retention e localizzazione definite per singolo contratto;
- procedure di incident response coordinate con l'ente;
- possibilità di deployment dedicato quando richiesto dal capitolato.

Non deve esserci replica automatica di dati tra Studio e Public. Un eventuale trasferimento deve essere una funzione esplicita, autorizzata, tracciata e minimizzata.

## 5. Sicurezza e continuità richieste per valutazione ospedaliera

Preparare e testare almeno:
- modello di minaccia e architettura aggiornata;
- SAST, SCA, secret scanning, container/IaC scanning e DAST;
- penetration test indipendente prima del go-live e dopo cambiamenti significativi;
- gestione vulnerabilità con SLA di triage e remediation basati sul rischio;
- MFA, PAM/JIT per amministratori, least privilege e revisione periodica accessi;
- cifratura TLS moderna e cifratura a riposo con chiavi gestite;
- backup immutabili/separati e test restore;
- RTO/RPO concordati, BCP/DR testato;
- monitoraggio disponibilità, performance, capacità e anomalie;
- audit log con retention, integrità, sincronizzazione oraria e accesso ristretto;
- incident response con escalation 24/7 se richiesta dal servizio;
- processo di notifica al cliente che consenta al titolare di rispettare i termini GDPR e gli eventuali obblighi NIS2;
- gestione fornitori, subfornitori e rischio supply-chain;
- inventario asset, SBOM, secure coding e formazione;
- accessibilità e test con utenti reali, compresi professionisti poco esperti di tecnologia.

Le certificazioni ISO/IEC 27001, 27017, 27018, 27701 e 22301 possono essere richieste o costituire evidenza utile secondo perimetro e capitolato; non sono automaticamente obbligatorie per ogni fornitore e non sostituiscono la conformità legale né i test sul servizio specifico. Non dichiararle possedute senza certificato valido e scope corrispondente.

## 6. AI e uso clinico

Per il primo rilascio mantenere l'AI fuori da diagnosi, triage, prognosi, raccomandazioni terapeutiche e priorità cliniche. Documenti AI deve limitarsi a estrazione/riassunto/ricerca documentale con citazioni, astensione e approvazione umana. Traduzioni e semplificazioni di istruzioni sanitarie devono essere controllate da un professionista prima della consegna.

Per ogni funzione conservare:
- intended purpose e utenti previsti;
- modelli/versioni/provider e localizzazione;
- dati inviati e retention;
- valutazioni di accuratezza, bias, robustezza e sicurezza;
- test prompt injection, data leakage e hallucination;
- limiti noti e istruzioni;
- supervisione umana e possibilità di override;
- valutazione AI Act e MDR/IVDR aggiornata.

L'uso in un ospedale non trasforma automaticamente un software in dispositivo medico; tuttavia la destinazione d'uso e le decisioni supportate possono far scattare MDR/IVDR e gli obblighi AI Act pertinenti. La valutazione va firmata da professionisti competenti prima di cambiare funzione o marketing.

## 7. Documentazione di gara e vendor pack

Preparare un pacchetto aggiornato e versionato:
1. scheda prodotto e intended purpose;
2. architettura e diagrammi dei flussi dati;
3. classificazione dati/servizi e informazioni per ACN;
4. DPA e misure tecniche/organizzative;
5. lista sub-responsabili e localizzazioni;
6. DPIA support pack e registro trattamenti;
7. policy sicurezza, access control e gestione privilegi;
8. incident response e business continuity/disaster recovery;
9. report pen test e remediation (condivisione controllata);
10. SBOM e processo vulnerability management;
11. SLA/SLI, disponibilità, RTO/RPO e supporto;
12. exit plan, portabilità, cancellazione e retention;
13. valutazione AI Act e MDR/IVDR;
14. accessibilità, usabilità e formazione;
15. certificazioni/attestazioni effettivamente possedute, con scope e scadenza.

## 8. Gate ospedale/ASL

Non presentare Sanità360 come pronto per uso operativo finché:
- l'ente non ha classificato il caso d'uso e i dati;
- il servizio cloud esatto non è verificato nel percorso ACN applicabile;
- la qualifica SaaS Sanità360, se necessaria, non è ottenuta;
- contratti, DPA, sub-responsabili e DPIA del titolare non sono approvati;
- architettura separata Public non è implementata e testata;
- integrazioni non sono autorizzate e collaudate;
- sicurezza indipendente, restore e incident response non sono verificati;
- valutazione MDR/IVDR e AI Act non è completata;
- l'ente non ha svolto i propri collaudi e autorizzato l'avvio.

## 9. Riferimenti ufficiali iniziali

- GDPR: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- Codice Privacy: https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2003-06-30;196
- AI Act: https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- MDR: https://eur-lex.europa.eu/eli/reg/2017/745/oj
- IVDR: https://eur-lex.europa.eu/eli/reg/2017/746/oj
- EHDS: https://eur-lex.europa.eu/eli/reg/2025/327/oj
- NIS2 Italia, D.lgs. 138/2024: https://www.normattiva.it/eli/stato/DECRETO_LEGISLATIVO/2024/09/04/138/ORIGINAL
- Catalogo cloud qualificati ACN: https://catalogocloud.acn.gov.it/
- Percorso e regolamento cloud PA: https://cloud.italia.it/qualificazione-servizi-cloud/
- Linee guida AgID: https://www.agid.gov.it/it/linee-guida
- Garante Privacy: https://www.garanteprivacy.it/

Questo elenco è un punto di partenza. Prima di ogni procedura di acquisto va controllata la versione vigente delle norme, delle determinazioni ACN e del capitolato specifico dell'ente.

## 8. Aggiornamento sulla qualificazione cloud ACN — 18 dicembre 2026

La qualificazione per la PA riguarda il servizio cloud offerto (IaaS/PaaS/SaaS) e la sua catena sottostante, non il solo nome del fornitore o il luogo del datacenter. Prima di proporre Sanità360 a una ASL o altra PA occorre:
- verificare nel catalogo ACN la scheda del servizio SaaS Sanità360, se già qualificato;
- se non presente, valutare con ACN e consulenti il percorso applicabile al fornitore e al servizio SaaS, inclusi requisiti e catena cloud sottostante;
- verificare livello di qualificazione/adeguamento richiesto in base alla classificazione del dato/servizio effettuata dall'amministrazione;
- inserire nel contratto gli indicatori SLI obbligatori e gli SLA richiesti;
- mantenere la qualificazione valida per tutta la durata del contratto e presidiare rinnovi/monitoraggi.

Non è sufficiente utilizzare Supabase o Cloudflare con regioni europee per poter dichiarare Sanità360 qualificato o idoneo per una PA. Nessuna qualifica ACN di Sanità360 è stata verificata in questa sessione.

Fonti: [Cloud Italia — percorso di qualificazione](https://cloud.italia.it/qualificazione-servizi-cloud/); [catalogo dei servizi qualificati](https://cloud.italia.it/catalogo-servizi-cloud/).
