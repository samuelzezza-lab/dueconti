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


## Verifica delle sette aree — 19 dicembre 2026

Sul commit `b572a960de8fe8bcfd70994f5b0eab81fe43e083` i workflow Sanità360 CI (`50503752054`), PostgreSQL Migration Tests (`50503752136`) e CodeQL (`50503752090`) risultano SUCCESS. Vitest riporta **743/743 test e 230/230 suite superati**; build Next.js/OpenNext, smoke test, scanner e container voce superati. Il deploy Cloudflare (`50503752063`) è SKIPPED intenzionalmente. Il workflow richiede `SANITA360_PRODUCTION_RELEASE_APPROVED=true` prima di installazione e pubblicazione. Backup/ripristino sintetico verificato con staging plaintext consentito soltanto su tmpfs,noswap; cartella backup 700, archivio e checksum 600; il restore reale resta da eseguire.

La verifica read-only del progetto Supabase dedicato conferma 20/20 tabelle con RLS e FORCE RLS, bucket documentali privati con limite 15 MiB e MIME allowlist, nessuna organizzazione/membership/documento/versione paziente e assenza di `pg_net`.

La verifica delle sette aree e i blocchi residui sono registrati in `docs/compliance/SEVEN-AREA-READINESS-2026-12-19.md`. **NO-GO invariato** per dati sanitari reali, uso clinico e distribuzione ASL/ospedali: restano necessarie approvazioni privacy/contrattuali, provider e runtime verificati, restore reale, penetration test indipendente e collaudi live. QR ritirato; PDF manuale da collaudare.


L'audit Supabase live del 19 dicembre conferma 20/20 tabelle applicative con RLS/FORCE RLS e policy, zero tabelle senza policy, zero SECURITY DEFINER accessibili ad anon e zero funzioni SECURITY DEFINER senza search_path fisso. Gli advisor Security e Health non hanno finding. Dettagli e limiti in `docs/compliance/SEVEN-AREA-READINESS-2026-12-19.md`.
