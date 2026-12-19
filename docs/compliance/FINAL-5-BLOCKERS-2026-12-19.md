# Sanità360 — registro aggiornato dei gate di rilascio

**Aggiornato:** 19 dicembre 2026  
**Repository:** `samuelzezza-lab/dueconti`  
**Ultimo commit verificato in precedenza con CI, PostgreSQL e CodeQL verdi:** `0def72df47e33ae82f35b00cafcbc2558d17e6a2`  
**Decisione:** NO-GO per dati sanitari reali e rilascio pubblico.

Questo documento sostituisce le precedenti checklist cumulative. Le note storiche su progetti Supabase legacy, pg_net e QR non sono istruzioni operative per il progetto Sanità360 dedicato.

## Stato sintetico

| Area | Stato attuale | Condizione per chiudere |
|---|---|---|
| Supabase dedicato | Progetto Sanità360 dedicato attivo in regione UE; 20 tabelle applicative con RLS e FORCE RLS; bucket privati; nessun dato paziente/oggetto verificato. pg_net non installato nel progetto dedicato. | Verificare i binding runtime, applicare migrazioni controllate, smoke test end-to-end multi-tenant e confermare backup/retention. |
| Storage documenti | Quarantena e bucket privato configurati; accesso client diretto non aperto. Route fail-closed con gate separato. | Distribuire scanner/OCR privati, testare pipeline completa, cancellazione e audit; solo dopo approvazione privacy/contrattuale abilitare i gate. |
| AI | Gateway e policy server-side predisposti; nessun provider/runtime privato approvato o collegato per dati sanitari. | Selezionare provider/modello, verificare licenza, DPA, sub-responsabili, regione, retention/ZDR, distribuire endpoint privato e validare ogni task. |
| Agenda | Codice Google/Microsoft OAuth e cifratura token presenti; nessuna connessione live dimostrata. | Credenziali OAuth, redirect HTTPS definitivi, chiave cifratura, scope minimi e test completi su account di prova. |
| PDF paziente | API di approvazione/esportazione e renderer stampa browser presenti nel codice; QR ritirato. | Test browser/stampa desktop e mobile, verifica accessi e isolamento, approvazione del modello e procedura manuale dello studio. Nessun invio automatico. |
| Backup/DR | Script cifratura, checksum, export e restore isolato presenti. | Eseguire backup/restore su progetto isolato sintetico con host temporaneo cifrato, chiavi separate e misurare RPO/RTO. |
| Compliance | Bozze, matrici e registri predisposti. | Il titolare/cliente e professionisti competenti devono determinare ruoli, basi giuridiche, DPA, DPIA, retention, MDR/AI Act e approvare i documenti. |
| Sicurezza indipendente | CI, test DB e CodeQL superati su commit verificati precedenti. | Penetration test indipendente, gestione rilievi e test end-to-end in ambiente isolato. |
| Cloudflare | Deploy intenzionalmente skipped; nessuna pubblicazione del commit corrente verificata. | Configurare secret nel pannello, verificare runtime e URL HTTPS, poi deploy controllato sullo SHA verde e smoke test/rollback. |

## Evidenze tecniche verificate

- Sul commit `89397afe8d72f80cd43adaffeae09f9493d854b2`: Sanità360 CI **success**, PostgreSQL Migration Tests **success**, CodeQL **success**; Cloudflare Deploy **skipped**.
- Sul commit `0def72df47e33ae82f35b00cafcbc2558d17e6a2`: Sanità360 CI **success**, PostgreSQL Migration Tests **success**, CodeQL **success**; Cloudflare Deploy **skipped**.
- I controlli CI hanno incluso typecheck, suite test, build Next.js/OpenNext, smoke test applicativi/API protette e build dei container scanner e voce.
- Il progetto Supabase Sanità360 dedicato ha 20 tabelle applicative con RLS e FORCE RLS. I bucket `sanita360-document-quarantine` e `sanita360-private-documents` sono privati e senza oggetti al controllo. Nessun dato paziente è stato inserito.
- Nel progetto dedicato pg_net non è installato e lo schema `net` è assente. Le note storiche relative a pg_net in progetti legacy non devono essere applicate a questo progetto.
- Il resolver privilegiato QR è stato rimosso; la funzione QR è ritirata. I vecchi endpoint API restituiscono 410 e la pagina QR non è un flusso attivo.
- I documenti `infra/medora/INTEGRATION-READINESS.md` e `docs/compliance/GO-LIVE-EVIDENCE-REGISTER.md` sono i riferimenti tecnici correnti per lo stato dettagliato.

