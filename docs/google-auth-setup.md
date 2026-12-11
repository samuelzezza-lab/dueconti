# Attivazione accesso Google per Samuel

Il codice dell'applicazione include il flusso OAuth Google con PKCE. Il pulsante resta disabilitato finché Supabase non segnala che il provider Google è attivo.

## 1. Crea le credenziali Google

1. Apri Google Cloud Console: https://console.cloud.google.com/
2. Crea o seleziona un progetto.
3. Configura la schermata di consenso OAuth.
4. Crea un ID client OAuth di tipo **Applicazione web**.
5. Inserisci questo URI tra gli URI di reindirizzamento autorizzati:

   `https://cetoufgylarhsvjbmbxb.supabase.co/auth/v1/callback`

6. Copia ID client e secret client.

## 2. Attiva Google in Supabase

Nel progetto Supabase `cetoufgylarhsvjbmbxb`:

1. Apri **Authentication → Sign In / Providers → Google**.
2. Attiva Google.
3. Incolla Client ID e Client Secret creati su Google.
4. Salva.

Non inserire il Client Secret nel repository GitHub o nel codice del browser.

## 3. Configura gli indirizzi di ritorno

In **Authentication → URL Configuration** imposta:

- Site URL: `https://prezzospesa.it`
- Redirect URL consentito: `https://prezzospesa.it/area-utente`
- Per sviluppo locale, se necessario: `http://localhost:3000/area-utente`

La registrazione email, la conferma dell'indirizzo e il recupero password tornano all'Area utente.

## 4. Verifica

1. Apri `https://prezzospesa.it/area-utente`.
2. Verifica che il pulsante Google sia attivo.
3. Prova un accesso Google e controlla che il ritorno avvenga su `/area-utente`.
4. Prova registrazione email, conferma e recupero password.

Il pulsante Google dell'applicazione controlla lo stato del provider tramite `/auth/v1/settings`: se Google non è abilitato, rimane disattivato e mostra il motivo.
