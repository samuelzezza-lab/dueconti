# Sanità360 — stato reale delle integrazioni

Aggiornato: 17 dicembre 2026.

## Stato verificato

| Area | Stato nel codice e nei database | Limite ancora presente |
|---|---|---|
| Account studio | Registrazione/accesso email-password via Supabase Auth; creazione studio; ruolo proprietario; elenco studi. Impostazioni pubbliche verificate: email e signup abilitati, conferma email obbligatoria; Google OAuth disabilitato | Verificare redirect URL consentito, consegna email, conferma account e recupero password sul dominio live |
| Agenda | Salvataggio persistente; vista giorno/settimana; creazione, modifica e annullamento; controllo sovrapposizioni per responsabile; visibilità per ruolo; audit; esportazione .ics. OAuth, import disponibilità e sincronizzazione appuntamenti Google Calendar/Microsoft Outlook implementati nel codice | Google/Outlook non sono live finché non vengono registrati client OAuth, redirect HTTPS, chiave di cifratura e testati su account autorizzati. GipoNext richiede registrazione partner, OAuth utente e scope giponext.agenda; AlfaDocs richiede API key/OAuth e identificativi practice/archive. Le due integrazioni non sono ancora implementate né testate. Nessun dato paziente viene inserito negli eventi esterni |
| Isolamento studi | Membership attive verificate dentro RPC SQL; funzioni con SECURITY DEFINER e auth.uid(); privilegi ristretti; RLS come difesa aggiuntiva | Servono test indipendenti di sicurezza e verifica dei ruoli multi-utente prima dell'uso professionale |
| Database | Schema medora presente in eivmktaoxyynjhhwmeri e cetoufgylarhsvjbmbxb; migrazioni account/agenda e QR applicate; tabelle applicative senza dati di prova permanenti | Configurazione e monitoraggio di backup/ripristino, retention e gestione account da completare |
| QR paziente | Token casuale monouso, hash, scadenza, revoca, lingua scelta dal medico, presa visione e dichiarazione del destinatario; endpoint di claim/read e pagina paziente raggiungibile | La creazione richiede un documento con scansione clean e una versione tradotta approvata. Upload, scansione, approvazione e consegna end-to-end non sono ancora disponibili nell'interfaccia |
| Documenti | Upload con verifica magic bytes, scansione ClamAV privata, OCR Tesseract/Poppler per PDF e immagini, conversione HEIC/HEIF/AVIF, testo con riferimenti pagina in Storage privato; recupero lato server e invio a Documenti AI con membership e audit | Il codice è presente ma richiede build/deploy del container scanner aggiornato, configurazione dei due endpoint sullo stesso host, test end-to-end con file sintetici, gestione elenco/cancellazione/retention dei documenti e verifica di backup. Upload resta disabilitato finché antivirus e OCR non risultano entrambi configurati. Non usare dati reali finché non completate le verifiche privacy e contrattuali |
| Controllo pratiche | Schermata e logica di presentazione nel client | Nessun controllo documentale automatico operativo; niente esiti simulati o dichiarati reali |
| Traduttore sanitario | Selezione lingua e flusso di revisione umana nel client; Cloud Translation Advanced UE valutato come candidato non generativo | La UI consente di inserire testo e selezionare la lingua; l'elaborazione passa dal gateway AI privato e richiede il runtime configurato. La lettura automatica dei file non è attiva; non inviare documenti reali; il medico deve approvare ogni risultato |
| Agenda esterna | Google/Outlook: flusso OAuth, cifratura token, refresh, import fasce occupate e sincronizzazione eventi implementati; protezione redirect HTTPS e test OAuth aggiunti | Attivazione live e test provider in attesa di credenziali/consenso. GipoNext: onboarding tecnico e client OAuth da approvare; AlfaDocs: API key o OAuth per archivio, da implementare. Non dichiarare attiva nessuna integrazione finché non supera test reali |
| AI e dati sanitari | Gateway AI privato allowlistato; OCR locale; trascrizione vocale locale con Faster-Whisper in container CPU, audio temporaneo e limiti di durata/dimensione | Runtime AI e trascrittore vocale non distribuiti; servono modello/revisione immutabili e licenza verificata, test linguistici, DPA/DPIA, regione, retention, sicurezza e approvazione privacy/legale |
| ASL/ospedali | Documentazione di readiness e controlli tecnici in repository | Nessuna qualifica ACN, certificazione, gara, approvazione ASL o autorizzazione all'uso clinico dichiarata |
| Pubblicazione | Build Next.js/OpenNext verificata nella CI sui commit che hanno superato i job | La pubblicazione Cloudflare del commit corrente va confermata con build Ready e smoke test live; non basta il push GitHub |

## Funzioni database aggiunte

- medora.list_my_studios(): restituisce soltanto gli studi con membership attiva dell'utente autenticato.
- medora.bootstrap_my_studio(text): crea in modo atomico il primo studio e assegna il ruolo owner; non crea un secondo studio se l'account ha già inviti o membership.
- medora.list_my_appointments(uuid,timestamptz,timestamptz): lettura limitata allo studio verificato e a intervalli massimi di 90 giorni.
- medora.create_my_appointment(...): crea appuntamenti generici, controlla il responsabile e blocca sovrapposizioni concorrenti.
- medora.update_my_appointment(...): modifica tipo, orario e durata; verifica sovrapposizioni e permessi sul responsabile.
- medora.cancel_my_appointment(uuid,uuid): annulla senza cancellare la traccia storica.
- Il ruolo professional vede e modifica soltanto i propri appuntamenti; owner/admin/assistant gestiscono l'agenda dello studio; read_only può consultare ma non modificare.
- Le funzioni sono eseguibili da authenticated, non da anon; gli utenti non hanno accesso diretto alle tabelle dell'agenda.

## Ambienti Supabase

- eivmktaoxyynjhhwmeri: ambiente principale collegato al client pubblico.
- cetoufgylarhsvjbmbxb: secondo ambiente separato per verifiche.
- Entrambi in regione eu-west-1.
- Le tabelle Sanità360 sono vuote; le prove SQL di creazione/annullamento sono state eseguite dentro transazioni concluse con ROLLBACK.
- La chiave sb_publishable presente nel client è una chiave pubblica, non una chiave amministrativa. La chiave service_role non deve mai essere inserita nel browser o nel repository.

## Bloccanti prima di dati sanitari reali

1. Verificare sul dominio definitivo registrazione, conferma email, login, recupero password e redirect URL Supabase Auth.
2. Completare inviti, ruoli e gestione collaboratori con test di isolamento multi-studio.
3. Attivare upload solo dopo antivirus, parser isolato, scansione, retention e cancellazione.
4. Attivare AI/traduzione solo dopo verifica contrattuale e tecnica del fornitore, DPA, localizzazione, conservazione e trasferimenti.
5. Completare QR end-to-end con documento scansionato, traduzione approvata, informativa dell'ente e revoca testata.
6. Completare backup, ripristino, audit, gestione incidenti, cancellazione account e test indipendenti.
7. Ottenere le valutazioni e approvazioni necessarie per il contesto specifico; la piattaforma non è dichiarata pronta per ASL/ospedali.

**Regola:** non inserire dati reali di pazienti finché tutti i controlli pertinenti non sono completati e approvati dal titolare e dai suoi referenti privacy/sicurezza.
