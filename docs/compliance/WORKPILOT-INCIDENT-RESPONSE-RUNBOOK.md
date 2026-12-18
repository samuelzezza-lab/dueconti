# WorkPilot AI — runbook di risposta agli incidenti

## Obiettivo

Limitare l'impatto, preservare le evidenze e consentire al titolare di adempiere agli obblighi applicabili. Questo runbook non sostituisce le procedure dell'ente né il piano contrattuale di incident response.

## Segnalazione e triage

1. Ricevere la segnalazione tramite il canale concordato.
2. Registrare data/ora, ambiente, tenant, sistema coinvolto e referente.
3. Non inserire diagnosi, testo documentale o token nei ticket.
4. Classificare l'evento: disponibilità, account, accesso non autorizzato, perdita dati, malware, provider, AI o integrazione.
5. Coinvolgere responsabile sicurezza, referente tecnico, DPO e referente dell'ente secondo la matrice contrattuale.

## Contenimento

- sospendere il flag di funzionalità coinvolto;
- disabilitare upload o elaborazione AI se la sicurezza non è dimostrabile;
- revocare sessioni e membership compromesse;
- revocare QR e sessioni paziente interessate;
- isolare storage o integrazioni coinvolte;
- preservare log minimali e checksum;
- non cancellare evidenze prima della loro acquisizione autorizzata.

## Analisi e ripristino

- identificare sistemi, tenant e categorie di dati potenzialmente coinvolti;
- verificare accessi cross-tenant/cross-reparto;
- ricostruire gli eventi senza copiare contenuti clinici;
- correggere la causa e testare la remediation;
- ripristinare solo dopo approvazione del responsabile designato;
- eseguire monitoraggio rafforzato dopo il ripristino.

## Comunicazioni

Il titolare del trattamento mantiene le decisioni e gli obblighi di notifica previsti dal GDPR. WorkPilot deve informare il titolare senza ingiustificato ritardo secondo il DPA e fornire le informazioni contrattualmente richieste. Non promettere autonomamente termini o notifiche in nome del titolare.

## Esercitazioni obbligatorie

- credenziale professionista compromessa;
- accesso tentato a reparto diverso;
- esposizione accidentale di oggetto storage;
- provider AI non disponibile o configurato in modo inatteso;
- cancellazione o perdita di dati;
- indisponibilità del database;
- QR paziente da revocare.

**Stato:** procedura di base da approvare, assegnare a referenti reali e provare con esercitazione tabletop.
