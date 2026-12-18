# WorkPilot AI — identità aziendale, SSO e MFA

**Stato: preparazione tecnica; SSO enterprise non configurato.** Non dichiarare SAML, OIDC, SCIM o MFA enterprise attivi finché non sono configurati e collaudati con un identity provider reale.

## Architettura prevista

- Supabase Auth resta il verificatore della sessione applicativa. Ogni Route Handler continua a verificare il token con `auth.getUser(token)` e la sessione attiva contro `auth.sessions`.
- Per un ente con identity provider aziendale, usare un'integrazione SSO supportata dal piano e dal progetto Supabase effettivi. Preferire SAML 2.0 quando l'ente fornisce metadata SAML; valutare OIDC solo se il provider scelto lo supporta end-to-end.
- L'identità SSO deve essere collegata a un account applicativo tramite subject immutabile e issuer. Non usare email come chiave primaria di autorizzazione.
- L'accesso a organizzazione, reparto e risorsa deriva sempre dalle membership nel database, mai da un claim di gruppo non verificato o dal body della richiesta.
- Gli attributi di reparto/gruppo dell'IdP sono segnali di provisioning: devono essere mappati a membership approvate e revocabili nel database. Non assegnare permessi clinici automaticamente sulla base di un nome gruppo.
- Richiedere MFA per owner, amministratori, sicurezza, esportazione audit e accesso privilegiato. Se il livello MFA non è dimostrabile nella sessione, l'operazione privilegiata deve essere negata. Il backend WorkPilot verifica `aal2` solo dopo `auth.getUser(token)` e applica il requisito quando `mfa_required=true` oppure `access_scope=department`; errori o organizzazioni non verificabili producono un diniego.
- Provisioning/deprovisioning: SCIM se disponibile e contrattualmente supportato; in alternativa provisioning amministrativo con invito monouso, email verificata, approvazione e revoca immediata. Non dichiarare SCIM attivo finché non esistono endpoint, autenticazione, audit e test.
- Logout e revoca: mantenere il controllo sessione attivo già implementato; il deprovisioning deve sospendere la membership e revocare tutte le sessioni applicative dell'utente.

## Dati necessari dall'ente per un collaudo SSO

1. Nome del provider e protocollo richiesto (SAML 2.0 oppure OIDC).
2. Metadata URL/XML o issuer, endpoint e certificato pubblico; mai inviare password o chiavi private.
3. Domini email verificati e regole di assegnazione utenti.
4. Attributo subject immutabile e attributi gruppo/ruolo che l'ente intende fornire.
5. Policy MFA e durata sessione.
6. URL callback/ACS da registrare e ambiente di test.
7. Referente IAM/IT e approvazione del responsabile sicurezza dell'ente.

## Collaudo obbligatorio

- login SSO riuscito con utente autorizzato;
- rifiuto issuer, audience, firma, nonce, state o scadenza non validi (gestiti dal provider);
- rifiuto utente senza membership attiva;
- rifiuto membership sospesa/rimossa anche con sessione non ancora scaduta;
- MFA obbligatoria per operazioni privilegiate; test con sessione `aal1`, `aal2`, token con subject errato e lookup organizzazione non disponibile;
- test di logout, revoca e deprovisioning;
- test cross-tenant e cross-department;
- audit di login, logout, provisioning, revoca e modifiche ai ruoli senza registrare token o assertion.

## Limite attuale

Il progetto usa Supabase Auth email/password con verifica email. È stato aggiunto un punto di accesso SSO condizionato dalla variabile pubblica di build `NEXT_PUBLIC_MEDORA_ENTERPRISE_SSO_ENABLED=true`; il dominio viene richiesto all'utente e il client avvia `signInWithSSO`. La funzione resta nascosta finché il flag non è attivato. Non sono presenti metadata SAML/OIDC di un ospedale, dominio verificato dell'ente, configurazione SSO lato Supabase, mapping gruppi o provisioning SCIM. Il controllo server-side `aal2` e il vincolo DB che impedisce la modalità department senza MFA sono implementati; restano da configurare e collaudare l'enrollment dei fattori MFA per ogni operatore e le policy del tenant reale. Queste integrazioni richiedono l'identity provider e la collaborazione dell'ente; non possono essere completate inventando endpoint o certificati.
