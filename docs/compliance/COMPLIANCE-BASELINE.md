# Sanità360 — baseline di conformità e blocchi al rilascio

**Stato:** documento di progettazione; NON è una dichiarazione di conformità, una DPIA approvata, una certificazione o un parere legale.  
**Ultimo riesame normativo:** 16 dicembre 2026. Riesaminare prima di ogni rilascio e quando cambiano finalità, funzioni, fornitori o norme.

## 1. Regola di rilascio non negoziabile

Finché non sono completati i gate di questo documento, Sanità360 è esclusivamente una demo con dati sintetici. Non consentire caricamento, invio, memorizzazione o elaborazione di dati personali reali, in particolare dati relativi alla salute. Nessun dato di paziente deve raggiungere Cloudflare, database, log, strumenti di analytics, provider AI, assistenza o ambienti di sviluppo.

La presenza di un banner di avviso non sostituisce un blocco tecnico. Prima di attivare funzioni reali occorre verificare codice, configurazione, rete, storage, log, backup, account e contratti.

## 2. Perimetro del prodotto

Sanità360 è un assistente organizzativo/documentale per studi medici e fisioterapici. Le funzioni previste sono:
- Documenti AI: comprensione, ricerca con citazioni alla fonte, confronto documentale e bozze soggette ad approvazione umana.
- Controllo pratiche: checklist configurabili, rilevazione di omissioni documentali e riepiloghi; mai certificazione automatica di completezza clinica o legale.
- Traduttore sanitario e QR Paziente: traduzione/semplificazione da verificare da un professionista; link/QR revocabile e a scadenza, non contenente dati sanitari in chiaro.
- Agenda interna e integrazioni facoltative Google Calendar, Microsoft Outlook, GipoNext e AlfaDocs.
- Area personale, gestione organizzazione, collaboratori, ruoli e impostazioni.

Esclusioni iniziali: diagnosi, triage, prognosi, raccomandazioni terapeutiche, interpretazione autonoma di immagini cliniche, prescrizione, decisioni su pazienti o priorità cliniche. Ogni modifica delle finalità richiede una nuova valutazione MDR/IVDR e AI Act prima dello sviluppo o della commercializzazione.

## 3. Ruoli privacy da verificare contrattualmente

Ipotesi di lavoro, da confermare sui flussi effettivi:
- Lo studio/ente determina finalità e mezzi essenziali del trattamento dei dati dei pazienti ed è titolare.
- Sanità360 opera come responsabile ex art. 28 GDPR per i dati trattati esclusivamente per erogare il servizio allo studio, secondo istruzioni documentate.
- Sanità360 è titolare autonomo per account commerciali, fatturazione, sicurezza del proprio servizio e obblighi legali, limitatamente ai dati necessari e alle finalità effettive.
- Ogni fornitore che tratta dati per conto di Sanità360 deve essere qualificato correttamente come responsabile/sub-responsabile, con accordi, istruzioni, misure, localizzazione, trasferimenti e autorizzazioni verificati.

Non assumere il consenso come base giuridica universale per il trattamento sanitario svolto dallo studio. Per ogni finalità identificare separatamente base ex art. 6 e condizione ex art. 9 GDPR, responsabilità e informativa.

## 4. Registro normativo da applicare

