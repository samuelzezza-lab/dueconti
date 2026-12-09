# Radar Italia — fase 1
Piattaforma italiana gratuita e mobile-first. Questa prima fase contiene lo schema Supabase e il confronto pubblico/privato con valori DEMO inventati, sempre dichiarati.

## Stack
Next.js App Router 16.5.1 · TypeScript · Tailwind CSS 4.3.3 · Supabase PostgreSQL · Vercel.

## Avvio locale
Richiede Node.js 20.9+ e npm.
```bash
npm install
cp .env.example .env.local
npm run dev
```
Apri http://localhost:3000.

## Supabase
Usare un progetto dedicato a Radar Italia: non riutilizzare database di SMLQUIZ o di altri prodotti.
Applicare in ordine:
1. `supabase/migrations/202612090001_init_radar.sql`
2. `supabase/migrations/202612090002_prestazioni_source_and_dedup.sql`
3. In ambiente di test, `supabase/seed.sql`.

Il seed contiene valori inventati e URL di esempio. Non pubblicarli come dati reali.

## Import CSV
Ogni riga deve contenere `fonte_url` HTTP(S).
```bash
node scripts/import-csv.mjs indicatori ./data/indicatori.csv --dry-run
SUPABASE_SERVICE_ROLE_KEY=... NEXT_PUBLIC_SUPABASE_URL=... node scripts/import-csv.mjs indicatori ./data/indicatori.csv
```
Tabelle ammesse: prestazioni, tempi_attesa, tariffe_ssn, prezzi_privati, indicatori, conti_bancari, professionisti. La chiave service role è esclusivamente server-side e non va mai esposta nel browser. Eseguire il dry-run prima di ogni importazione.

## Verifiche
```bash
npm run typecheck
npm test
npm run build
```
La CI GitHub esegue questi controlli a ogni push e pull request.

## Stato
- Schema SQL e RLS: predisposti, non ancora applicati al progetto dedicato.
- /confronto: interattivo con dati demo.
- Dati ufficiali: non ancora caricati.
- Supabase dedicato e deploy Vercel: da configurare e verificare.
