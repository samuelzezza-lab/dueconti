# Operator — Workspace operativo aziendale

Operator riunisce in un solo workspace tre flussi amministrativi. Il prodotto attuale è un **pilota operativo assistito**, non un agente AI autonomo.

## Reparti

- **Clinic Ops** — checklist amministrative e organizzative con scadenze, stati e note. Non inserire dati clinici o identificativi dei pazienti.
- **Incasso** — registro manuale delle fatture da monitorare, scadenze, stati di incasso e importazione CSV con anteprima, controlli e rilevamento duplicati. Non si collega alle banche e non esegue pagamenti.
- **Buyer** — richieste d'acquisto, registrazione e confronto dei preventivi ricevuti. L'approvazione è interna: non vengono inviati ordini.

## Funzioni condivise

- Anteprima pubblica senza account; accesso operativo con Supabase Auth email/password.
- Workspace aziendali con ruolo proprietario assegnato automaticamente alla creazione.
- Dati persistenti e separazione per workspace tramite RLS e FORCE RLS.
- Modifica di checklist, fatture, richieste e preventivi.
- Registro automatico delle modifiche, consultabile dai membri del workspace.
- Nessun invio email, pagamento, emissione di fatture, ordine a fornitori o modifica di sistemi esterni.

## Database

- Runtime primario: progetto Supabase `cetoufgylarhsvjbmbxb`.
- Progetto secondario già esistente: `eivmktaoxyynjhhwmeri`, mantenuto allineato come staging.
- Undici tabelle Operator, tutte con RLS attiva; le nuove tabelle dei reparti hanno anche FORCE RLS.
- Le migration applicate ai database sono versionate in `supabase/migrations`.

## Test

Seguire [la guida di test](docs/PILOT-TEST-GUIDE.md). Utilizzare esclusivamente dati sintetici o anonimizzati. Non inserire cartelle cliniche, referti, IBAN, fatture reali o dati personali di pazienti/clienti.

## Deployment

Il target resta il Worker Cloudflare esistente `fudget` sul dominio `prezzospesa.it`. Non viene creato un Worker alternativo e non viene modificata la configurazione del dominio. La pubblicazione non è considerata completata finché il workflow non esegue davvero il deploy e il dominio non viene verificato: i controlli CI possono essere verdi anche quando il rilascio viene saltato per credenziali Cloudflare mancanti.

## Limiti dichiarati

Non sono ancora presenti un provider AI, automazioni 24/7, scheduler, collegamenti bancari, emissione o invio di fatture, invio di email, ordini automatici, OCR documentale o integrazioni gestionali. Non presentare queste funzioni come già disponibili.
