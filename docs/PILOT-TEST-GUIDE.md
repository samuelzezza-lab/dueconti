# Guida test aziendale — Operator

## Obiettivo
Validare i flussi di lavoro e la persistenza del workspace con dati sintetici o anonimizzati.

## Accesso
1. Aprire l'ambiente di test predisposto dal team.
2. Registrare un account con email aziendale e password (almeno 8 caratteri).
3. Se la conferma email è attiva, confermare l'indirizzo e accedere.
4. Creare il workspace con il nome dell'azienda.

## Prove obbligatorie
- Creare un'attività in ciascuno dei tre reparti.
- Ricaricare la pagina: le attività devono rimanere presenti.
- Aprire un'attività, marcarla completata e ricaricare: lo stato deve restare aggiornato.
- Creare un secondo account e un secondo workspace: non deve vedere le attività del primo.
- Provare accesso, uscita e nuovo accesso.
- Verificare che non partano email, pagamenti, ordini o modifiche a sistemi esterni.

## Dati da usare
Solo nominativi fittizi, importi di prova, fornitori simulati e documenti sintetici. Non caricare cartelle cliniche, referti, IBAN, fatture reali o dati personali di pazienti/clienti.

## Perimetro del pilota
La versione pilota persiste workspace e attività su Supabase. Il motore AI, l'importazione documentale, le integrazioni contabili, gli invii e gli ordini non sono ancora attivi. Il test valuta usabilità, flussi e isolamento tra aziende, non l'automazione completa.
