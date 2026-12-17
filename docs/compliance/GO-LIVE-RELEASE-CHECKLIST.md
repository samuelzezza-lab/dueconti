# Sanità360 — checklist go-live e stato verificabile

Aggiornato: 17 dicembre 2026.
Stato: **NON AUTORIZZATO PER DATI SANITARI REALI**. Questo registro separa codice presente, prove automatiche e attivazioni/approvazioni esterne. Un elemento è chiuso soltanto con evidenza riproducibile sullo stesso ambiente e commit.

## Evidenze tecniche verificate

- Portale Italia CI completa (**typecheck, npm test, build Next, build OpenNext, build scanner ClamAV e build voice**) con esito **success** sul commit `7ddbcd63da6d7495cb688553a4731352a5d07abb`.
- Sanità360 PostgreSQL Migration Tests: **success** sul commit `7ddbcd63da6d7495cb688553a4731352a5d07abb`, con migrazioni fino a `0039` e test di disconnessione calendario, cancellazione fasce occupate e audit atomico.
- CodeQL: **success** sul commit `b7b5a1a0a72213f1d4386a565fee2f849967c402`; le successive modifiche hanno riguardato soltanto i workflow CI e la documentazione.
- La CI include typecheck, test, build Next.js e build OpenNext/Cloudflare; costruisce inoltre i container ClamAV e voice.
- Le migrazioni Supabase di account, agenda, QR, archivio documentale, checklist pratiche, inviti (0026), validazione sessioni/OAuth (0027–0029), deny-all esplicito sulle tabelle service-only (0031), revoca inviti atomica con audit (0032) e rate limit QR HMAC (0033), revoca QR atomica con audit (0034–0035), vincolo di ownership per i professionisti (0036), cancellazione documenti atomica con audit (0037) e creazione inviti atomica con audit (0038), disconnessione calendario atomica con audit (0039) e rate limit AI per professionista (0040), upload/voce (0041) e sincronizzazione calendario (0042) risultano applicati nei due ambienti EU. Le tabelle calendar e inviti sono RLS-enabled e FORCE RLS, hanno policy `USING(false) WITH CHECK(false)` per PUBLIC e grants tabellari solo a service_role; il ruolo service_role è verificato BYPASSRLS e viene usato esclusivamente dalle route server. La RPC di accettazione è concessa ad authenticated ma controlla email verificata e sessione attiva.
- Advisor Supabase del 17 dicembre 2026: nessun warning security severità warning in staging; in primary resta un solo warning, `pg_net` installato in `public`, non relocatable e lasciato invariato per non interrompere dipendenze legacy. Nessun warning RLS/performance riferito alle tabelle Sanità360 attive; gli avvisi informativi no-policy/indici non utilizzati riguardano lo schema isolato `legacy_archive_20261216`.
- Le tabelle Sanità360 risultano vuote; i test SQL di mutazione sono stati eseguiti con rollback.
- Il codice per Agenda interna, OAuth Google/Outlook, documenti, OCR, QR, checklist pratiche e gestione inviti collaboratori è presente nel repository. La presenza del codice non equivale a servizio live.
- CodeQL verde non equivale a penetration test o certificazione.
- Non è stata acquisita evidenza verificabile del deploy Cloudflare sullo SHA corrente, dello smoke test autenticato o della prima esecuzione del monitoraggio fonti.

## Le 12 aree di lancio

