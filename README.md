# Operator — AI Business Operator

Workspace operativo per piccole aziende e studi professionali. Il pilota riunisce tre reparti in un'unica area aziendale:

- **Clinic Ops** — checklist e pratiche amministrative, senza dati clinici.
- **Incasso** — attività di controllo scadenze e preparazione amministrativa.
- **Buyer** — richieste e attività di confronto fornitori.

## Versione pilota
- Accesso con email e password tramite Supabase Auth.
- Workspace aziendali con ruoli e isolamento tramite Row Level Security.
- Attività persistenti nel database, con creazione e aggiornamento dello stato.
- Tre attività dimostrative inserite alla creazione del workspace.
- Nessun provider AI o sistema esterno collegato: email, pagamenti, fatture e ordini non vengono inviati o modificati.

## Database
- Progetto primario pilota: `cetoufgylarhsvjbmbxb` (autenticazione e workspace).
- Progetto secondario esistente: `eivmktaoxyynjhhwmeri` (schema predisposto per staging isolato).
- Nessun terzo progetto creato.
- Le sette tabelle operative hanno RLS e FORCE RLS attivi in entrambi i database.

## Test aziendale
Seguire [la guida del pilota](docs/PILOT-TEST-GUIDE.md). Utilizzare esclusivamente dati fittizi o anonimizzati. Non inserire dati sanitari, contabili o personali reali.

## Deployment
Il Worker di test è separato e si chiama `operator-pilot`; il Worker esistente `fudget` e il relativo dominio non vengono modificati. Il workflow dedicato verifica la disponibilità delle credenziali Cloudflare prima di tentare il deploy.

## Stato e limiti
Questa versione serve a validare accesso, isolamento aziendale, persistenza delle attività e usabilità dei tre reparti. AI, import documenti, integrazioni gestionali, scheduler e azioni esterne richiedono implementazione e verifica prima dell'uso operativo.
