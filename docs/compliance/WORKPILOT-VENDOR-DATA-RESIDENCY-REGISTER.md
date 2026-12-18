# WorkPilot AI — registro fornitori, localizzazione e flussi dati

## Regola

Non dichiarare che i dati restano in Italia o nello Spazio economico europeo sulla base della sola regione scelta per il database. La localizzazione deve essere verificata per ogni servizio, copia, log, backup, supporto e sub-responsabile.

## Inventario obbligatorio per ciascun fornitore

| Campo | Evidenza da raccogliere |
|---|---|
| Fornitore e servizio esatto | Nome legale, prodotto, piano e tenant |
| Ruolo privacy | Responsabile, sub-responsabile o titolare autonomo |
| Località primaria | Regione e paese effettivi |
| Backup e replica | Località, retention e accesso |
| Log e telemetria | Dati raccolti, località e durata |
| Supporto | Paesi da cui può avvenire l'accesso |
| Sub-responsabili | Elenco aggiornato e attività |
| Sicurezza | Cifratura, gestione chiavi, incidenti |
| Contratti | DPA, SCC ove necessarie, istruzioni e audit |
| AI | Training, retention input/output, ZDR e modello |

## Flussi da mappare per WorkPilot AI

- runtime applicativo e CDN;
- autenticazione e database;
- storage documenti e backup;
- scanner antivirus e OCR;
- provider AI e trascrizione vocale;
- email/inviti;
- Google/Microsoft Calendar;
- log, monitoraggio, error reporting e assistenza.

## Gate prima dei dati sanitari

- DPA e allegati firmati;
- sub-responsabili approvati;
- localizzazione verificata per tutti i flussi;
- trasferimenti internazionali valutati;
- impostazioni di training e retention confermate per iscritto;
- accesso supporto e telemetria verificati;
- cancellazione ed export collaudati;
- valutazione DPO e DPIA del titolare quando richiesta.

**Stato:** registro di raccolta evidenze. Nessuna attestazione di localizzazione completa o ZDR viene fatta senza documenti del tenant e del fornitore.