| # | Area | Stato verificato | Prova/azione necessaria per chiuderla |
|---|---|---|---|
| 1 | AI privata e gateway | BLOCCATA — codice presente, runtime non distribuito | Host privato, modello e licenza approvati, endpoint autenticato/TLS, test qualità e sicurezza, DPA e localizzazione verificati. |
| 2 | Scanner antivirus e OCR | BLOCCATA — container presente e build CI prevista | Distribuzione privata ClamAV/OCR, firme aggiornate, endpoint HTTPS allowlistato, test file puliti/infetti/malformati e attivazione upload soltanto dopo esito positivo. |
| 3 | Documenti AI | PARZIALE — route, storage privato, OCR e audit nel codice | Test end-to-end con file sintetici; limiti, cancellazione, retention, backup/restore; nessun dato reale prima della chiusura di 1, 2 e 9. |
| 4 | QR paziente | PARZIALE — token monouso, hash, scadenza, revoca, versione approvata e presa visione nel codice | Test end-to-end emissione/scansione/claim/consenso/lingua/revoca/PDF; rate limit e verifica identità adeguata al contenuto; informativa specifica approvata dal titolare. |
| 5 | Controllo pratiche | PARZIALE — checklist persistenti e prompt con limiti probatori | Test con fonti regionali/istituzionali reali fornite dall'operatore, evidenze mancanti, casi ambigui e storico; nessuna attestazione automatica di conformità o rimborso. |
| 6 | Traduttore sanitario | PARZIALE — flusso di revisione/approvazione nel codice | Runtime e OCR operativi; test linguistici e terminologici, confronto originale/traduzione, approvazione umana e gestione errori. Valutare separatamente il trattamento di contenuti clinici. |
| 7 | Agenda interna ed esterna | PARZIALE — agenda e flussi OAuth Google/Outlook nel codice | Test reale per account autorizzati, redirect, token cifrati/rotazione/revoca, conflitti, retry/idempotenza e audit. GipoNext/AlfaDocs non sono implementati e non sono gate del primo MVP. |
| 8 | Account, ruoli e isolamento | PARZIALE — inviti con creazione/elenco/revoca, token hash monouso, email verificata, scadenza 7 giorni, limite inviti 10/ora per creatore e 25 pending per studio; creazione/revoca invito, revoca QR, disconnessione calendario + audit atomici via RPC server-only; cancellazione documento + audit atomica via RPC server-only; professionista può revocare solo i QR creati dal proprio account; rate limit QR: 30/10min informativa per IP, 10/10min claim per IP, 60/10min letture per sessione, 10/ora creazione QR per professionista, 10/ora elaborazioni AI, 10/ora upload documenti, 5/ora trascrizioni vocali e 20/ora sincronizzazioni per calendario collegato (0040–0042); chiavi HMAC pseudonimizzate con soglia 48h e cleanup giornaliero; migrazioni 0026–0042 applicate su primary e staging; session guard sulle API sensibili e session binding OAuth; deny-all RLS per tabelle service-only (0031) | PostgreSQL Migration Tests **success** sul commit `b6acedb4f92fcb886cf17942e5016adc89966ff6` (migrazioni 0000–0041 e test RLS, QR, inviti, sessioni, retention, AI/upload/voce rate limit, revoche e cancellazioni atomiche); le prove SQL sono state eseguite anche con rollback su primary e staging. Portale Italia CI sullo SHA corrente è in attesa di completamento e CodeQL è in esecuzione. Restano smoke test live logout/revoca, due account reali per invito, conferma email e redirect sul dominio definitivo, test cross-tenant indipendenti e verifica scanner/AI runtime. |
| 9 | Privacy, sicurezza e continuità | PARZIALE — isolamento tenant/RLS, policy deny-all sulle tabelle calendar/inviti service-only, Storage privato, audit, revoca sessioni; cron giornaliero 03:30 UTC per soli QR/OAuth effimeri attivo su primary e staging; runbook backup/restore, script export DB+Storage cifrato con age e script restore con checksum/controllo progetto sorgente-target presenti ma non eseguiti; cancellazione documento con revoca QR, rimozione Storage e finalizzazione metadata+audit atomica (0037); creazione inviti e audit atomici (0038) | Definire retention legittima per documenti e log con titolare/DPO; automatizzare cancellazione Storage solo dopo approvazione; eseguire backup e restore end-to-end; procedura incidenti, test indipendente e monitoraggio live. |
| 10 | Documentazione commerciale e supporto | PARZIALE — manuale onboarding, supporto/SLA, condizioni di servizio e informativa account creati come bozze; DPA e DPIA template già presenti | Completare ragione sociale e contatti reali, canale supporto presidiato, prezzi/piani, SLA misurati, elenco fornitori approvati e allegati contrattuali; revisione legale/privacy prima della pubblicazione o firma. |
| 11 | Valutazioni normative e percorso ASL | BLOCCATA per ASL/ospedali | Intended purpose, valutazione MDR/AI Act/EHDS/NIS2 quando applicabili, revisione legale/regolatoria, requisiti PA/ACN e procurement per il servizio concreto. Non dichiarare certificazioni o approvazioni non ottenute. |
| 12 | Pubblicazione e lancio | PARZIALE — CI completa verde sul commit `2245ed117f1a754cc5b3ac4bb5007e5e1a4586ba`; build completa sullo SHA corrente ancora da confermare (typecheck, test, build Next/OpenNext, scanner e voce); nel repository non esiste un workflow GitHub di deploy Cloudflare | Verificare/attivare la pipeline Cloudflare Workers Builds o una pipeline autenticata Wrangler; deploy sullo stesso SHA, dominio/DNS definitivo, smoke test anonimo e autenticato, monitoraggio errori e rollback. |

## Dipendenze esterne non sostituibili dal solo codice

1. Il runtime AI privato e il servizio ClamAV/OCR richiedono un host/container sempre disponibile, rete privata, TLS, credenziali server-side e gestione operativa. Non sono servizi ospitati automaticamente da Cloudflare Workers.
2. Google/Outlook richiedono registrazione OAuth, redirect HTTPS, consenso degli utenti e segreti conservati lato server.
3. Il deploy Cloudflare richiede che la pipeline collegata all'account pubblichi il commit corrente. La documentazione indica Cloudflare Workers Builds come pipeline di produzione; il repository non contiene un workflow GitHub di deploy autonomo.
4. Le approvazioni privacy, contrattuali, regolatorie e del titolare non possono essere generate o auto-approvate dal codice.
5. Non inviare chiavi, token o password in chat o nel repository. Configurarli direttamente nei pannelli dei rispettivi fornitori.

## Regola di rilascio

- **Demo tecnica:** solo dati sintetici e inventati; può essere usata per collaudi interni.
- **Primo lancio commerciale senza dati sanitari:** richiede deploy verificato, account funzionanti, funzioni effettivamente operative, contratti e privacy per i trattamenti realmente attivi.
- **Uso con dati sanitari reali:** vietato finché i gate pertinenti delle aree 1–9 e le approvazioni dell'area 11 non sono chiusi e documentati.
- **ASL/ospedali:** percorso separato; nessuna qualifica ACN, certificazione, gara o approvazione è dichiarata.
- **Pagamenti/Stripe:** esclusi da questa fase; verranno affrontati per ultimi.

Ogni chiusura deve riportare data, commit/ambiente, risultato del test o documento approvato e responsabile della verifica. Non trasformare un'attività bloccata da credenziali, infrastruttura o approvazione in un esito verde solo per rendere completa la tabella.
