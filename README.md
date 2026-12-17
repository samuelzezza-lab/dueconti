# Sanità360

Sanità360 è una piattaforma in sviluppo per semplificare il lavoro amministrativo di medici, fisioterapisti e studi sanitari italiani. L'obiettivo è offrire un'interfaccia semplice, accessibile e con revisione sempre affidata al professionista.

## Aree del prodotto

- **Agenda** — appuntamenti dello studio con archiviazione persistente, viste giorno/settimana e permessi per ruolo.
- **Documenti AI** — cinque flussi di bozza: relazione da trascrizione, riepilogo documentale, relazione di fine ciclo, lettera al collega e foglio per il paziente.
- **Controllo pratiche** — cinque controlli assistiti per rimborsi, cartella, prescrizioni, Fascicolo sanitario e scadenze dello studio.
- **Traduttore sanitario** — preparazione di comunicazioni nella lingua scelta dal professionista, con revisione obbligatoria.
- **Area personale** — account e impostazioni dello studio.
- **QR paziente** — infrastruttura per condivisioni monouso, a scadenza e revocabili, basate su versioni approvate dal professionista.

## Stato funzionale verificato nel codice

- Le schermate Documenti AI e Controllo pratiche contengono cinque flussi ciascuna.
- Le bozze AI accettano testo inserito manualmente e passano dal gateway server-side. Il gateway accetta esclusivamente un endpoint privato OpenAI-compatible configurato e allowlisted; senza configurazione resta disattivato.
- I file possono essere caricati soltanto quando il flag di attivazione, le credenziali Supabase e il servizio ClamAV privato sono configurati. Il flusso attuale verifica il file e lo archivia in area privata; **non esegue ancora OCR né passa automaticamente il contenuto del file all'AI**.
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

1. Completare ed esercitare il flusso OCR/estrazione testo per PDF e immagini, con riferimenti di pagina e limiti di sicurezza.
2. Configurare e validare il runtime AI privato e la traduzione, inclusi DPA, localizzazione, retention e test su dati sintetici.
3. Completare il flusso QR end-to-end, consenso/informativa, accesso paziente, scadenza, monouso e revoca.
4. Completare inviti e ruoli multi-utente, integrazioni agenda previste e test di isolamento tra studi.
5. Verificare backup/ripristino, retention/cancellazione, audit, incident response e test di sicurezza indipendenti.
6. Eseguire test funzionali e accessibilità su desktop, Android e iPhone.
7. Eseguire deploy verificato e smoke test su URL di produzione.

Sanità360 non è pronto per l'uso con dati sanitari reali o per una distribuzione ASL/ospedaliera finché i requisiti pertinenti non sono completati e approvati.
