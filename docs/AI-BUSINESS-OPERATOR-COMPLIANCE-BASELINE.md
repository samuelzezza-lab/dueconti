# Operator — baseline di sicurezza e conformità

## Stato della versione pilota

Questa versione include accesso email/password Supabase, workspace aziendali isolati e persistenza delle attività. Il progetto principale di test è il database esistente `cetoufgylarhsvjbmbxb`; il secondo database esistente `eivmktaoxyynjhhwmeri` è stato predisposto con lo stesso schema e verifiche RLS per test isolati/staging. Non viene creato un nuovo progetto Supabase.

La versione pilota non collega modelli AI, email, banche, pagamenti, fatturazione, ordini o cartelle cliniche. Non caricare dati reali o dati sanitari. Usare dati fittizi o anonimizzati.

## Controlli tecnici implementati

- Workspace e membership multi-tenant.
- RLS e FORCE ROW LEVEL SECURITY sulle sette tabelle operative.
- Bootstrap del creatore come owner.
- Policy tenant-scoped per lettura e scrittura.
- Grants a colonne per limitare i campi modificabili.
- Approvazioni con payload vincolato e separazione tra richiedente e decisore.
- Client browser con chiave publishable (mai service-role key).
- Test automatici delle policy, approvazioni, knowledge retrieval e hardening RLS.

## Limiti del pilota

- L'autenticazione e la persistenza delle attività sono collegate al progetto primario.
- Il secondo progetto è predisposto come ambiente dati isolato, ma non è ancora selezionabile dalla UI.
- Non è ancora collegato un provider AI né esistono code/scheduler operativi.
- Il registro eventi server-side e il workflow completo di approvazione devono essere integrati prima dell'uso su processi reali.
- Non sono implementate importazioni di fatture, riconciliazioni bancarie, invii, ordini o pagamenti.

## Release gate

Prima di qualsiasi uso produttivo con dati personali:
- definire ruoli privacy, basi giuridiche, informative, accordi ex art. 28 GDPR, retention e gestione diritti;
- valutare DPIA e condizioni per eventuali dati particolari ex art. 9 GDPR;
- testare isolamento cross-tenant con account distinti e test di sicurezza;
- predisporre rate limiting, backup e ripristino, monitoraggio, gestione incidenti e rotazione segreti;
- verificare i termini e le localizzazioni dei provider esterni;
- completare controlli di autorizzazione, audit e idempotenza per ogni azione esterna;
- classificare gli usi previsti rispetto all'AI Act e formare gli utenti.

Questa checklist è un baseline tecnico, non un parere legale né una certificazione.
