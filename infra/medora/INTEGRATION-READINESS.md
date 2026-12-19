# Sanità360 — stato reale delle integrazioni

Aggiornato: 19 dicembre 2026.

Questo documento descrive lo stato operativo verificato. Le note storiche superate sono state rimosse per evitare che vengano scambiate per funzionalità live.

## Stato attuale

| Area | Stato verificato | Cosa manca |
|---|---|---|
| Prodotto | Sanità360 è focalizzato sul settore sanitario. Le funzioni previste sono Documenti AI, Controllo pratiche, Traduttore sanitario e Agenda. | Validazione operativa con professionisti e approvazioni del titolare prima dell'uso reale. |
| Account e studi | Codice Supabase Auth, membership, ruoli, MFA e isolamento per studio presenti. La configurazione live di produzione e i flussi end-to-end sul dominio definitivo non sono ancora validati. | Credenziali runtime, test di registrazione/conferma/recupero, due account di prova e verifica multi-studio sul deployment finale. |
| Database | Progetto Supabase dedicato Sanità360 attivo in regione UE. 20 tabelle applicative nello schema `medora` con RLS e FORCE RLS. Nessun dato paziente o oggetto nei bucket documentali. | Configurazione runtime Cloudflare, backup/restore testato, retention e monitoraggio. |
| Storage documenti | Bucket `sanita360-document-quarantine` e `sanita360-private-documents` privati, limite 15 MiB e MIME allowlist. Nessuna policy su `storage.objects`: l'accesso diretto client resta chiuso. | Servizio scanner/OCR privato, test end-to-end server-side, retention e cancellazione. Non aggiungere policy permissive per aggirare il blocco. |
| Documenti AI | Route server-side con autenticazione, MFA, membership, settore, reparto, audit e gate di approvazione fail-closed. | Upload, scanner ClamAV e OCR Tesseract/Poppler devono essere distribuiti e collaudati con file sintetici; approvazione privacy/contrattuale prima dell'attivazione. |
| Traduttore sanitario | Flusso professionista, selezione lingua da parte del professionista, revisione e approvazione umana previsti nel codice. | L'elaborazione AI e la lettura di file reali restano disabilitate finché scanner e gateway privato non sono verificati e approvati. Dosaggi, numeri, unità, frequenze, negazioni e avvertenze devono essere preservati; nessuna traduzione va consegnata senza revisione. |
| Consegna al paziente | Flusso QR ritirato. Il percorso corrente è PDF approvato dal professionista e consegnato manualmente. I vecchi endpoint QR restituiscono HTTP 410. | Test di stampa/salvataggio e approvazione del modello PDF e dell'informativa del titolare. Non ripristinare QR come requisito di go-live. |
| Controllo pratiche | Checklist amministrative e archivio per studio; le voci registrate sono attività/stato e non costituiscono certificazione normativa o clinica. | Revisione umana delle fonti ufficiali e validazione del catalogo. Non dichiarare certificazioni, rimborsi o conformità automatica. |
| Agenda interna | Funzioni di agenda e persistenza presenti nel codice: visualizzazione, creazione/modifica/annullamento, controllo sovrapposizioni, permessi e audit. | Smoke test live con utenti sintetici e verifica dei ruoli. |
| Google Calendar / Microsoft Outlook | Flussi OAuth, cifratura token, refresh e sincronizzazione predisposti nel codice. Eventi esterni progettati con dati minimi e senza dati paziente. | Client ID/secret, redirect HTTPS definitivi, chiave di cifratura, consenso e test end-to-end con account di prova. Non sono live. |
| GipoNext / AlfaDocs | Non dichiarare integrazioni disponibili. | GipoNext richiede onboarding partner/API; AlfaDocs richiede API documentata e implementazione dedicata. |
| Gateway AI | Gateway privato allowlistato e fail-closed nel codice; nessun fallback verso provider pubblici per contenuti sanitari. | Distribuire endpoint privato effettivo, verificare regione e accessi, modello/licenza, DPA/sub-responsabili, retention, sicurezza e qualità. |
| Voce | Trascrizione locale predisposta con Faster-Whisper in container CPU. | Distribuzione, test sintetici, isolamento e retention. Non considerarla live. |
| Backup e disaster recovery | Script per dump, export Storage, cifratura AGE, checksum e restore isolato presenti. | Nessun backup/restore live attestato. Gli script usano temporanei in chiaro: serve host/disco cifrato ed effimero, chiavi custodite separatamente e restore su progetto isolato. RPO/RTO da definire. |
| Sicurezza | CI, test migrazioni PostgreSQL e CodeQL superati sul commit `7648b4e07b9664d4d48ffd39282970f7a976e390`. Le 20 tabelle hanno RLS e FORCE RLS. | Penetration test indipendente, test multi-tenant e revisione operativa. I controlli automatici non equivalgono a una certificazione. |
| Pubblicazione | Deploy Cloudflare del commit verificato è stato skipped intenzionalmente. | Configurare e verificare runtime/bindings/secret senza esporli, eseguire build Ready e smoke test; dominio e pubblicazione restano ultimi. |

