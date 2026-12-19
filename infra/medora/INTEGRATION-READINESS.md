# Sanità360 — stato reale delle integrazioni

Aggiornato: 17 dicembre 2026.

## Stato verificato

| Area | Stato nel codice e nei database | Limite ancora presente |
|---|---|---|
| Account studio | Registrazione/accesso email-password via Supabase Auth; creazione studio; ruolo proprietario; elenco studi. Impostazioni pubbliche verificate: email e signup abilitati, conferma email obbligatoria; Google OAuth disabilitato | Verificare redirect URL consentito, consegna email, conferma account e recupero password sul dominio live |
| Agenda | Salvataggio persistente; vista giorno/settimana; creazione, modifica e annullamento; controllo sovrapposizioni per responsabile; visibilità per ruolo; audit; esportazione .ics. OAuth, import disponibilità e sincronizzazione appuntamenti Google Calendar/Microsoft Outlook implementati. Ogni professionista autorizza personalmente il proprio account; gli eventi esterni usano titolo generico e dati minimi. Le risposte parziali non vengono interpretate come agenda libera. | Ultime modifiche a ownership OAuth, idempotenza eventi Outlook e audit della sincronizzazione in verifica CI. Google/Outlook non sono live finché non vengono registrati client OAuth, redirect HTTPS, chiave di cifratura e testati su account autorizzati. GipoNext richiede onboarding partner/API; AlfaDocs richiede API key/OAuth e identificativi practice/archive. Le due integrazioni non sono ancora implementate né testate. Nessun dato paziente viene inserito negli eventi esterni. |
| Isolamento studi | Membership attive verificate dentro RPC SQL; funzioni con SECURITY DEFINER e auth.uid(); privilegi ristretti; RLS come difesa aggiuntiva | Servono test indipendenti di sicurezza e verifica dei ruoli multi-utente prima dell'uso professionale |
| Database | Schema medora presente in eivmktaoxyynjhhwmeri e cetoufgylarhsvjbmbxb; migrazioni account/agenda e QR applicate; tabelle applicative senza dati di prova permanenti | Configurazione e monitoraggio di backup/ripristino, retention e gestione account da completare |
| QR paziente | Token casuale monouso con hash, scadenza QR di 10 minuti, sessione paziente fino a 30 minuti, revoca, lingua scelta dal professionista, presa visione e pagina paziente. Upload/OCR, bozza AI, modifica, approvazione esplicita, versione immutabile con audit e refresh automatico del selettore QR collegati nel codice | Il test end-to-end resta bloccato finché scanner e runtime AI privati non sono distribuiti e verificati; informativa del titolare/DPO e prova di stampa/salvataggio PDF da validare prima di dati reali |
| Documenti | Upload con verifica magic bytes, scansione ClamAV privata, OCR Tesseract/Poppler per PDF e immagini, conversione HEIC/HEIF/AVIF, testo con riferimenti pagina in Storage privato; elenco per studio, selezione del documento, recupero server-side e invio a Documenti AI con membership e audit | Codice e container build verificati; resta da distribuire il container scanner, configurare endpoint privati e superare test end-to-end con file sintetici. Cancellazione/retention e verifica backup da completare. Upload resta disabilitato finché antivirus e OCR non sono entrambi raggiungibili. Non usare dati reali prima delle verifiche privacy/contrattuali |
| Monitoraggio fonti ufficiali | Script Node con allowlist HTTPS, hash SHA-256, ETag/Last-Modified, limiti dimensione/timeout e controllo redirect; workflow GitHub Actions settimanale e avviabile manualmente; report versionato e apertura/aggiornamento issue per variazioni tecniche o fonti non raggiungibili. | Prima esecuzione non ancora verificata: baseline iniziale e raggiungibilità effettiva devono essere confermate dal primo workflow. Un hash diverso segnala una variazione della pagina, non una modifica normativa. La revisione del testo e degli allegati resta umana. |
| Controllo pratiche | Checklist amministrative per medico, fisioterapista e infermiere; archivio persistente per studio con salvataggio, ripresa, aggiornamento ed eliminazione. Salva solo attività, professione, caselle, stato e collegamento opzionale al documento, non testo sanitario o output AI. L'AI richiede evidenze e non inventa fonti, requisiti o scadenze. | Il catalogo FSE comprende il decreto 7 settembre 2023 e le modifiche del 30 dicembre 2024 e 11 novembre 2025 in Gazzetta Ufficiale, oltre agli indici Ministero/AgID. I metadati sono orientativi: non scarichiamo né verifichiamo i testi integrali in tempo reale. L'operatore deve fornire la fonte ufficiale applicabile. Non esiste ancora un motore di verifica normativa automatica. Nessuna certificazione di conformità, rimborso, validità prescrittiva o obbligo FSE. La percentuale ECM è un calcolo dei dati inseriti, non una certificazione né una soglia universale. |
| Traduttore sanitario | Foto/PDF/TXT/RTF collegati all'upload privato e OCR; selezione lingua da parte del professionista; traduzione AI, testo modificabile, approvazione esplicita e salvataggio versione QR | Flusso UI/API implementato; lettura file reale resta disabilitata finché scanner e runtime AI privati non sono distribuiti e collaudati. Il professionista deve verificare ogni risultato; non inviare documenti reali prima dell'approvazione privacy/contrattuale |
| Agenda esterna | Google/Outlook: flusso OAuth, cifratura token, refresh, import fasce occupate e sincronizzazione eventi implementati; protezione redirect HTTPS e test OAuth aggiunti | Attivazione live e test provider in attesa di credenziali/consenso. GipoNext: onboarding tecnico e client OAuth da approvare; AlfaDocs: API key o OAuth per archivio, da implementare. Non dichiarare attiva nessuna integrazione finché non supera test reali |
| AI e dati sanitari | Gateway AI privato allowlistato, senza fallback verso provider pubblici; risposte con limiti di dimensione e redirect disabilitati; OCR locale; trascrizione vocale locale con Faster-Whisper in container CPU; revisione umana obbligatoria; rate limit server-side 10 elaborazioni AI/ora per professionista, 10 upload documenti/ora, 5 trascrizioni vocali/ora e 20 sincronizzazioni calendario/ora per collegamento, con HMAC e fail-closed | Il gateway non è utilizzabile finché non viene distribuito e configurato un endpoint privato effettivo. Occorrono prova della localizzazione SEE del trattamento e degli accessi di supporto, DPA/sub-responsabili, retention, licenza e test del modello, DPIA del titolare e revisione legale. Workers AI non viene usato come fallback per documenti sanitari: Cloudflare dichiara zero retention standard e no-training, ma l'inferenza avviene sulla rete globale e non offre garanzia di elaborazione esclusivamente SEE. |
| ASL/ospedali | Documentazione di readiness e controlli tecnici in repository | Nessuna qualifica ACN, certificazione, gara, approvazione ASL o autorizzazione all'uso clinico dichiarata |
| Pubblicazione | Build Next.js/OpenNext verificata nella CI sui commit che hanno superato i job | La pubblicazione Cloudflare del commit corrente va confermata con build Ready e smoke test live; non basta il push GitHub |

