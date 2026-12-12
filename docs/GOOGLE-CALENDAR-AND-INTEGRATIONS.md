# Integrazione Google Calendar e servizi Flusso

Stato: specifica implementativa e schema dati preparatorio. Nessuna credenziale Google è presente nel repository; nessuna connessione reale è attiva finché OAuth, autenticazione e segreti Cloudflare non vengono configurati e testati. Il database Flusso deve essere un progetto Supabase separato: non applicare mai queste tabelle al database esistente di Samuel.

## Comportamento prodotto

1. Il titolare accede a Flusso e crea la propria attività (tenant).
2. In Impostazioni > Calendari seleziona "Collega Google Calendar".
3. OAuth Google richiede solo gli scope strettamente necessari e mostra chiaramente quali permessi vengono concessi.
4. L'utente sceglie il calendario da usare; il default è "primary" solo dopo conferma esplicita.
5. Flusso legge gli impegni occupati e li usa per non proporre slot incompatibili. Non importa i dettagli degli eventi se è sufficiente il dato free/busy.
6. Una telefonata genera una richiesta. L'AI non crea eventi confermati.
7. Il professionista approva dalla inbox; solo allora Flusso ricontrolla disponibilità e conflitti, crea l'evento su Google Calendar e aggiorna lo stato.
8. Se Google rifiuta l'operazione o il calendario è irraggiungibile, la richiesta resta non confermata e il cliente non riceve una falsa conferma.
9. Modifiche o cancellazioni su Flusso sono sincronizzate con l'evento solo dopo autorizzazione. Le modifiche esterne al calendario aggiornano l'occupazione.
10. L'utente può disconnettere Google e revocare i permessi; i token vengono eliminati e i webhook disattivati.

## OAuth e protezione credenziali

- Authorization Code flow server-side; redirect URI esatta; state monouso casuale legato a sessione e tenant; protezione CSRF.
- `access_type=offline` per ricevere un refresh token e `include_granted_scopes=true`; non inviare segreti o token al browser.
- Autorizzazione incrementale: prima `calendar.calendarlist.readonly` + `calendar.events.freebusy` per selezionare il calendario e leggere soltanto gli intervalli occupati; chiedere `calendar.events` solo quando il titolare abilita la scrittura degli eventi dopo approvazione. La scelta finale va verificata in Google Cloud Console e nella verifica OAuth richiesta da Google.
- Cifrare il refresh token AES-256-GCM lato server con chiave Cloudflare secret; nonce/tag distinti; versionare la chiave e pianificare rotazione.
- Memorizzare solo ciphertext in `flusso_calendar_connections`; tabella non leggibile da utenti autenticati, accesso server-only.
- Nessun client secret, token, service-role key o encryption key in GitHub, nel bundle client, nei log o nelle analytics.
- Verificare issuer/audience/scopes e associare la connessione al tenant autenticato, mai al solo parametro inviato dal browser.

## Sincronizzazione

- FreeBusy per il controllo puntuale delle fasce; eventi inseriti solo dopo approvazione umana.
- Sincronizzazione incrementale con sync token; persistere il token e gestire il caso HTTP 410 (token non più valido) con full sync.
- Push notifications via Events.watch per accelerare gli aggiornamenti; i canali hanno scadenza, quindi rinnovo e riconciliazione periodica sono obbligatori.
- I webhook Google sono segnali di cambiamento, non contengono l'evento completo: leggere le risorse con la API e validare channel/resource identifiers.
- Usare un outbox interno e idempotency keys per evitare doppi invii; retry con backoff e dead-letter per errori permanenti.
- Prima della conferma eseguire un controllo conflitti aggiornato. L'evento esterno può comunque cambiare in parallelo: se insert/update fallisce, mantenere la richiesta in attesa e chiedere un nuovo orario.
- Memorizzare date in UTC e il fuso IANA del tenant; gestire ora legale e slot che attraversano cambi d'ora.

## Dati e permessi

- Un tenant per attività; un utente può appartenere a più tenant con ruoli owner/admin/operator/viewer.
- Ogni query applicativa filtra per tenant e RLS verifica membership nel database.
- OAuth connection e QR token sono server-only; RLS non concede accesso diretto agli utenti.
- Il calendario è selezionato dal titolare e può essere cambiato o scollegato.
- Non sincronizzare titolo/descrizione di eventi privati se basta sapere che lo slot è occupato.
- Audit di connessione, disconnessione, approvazione, modifica e cancellazione.
- Nessuna registrazione audio nell'MVP; minimizzazione dei dati nelle richieste.

## Moduli ancora da completare

- Autenticazione Supabase Auth e onboarding tenant con inviti team.
- API OAuth connect/callback/disconnect, token encryption, list calendars e test connessione.
- FreeBusy, creazione/aggiornamento/cancellazione eventi e sincronizzazione incrementale.
- Webhook Google watch e job periodico di rinnovo/riconciliazione.
- Inbox approvazioni server-backed, blocco slot atomico e audit.
- Provider Retell, WhatsApp Business, SMS e email transazionali con outbox, webhook firmati e template approvati.
- QR con token opaco/hash, scadenza/revoca e pagina cliente che non espone dati personali in URL.
- Stripe, piani, fatture e gestione abbonamento solo dopo avere definito condizioni commerciali e privacy.
- Test di sicurezza tenant isolation, OAuth CSRF/replay, token encryption, conflitti, retry e cancellazione dati.

## Segreti necessari per attivare i collegamenti

Da impostare come Cloudflare Worker secrets/variables, mai in file committati:
- `FLUSSO_GOOGLE_CLIENT_ID`
- `FLUSSO_GOOGLE_CLIENT_SECRET`
- `FLUSSO_GOOGLE_REDIRECT_URI`
- `FLUSSO_TOKEN_ENCRYPTION_KEY` (32 byte casuali, base64)
- `FLUSSO_SUPABASE_URL` (progetto Supabase dedicato a Flusso)
- `FLUSSO_SUPABASE_ANON_KEY`
- `FLUSSO_SUPABASE_SERVICE_ROLE_KEY` (solo server-side)
- `FLUSSO_SITE_URL`
- configurazione Supabase Auth URL e redirect allowlist.

Retell, Meta WhatsApp Business, provider SMS/email e Stripe richiedono credenziali e account separati. Le integrazioni non devono essere presentate come attive prima dei test end-to-end.

## Fonti tecniche

- Google OAuth web server: https://developers.google.com/identity/protocols/oauth2/web-server
- Google Calendar events watch: https://developers.google.com/workspace/calendar/api/v3/reference/events/watch
- Google Calendar incremental sync: https://developers.google.com/workspace/calendar/api/guides/sync
- Google Calendar FreeBusy: https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query
