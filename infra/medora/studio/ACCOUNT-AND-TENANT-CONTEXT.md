# Medora Studio — account e isolamento tenant

**Stato: contratto applicativo implementato; collegamento a identity provider e database non ancora attivo.**

## Regole obbligatorie
- Il subject arriva esclusivamente da una sessione/token verificato da un identity provider.
- Ruolo, stato della membership e organizzazione provengono dal database, mai dal body della richiesta.
- Se un utente appartiene a un solo studio, il server può selezionarlo automaticamente.
- Se appartiene a più studi, deve selezionarne uno; il server verifica la membership prima di ogni operazione.
- Membership invitata, sospesa o rimossa non concede accesso.
- Ogni query su documenti, appuntamenti, QR e file deve essere vincolata all'organizzazione autorizzata.
- Autorizzazione applicativa e RLS/vincoli DB sono entrambi necessari.
- Nascondere un pulsante nella UI non costituisce una misura di sicurezza.

## Ruoli
| Ruolo | Accesso |
|---|---|
| Proprietario | Tutte le funzioni e gestione proprietari |
| Amministratore | Gestione studio e collaboratori, esclusa la modifica del proprietario |
| Professionista | Documenti, pratiche, agenda e QR |
| Assistente | Operazioni operative autorizzate, senza gestione impostazioni |
| Sola lettura | Consultazione consentita |

## Integrazione ancora necessaria
1. Scegliere identity provider e regione/contratto.
2. Verificare firma, issuer, audience, expiry e revoca delle sessioni.
3. Implementare MembershipReader con query al database Medora Studio.
4. Applicare RLS su ogni tabella tenant e testare tentativi cross-tenant.
5. Collegare ogni Route Handler a resolveMedoraRequestContext.
6. MFA per ruoli privilegiati, inviti con token monouso, audit eventi e revoca sessioni.

Nessun dato sanitario reale deve essere inserito finché questi passaggi non sono completati e verificati.