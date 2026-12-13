# TracciaHR

TracciaHR è un prototipo di workspace per documentare l'uso di strumenti di intelligenza artificiale nei processi di selezione: inventario dei sistemi, processi, revisioni umane, checklist operative ed esportazione delle evidenze.

## Sito e infrastruttura

- Dominio: https://prezzospesa.it
- Repository: samuelzezza-lab/dueconti
- Cloudflare Worker: `fudget`
- Framework: Next.js
- Deploy target: Cloudflare Workers tramite OpenNext

## Funzioni presenti nel prototipo

- Registro locale degli strumenti AI e delle finalità.
- Schede per i processi di selezione.
- Registro delle revisioni umane con riferimenti pseudonimi.
- Checklist organizzativa.
- Esportazione JSON, CSV e stampa PDF.
- Pagine informative, fonti, privacy e termini preliminari.

## Limiti attuali dichiarati

I dati di lavoro sono salvati nel browser tramite localStorage. Non sono attivi account, database cloud, sincronizzazione tra dispositivi, inviti, pagamenti, notifiche, integrazioni ATS o analisi automatica dei CV. Non inserire dati personali o CV dei candidati.

TracciaHR non prende decisioni di selezione, non assegna punteggi, non certifica la conformità e non fornisce consulenza legale. La checklist è un supporto organizzativo.

Le pagine Privacy e Termini sono preliminari: i dati legali del titolare e i recapiti dovranno essere completati prima dell'apertura commerciale.

## Sviluppo

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
npm run cf:build
```

Per distribuire il Worker configurare le credenziali Cloudflare in un ambiente sicuro e usare `npm run deploy`.