## Regole di sicurezza attive

- `MEDORA_AI_PROCESSING_APPROVED` deve restare diverso da `true` fino ad approvazione documentata.
- `MEDORA_DOCUMENT_UPLOAD_ENABLED` e `MEDORA_DOCUMENT_PROCESSING_APPROVED` devono restare chiusi fino a test scanner/OCR e approvazione privacy/contrattuale.
- Le chiavi service-role e i segreti OAuth/AI/scanner sono esclusivamente server-side; mai nel browser, repository, ticket o chat.
- Le route AI e documenti verificano sessione, membership, MFA, settore e permessi; i controlli automatici non sostituiscono il collaudo indipendente.
- I bucket restano privati; non creare policy client permissive per rendere funzionanti gli upload.
- Nessun dato sanitario reale deve essere inserito in questo ambiente pre-lancio. Usare soltanto dati sintetici.

## Configurazioni che richiedono il titolare

La checklist completa è in `docs/compliance/OWNER-SETUP-AND-RELEASE-GATES.md`. In sintesi:

1. Supabase e Cloudflare: URL, chiave anon pubblica e service-role esclusivamente server-side, separazione staging/produzione.
2. Google/Microsoft: client OAuth, secret, redirect URI HTTPS esatti e `MEDORA_CALENDAR_TOKEN_ENCRYPTION_KEY`.
3. Scanner/OCR: endpoint HTTPS privato, token, host allowlistato, firme ClamAV aggiornate e test di file puliti/infetti/malformati.
4. AI: endpoint privato, modello/versione, chiave, host allowlistato e prova contrattuale della localizzazione e delle condizioni di trattamento.
5. Backup: host cifrato, chiavi AGE custodite separatamente, progetto di restore isolato e prova completa.
6. Nessun segreto va inviato in chat o committato nel repository.

## Approvazioni non delegabili al codice

Prima dell'uso con dati reali il titolare deve determinare e documentare almeno: ruoli privacy, basi giuridiche e condizioni art. 9 GDPR, DPA art. 28 e sub-responsabili, DPIA quando richiesta, retention, trasferimenti e accessi di supporto, procedura incidenti, continuità operativa, analisi MDR/IVDR e AI Act per la destinazione d'uso, e approvazione dei referenti privacy/sicurezza. Serve inoltre un test indipendente di sicurezza.

Il registro tecnico non è una DPIA, una certificazione GDPR, un parere legale, una qualifica ACN o un'approvazione ASL/ospedaliera.

**Decisione attuale: NO-GO per dati sanitari reali e per rilascio pubblico.** Mantenere AI e upload disabilitati e usare esclusivamente dati sintetici finché tutti i gate pertinenti non sono completati e approvati.
