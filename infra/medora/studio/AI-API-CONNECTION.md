# Collegamento backend Medora AI

La Route Handler `POST /api/medora/ai` è il punto di accesso server-side al gateway privato. Verifica il token Supabase con Auth, legge i ruoli dal solo schema `medora`, risolve il tenant dal database e applica i permessi prima di invocare il runtime privato.

## Variabili server-side obbligatorie

- `MEDORA_SUPABASE_URL`: URL del progetto Supabase dedicato esclusivamente a Medora.
- `MEDORA_SUPABASE_ANON_KEY`: chiave publishable/anon del medesimo progetto.
- `MEDORA_SUPABASE_SERVICE_ROLE_KEY`: chiave privilegiata, solo secret del server, mai esporla al browser.
- `MEDORA_AI_MODE=private`
- `MEDORA_AI_BASE_URL`: endpoint privato raggiungibile dal server Next.js.
- `MEDORA_AI_ALLOWED_HOSTS`: hostname esatto dell'endpoint.
- `MEDORA_AI_MODEL`
- `MEDORA_AI_API_KEY`
- `MEDORA_AI_TIMEOUT_MS=25000`

Il progetto Supabase deve essere nuovo e dedicato a Medora. Non usare il progetto storico di Samuel o SMLQUIZ. Prima di attivare il route occorre applicare le migration in `infra/medora/studio/migrations`, esporre lo schema `medora` in modo controllato e verificare grants, RLS e ruolo applicativo. La service-role key viene usata esclusivamente per leggere le membership dopo la verifica della sessione; non deve mai essere inviata al client.

## Richiesta

Inviare un token di sessione valido nell'header `Authorization: Bearer <access_token>` e un JSON con `task`, `organizationId`, `content` e, per la traduzione, `targetLanguage`. Il gateway accetta solo le attività amministrative definite nella policy. Ogni risposta richiede revisione umana.

## Stato

Route Handler implementato, non ancora attivabile finché non sono configurati un progetto Medora dedicato, le migration e il runtime privato. Nessun dato sanitario reale.