- `medora.create_team_invitation(...)`: crea l'invito, applica i limiti e scrive l'evento audit nella stessa transazione; eseguibile solo da `service_role` lato server.
- `medora.disconnect_calendar_connection(...)`: scollega il calendario, elimina le fasce occupate collegate e registra l'evento audit nella stessa transazione; professionisti limitati al proprio calendario.
- `medora.consume_request_rate_limit(...)`: fixed-window atomico server-only; include lo scope `professional_ai_task` con 10 richieste/ora per professionista; gli identificativi sono HMAC e i record effimeri sono eliminati dal cleanup giornaliero.

## Funzioni database aggiunte

- medora.current_user_subject(): helper SQL STABLE per leggere il soggetto autenticato dal contesto applicativo; le policy INSERT lo richiamano tramite SELECT per evitare rivalutazioni per riga.
- medora.list_my_studios(): restituisce soltanto gli studi con membership attiva dell'utente autenticato.
- medora.bootstrap_my_studio(text): crea in modo atomico il primo studio e assegna il ruolo owner; non crea un secondo studio se l'account ha già inviti o membership.
- medora.list_my_appointments(uuid,timestamptz,timestamptz): lettura limitata allo studio verificato e a intervalli massimi di 90 giorni.
- medora.create_my_appointment(...): crea appuntamenti generici, controlla il responsabile e blocca sovrapposizioni concorrenti.
- medora.update_my_appointment(...): modifica tipo, orario e durata; verifica sovrapposizioni e permessi sul responsabile.
- medora.cancel_my_appointment(uuid,uuid): annulla senza cancellare la traccia storica.
- Il ruolo professional vede e modifica soltanto i propri appuntamenti; owner/admin/assistant gestiscono l'agenda dello studio; read_only può consultare ma non modificare.
- Le funzioni sono eseguibili da authenticated, non da anon; gli utenti non hanno accesso diretto alle tabelle dell'agenda.

