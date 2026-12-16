# Collegamento backend Sanità360 AI

La Route Handler POST /api/medora/ai è il punto di accesso server-side al gateway privato. Verifica il token Supabase con Auth, legge i ruoli dallo schema medora, risolve lo studio dal database e applica i permessi prima di invocare il runtime privato.

## Database

Due progetti Supabase distinti sono stati predisposti: eivmktaoxyynjhhwmeri e cetoufgylarhsvjbmbxb. Lo schema applicativo si chiama medora per compatibilità con il codice attuale. Le due basi devono restare separate e non devono condividere credenziali o dati.

## Variabili server-side

- MEDORA_SUPABASE_URL
- MEDORA_SUPABASE_ANON_KEY
- MEDORA_SUPABASE_SERVICE_ROLE_KEY
- MEDORA_AI_MODE=private
- MEDORA_AI_BASE_URL
- MEDORA_AI_ALLOWED_HOSTS
- MEDORA_AI_MODEL
- MEDORA_AI_API_KEY
- MEDORA_AI_TIMEOUT_MS=25000

Le chiavi vanno configurate solo come secrets server-side. La service-role key non deve mai essere inviata al browser.

## Stato

Il database è predisposto, ma il gateway AI non è attivo finché non vengono configurati il runtime privato, il modello, le credenziali e i test di sicurezza. Ogni risposta AI richiede revisione umana. Nessun dato sanitario reale.