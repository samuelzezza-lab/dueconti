# Sanità360 — tabella di conservazione e cancellazione

**Versione 0.1 — 18 dicembre 2026.** Documento di lavoro: i tempi finali devono essere approvati dal titolare per ogni finalità e verificati sui sistemi e sui sub-responsabili. Non è una policy pubblicabile.

## Principi

1. Nessun periodo uniforme per tutti i dati.
2. Il titolare stabilisce i tempi dei documenti clinici in base a legge, obblighi professionali, finalità e istruzioni del cliente.
3. Il responsabile non può cancellare arbitrariamente documentazione clinica che il titolare deve conservare.
4. Le copie di backup non sono cancellabili istantaneamente: devono avere ciclo definito, accesso limitato, protezione e procedura di replay delle cancellazioni dopo restore.
5. Le retention dei provider, log, telemetria e supporto devono essere verificate contrattualmente; non inferirle dal codice applicativo.
6. La pseudonimizzazione non equivale ad anonimizzazione.

## Inventario tecnico noto al 18 dicembre 2026

| Categoria | Comportamento tecnico noto | Stato legale |
|---|---|---|
| File originali e quarantena | Bucket privati; cancellazione applicativa via Storage API; cleanup orfani considera solo oggetti non referenziati più vecchi di 24 ore | Periodo di conservazione da definire per cliente; cleanup orfani non è una retention clinica |
| Testo OCR | Conservato nello storage privato associato al documento | Periodo da istruire dal titolare e verificare in tutti i flussi |
| Output AI | Gateway non persiste output in tabella permanente; può essere visibile nel browser e gestito dall'utente | Verificare eventuali salvataggi downstream e provider |
| QR e sessioni paziente | Funzione QR ritirata e non disponibile; endpoint legacy restituiscono solo HTTP 410 e la pagina paziente non espone un flusso di condivisione. Il job conserva esclusivamente la pulizia dei record storici residui già presenti nel database | Nessuna nuova raccolta tramite QR; il trattamento dei residui storici e il relativo termine di eliminazione devono essere verificati dal titolare |
| Rate limit | Identificativi HMAC pseudonimizzati; soglia cleanup 48 ore con job giornaliero, retention massima indicativa circa 72 ore | Documentare finalità, test di bilanciamento, accesso e retention |
| File temporanei scanner | Cartelle temporanee `sanita360-scan-*` ripulite dopo un'ora e in avvio; cartella di richiesta rimossa nel finally | Da verificare nei log/volumi reali e in caso di crash |
| Audit eventi | Metadati operativi, non contenuti clinici nei campi previsti | Periodo, integrità, accessi ed esportazione da definire |
| Log Cloudflare, Supabase e provider | Non verificati integralmente | Bloccante: ottenere impostazioni e documentazione contrattuale |
| Backup cifrati | Ciclo di backup e ripristino documentato; copia ledger resta nel progetto sorgente per replay | Retention, ubicazione, accessi e scadenza da definire; restore reale mancante |
| Account e profili professionali | Dati account e membership | Retention dopo chiusura account da definire; fatture soggette a legge contabile |
| Dati di fatturazione | Non verificati in questa sessione | Verificare sistema contabile e tempi legali con commercialista |

## Tabella da approvare per ogni cliente

| Categoria | Evento iniziale | Periodo attivo | Backup/repliche | Metodo cancellazione | Responsabile approvazione |
|---|---|---|---|---|---|
| Documenti originali | [evento] | [tempo] | [tempo] | Storage API + tombstone/replay | Titolare |
| OCR/estratti | [evento] | [tempo] | [tempo] | DB/Storage + provider | Titolare |
| Output AI approvati | [evento] | [tempo] | [tempo] | DB/Storage/export | Titolare |
| Eventuali record QR storici | [inventario residui] | [tempo da approvare] | [tempo da approvare] | cancellazione controllata dei soli residui | Titolare |
| Sessioni paziente | [claim/scadenza] | [tempo] | [tempo] | revoca/cleanup | Titolare |
| Audit | [evento] | [tempo] | [tempo] | cancellazione controllata/archiviazione | Titolare + responsabile |
| Log sicurezza | [evento] | [tempo] | [tempo] | policy provider/rotazione | Responsabile |
| Backup | [creazione] | [tempo] | [tempo] | scadenza ciclo + cancellazioni replay | Responsabile |
| Account utente | [chiusura] | [tempo] | [tempo] | cancellazione/anonymizzazione ove ammessa | Responsabile |
| Fatture e contabilità | [emissione] | [termine di legge] | [tempo] | sistema contabile | Titolare autonomo |

## Procedura di cancellazione

1. Ricevere istruzione autenticata del titolare e verificare ambito/identità.
2. Verificare obblighi di conservazione, contenziosi o blocchi legali.
3. Cancellare dal sistema attivo tramite API supportate; non cancellare direttamente righe Storage.
4. Registrare tombstone minimo per impedire ricomparsa dopo restore.
5. Cancellare copie attive, OCR, versioni, QR e riferimenti secondo l'ambito richiesto.
6. Inoltrare la richiesta ai sub-responsabili quando contrattualmente e tecnicamente possibile.
7. Applicare le cancellazioni ai backup ripristinati; i backup scadono secondo il ciclo documentato.
8. Fornire attestazione con data, categorie e limiti residui, senza esporre contenuti clinici.
9. Conservare solo evidenza minima della richiesta e dell'esito, con retention definita.

## Decisioni bloccanti

- [ ] Approvare retention distinta per ogni categoria e cliente.
- [ ] Verificare e documentare l'eventuale presenza di record QR storici residui; nessun nuovo QR è attivo.
- [ ] Ottenere retention contrattuale dei log e backup di Supabase, Cloudflare, Mistral e OCR/antimalware.
- [ ] Eseguire restore reale e verificare replay cancellazioni.
- [ ] Stabilire ciclo massimo dei backup e RPO/RTO.
- [ ] Verificare cancellazione presso sub-responsabili.
- [ ] Approvare il bilanciamento per identificativi HMAC di rate limit.
- [ ] Aggiornare informativa e DPA con tempi effettivi.

**Esito:** retention definitiva NON APPROVATA.
