# Flusso

Flusso è una piattaforma SaaS multi-verticale per professionisti e imprese con Partita IVA. Centralizza richieste provenienti da telefono e canali digitali, consente al titolare di approvare appuntamenti, sopralluoghi, interventi, consulenze e preventivi, e coordina agenda, comunicazioni e istruzioni pre-servizio.

## Principi di prodotto

- Un unico core multi-tenant, configurabile per settore.
- L'assistente telefonico si dichiara sempre come AI.
- Le richieste restano in attesa di approvazione umana per impostazione predefinita.
- Nessuna disponibilità, conferma, tariffa o istruzione viene inventata.
- Google Calendar è il calendario esterno di riferimento del professionista, collegato con OAuth e permessi incrementali.
- I dati dei tenant sono isolati lato database e server.
- Le demo non devono ricevere dati reali.

## Stato implementazione

La dashboard e alcune funzioni di anteprima sono dimostrative. Il client server-side Google Calendar e lo schema dati preparatorio sono nel repository, ma OAuth end-to-end, autenticazione tenant, database dedicato, sincronizzazione, telefonia, SMS/WhatsApp, QR sicuro e pagamenti non sono ancora attivi. Non presentare queste integrazioni come disponibili fino al completamento e al test dei flussi reali.

## Documentazione

- [Flusso prodotto e stati richiesta](docs/FLUSSO-PRODUCT-STATUS-AND-BOOKING-FLOW.md)
- [Privacy, sicurezza e conformità](docs/COMPLIANCE-PRIVACY-AND-SAFETY-BASELINE.md)
- [Google Calendar e integrazioni](docs/GOOGLE-CALENDAR-AND-INTEGRATIONS.md)
- [Schema SQL preparatorio Flusso](docs/sql/flusso/20261212000100_flusso_multi_tenant_calendar.sql)

## Separazione ambienti

Il database Flusso deve essere un progetto Supabase dedicato, distinto dal database Samuel già presente. La proposta SQL Flusso è conservata in `docs/sql/flusso` e non viene applicata automaticamente dalle migration esistenti.

Il Worker Cloudflare esistente si chiama `fudget`. Non dichiarare un deploy completato senza verificare il deployment Cloudflare e il dominio effettivo. Non inserire credenziali, token OAuth o chiavi di cifratura nel repository.

## Sviluppo e verifica

Richiede Node.js 22.

- `npm install`
- `npm run dev`
- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run cf:build`

Una build verde non equivale a una pubblicazione né a una certificazione di conformità.
