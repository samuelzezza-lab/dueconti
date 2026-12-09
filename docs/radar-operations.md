# Gestione operativa del Radar

## Prima di abilitare una fonte
1. Verificare che la fonte sia ufficiale e che i termini consentano acquisizione automatica e riuso commerciale.
2. Aggiornare `fonti.riuso_commerciale` al valore controllato `consentito` solo dopo la verifica documentata.
3. Registrare un endpoint HTTPS ufficiale in `radar_fonti.configurazione.url`; l'host deve coincidere con quello della fonte oppure comparire in `host_autorizzati`.
4. Definire `percorso_elementi` e la mappatura dei campi senza ambiguità.
5. Iniziare con `verifica_automatica=false`: gli aggiornamenti finiscono in revisione.
6. Abilitare la verifica automatica solo dopo controlli di accuratezza, frequenza, identità dell'operatore e unità di misura.
7. Attivare `radar_fonti.abilitata=true` e verificare `radar_controlli` dopo i primi cicli.

## Mappatura JSON supportata
- `operatore_servizio_id`: UUID di un'offerta già verificata.
- `prezzo`, `prezzo_min`, `prezzo_max`: importi numerici in EUR.
- `tipo_prezzo`, `regime`: tipo e regime della tariffa.
- `data_disponibilita`: data ISO 8601 della prima disponibilità dichiarata.
- `slot_id`, `slot_inizio`, `slot_fine`, `slot_stato`: chiave e intervallo del singolo appuntamento.
- `disponibilita_reale_confermata=true`: solo se il feed descrive davvero slot prenotabili e aggiornati.

## Stati e qualità
- Le osservazioni non verificate non generano notifiche.
- Le date aggregate di report non devono essere mappate come slot.
- Un prezzo "da" non va confrontato come prezzo fisso.
- Ogni feed deve avere controlli su duplicati, variazioni anomale, valori fuori scala e scadenza.
- La prenotazione resta sul canale ufficiale dell'operatore; il Radar non acquisisce credenziali utente e non prenota autonomamente.

## Notifiche
Attualmente il canale in-app è attivo. La pagina Radar controlla gli eventi ogni 60 secondi quando resta aperta. Email e Web Push in background richiedono un provider, chiavi e consenso dedicati e non devono essere attivati con credenziali di test.
