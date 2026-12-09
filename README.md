# Radar Italia — fase 1
Sito gratuito italiano, mobile-first, basato su fonti documentate. Prima fase: schema Supabase e pagina interattiva /confronto con valori DEMO inventati e dichiarati.

## Stack
Next.js App Router 16.5.1 · TypeScript · Tailwind CSS 4.3.3 · Supabase PostgreSQL · Vercel.

## Avvio
Richiede Node.js 20.9+ e npm.
```bash
npm install
npm run dev
```
Apri http://localhost:3000.

## Database
Applicare prima `supabase/migrations/202612090001_init_radar.sql` a un progetto Supabase dedicato a Radar Italia. Non riutilizzare database di SMLQUIZ o di altri prodotti. Il seed in `supabase/seed.sql` contiene valori inventati e non deve essere presentato come reale.

## Variabili
Copiare `.env.example` in `.env.local`. Le chiavi Supabase verranno configurate dopo aver creato il progetto dedicato. La service role key non deve mai essere esposta nel browser o in variabili NEXT_PUBLIC.

## Test e build
```bash
npm run typecheck
npm test
npm run build
```

## Dati
Nessun dato mancante viene trasformato in zero. Ogni numero demo è etichettato. Prima di importare dati ufficiali verificare fonte, licenza, periodo, definizione dell'indicatore e metodologia.

## Stato
- Schema SQL e RLS: predisposti, non ancora applicati a un progetto dedicato.
- /confronto: interattivo con dati demo.
- Dati reali: non ancora caricati.
- Deploy Vercel: da collegare e verificare.
