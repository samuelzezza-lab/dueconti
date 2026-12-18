# Assistente Lavoro

Piattaforma AI multi-settore in sviluppo: l'utente seleziona un ambito professionale e una professione, quindi accede a strumenti e a una chat contestualizzati. Il settore sanitario mantiene le funzionalità Sanità360 già sviluppate. La nuova esperienza e i suoi limiti sono descritti in `docs/ASSISTENTE-MULTISETTORE.md`.

## Esperienza multi-settore

- Scelta di settore e professione, con profilo ricordato nel browser.
- Ambienti iniziali per sanitario, finanziario/contabile, elettricisti, idraulici/termoidraulici, legale, edilizia, automotive e altri professionisti.
- Sei strumenti contestuali per settore che preparano richieste guidate nella chat AI.
- Il settore sanitario continua a usare l'esperienza Sanità360 esistente.
- Gli strumenti degli altri settori sono una prima interfaccia guidata: non sono ancora integrazioni complete con gestionali, CRM, listini, normative o calendari esterni.



## Aree del prodotto

- **Agenda** — appuntamenti dello studio con archiviazione persistente, viste giorno/settimana e permessi per ruolo.
- **Documenti AI** — cinque flussi di bozza: relazione da trascrizione, riepilogo documentale, relazione di fine ciclo, lettera al collega e foglio per il paziente.
- **Controllo pratiche** — cinque controlli assistiti per rimborsi, cartella, prescrizioni, Fascicolo sanitario e scadenze dello studio.
- **Traduttore sanitario** — preparazione di comunicazioni nella lingua scelta dal professionista, con revisione obbligatoria.
- **Area personale** — account e impostazioni dello studio.
- **QR paziente** — infrastruttura per condivisioni monouso, a scadenza e revocabili, basate su versioni approvate dal professionista.

## Stato funzionale verificato nel codice

- Le schermate Documenti AI e Controllo pratiche contengono cinque flussi ciascuna.
- Le bozze AI passano dal gateway server-side. Il gateway supporta il provider privato OpenAI-compatible preesistente e una nuova integrazione Google Cloud Gemini platform con autenticazione OAuth server-side e endpoint multi-regione UE. Il provider Gemini resta disattivato finché il titolare non configura il progetto Google Cloud e il secret Cloudflare. Vedi `docs/GEMINI-EU-ATTIVAZIONE.md`.
- Il flusso documentale ora prevede controllo ClamAV privato seguito da estrazione testo/OCR con Tesseract italiano+inglese e Poppler, massimo 30 pagine. Il testo estratto viene salvato come oggetto separato nel bucket privato, con riferimenti pagina e metadati per studio. L'endpoint di estrazione è integrato nel codice, ma richiede la ricostruzione e pubblicazione del container scanner aggiornato e test end-to-end prima dell'attivazione.
- Il dettato vocale non è ancora trascritto automaticamente: il flusso usa una trascrizione inserita dal professionista.
- I controlli delle pratiche includono checklist e indicatori organizzativi; non certificano conformità, appropriatezza clinica, validità assicurativa o diritto al rimborso.
- Il controllo FSE è orientativo: non invia documenti e l'applicabilità del termine va verificata per soggetto, documento e regole regionali.
- La pagina QR richiede un documento con scansione pulita e una versione tradotta approvata. Il flusso non va considerato pronto per l'uso con pazienti finché non sono completati test end-to-end, informative e verifiche privacy/sicurezza.

## Sicurezza e dati sanitari

- Non inserire dati reali di pazienti negli ambienti di test.
- Non attivare upload o AI con dati sanitari reali finché non sono stati verificati contratti, ruoli privacy, DPA, localizzazione, conservazione, sub-responsabili, misure tecniche e valutazioni richieste.
- Le chiavi amministrative e i segreti devono restare esclusivamente lato server; non usare variabili `NEXT_PUBLIC_*` per segreti.
- Le funzioni AI producono bozze e richiedono controllo umano. Non forniscono diagnosi, triage, prescrizioni o decisioni cliniche.
- Nessuna certificazione, qualifica ACN, approvazione ASL/ospedaliera o conformità normativa è dichiarata da questo repository.

## Sviluppo

Requisiti: Node.js 22.

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
npm run cf:build
```

## Pubblicazione

Il target Cloudflare previsto resta il Worker esistente **fudget**. Il file `wrangler.toml` mantiene questo nome e usa OpenNext per Cloudflare Workers.

La CI GitHub verifica scanner, dipendenze, segreti nel repository, TypeScript, test, build Next.js e artefatto OpenNext. **La CI non equivale a un deploy**: la pubblicazione deve essere verificata separatamente sul Worker e sul dominio configurato, con smoke test dopo il rilascio.

## Criteri prima del lancio

1. Pubblicare il container scanner aggiornato con Tesseract/Poppler e completare test end-to-end OCR su PDF digitali, scansioni e immagini (inclusi errori, pagine limite e isolamento tra studi).
2. Configurare e validare il runtime AI privato e la traduzione, inclusi DPA, localizzazione, retention e test su dati sintetici.
3. Completare il flusso QR end-to-end, consenso/informativa, accesso paziente, scadenza, monouso e revoca.
4. Completare inviti e ruoli multi-utente, integrazioni agenda previste e test di isolamento tra studi.
5. Verificare backup/ripristino, retention/cancellazione, audit, incident response e test di sicurezza indipendenti.
6. Eseguire test funzionali e accessibilità su desktop, Android e iPhone.
7. Eseguire deploy verificato e smoke test su URL di produzione.

Sanità360 non è pronto per l'uso con dati sanitari reali o per una distribuzione ASL/ospedaliera finché i requisiti pertinenti non sono completati e approvati.
