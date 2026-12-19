# Rilascio gratuito e controllato — Sanità360

Data: 19 dicembre 2026

Aggiornamento: allineati i nomi delle variabili al workflow corrente. Il deploy non è stato eseguito da questa modifica.  
Worker: `fudget`  
Repository: `samuelzezza-lab/dueconti`

## Scopo

Preparare il primo deploy usando esclusivamente i piani e gli account già disponibili. Questa procedura non richiede un upgrade a pagamento. Non avviare AI sanitaria, QR paziente o uso con dati sanitari reali: il rilascio iniziale è soltanto una demo con dati sintetici.

## 1. Stato verificato prima del rilascio

- CI applicazione: verde sul commit `057530a63402d4b2301ef0e1b402b4fb9a2f1364`.
- Test PostgreSQL/migrazioni: verdi sullo stesso commit.
- CodeQL: verde sullo stesso commit.
- Build Next.js, smoke test delle pagine/API e build OpenNext: superati nella CI.
- Configurazione sorgente Cloudflare: logs, invocation logs e traces disattivati; query string redatta.
- Deploy effettivo: non ancora eseguito.
- Il workflow di deploy richiede i due secret Cloudflare e la variabile URL di produzione descritti sotto. Il deploy viene saltato automaticamente nei push ordinari se il commit non contiene `[deploy]`.

## 2. Configurazioni GitHub (non inviare valori in chat)

Aprire il repository GitHub → Settings → Secrets and variables → Actions.

Creare due **Repository secrets**:
- `CLOUDFLARE_API_TOKEN`: token Cloudflare con i soli permessi richiesti per pubblicare il Worker `fudget`; non usare Global API Key.
- `CLOUDFLARE_ACCOUNT_ID`: ID dell'account Cloudflare che contiene il Worker.

Creare una **Repository variable**:
- `SANITA360_PRODUCTION_URL`: URL HTTPS canonico che deve rispondere con la homepage del prodotto.

Non inserire token in file, commit, issue, chat, variabili pubbliche `NEXT_PUBLIC_*` o log. La variabile `SANITA360_PRODUCTION_URL` deve contenere l'URL HTTPS pubblico effettivamente destinato al Worker. Non condividere il token. Se è già stato esposto, revocarlo e crearne uno nuovo.

## 3. Esecuzione del deploy

Dopo aver salvato le tre impostazioni:
1. Aprire GitHub → Actions → Sanità360 Cloudflare Deploy.
2. Selezionare Run workflow sul branch `main`.
3. Il workflow esegue installazione bloccata dal lockfile, typecheck, test, build Next.js, smoke test locale, build/deploy Cloudflare e controllo HTTPS della homepage.
4. Procedere solo se il run termina con `success`.

In alternativa, un commit intenzionale con `[deploy]` nel messaggio avvia il deploy automatico. Non aggiungere `[deploy]` a commit ordinari.

## 4. Controlli immediatamente successivi

- Aprire il Worker `fudget` e verificare che la versione pubblicata corrisponda al commit previsto.
- Verificare che il sito risponda in HTTPS e che la homepage sia quella attesa.
- Controllare nel dashboard Cloudflare che Workers Logs, invocation logs e Traces siano disattivati; il file Wrangler da solo non prova lo stato effettivo del Worker.
- Controllare che non siano stati configurati Logpush o altri flussi di log non approvati.
- Eseguire soltanto prove con account di test e contenuti sintetici.
- Se il controllo fallisce, fermarsi: non abilitare AI, upload clinici o QR paziente per aggirare il problema.

## 5. Regole di costo

- Non passare a Supabase Pro, Cloudflare Workers Paid o altri piani a pagamento senza consenso esplicito.
- Non creare ulteriori progetti Supabase.
- Non attivare provider AI a consumo, OCR, SMS o servizi di verifica esterni.
- Non abilitare overage automatici.
- Se un limite del piano gratuito impedisce il deploy o la disponibilità, lasciare il servizio in stato demo e documentare il blocco: nessun acquisto automatico.

## 6. Limiti di rilascio

Il deploy tecnico non equivale a conformità o autorizzazione all'uso sanitario. Restano fuori:
- dati identificabili o documenti di pazienti;
- elaborazione AI sanitaria reale;
- creazione/consegna QR contenenti istruzioni sanitarie a pazienti;
- dichiarazioni di certificazione, approvazione ASL/ospedali o idoneità per PA.

Questi gate restano chiusi finché non siano completate le verifiche tecniche indipendenti, i controlli del titolare e la parte legale (esclusa dal lavoro richiesto in questa sessione).

## 7. Verifica del codice — 19 dicembre 2026

Commit verificato prima del tentativo di pubblicazione: `d100b67c3e59fb6a974d1dae0ed8e46085f2450e`.

- Sanità360 CI: successo (typecheck, test, build Next.js, smoke test delle API protette e build OpenNext per Cloudflare).
- Test migrazioni PostgreSQL: successo.
- CodeQL: successo.
- Build container scanner ClamAV: successo.
- Build container privato di trascrizione vocale: successo.
- Scansione Gitleaks della cronologia e audit dipendenze npm: successo.
- Pubblicazione Worker: non considerata riuscita finché il workflow Cloudflare non termina con successo e lo smoke test HTTPS non conferma la homepage.

Questi controlli attestano il commit e le build automatizzate, non l'attivazione dei servizi esterni, l'esecuzione di un backup/ripristino reale, l'idoneità legale o l'autorizzazione all'uso con dati sanitari reali. Upload documentale, elaborazione AI e QR paziente restano soggetti ai rispettivi gate.


## 8. Ultima verifica CI e deploy — 19 dicembre 2026

Commit verificato: `a4f801f5174ecffb129d459644fda5f1e22b7850`.

- Sanità360 CI: **SUCCESS**. Typecheck, 98 suite e 704 test superati, build Next.js, smoke test applicazione/API, build OpenNext per Cloudflare, build container scanner e voice superate.
- PostgreSQL Migration Tests: **SUCCESS**.
- CodeQL: **SUCCESS**.
- Cloudflare Deploy: **FAILURE prima dell'installazione e del deploy**. Il log del job conferma variabili vuote per `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` e `SANITA360_PRODUCTION_URL`; il primo errore bloccante è l'assenza di `CLOUDFLARE_API_TOKEN`.
- Nessuna pubblicazione Worker o verifica HTTPS di produzione è stata eseguita.

Non ripetere il deploy finché i due repository secrets e la repository variable non sono configurati nell'ambiente GitHub Actions. Non inserire segreti nel repository o in chat. Anche dopo il deploy, usare solo dati sintetici finché i gate privacy, contrattuali, operativi e di sicurezza non sono approvati.