Valutare almeno, nella versione vigente alla data del rilascio:
- Regolamento (UE) 2016/679 (GDPR), in particolare artt. 5, 6, 9, 12–22, 25, 28, 30, 32–36, 44–49 e 82.
- D.lgs. 196/2003 (Codice Privacy), come modificato, incluse disposizioni nazionali su dati sanitari e misure di garanzia.
- Provvedimenti, linee guida e FAQ del Garante Privacy ed EDPB pertinenti ai trattamenti effettivi.
- Regolamento (UE) 2024/1689 (AI Act): classificazione per funzione, obblighi del provider/deployer, trasparenza, alfabetizzazione AI, supervisione umana e requisiti applicabili secondo calendario vigente.
- Regolamento (UE) 2017/745 (MDR), Regolamento (UE) 2017/746 (IVDR) e guidance MDCG aggiornata, inclusa MDCG 2019-11 rev.1 (giugno 2025): valutare la destinazione d'uso dichiarata e reale di ogni modulo software.
- Regolamento (UE) 2025/327 (EHDS): piano di adeguamento per le disposizioni applicabili dal 26 marzo 2027 e successive date differite, se il prodotto rientra nel relativo perimetro.
- D.lgs. 138/2024 (NIS2) e atti attuativi: determinare formalmente se Sanità360 o il soggetto che lo gestisce rientrano nel campo di applicazione; non presumere né esclusione né inclusione.
- Per Sanità360 Public: Codice dell'Amministrazione Digitale, Strategia Cloud Italia, regolamento e determinazioni ACN vigenti, classificazione dei dati/servizi della singola PA e qualifica ACN del servizio cloud esatto. La qualifica del provider infrastrutturale non equivale alla qualifica del SaaS Sanità360.
- Norme su documentazione sanitaria, conservazione, firme, comunicazioni, accessibilità, eIDAS, contratti, consumatori e proprietà intellettuale, nella misura in cui le singole funzioni le attivano.

Questo elenco è un registro iniziale, non esaustivo. Ogni requisito va collegato a una funzione, un responsabile, una prova e una data di riesame.

## 5. Architettura e separazione

### Sanità360 Studio
- Ambiente SaaS per privati con isolamento tenant verificato lato server e database; nessuna autorizzazione basata soltanto su controlli UI.
- Database, object storage privato, backup, log e chiavi gestiti in regioni e servizi verificati contrattualmente.
- Identità con MFA per ruoli privilegiati, sessioni sicure, revoca, RBAC/least privilege e ciclo di vita collaboratori.
- Cifratura in transito e a riposo, gestione chiavi/KMS, URL file temporanei, antivirus/sandbox per upload, limiti dimensione/tipo, protezione da malware e parser sicuri.
- Nessun dato sanitario in URL, analytics, log applicativi, crash report, email, notifiche push o calendari esterni.
- AI dietro gateway indipendente: provider, regione effettiva, DPA, sub-responsabili, retention, training, logging, supporto e trasferimenti approvati prima dell'uso.
- Google/Outlook/GipoNext/AlfaDocs solo con OAuth/API ufficiali, scopes minimi, segreti in vault, revoca e mappatura dei dati; mai raccogliere password di terzi.

### Sanità360 Public
Ambiente separato da Studio: account, rete, database, storage, backup, chiavi, log, pipeline, configurazioni e contratti separati. Prima di ogni progetto PA la singola amministrazione deve classificare dati e servizio; verificare il livello e la scheda ACN del servizio specifico e la qualificazione eventualmente necessaria per Sanità360 come SaaS. Non riutilizzare automaticamente il perimetro Studio.

### Hosting corrente
Il repository attuale usa Next.js/OpenNext su Cloudflare Worker `fudget` con binding AI remoto. Questa configurazione non è approvata per dati sanitari. Il binding presente non dimostra che AI sia integrata o che il trattamento sia sicuro. Non collegare storage o provider AI reali finché non sono completate due diligence, contratti, test e decisione architetturale.

## 6. Gate tecnici obbligatori prima dei dati reali

