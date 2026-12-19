# Sanità360

Sanità360 è una piattaforma digitale dedicata esclusivamente ai professionisti e alle organizzazioni sanitarie. Riunisce in un unico spazio strumenti per preparare documenti, controllare la completezza delle pratiche, tradurre comunicazioni per i pazienti, organizzare l'agenda e consegnare manualmente una versione PDF approvata dal professionista.

## Funzioni del prodotto

- **Documenti AI** — bozze di relazioni, riepiloghi documentali, lettere tra professionisti e fogli informativi per il paziente.
- **Controllo pratiche** — checklist assistite per rimborsi, cartelle, prescrizioni, Fascicolo sanitario e scadenze dello studio. Non certifica validità o conformità.
- **Traduttore sanitario** — traduzione e semplificazione delle comunicazioni nella lingua scelta dal professionista, con revisione obbligatoria.
- **Agenda** — appuntamenti dello studio, viste calendario, professionisti e integrazioni esterne quando le credenziali sono configurate.
- **PDF per il paziente** — versione revisionata e approvata dal professionista, pronta per stampa/salvataggio e consegna manuale. Il QR è stato ritirato e non fa parte dell'MVP.
- **Account e organizzazioni** — profili professionali, studi, collaboratori, ruoli e permessi.

## Stato tecnico e limiti attuali

- L'interfaccia principale è dedicata al solo settore sanitario.
- I flussi AI passano da un gateway server-side e producono bozze da controllare; il provider effettivo resta disattivato finché non viene configurato e verificato dal titolare.
- L'elaborazione dei documenti prevede quarantena, scansione antivirus ed estrazione testo/OCR. L'upload richiede due abilitazioni server-side distinte: infrastruttura pronta (MEDORA_DOCUMENT_UPLOAD_ENABLED=true) e approvazione privacy/contrattuale (MEDORA_DOCUMENT_PROCESSING_APPROVED=true); entrambe restano disattivate per impostazione predefinita. La pubblicazione del container scanner aggiornato e i test end-to-end sono ancora necessari.
- La trascrizione vocale richiede il servizio privato configurato.
- Le checklist delle pratiche sono strumenti di supporto e non sostituiscono verifiche professionali o fonti ufficiali.
- Il flusso QR è ritirato: non esistono codici paziente attivi né un portale QR da usare. Il PDF richiede test browser/stampa, approvazione del modello e procedura manuale dello studio.
- Le integrazioni Google Calendar e Outlook richiedono credenziali OAuth valide.
- Non sono dichiarate certificazioni, conformità normativa verificata, qualifica ACN o approvazione ASL/ospedaliera.

## Protezione dei dati

Non inserire dati reali di pazienti negli ambienti di test. Prima dell'uso operativo con dati sanitari devono essere verificati ruoli privacy, accordi con i fornitori, localizzazione, conservazione, sub-responsabili, informative, valutazioni richieste, backup, cancellazione, gestione incidenti e test indipendenti. Le chiavi e i segreti devono restare esclusivamente lato server.

## Sviluppo

Requisiti: Node.js 22.

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run cf:build
```

## Pubblicazione

Il target previsto resta il Cloudflare Worker **fudget**. La CI verifica codice, test e build; una CI verde non equivale a un deploy. La pubblicazione richiede le credenziali Cloudflare e l'URL di produzione configurati nei segreti e nelle variabili GitHub Actions, quindi uno smoke test sul sito online.

## Condizioni prima del lancio

1. Pubblicare il container scanner aggiornato e completare test OCR end-to-end su PDF, scansioni e immagini.
2. Configurare il provider AI privato e verificare contratti, regione, retention, logging e controlli di accesso.
3. Completare test browser/stampa PDF desktop e mobile, verifica accessi e isolamento e approvazione della procedura di consegna manuale.
4. Completare inviti, ruoli multi-utente e integrazioni calendario.
5. Verificare backup/ripristino, retention/cancellazione, audit, incident response e sicurezza.
6. Eseguire test funzionali e accessibilità su desktop, Android e iPhone.
7. Pubblicare su Cloudflare e verificare il dominio di produzione con smoke test.

Sanità360 non è pronto per l'uso con dati sanitari reali né per la distribuzione in ASL o ospedali finché i requisiti pertinenti non sono completati e approvati.

## Verifiche automatiche aggiornate — 19 dicembre 2026

Sul commit `db7639c5e257817b1ff145972991892d541d11ab` risultano concluse con esito positivo: Sanità360 CI (typecheck, test, build Next.js/OpenNext, smoke test, build scanner e voice), test migrazioni PostgreSQL e CodeQL. Il workflow di deploy Cloudflare è stato saltato intenzionalmente: non è stata eseguita una pubblicazione. La CI verde dimostra il superamento dei controlli automatici inclusi, non un audit indipendente, una prova di restore reale, l'approvazione dei fornitori o la conformità normativa.

Il container scanner usa `/tmp` come `tmpfs` nel Compose di riferimento; il filesystem root è read-only e il volume persistente è riservato al database firme ClamAV. Queste impostazioni devono essere mantenute anche nell'host effettivamente distribuito e verificate prima di abilitare l'upload.
