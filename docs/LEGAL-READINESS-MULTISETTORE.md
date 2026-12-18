# Checklist legale e privacy — piattaforma AI multi-settore

> **Aggiornamento 18 dicembre 2026:** per il verticale sanitario fa fede, come matrice di lavoro più dettagliata, `docs/compliance/HEALTHCARE-LEGAL-REQUIREMENTS-MATRIX.md`. Il rilascio QR al paziente è stato bloccato lato server finché non sarà disponibile una verifica indipendente del destinatario e non saranno chiusi i gate privacy/legali. Nessun dato sanitario reale è autorizzato da questa checklist.

Questo documento è una checklist tecnica-organizzativa, non un parere legale e non sostituisce la revisione di un professionista qualificato. Non costituisce dichiarazione di conformità.

## 1. Identità e trasparenza del servizio

Prima del lancio commerciale completare e verificare:
- denominazione legale, forma giuridica, sede, partita IVA/codice fiscale e contatti del gestore;
- contatto privacy e DPO, se nominato;
- informativa privacy completa ex artt. 13-14 GDPR, con finalità, basi giuridiche, categorie di dati, destinatari, retention, diritti e trasferimenti;
- condizioni generali B2B, descrizione dei servizi, limiti, assistenza, disponibilità, prezzi, rinnovi, recesso/risoluzione e gestione reclami;
- informativa cookie e consenso, solo per strumenti non tecnici che lo richiedono;
- accordo sul trattamento dati ex art. 28 GDPR quando la piattaforma opera come responsabile;
- elenco aggiornato dei sub-responsabili e procedura per le modifiche.

I campi identificativi non devono essere inventati o lasciati impliciti: vanno forniti dal soggetto che commercializza il servizio.

## 2. Ruoli GDPR e flussi

Mappare separatamente ogni finalità e settore. Stabilire chi è titolare, responsabile o eventuale titolare autonomo; definire istruzioni documentate, minimizzazione, accessi, retention, cancellazione/restituzione, audit, assistenza agli interessati e gestione delle violazioni.

Per ogni fornitore AI, cloud, OCR, email, calendario e storage verificare DPA, sub-responsabili, localizzazione, trasferimenti internazionali, misure supplementari e retention effettiva. La regione di inferenza non dimostra da sola la conformità dell'intero trattamento.

## 3. Dati particolari e settori regolamentati

### Sanitario
- Valutare base giuridica ex art. 6 e condizione applicabile ex art. 9 GDPR per ogni trattamento.
- Definire ruoli tra studio/struttura e fornitore, istruzioni, accessi per ruolo, audit, segregazione tenant e retention.
- Valutare DPIA prima di trattamenti che possono presentare rischio elevato; verificare obblighi del settore sanitario, segreto professionale, conservazione documentale, FSE e requisiti specifici della struttura.
- Non usare QR o link che espongano nomi, codici fiscali, diagnosi o altri dati personali; usare token casuali, scadenza/revoca e consenso/informativa coerenti con il flusso.
- Valutare separatamente se una funzione ricade nella disciplina dei dispositivi medici (MDR), in base alla finalità dichiarata e all'uso previsto.

### Legale
- Definire limiti del supporto AI: analisi e bozze, non sostituzione del professionista né consulenza autonoma.
- Non dichiarare aggiornamento normativo o giurisprudenziale senza una fonte verificata, data, giurisdizione e stato della norma.
- Gestire riservatezza, segreto professionale, conflitti, minimizzazione e autorizzazioni al caricamento di fascicoli.
- Richiedere revisione dell'avvocato prima di usare o inviare qualsiasi bozza.

### Finanziario, fiscale e contabile
- Distinguere supporto amministrativo da consulenza finanziaria, fiscale o attività riservate.
- Non generare raccomandazioni d'investimento, pareri fiscali definitivi o attestazioni senza adeguata base e supervisione.
- Verificare normativa, licenze e obblighi applicabili alle specifiche funzioni offerte.

### Edilizia, impianti e automotive
- Non certificare sicurezza, conformità, agibilità, collaudi o idoneità sulla base di foto o descrizioni.
- Richiedere misurazioni, sopralluoghi, documentazione tecnica e firma del professionista abilitato ove necessaria.
- Non inventare prezziari, quantità, norme tecniche o dichiarazioni di conformità.

## 4. AI Act e governance del modello

- Definire e documentare il ruolo del gestore come provider e/o deployer per ogni funzione e distribuzione.
- Classificare i casi d'uso secondo il Regolamento (UE) 2024/1689; non presumere che tutte le funzioni abbiano lo stesso livello di rischio.
- Fornire trasparenza sull'interazione con AI e sulle bozze generate.
- Predisporre alfabetizzazione AI per il personale interessato, supervisione umana, registri e istruzioni d'uso.
- Verificare obblighi specifici per eventuali sistemi ad alto rischio, inclusi quelli che potrebbero ricadere in ambito sanitario o di sicurezza.
- Valutare separatamente trasparenza e marcatura dei contenuti sintetici quando applicabili.

## 5. Sicurezza e operatività

- MFA dove opportuno, ruoli e minimo privilegio, revoca sessioni, segregazione per organizzazione e settore.
- Cifratura in transito e a riposo, gestione segreti, backup e test di ripristino.
- Scansione malware e OCR in ambiente isolato, limiti file, protezione da prompt injection e validazione degli output.
- Log di audit minimizzati, senza prompt, documenti o risposte sensibili.
- Retention configurata e verificata per database, storage, backup, provider AI e log.
- Piano incidenti, procedura data breach, test di sicurezza e vulnerability management.
- Test di accesso incrociato tra tenant, ruoli, settori e documenti.

## 6. Pubblica amministrazione e ASL

La disponibilità di un cloud o di un endpoint regionale non rende automaticamente il servizio idoneo per ASL o PA. Verificare classificazione dati/servizi, qualificazione cloud ACN applicabile, requisiti dell'ente, procurement, interoperabilità, logging, continuità operativa, localizzazione e specifiche tecniche richieste.

## 7. Gate prima del go-live

Non attivare dati personali sensibili o clienti reali finché non sono completati:
1. Identità del gestore e documenti contrattuali definitivi.
2. Mappa dei trattamenti, basi giuridiche, ruoli e DPA.
3. DPIA quando necessaria e valutazioni settoriali.
4. Verifica contrattuale e tecnica di ogni sub-responsabile.
5. Configurazione e test AI con segreti server-side, retention e limiti di spesa.
6. Test sicurezza, segregazione tenant, cancellazione, backup e incident response.
7. Revisione legale/privacy dei testi e approvazione delle funzioni effettivamente commercializzate.

Ogni gate deve avere responsabile, evidenza e data di approvazione. Una checklist compilata senza prove non equivale a conformità.
