# WorkPilot AI — criteri di backup, ripristino e disaster recovery

**Nessun RTO/RPO è dichiarato in questo documento:** deve essere concordato contrattualmente e misurato nel tenant reale.

## Inventario da verificare

- database principale e replica, se presente;
- storage documenti privato e quarantena;
- archivio tombstone di cancellazione;
- configurazioni, chiavi e segreti;
- audit e metadati di governance;
- runtime e configurazioni di deploy;
- provider AI e integrazioni esterne;
- calendari esterni e stato di sincronizzazione.

## Requisiti minimi

- backup cifrati e con accesso ristretto;
- separazione tra ambienti e tenant;
- gestione documentata delle chiavi;
- retention approvata dal titolare;
- protezione contro cancellazione o sovrascrittura accidentale;
- restore testato in un ambiente isolato;
- controllo di integrità dei documenti e dei relativi checksum;
- procedura di revoca credenziali compromesse;
- piano di comunicazione e responsabilità durante un incidente.

## Esercizio di ripristino

1. Aprire un ticket di esercitazione autorizzato.
2. Usare un dataset sintetico.
3. Ripristinare DB e storage in ambiente isolato.
4. Verificare che gli oggetti corrispondano ai metadati e ai checksum.
5. Verificare membership, reparti, permessi e revoche QR.
6. Verificare che i segreti non siano stati copiati in ambienti non autorizzati.
7. Misurare i tempi reali e confrontarli con RTO/RPO contrattuali.
8. Registrare risultati, anomalie, remediation e approvazione del responsabile.

## Evidenze mancanti

Non è stata verificata la configurazione reale di backup, replica, retention, restore, RTO/RPO, chiavi e disaster recovery dei provider. Non dichiarare continuità operativa certificata senza prove.
