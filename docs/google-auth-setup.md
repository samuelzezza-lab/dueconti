# Attivazione accesso Google per Samuel

Il codice dell'applicazione include il flusso OAuth Google con PKCE. Il pulsante Google è sempre visibile: resta disabilitato durante il controllo o se il provider non risulta attivo, e mostra un messaggio esplicativo. L'accesso email resta disponibile.

## 1. Crea le credenziali Google

1. Apri Google Cloud Console: https://console.cloud.google.com/
2. Crea o seleziona un progetto.
3. Configura la schermata di consenso OAuth.
4. Crea un ID client OAuth di tipo **Applicazione web**.
5. Inserisci come origine JavaScript autorizzata:
   - `https://prezzospesa.it`
   - `https://www.prezzospesa.it` (solo se il dominio www resta attivo)
6. Inserisci questo URI tra gli URI di reindirizzamento autorizzati:
   `https://cetoufgylarhsvjbmbxb.supabase.co/auth/v1/callback`
7. Copia ID client e secret client.

## 2. Attiva Google in Supabase

Nel progetto Supabase `cetoufgylarhsvjbmbxb`:

1. Apri **Authentication → Sign In / Providers → Google**.
2. Attiva Google.
3. Incolla Client ID e Client Secret creati su Google.
4. Salva.

Non inserire il Client Secret nel repository GitHub o nel codice del browser.

## 2-bis. Collega i due progetti Supabase nel Worker

Samuel usa due progetti separati, che non vanno confusi:

- **Account, Auth, Finanze e Coinquilini:** `cetoufgylarhsvjbmbxb`
- **Catalogo universitario, quiz e flashcard:** `eivmktaoxyynjhhwmeri`

Il progetto universitario verifica i token sul progetto Auth tramite `samuel-session-check`; non deve emettere una seconda identità.

Nel Worker Cloudflare `fudget`, configura le variabili:

- `NEXT_PUBLIC_SAMUEL_AUTH_SUPABASE_URL` = `https://cetoufgylarhsvjbmbxb.supabase.co`
- `NEXT_PUBLIC_SAMUEL_AUTH_SUPABASE_ANON_KEY` = publishable key del progetto Auth (quella pubblica già usata dal codice)
- `SAMUEL_AUTH_SUPABASE_URL` = `https://cetoufgylarhsvjbmbxb.supabase.co`
- `SAMUEL_AUTH_SUPABASE_SERVICE_ROLE_KEY` = service-role/secret key del progetto Auth, solo come secret server-side

Non impostare queste variabili con URL o chiavi del progetto universitario. Non mettere mai una service-role/secret key in una variabile `NEXT_PUBLIC_`.


## 3. Configura gli indirizzi di ritorno

In **Authentication → URL Configuration** imposta:

- Site URL: `https://prezzospesa.it`
- Redirect URL consentiti:
  - `https://prezzospesa.it/area-utente`
  - `https://www.prezzospesa.it/area-utente` (solo se usi www)
  - `http://localhost:3000/area-utente` (solo per sviluppo)

La registrazione email, la conferma e il recupero password tornano all'Area utente. Il codice gestisce sia il ritorno OAuth PKCE sia i link email con token hash.

## 4. Email in produzione e protezione password

- In Supabase configura un provider SMTP personalizzato e verifica il dominio mittente (SPF/DKIM) prima di aprire le registrazioni al pubblico. Il servizio email predefinito è pensato per test e ha limiti di invio.
- Mantieni attiva la conferma dell'indirizzo email.
- Il sito richiede password di almeno 10 caratteri. Il controllo viene applicato anche dal flusso di registrazione del sito.
- La protezione contro password già compromesse tramite HaveIBeenPwned è una funzione Supabase disponibile sui piani Pro e superiori: se il progetto è sul piano Free, l'avviso del Security Advisor non può essere eliminato da una modifica al codice.


## 5. Verifica finale

1. Apri `https://prezzospesa.it/area-utente`.
2. Verifica che il pulsante Google sia attivo.
3. Prova un accesso Google e controlla che il ritorno avvenga su `/area-utente`.
4. Prova registrazione email, conferma, login e recupero password.
5. Verifica che dopo il logout l'account non resti utilizzabile nelle altre schede.

Il pulsante controlla lo stato del provider tramite `/auth/v1/settings`. Se Google non è attivo, rimane disabilitato e spiega che la configurazione Supabase deve essere completata.