- [ ] Inventario completo dei dati, flussi, finalità, basi giuridiche, destinatari, retention e trasferimenti.
- [ ] Mappa dei flussi dati e threat model, inclusi browser, API, log, backup, supporto e AI.
- [ ] DPIA svolta dal titolare quando richiesta; per il servizio predisporre una valutazione tecnica di supporto e riesame. Consultazione preventiva ex art. 36 se permane rischio elevato.
- [ ] Informative distinte e trasparenti; accordo art. 28 con ogni cliente; registro trattamenti; elenco sub-responsabili e procedura di notifica/modifica.
- [ ] DPA e due diligence di ciascun provider; localizzazione effettiva di contenuti, metadati, log, supporto e backup; trasferimenti extra-SEE valutati e documentati.
- [ ] Autenticazione, MFA, RBAC, isolamento tenant, autorizzazioni server-side, protezione CSRF/XSS/SSRF/SQLi, rate limiting, gestione segreti e hardening.
- [ ] Cifratura, backup cifrati, restore testato, RPO/RTO, continuità operativa, cancellazione verificabile e retention per categoria.
- [ ] Audit log resistente a manomissioni e privo di contenuti clinici non necessari; accessi amministrativi tracciati.
- [ ] Upload sicuro: allowlist reale, MIME/magic bytes, antivirus, parser isolati, limiti, protezione zip bomb e cancellazione.
- [ ] AI: minimizzazione/redazione, niente training del provider sui dati, retention configurata, fonti/pagine per ogni estrazione, gestione incertezza, blocco delle invenzioni, approvazione umana, test di prompt injection e leakage.
- [ ] QR Paziente: token casuali non enumerabili, scadenza, revoca, eventuale PIN, minimizzazione, access log, no indicizzazione e no dati sanitari nel QR/URL.
- [ ] Incident response, registro incidenti, procedura per supportare il titolare nelle notifiche GDPR entro i termini applicabili, test periodici.
- [ ] Test automatici di sicurezza, dependency scanning, SAST/DAST, penetration test indipendente, gestione vulnerabilità e remediation.
- [ ] Test di accessibilità, usabilità, esportazione, rettifica/cancellazione e portabilità.
- [ ] Valutazione MDR/IVDR e AI Act documentata per ogni funzione e per i claim commerciali.
- [ ] Verifica professionale indipendente privacy/legale, sicurezza e, se necessario, regolatoria prima del go-live.

## 7. Regole di prodotto e UX

- Ogni output AI è una bozza/supporto, mai una decisione clinica o certificazione legale.
- Le informazioni estratte devono riportare documento e pagina/posizione; se non trovate, dichiarare "non trovato".
- Non inventare dati, firme, appuntamenti, traduzioni o risultati.
- Conferma umana obbligatoria prima di esportare/condividere comunicazioni sanitarie.
- Minimizzare dati nei calendari e nelle notifiche; nessuna diagnosi o dettaglio clinico nei titoli degli eventi.
- Permessi per organizzazione, professionista, collaboratore e paziente; accesso limitato al necessario.
- Accesso paziente via QR solo a contenuto approvato, limitato e revocabile.
- Nessun claim "GDPR compliant", "certificato", "a norma ASL" o "dispositivo medico" senza evidenza e approvazione.

## 8. Documenti e prove da produrre

1. Registro trattamenti Sanità360 (ruoli propri) e modello di registro per il cliente.
2. Data-flow map, inventario asset e data classification.
3. DPIA di supporto e modello DPIA per il titolare cliente; la DPIA finale resta responsabilità del titolare.
4. DPA art. 28, allegato misure, elenco sub-responsabili, procedura di opposizione/modifica.
5. Informativa privacy Sanità360, informativa cliente per pazienti da adattare, cookie policy e registro consensi ove pertinente.
6. Retention/deletion schedule, data export, gestione richieste interessati e cancellazione account.
7. Piano incident response, business continuity, disaster recovery e registro incidenti.
8. Security architecture, threat model, vulnerability management e report di test.
9. AI system cards, intended purpose, valutazione AI Act, istruzioni d'uso e human oversight.
10. Valutazione MDR/IVDR e dossier tecnico se una funzione ricade nel perimetro.
11. Per Public: classificazione PA, schede ACN, contratti e documentazione di qualificazione applicabile.
12. Evidenze di formazione, procedure operative, audit e riesami periodici.

## 9. Criterio di apertura al pubblico

Il go-live con dati reali è bloccato finché tutti i gate pertinenti non sono chiusi con evidenza verificabile, i contratti non sono sottoscritti, il provider non è approvato, i test indipendenti non sono superati e il titolare cliente non ha completato le proprie valutazioni e istruzioni. La demo può essere mostrata soltanto con dati sintetici e con le limitazioni dichiarate.