## Verifiche database recenti

- Nell'ambiente principale `eivmktaoxyynjhhwmeri`, i cinque avvisi performance `auth_rls_initplan` sulle policy INSERT di agenda, audit, documenti, versioni paziente e QR non compaiono più dopo l'introduzione dell'helper SQL stabile.
- Rimane l'avviso `extension_in_public` relativo a `pg_net`. L'estensione risulta non relocatable e ha oggetti dipendenti: non è stata spostata manualmente per evitare una modifica non supportata o rischiosa. La sua gestione va concordata con Supabase.

## Advisor Supabase — verifica 17 dicembre 2026

- Controlli Supabase completati su entrambi i progetti dopo le migrazioni recenti.
- Ambiente principale: nessun warning RLS/performance riferito alle tabelle Sanità360 nello schema `medora`; resta un solo warning security, `extension_in_public`, relativo a `pg_net` nello schema `public`.
- Ambiente staging: nessun warning security con severità warning.
- Gli avvisi informativi RLS/no-policy e indici non utilizzati si riferiscono a tabelle nello schema legacy isolato `legacy_archive_20261216`; RLS senza policy nega l'accesso e non riguarda le tabelle Sanità360 attive. Non rimuovere o modificare l'archivio senza una revisione delle dipendenze.
- `pg_net` non è stato spostato o rimosso: l'estensione risulta non relocatable e la modifica potrebbe interrompere componenti legacy. Il warning resta visibile e documentato, non dichiarato risolto.

## Ambienti Supabase

- eivmktaoxyynjhhwmeri: ambiente principale collegato al client pubblico.
- cetoufgylarhsvjbmbxb: secondo ambiente separato per verifiche.
- Entrambi in regione eu-west-1.
- Le tabelle Sanità360 sono vuote; le prove SQL di creazione/annullamento sono state eseguite dentro transazioni concluse con ROLLBACK.
- La chiave sb_publishable presente nel client è una chiave pubblica, non una chiave amministrativa. La chiave service_role non deve mai essere inserita nel browser o nel repository.

## Bloccanti prima di dati sanitari reali

1. Verificare sul dominio definitivo registrazione, conferma email, login, recupero password e redirect URL Supabase Auth.
2. Completare smoke test live inviti, ruoli e gestione collaboratori con due account reali e test di isolamento multi-studio; la creazione e la revoca atomiche sono già testate in SQL.
3. Attivare upload solo dopo antivirus, parser isolato, scansione, retention e cancellazione.
4. Attivare AI/traduzione solo dopo verifica contrattuale e tecnica del fornitore, DPA, localizzazione, conservazione e trasferimenti.
5. Distribuire scanner e runtime AI privati; poi completare QR end-to-end con file sintetici, traduzione approvata, informativa dell'ente, stampa/salvataggio e revoca testati.
6. Completare backup, ripristino, audit, gestione incidenti, cancellazione account e test indipendenti.
7. Ottenere le valutazioni e approvazioni necessarie per il contesto specifico; la piattaforma non è dichiarata pronta per ASL/ospedali.

