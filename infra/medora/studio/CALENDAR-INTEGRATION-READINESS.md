# Sanità360 — readiness delle quattro integrazioni Agenda

Aggiornamento: 19 dicembre 2026. Questo documento distingue il supporto previsto dal prodotto dalle connessioni realmente attive. Nessuna integrazione Agenda è attualmente dichiarata live o autorizzata per dati paziente.

## Perimetro deciso per il prodotto

Le quattro integrazioni esterne previste sono:

1. Google Calendar
2. Microsoft Outlook Calendar
3. GipoNext
4. AlfaDocs

Non dichiarare un provider "collegato" o "disponibile" finché OAuth/API, autorizzazioni, test con un account reale e gestione delle revoche non sono completati.

## Stato nel repository

| Provider | Codice presente | Credenziali/abilitazione | Stato operativo |
|---|---|---|---|
| Google Calendar | OAuth, refresh token, disponibilità e sincronizzazione eventi; token AES-256-GCM | Client OAuth, redirect URI HTTPS, chiave cifratura, scope minimi e collaudo provider | Codice e test automatici presenti; connessione live non verificata |
| Microsoft Outlook | OAuth, refresh token, disponibilità e sincronizzazione eventi; token AES-256-GCM | App registration, redirect URI HTTPS, chiave cifratura, scope minimi e collaudo provider | Codice presente; connessione live non verificata |
| GipoNext | Provider elencato nel contratto adapter; adapter OAuth/API non implementato | App integratore, approvazione/attivazione GipoNext e consenso utente | Non implementato |
| AlfaDocs | Provider elencato nel contratto adapter; adapter OAuth/API non implementato | Credenziali OAuth oppure API key autorizzata per archivio | Non implementato |

## GipoNext — requisiti ufficiali

- API REST v2 su HTTPS; documentazione OpenAPI ufficiale: https://api.giponext.it/swagger/docs/v2
- Autenticazione OAuth 2.0 / OpenID Connect con utente autenticato. Il flusso Client Credentials machine-to-machine non è supportato.
- Per le agende, richiedere soltanto gli scope strettamente necessari, in particolare `openid`, `offline_access` e `giponext.agenda`.
- Recuperare il tenant dell'utente da `GET /v2/userinfo`; ogni chiamata successiva deve essere limitata al tenant autorizzato.
- L'attivazione del servizio e le credenziali dell'applicazione richiedono il processo di onboarding/Account Manager GipoNext.
- Le API sono REST sincrone: non sono documentati webhook o WebSocket; l'eventuale aggiornamento deve usare polling conforme ai limiti del fornitore.

Fonti ufficiali:
- https://integrations.giponext.it/
- https://integrations.giponext.it/onboarding/getting-started
- https://integrations.giponext.it/specs/auth.html
- https://integrations.giponext.it/specs/faq

## AlfaDocs — requisiti ufficiali

- API HTTPS su https://app.alfadocs.com/api/; specifica OpenAPI: https://app.alfadocs.com/api.html
- La documentazione descrive sia API key per archivio (header `X-Api-Key`) sia OAuth 2.0.
- Per un prodotto multi-studio, preferire credenziali OAuth per studio/utente e non una chiave condivisa tra organizzazioni.
- La documentazione del portale sviluppatori indica che le credenziali OAuth per le applicazioni sono da richiedere ad AlfaDocs (`apps@alfadocs.com`) e sono legate al piano Elite.
- Gli endpoint appuntamenti espongono dati paziente e dettagli dell'evento: Sanità360 deve estrarre e conservare soltanto le fasce orarie necessarie alla disponibilità, senza memorizzare ID paziente, descrizioni cliniche o titoli originali.
- Non presumere che l'uso API sia gratuito: la documentazione riserva al fornitore la possibilità di applicare limiti o costi.

Fonti ufficiali:
- https://app.alfadocs.com/api.html
- https://developers.alfadocs.cloud/
- https://tutorial.alfadocs.com/gestione-delle-chiavi-api


## Evidenza tecnica aggiornata

- Test automatici presenti per cifratura/decrittazione token, chiavi non canoniche, integrità GCM, parsing delle credenziali, redirect HTTPS, OAuth state casuale/hash, scope richiesti, risposte provider limitate e gestione di errori/risposte malformate.
- Le route di connessione, callback, elenco connessioni e sincronizzazione applicano MFA e controlli server-side di studio/reparto; lo state OAuth è monouso, scade e viene legato alla sessione autenticata.
- Il codice non dimostra che le app OAuth siano registrate correttamente, che i contratti siano approvati o che un collegamento reale funzioni. Google e Microsoft restano non attivi finché il titolare non configura i segreti e completa test autorizzati.
- GipoNext e AlfaDocs non sono implementati: la loro presenza nell'elenco provider previsto non equivale a integrazione disponibile. L'eventuale accesso API richiede autorizzazione e condizioni del rispettivo fornitore.
- La sincronizzazione deve restare disabilitata per dati reali finché non sono completati DPA, minimizzazione, retention, test di revoca e collaudo end-to-end.

## Requisiti di implementazione prima del go-live

1. Implementare adapter separati per GipoNext e AlfaDocs, con test unitari su OAuth/API, refresh, scadenza, errori, timeout, limiti e revoca.
2. Associare ogni credenziale al singolo studio e al professionista che ha autorizzato il collegamento; nessun token globale multi-tenant.
3. Cifrare i token a riposo con chiave dedicata e non restituirli mai al client.
4. Richiedere scope minimi e consenso esplicito; non chiedere accesso a pazienti, referti, fatture o episodi clinici per una semplice sincronizzazione agenda.
5. Trasferire solo tipo generico e orari degli appuntamenti. Non inviare nomi, contatti, diagnosi, note o identificativi paziente.
6. Persistire solo gli intervalli occupati indispensabili; gestire disconnessione, revoca, cancellazione e sincronizzazione incrementale.
7. Testare con account e studi di prova autorizzati dal fornitore. Nessun test con dati reali di pazienti.
8. Attivare il provider nell'interfaccia soltanto dopo esito positivo dei test end-to-end e verifica contrattuale/privacy.

## Protezioni automatiche già implementate nel repository

- Nuovi avvii OAuth: massimo 5 tentativi per professionista e studio ogni ora.
- Sincronizzazione delle disponibilità e degli eventi: massimo 20 richieste per calendario collegato ogni ora.
- Le chiavi identificative salvate nel database sono HMAC, non identificativi grezzi.
- Se il servizio rate-limit non è disponibile, l'operazione viene bloccata (fail closed).
- Le soglie sono testate con PostgreSQL; non sostituiscono i limiti e le condizioni imposti dai provider esterni.

## Regola di sicurezza

Se le credenziali mancano, il consenso non è valido, il token è scaduto o il provider non conferma la disponibilità, Sanità360 deve fallire in modo chiuso: non mostrare la fascia come libera e non dichiarare completata la sincronizzazione.
