# WorkPilot AI — inventario Edge Functions e ambienti condivisi

Verifica effettuata il 18 dicembre 2026 tramite i due progetti Supabase collegati. I riferimenti non sono ancora associati con certezza a produzione e staging.

## Progetto Supabase `eivmktaoxyynjhhwmeri`

Il progetto è ACTIVE_HEALTHY e contiene 15 Edge Functions attive, tutte appartenenti a servizi preesistenti (Portale Italia, radar prezzi, quiz universitari e booking), non a WorkPilot/Sanità360:

| Funzione | verify_jwt |
|---|---:|
| pi-product-price-worker | false |
| university-flashcards | false |
| radar-collector | false |
| pi-product-alert-worker | false |
| portale-engine-api | true |
| portale-booking-receipt | true |
| portale-booking-intake | true |
| radar-worker | true |
| portale-engine-worker | false |
| energia-open-data-import | true |
| radar-api | true |
| portale-engine-notify-worker | false |
| portale-booking-worker | false |
| energia-radar-api | true |
| university-quiz | false |

L'ispezione del codice di `portale-engine-worker` conferma che, pur avendo `verify_jwt=false`, richiede un segreto worker verificato server-side tramite RPC prima di eseguire il lavoro. Questo controllo puntuale non costituisce una verifica di tutte le altre funzioni pubbliche.

## Progetto Supabase `cetoufgylarhsvjbmbxb`

Il progetto è ACTIVE_HEALTHY e contiene 4 Edge Functions attive, tutte preesistenti e non specifiche di WorkPilot:

| Funzione | verify_jwt |
|---|---:|
| fuorisede-discover-city-events | false |
| samuel-username-auth | false |
| samuel-session-check | false |
| samuel-home-access | false |

Il codice di `samuel-home-access` restituisce HTTP 410 e dichiara la funzione disabilitata. Le altre funzioni richiedono un audit individuale prima di poter essere considerate sicure o dismesse.

## Decisioni di sicurezza

- Non è stata modificata o disattivata alcuna Edge Function preesistente: potrebbero servire ad altri prodotti attivi.
- Nessuna Edge Function WorkPilot/Sanità360 dedicata risulta nell'inventario attuale.
- I due progetti non possono ancora essere considerati ambienti WorkPilot isolati solo perché hanno database distinti: contengono dati, migrazioni e servizi di più prodotti.
- Prima di usare questi progetti per dati sanitari reali occorre approvare un inventario di titolarità, funzioni, scheduler, segreti, storage, backup, log e responsabilità. La soluzione preferibile è un progetto Supabase dedicato per WorkPilot, con costo e piano verificati prima di crearlo.
- Non rimuovere funzioni o migrazioni legacy senza prima verificare dipendenze, scheduler e titolarità.

## Esito

L'inventario è una nuova evidenza di rischio di separazione, non un finding di vulnerabilità confermata. Lo stato resta NO-GO per dati sanitari reali e per la dichiarazione di isolamento completo.
