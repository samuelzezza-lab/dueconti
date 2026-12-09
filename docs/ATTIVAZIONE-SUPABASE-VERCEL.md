# Attivazione Radar Italia — checklist rapida

## 1. Nuovo progetto Supabase
Crea un progetto dedicato a Radar Italia (non riutilizzare database di altri prodotti). In **Project Settings → API** copia:
- Project URL → `NEXT_PUBLIC_SUPABASE_URL`
- anon/public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- service_role/secret key → `SUPABASE_SERVICE_ROLE_KEY` (solo server, mai `NEXT_PUBLIC_`, mai Git)

Genera un segreto casuale lungo per `CRON_SECRET` (es. `openssl rand -base64 48`).

## 2. Migrazioni 001–007
Nel repository, da terminale:
```bash
npm install
npx supabase login
npx supabase link --project-ref IL_TUO_PROJECT_REF
npx supabase db push
```
`supabase db push` applica tutte le migrazioni locali non ancora registrate, in ordine cronologico, incluse 001–007. Prima controlla con `npx supabase migration list`. In alternativa, apri SQL Editor e incolla i sette file in ordine 001→007, uno alla volta; non usare entrambe le procedure.
Dopo l'applicazione controlla che i GRANT delle migrazioni 004–007 siano riusciti. La service role key bypassa RLS e deve restare server-side.

## 3. Vercel
Project → Settings → Environment Variables. Inserisci per Production (e Preview solo se serve):
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CRON_SECRET`
- `RADAR_DEMO_MODE=true` finché i dati reali non sono stati verificati e pubblicati.

Non configurare ancora URL watcher regionali/privati se non sono URL diretti CSV/JSON verificati e compatibili con lo schema. I watcher saltano le fonti non configurate.

## 4. Fonti e primo import
Registra prima in `fonti` le fonti con URL, licenza, titolare, formato e stato `verificata` (il runner attuale richiede esattamente questo stato; l'affidabilità dei record usa invece `ufficiale`). Copia gli ID restituiti in:
- `RADAR_SOURCE_BANCADITALIA_ID`
- `RADAR_SOURCE_ISTAT_ID`

Imposta sul terminale locale le stesse variabili Supabase e gli ID fonte, quindi:
```bash
npm run import:reali
```
Per controllare senza scrivere:
```bash
npm run import:reali -- --dry-run
```
Il comando scarica i file grezzi ufficiali in `data/reali/raw/` e importa i CSV normalizzati Banca d'Italia + ISTAT. I file Ministero Salute CSV, Giustizia XLSX e ISTAT XLSX vengono conservati grezzi: non sono trasformati in record senza mapping di colonne verificato.

## 5. Deploy
Dopo aver salvato le variabili Vercel, esegui Redeploy. Verifica build, endpoint `/api/watchdog` con `Authorization: Bearer <CRON_SECRET>` e i log Supabase `import_batch`. Non disattivare la modalità demo finché non esistono dati reali controllati per ciascuna sezione.

## Attenzione ai limiti del Batch 1
- Banca d'Italia pubblica le medie 2024 per conti tradizionali (101,1 €), online (30,6 €), postali (71,6 €) e media ponderata (85,3 €); non pubblica la mediana per categoria nel rapporto. Non visualizzare una mediana inventata.
- ISTAT 2023/24 pubblica 31,6 posti disponibili ogni 100 bambini 0-2 anni e circa 378.500 posti nazionali. Il totale approssimativo è conservato come testo, non convertito in numero esatto.
- Il dataset Ministero Salute scaricabile è anagrafico, non un dataset dei tempi d'attesa.
- La pagina DG-Stat dichiara XLSX per gli indicatori; la conversione e il mapping per ufficio/materia vanno verificati prima di importare.
- Il catalogo dati.gov.it riporta un dataset tempi d'attesa ASL VCO in CSV/JSON, ma il link diretto e la compatibilità con le classi di priorità non sono ancora validati. Non attivare come feed ufficiale automatico prima di tale verifica.
