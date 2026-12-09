# Deploy Cloudflare e watchdog Radar Italia

## Next.js su Cloudflare
L'adapter ufficiale `@opennextjs/cloudflare` produce un Worker Cloudflare compatibile con Next.js App Router. La documentazione Cloudflare aggiornata al 12 ottobre 2026 indica OpenNext per mantenere app Next.js esistenti, ma raccomanda Workers (e vinext per nuovi progetti). **OpenNext SSR non va pubblicato come sito statico Pages**: la destinazione corretta per App Router SSR/ISR è Cloudflare Workers. Il dominio può essere gestito da Cloudflare; non configurare Vercel.

Configurazione presente: `wrangler.toml`, comandi `npm run cf:build`, `npm run preview`, `npm run deploy`. Prima del deploy collegare il progetto Cloudflare e impostare i segreti:
- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (solo GitHub Actions/Worker secret, mai NEXT_PUBLIC)
- `REVALIDATE_SECRET` (Worker secret usato dall'endpoint protetto `/api/revalidate`)
- `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` per deploy CI, se usato.

Da terminale, dopo aver autenticato Wrangler: `npm run cf:build`, `npm run preview`, `npm run deploy`.

## Watchdog
Workflow `.github/workflows/watchdog-normativo.yml`: controlli giornalieri alle 04:00 e 14:00 UTC. Richiede i GitHub Actions secrets `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`. Applica tutte le migration `001`–`016`, in particolare `202612090015_watchdog_normativo.sql` e `202612090016_regimi_ticket_territoriali.sql`.

Il watcher normativo registra una variazione di pagina come evento `ufficiale_da_aggiornare`; non prova a dedurre automaticamente che sia una nuova legge e non cambia tariffe/formule. L'evento va confrontato con l'atto ufficiale e validato da un revisore. Il watcher tariffario riusa i controlli di fonte/licenza/robots/checksum già presenti.

## Limiti da completare prima del lancio
- Applicare tutte le migration Supabase e creare i secrets nel nuovo progetto dedicato.
- Il Watchdog ora controlla anche le 21 raccolte legislative territoriali collegate da Normattiva, oltre alle fonti nazionali. Restano da collegare i singoli BUR e i portali salute regionali con feed specifici, dove disponibili: la pagina di raccolta legislativa non equivale a un feed BUR né prova l'aggiornamento delle delibere ticket.
- Verificare il modello di cache effettivo delle pagine: l'endpoint `/api/revalidate` è presente e invalida il layout radice, ma non può aggiornare dataset non collegati alle cache/tag del sito.
- Eseguire build e preview in ambiente con accesso a npm; il commit da solo non certifica un build verde.
- Le 21 articolazioni territoriali e i 21 capoluoghi sono configurati; i dati regionali (delibere ticket, esenzioni e prezzi) restano da verificare/importare, non sono stati inventati.
