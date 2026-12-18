# WorkPilot AI — attivazione controllata della separazione per reparto

**Regola:** non abilitare la modalità reparto su un'organizzazione reale finché la matrice delle risorse e tutti i percorsi applicativi non sono verificati.

## Modello dati

- organization_units: reparti/unità attivi dell'organizzazione.
- membership_units: assegnazioni esplicite utente-reparto.
- documents, appointments, qr_shares e audit_events: reparto associato quando applicabile.
- Il controllo server-side usa la RPC can_access_resource_department perché service_role bypassa RLS.
- Le organizzazioni esistenti restano organization-wide per default.

## Sequenza di rollout

1. Inventariare tutti i reparti e i codici ufficiali forniti dall'ente.
2. Verificare identità e membership attive di ogni operatore.
3. Approvare e registrare le assegnazioni reparto con un amministratore dell'ente.
4. Associare ogni documento, appuntamento, QR e record operativo al reparto corretto.
5. Individuare record storici senza reparto: non assegnarli automaticamente e non dedurre il reparto dal nome o dal contenuto clinico.
6. Completare i test cross-reparto con utenti di prova e dati sintetici.
7. Verificare MFA aal2 per ogni utente pilota.
8. Eseguire un collaudo con il referente IT, il DPO e il responsabile sanitario dell'ente.
9. Abilitare la modalità reparto solo dopo approvazione scritta e piano di rollback verificato.

## Comportamento fail-closed

CRM, preventivi e calendari senza un reparto verificabile vengono negati agli utenti non amministratori in modalità reparto. Questo è intenzionale: non trasformare un dato senza reparto in un accesso a tutta l'organizzazione. Le API non devono restituire record non verificati né rimuovere appuntamenti esterni solo perché non visibili all'utente.

## Criteri di accettazione

- accesso consentito solo al reparto assegnato;
- accesso negato a un altro reparto;
- accesso negato a un record senza reparto;
- accesso negato con membership sospesa o rimossa;
- diniego se la RPC è indisponibile;
- log audit attribuiti al reparto corretto;
- file privati e contenuti estratti non raggiungibili tramite URL pubblici;
- QR revocabile e sessione paziente invalidata;
- MFA attiva per ogni operatore.

Non usare dati sanitari reali durante il collaudo iniziale. Il passaggio a produzione richiede le approvazioni legali, tecniche e contrattuali dell'ente.
