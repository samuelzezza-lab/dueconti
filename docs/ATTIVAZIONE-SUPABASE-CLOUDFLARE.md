# Attivazione Radar Italia — Supabase e Cloudflare

## Supabase dedicato
1. Crea un nuovo progetto Supabase chiamato `Radar Italia` nella regione EU.
2. Non riutilizzare i progetti Supabase di SMLQUIZ o altri prodotti.
3. Copia il Project Ref dalla pagina Project Settings → General.
4. Abilita il collegamento Supabase in ChatGPT tramite OAuth, oppure configura i secrets GitHub per i workflow.
5. Non inviare mai nel testo della chat access token, service-role key o password database.

## GitHub Actions secrets
Repository: `samuelzezza-lab/dueconti` → Settings → Secrets and variables → Actions.

Obbligatori per Watchdog e moderazione:
- `SUPABASE_URL`: URL API del nuovo progetto.
- `SUPABASE_SERVICE_ROLE_KEY`: secret key server-side del nuovo progetto; mai prefisso NEXT_PUBLIC.
- `ADMIN_SECRET`: password forte per l'area moderazione.
- `REVALIDATE_SECRET`: token condiviso con Cloudflare Worker.
- `CLOUDFLARE_REVALIDATE_URL`: URL pubblico del route `/api/revalidate`.
- `NEXT_PUBLIC_SUPABASE_URL`: stesso URL, usato dalle pagine pubbliche.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: publishable/anon key pubblica.

Per eseguire migrazioni dalla CLI in GitHub Actions aggiungere anche:
- `SUPABASE_ACCESS_TOKEN`: access token personale Supabase, conservato solo nei secrets.
- `SUPABASE_PROJECT_REF`: Project Ref del progetto Radar.
- `SUPABASE_DB_PASSWORD`: password database, conservata solo nei secrets.

## Migrazioni
Le migrazioni SQL sono in `supabase/migrations`, numerate da `202612090001` a `202612090021`. Non eseguirle sui progetti esistenti di altri prodotti. Prima di importare i dati, applicarle in ordine sul nuovo progetto e verificare tabelle, RLS e grants.

## Cloudflare
1. Crea un'app Cloudflare Workers chiamata `radar-italia` e collega il repository GitHub `samuelzezza-lab/dueconti` oppure usa Wrangler.
2. Per Next.js App Router con SSR usare Cloudflare Workers + `@opennextjs/cloudflare`, non Pages static export.
3. Imposta i secrets/vars del Worker: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_SECRET`, `REVALIDATE_SECRET`, `NEXT_PUBLIC_SITE_URL`.
4. Comandi: `npm install`, `npm run cf:build`, `npm run preview`, `npm run deploy`.
5. Imposta `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` in GitHub solo se il deploy viene eseguito da Actions.

## Watchdog
Il workflow `.github/workflows/watchdog.yml` gira alle 04:00 e 14:00 UTC. I feed dei singoli enti sono opzionali e devono essere configurati con URL ufficiali e ID fonte verificata. I cambi di pagina generano allerta per revisione umana: non aggiornano automaticamente tariffe o regole ticket.
