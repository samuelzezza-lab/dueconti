# Regole del middleware per le API Sanità360

Il middleware usa una allowlist esplicita per lasciare raggiungere gli handler
API che eseguono i propri controlli di autorizzazione. La presenza di una rotta
nell'allowlist non la rende pubblica e non concede accesso ai dati.

Le API del CRM professionale e dei preventivi verificano sessione attiva,
appartenenza allo studio, permessi e ambito del settore nell'handler. Le API
legacy non vengono abilitate implicitamente. Le rotte dinamiche sono ammesse
solo per i segmenti espressamente previsti dal codice.

I test in `src/lib/public-paths.test.ts` scoprono le route presenti nel progetto
e verificano la loro classificazione, oltre a controllare che percorsi aggiuntivi
arbitrari non vengano ammessi.

Ogni nuova API deve essere revisionata singolarmente: aggiungerla alla allowlist
senza verificare l'autorizzazione applicativa è un errore di sicurezza.
