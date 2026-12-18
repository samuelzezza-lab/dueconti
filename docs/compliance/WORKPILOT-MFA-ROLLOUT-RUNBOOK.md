# WorkPilot AI — runbook di attivazione MFA

**Stato:** procedura da collaudare nel tenant reale. Il codice non dimostra che gli operatori abbiano già registrato un secondo fattore.

## Comportamento implementato

- Il backend verifica il token con Supabase Auth prima di leggere il claim di assurance.
- Le operazioni protette richiedono aal2 se organizations.mfa_required=true oppure se access_scope='department'.
- Errori nel recupero dell'organizzazione, claim assente o subject non corrispondente comportano diniego.
- La migrazione 0065 impedisce che un'organizzazione in modalità reparto disattivi il requisito MFA.
- Il test di copertura controlla che gli endpoint autenticati Medora usino il controllo MFA.

## Procedura prima di un pilota

1. Creare un ambiente di collaudo separato dalla produzione.
2. Configurare il provider MFA nel progetto Supabase dell'ambiente.
3. Definire i fattori ammessi e la procedura di recupero account con il responsabile IAM dell'ente.
4. Registrare un secondo fattore per ogni account pilota.
5. Verificare che un token con aal1 venga rifiutato sulle operazioni protette.
6. Verificare che un token con aal2 venga accettato solo con membership attiva e permessi validi.
7. Verificare che logout, revoca sessione e sospensione membership interrompano l'accesso.
8. Conservare log di collaudo senza token, segreti o dati sanitari.

## Test obbligatori

- account senza secondo fattore;
- account con secondo fattore registrato ma sessione ancora aal1;
- sessione aal2;
- utente sospeso;
- utente rimosso;
- lookup organizzazione non disponibile;
- token con subject differente;
- recupero account e perdita del dispositivo MFA.

## Limiti e rollback

Non attivare access_scope='department' finché l'enrollment degli utenti non è stato completato e verificato. Il vincolo DB impedisce di disattivare MFA in modalità reparto: il rollback deve prima riportare l'organizzazione a un modello di accesso approvato e migrare le autorizzazioni, non aggirare il vincolo. Non chiedere mai agli operatori di inviare codici MFA, password o seed al team WorkPilot.