## Gate che richiedono il titolare o fornitori esterni

### A. Runtime e credenziali
- Configurare Supabase URL e chiavi nel secret manager corretto; service-role esclusivamente server-side.
- Verificare che staging/produzione puntino al progetto dedicato, non ai progetti legacy.
- Configurare Cloudflare API token, account ID, bindings e URL HTTPS definitivo direttamente nei secret/variables.
- Non inviare segreti in chat, issue, email non protette o repository.

### B. Scanner/OCR
- Distribuire servizio ClamAV e OCR su infrastruttura privata con TLS, firewall, allowlist e autenticazione.
- Configurare host e token nel runtime server-side.
- Testare file puliti, infetti, malformati, oversized, timeout, checksum, OCR e pulizia temporanei con documenti sintetici.
- Verificare che solo i documenti scansionati e processati siano marcati clean e leggibili.
- Abilitare upload/document processing soltanto dopo test e approvazioni.

### C. AI privata
- Selezionare provider e modello in base all'uso concreto; non assumere che “endpoint UE”, “private” o “zero retention” siano prove sufficienti.
- Ottenere documentazione contrattuale su DPA, sub-responsabili, localizzazione, accessi, retention, training e ZDR per lo specifico tenant/modello.
- Distribuire gateway privato con TLS, allowlist, autenticazione, rate/budget limit e log minimizzati.
- Verificare separatamente traduzione, riepilogo, controllo pratiche e ogni altro task. La revisione umana non esclude automaticamente MDR.
- Mantenere i flag di approvazione AI chiusi per dati sanitari reali fino al completamento del fascicolo.

### D. Agenda
- Registrare applicazioni OAuth Google e Microsoft.
- Configurare redirect URI HTTPS esatti e scope minimi.
- Generare chiave casuale di 32 byte per AES-256-GCM e conservarla esclusivamente nei secrets.
- Testare collegamento, state monouso, callback, refresh, sincronizzazione, conflitti, revoca e disconnessione.
- Usare solo account di prova senza dati paziente; payload esterni devono restare minimizzati.

### E. Backup e continuità
- Eseguire i temporanei di dump/restore su disco cifrato ed effimero.
- Custodire chiavi AGE separatamente dalle copie.
- Fare restore su progetto isolato e vuoto; verificare database, Storage, checksum e deletion ledger.
- Documentare esito, durata, RPO/RTO e retention; non usare il progetto live come destinazione di prova.

### F. Approvazioni privacy, sanitarie e regolatorie
- Identificare il soggetto giuridico e i ruoli effettivi per ogni trattamento.
- Definire base art. 6 e condizione art. 9 GDPR per ciascuna finalità; non usare un consenso generico come scorciatoia.
- Sottoscrivere DPA art. 28 e verificare sub-responsabili e trasferimenti.
- Completare DPIA quando richiesta e informativa per ciascun titolare.
- Approvare retention per documenti, OCR, output AI, audit, log e backup.
- Valutare MDR/IVDR e AI Act per la destinazione d'uso reale di ogni funzione.
- Definire gestione incidenti, supporto, continuità, diritti degli interessati e responsabilità operative.
- Ottenere revisione professionale/legale e penetration test indipendente.

## Percorso PDF al paziente

Il QR è ritirato e non fa parte dell'MVP. Il codice PDF prevede una versione approvata dal professionista, archiviazione privata, hash e audit, con stampa tramite browser e consegna manuale. Il PDF non è firmato digitalmente dal server e la sua presenza nel codice non autorizza automaticamente il trattamento. Prima di usarlo con dati reali servono test end-to-end, approvazione del titolare, istruzioni allo studio e verifica della stampa/accessibilità.

## Regola inderogabile

**NO-GO per dati sanitari reali e rilascio pubblico** finché i gate pertinenti non sono completati con prove e approvazioni documentate. Usare soltanto dati sintetici.

Il successo CI dimostra che controlli automatici specifici sono passati; non equivale a certificazione GDPR, parere legale, approvazione ASL/ospedaliera, qualifica ACN o penetration test indipendente. Nessun commit, segreto impostato o checkbox può sostituire le responsabilità del titolare e dei professionisti competenti.