**Regola:** non inserire dati reali di pazienti finché tutti i controlli pertinenti non sono completati e approvati dal titolare e dai suoi referenti privacy/sicurezza.


## Monitoraggio delle fonti ufficiali

- `infra/medora/monitor-official-sources.mjs` legge gli URL dal catalogo versionato e consente solo host istituzionali esplicitamente autorizzati.
- `.github/workflows/sanita360-source-monitor.yml` esegue il controllo ogni lunedì alle 06:23 UTC oppure su avvio manuale.
- Il controllo registra hash della risposta, ETag, Last-Modified, dimensione e stato HTTP; rifiuta redirect fuori allowlist e risposte oltre 8 MB.
- Una variazione genera un report e una issue per revisione umana; un errore di accesso fa fallire il job per rendere visibile il problema.
- Il sistema non interpreta il contenuto, non estrae norme e non modifica automaticamente le regole del prodotto.
- La prima esecuzione e il funzionamento operativo devono ancora essere verificati in GitHub Actions.


## Perimetro prodotto — Sanità360

Le note storiche relative a WorkPilot e ai 12 settori non descrivono il perimetro di rilascio corrente. Sanità360 resta focalizzato sul settore sanitario; non considerare attivi né approvati altri settori sulla base delle vecchie migrazioni o schermate. Ogni eventuale estensione richiede una decisione di prodotto separata, revisione dei confini organizzativi e test dedicati.



## Aggiornamento operativo Sanità360 — 19 dicembre 2026

Questa sezione prevale sulle descrizioni storiche sopra riportate quando queste menzionano QR paziente, progetti Supabase legacy o stati di integrazione precedenti.

- **Ambiente dati:** il progetto dedicato Sanità360 è attivo in regione UE. Le 20 tabelle applicative `medora` hanno RLS e FORCE RLS. I bucket documenti e quarantena sono privati, max 15 MiB, con MIME allowlist. Non ci sono oggetti e non ci sono policy su `storage.objects`; l'accesso diretto client è quindi chiuso e gli upload non sono dichiarati pronti.
- **QR:** il flusso QR paziente è ritirato. La consegna prevista è un PDF approvato e consegnato manualmente dal professionista. I vecchi endpoint QR restituiscono 410; non riattivare pagine o test QR come requisito di go-live.
- **Documenti:** upload, scansione antivirus e OCR restano disabilitati finché il servizio ClamAV/Tesseract/Poppler privato non è distribuito e collaudato. Le istruzioni di configurazione sono in `infra/medora/scanner/README.md`.
- **AI:** il gateway resta fail-closed. Nessun provider/endpoint/contratto o localizzazione effettiva è stato verificato live. Le variabili di approvazione devono restare chiuse.
- **Agenda esterna:** Google e Microsoft sono predisposti nel codice ma non live. Mancano segreti, redirect URI finali, chiave AES di cifratura e test end-to-end con account sintetici.
- **Backup/DR:** script AGE e restore isolato presenti, ma nessun backup/restore live è attestato. Le directory temporanee in chiaro richiedono host/disco cifrato ed effimero.
- **Rilascio:** Sanità360 CI, migrazioni PostgreSQL e CodeQL hanno superato le run completate sul commit `cf6442cb30d61ae10ddadcf5af303133161661fe`. Il deploy Cloudflare è stato skipped, non eseguito. Ogni nuovo commit richiede la propria verifica CI.
- **Conformità:** il registro tecnico non è una DPIA, una certificazione GDPR, un parere MDR/AI Act o un'approvazione ASL. Titolare, DPA, sub-responsabili, retention, basi giuridiche, analisi regolatoria e pen-test indipendente restano aperti.

**Decisione attuale: NO-GO per dati sanitari reali e per rilascio pubblico.** Usare esclusivamente dati sintetici fino alla chiusura e approvazione documentata di tutti i gate pertinenti. La checklist delle configurazioni che richiedono il titolare è `docs/compliance/OWNER-SETUP-AND-RELEASE-GATES.md`.
