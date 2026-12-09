# Radar Italia

Radar Italia è un progetto Next.js App Router per dati pubblici territoriali, sanità, costi e servizi. Hosting target: **Cloudflare Workers con @opennextjs/cloudflare**; non usare Vercel o Pages static export.

## Avvio locale
Node.js 22+. Eseguire `npm install`, copiare `.env.example` in `.env.local` e avviare `npm run dev`.

## Verifica e deploy Cloudflare
```bash
npm run typecheck
npm test
npm run build
npm run cf:build
npm run preview
npm run deploy
```
Configurazione: `wrangler.toml`, `open-next.config.ts`. Il workflow CI esegue typecheck, test, build Next.js e build OpenNext.

## Supabase
Usare un progetto Supabase dedicato Radar Italia; non riutilizzare i progetti di altri prodotti. Le migration in `supabase/migrations` vanno applicate in ordine (001–021). Le chiavi service-role e ADMIN_SECRET restano esclusivamente server-side. Consultare `docs/ATTIVAZIONE-SUPABASE-CLOUDFLARE.md`.

## Watchdog
Il workflow `.github/workflows/watchdog.yml` controlla fonti e dataset alle 04:00 e 14:00 UTC. Feed ufficiali e ID fonte vanno configurati solo dopo verifica di licenza, termini, URL e mapping. Le variazioni normative generano allerta per revisione umana; non cambiano automaticamente formule o tariffe.

## Import dati e coordinate
- `npm run sync:copertura-comuni`: associazioni ASL e strutture da anagrafica Ministero.
- `npm run geocode:comuni`: coordinate dei 100 Comuni tramite OpenStreetMap Nominatim, con rate limit.
- `npm run geocode:strutture`: geocodifica progressiva delle strutture sanitarie, solo quando Nominatim identifica una struttura sanitaria.
- `npm run seed:prestazioni` e `npm run import:tariffe-citta`: richiedono fonti verificate e licenze documentate.

## Regole di qualità
Un dato mancante non diventa mai zero. Prezzi e attese visibili pubblicamente devono essere verificati/approvati. Pagine SEO dettagliate entrano nella sitemap solo se esiste un record ufficiale reale. Le sponsorizzazioni sono etichettate e non alterano l'ordinamento naturale.
