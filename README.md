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
Il target di deployment è configurato come Worker separato `operator-pilot`; non riutilizza il Worker esistente `fudget` né modifica il relativo dominio. Il deploy non risulta ancora completato: il workflow controlla le credenziali Cloudflare e salta il rilascio se non sono disponibili.

## Stato e limiti
Questa versione serve a validare accesso, isolamento aziendale, persistenza delle attività e usabilità dei tre reparti. AI, import documenti, integrazioni gestionali, scheduler e azioni esterne richiedono implementazione e verifica prima dell'uso operativo.
