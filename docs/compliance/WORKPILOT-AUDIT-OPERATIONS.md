# WorkPilot AI — procedure operative del registro audit

## Dati registrati

Gli eventi devono descrivere chi ha eseguito un'operazione, su quale organizzazione e risorsa, con quale esito. Non devono contenere testo clinico, prompt, risposte AI, token, password, chiavi o documenti.

## Controlli presenti

- tabella audit_events con scrittura append-only;
- trigger e RPC per operazioni amministrative sui reparti;
- endpoint di lettura riservato ai ruoli autorizzati;
- paginazione stabile e metadati filtrati tramite allowlist;
- filtro reparto prima della consegna degli eventi;
- attribuzione department_id per eventi di documento, AI, QR e reparto;
- RPC privilegiate di revoca QR e cancellazione documento aggiornate per mantenere l'attribuzione reparto.

## Procedure da completare con l'ente

1. Definire finalità, retention e soggetti autorizzati alla consultazione.
2. Definire il formato di esportazione e la destinazione SIEM, se richiesta.
3. Definire sincronizzazione temporale e gestione dei clock.
4. Definire alert per accessi anomali, revoche e tentativi cross-reparto.
5. Verificare integrità e non alterabilità con test indipendenti.
6. Verificare che gli amministratori del provider non possano consultare contenuti non autorizzati.
7. Testare export, rotazione, backup e cancellazione secondo la policy approvata.

## Criteri di accettazione

- ogni accesso sensibile produce un evento minimale;
- l'evento ha organizzazione, attore, risorsa e reparto ove applicabile;
- un utente non vede gli eventi di un altro reparto;
- gli errori di audit bloccano la consegna dell'operazione quando previsto;
- nessun evento contiene dati sanitari in chiaro;
- retention e accesso sono documentati e approvati dal titolare.

**Stato:** implementazione parziale. SIEM, retention definitiva, monitoraggio operativo e audit indipendente non sono ancora configurati.
