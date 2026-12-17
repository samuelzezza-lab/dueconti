# Sanità360 — stato reale delle integrazioni

Aggiornato: 17 dicembre 2026.

## Stato verificato

| Area | Stato nel codice e nei database | Limite ancora presente |
|---|---|---|
| Account studio | Registrazione/accesso email-password via Supabase Auth; creazione studio; ruolo proprietario; elenco studi. Impostazioni pubbliche verificate: email e signup abilitati, conferma email obbligatoria; Google OAuth disabilitato | Verificare redirect URL consentito, consegna email, conferma account e recupero password sul dominio live |
| Agenda | Salvataggio persistente; vista giorno/settimana; creazione, modifica e annullamento; controllo sovrapposizioni per responsabile; visibilità per ruolo; audit; esportazione .ics. OAuth, import disponibilità e sincronizzazione appuntamenti Google Calendar/Microsoft Outlook implementati. Risposte parziali o con errori per singolo calendario non vengono mai interpretate come agenda libera: le fasce occupate già note restano conservate | Build e test automatici del codice superati sul commit precedente; ultima correzione in verifica CI. Google/Outlook non sono live finché non vengono registrati client OAuth, redirect HTTPS, chiave di cifratura e testati su account autorizzati. GipoNext richiede registrazione partner, OAuth utente e scope giponext.agenda; AlfaDocs richiede API key/OAuth e identificativi practice/archive. Le due integrazioni non sono ancora implementate né testate. Nessun dato paziente viene inserito negli eventi esterni |
| Isolamento studi | Membership attive verificate dentro RPC SQL; funzioni con SECURITY DEFINER e auth.uid(); privilegi ristretti; RLS come difesa aggiuntiva | Servono test indipendenti di sicurezza e verifica dei ruoli multi-utente prima dell'uso professionale |
| Database | Schema medora presente in eivmktaoxyynjhhwmeri e cetoufgylarhsvjbmbxb; migrazioni account/agenda e QR applicate; tabelle applicative senza dati di prova permanenti | Configurazione e monitoraggio di backup/ripristino, retention e gestione account da completare |
| QR paziente | Token casuale monouso con hash, scadenza QR di 10 minuti, sessione paziente fino a 30 minuti, revoca, lingua scelta dal professionista, presa visione e pagina paziente. Upload/OCR, bozza AI, modifica, approvazione esplicita, versione immutabile con audit e refresh automatico del selettore QR collegati nel codice | Il test end-to-end resta bloccato finché scanner e runtime AI privati non sono distribuiti e verificati; informativa del titolare/DPO e prova di stampa/salvataggio PDF da validare prima di dati reali |
| Documenti | Upload con verifica magic bytes, scansione ClamAV privata, OCR Tesseract/Poppler per PDF e immagini, conversione HEIC/HEIF/AVIF, testo con riferimenti pagina in Storage privato; elenco per studio, selezione del documento, recupero server-side e invio a Documenti AI con membership e audit | Codice e container build verificati; resta da distribuire il container scanner, configurare endpoint privati e superare test end-to-end con file sintetici. Cancellazione/retention e verifica backup da completare. Upload resta disabilitato finché antivirus e OCR non sono entrambi raggiungibili. Non usare dati reali prima delle verifiche privacy/contrattuali |
| Controllo pratiche | Schermata, checklist locali e flussi AI amministrativi; prompt aggiornati per richiedere evidenze, fonte e data quando presenti, senza dichiarare consultazioni live o inventare requisiti. I controlli rimborso non presumono più requisiti standard per Fondo Est; FSE e prescrizioni non dichiarano obblighi/scadenze senza fonte fornita. | Per il solo flusso FSE è stato aggiunto un catalogo curato e versionato di fonti istituzionali, ora comprensivo del decreto 7 settembre 2023 e delle modifiche del 30 dicembre 2024 e 11 novembre 2025 pubblicate in Gazzetta Ufficiale, oltre agli indici Ministero/AgID. I metadati sono allegati al prompt come navigazione e non come prova normativa; non vengono dichiarate decorrenze non verificate. Il sistema non scarica né verifica i testi integrali in tempo reale: l'operatore deve allegare la fonte ufficiale applicabile. Non esiste ancora un motore di verifica documentale collegato a fonti ufficiali aggiornate. Le checklist client non sono salvate come pratiche persistenti e l'AI può analizzare solo documenti/testi forniti. Non certifica conformità, rimborso, validità prescrittiva o obblighi FSE. |
| Traduttore sanitario | Foto/PDF/TXT/RTF collegati all'upload privato e OCR; selezione lingua da parte del professionista; traduzione AI, testo modificabile, approvazione esplicita e salvataggio versione QR | Flusso UI/API implementato; lettura file reale resta disabilitata finché scanner e runtime AI privati non sono distribuiti e collaudati. Il professionista deve verificare ogni risultato; non inviare documenti reali prima dell'approvazione privacy/contrattuale |
| Agenda esterna | Google/Outlook: flusso OAuth, cifratura token, refresh, import fasce occupate e sincronizzazione eventi implementati; protezione redirect HTTPS e test OAuth aggiunti | Attivazione live e test provider in attesa di credenziali/consenso. GipoNext: onboarding tecnico e client OAuth da approvare; AlfaDocs: API key o OAuth per archivio, da implementare. Non dichiarare attiva nessuna integrazione finché non supera test reali |
| AI e dati sanitari | Gateway AI privato allowlistato; OCR locale; trascrizione vocale locale con Faster-Whisper in container CPU, audio temporaneo e limiti di durata/dimensione; revisione umana obbligatoria per gli output | Container OCR/voice compilano in CI ma non sono ancora distribuiti; runtime AI privato da attivare. Servono verifica modello/licenza, test linguistici, DPA/DPIA, regione, retention, sicurezza e approvazione privacy/legale |
| ASL/ospedali | Documentazione di readiness e controlli tecnici in repository | Nessuna qualifica ACN, certificazione, gara, approvazione ASL o autorizzazione all'uso clinico dichiarata |
| Pubblicazione | Build Next.js/OpenNext verificata nella CI sui commit che hanno superato i job | La pubblicazione Cloudflare del commit corrente va confermata con build Ready e smoke test live; non basta il push GitHub |

## Funzioni database aggiunte

- medora.current_user_subject(): helper SQL STABLE per leggere il soggetto autenticato dal contesto applicativo; le policy INSERT lo richiamano tramite SELECT per evitare rivalutazioni per riga.\n- medora.list_my_studios(): restituisce soltanto gli studi con membership attiva dell'utente autenticato.
- medora.bootstrap_my_studio(text): crea in modo atomico il primo studio e assegna il ruolo owner; non crea un secondo studio se l'account ha già inviti o membership.
- medora.list_my_appointments(uuid,timestamptz,timestamptz): lettura limitata allo studio verificato e a intervalli massimi di 90 giorni.
- medora.create_my_appointment(...): crea appuntamenti generici, controlla il responsabile e blocca sovrapposizioni concorrenti.
- medora.update_my_appointment(...): modifica tipo, orario e durata; verifica sovrapposizioni e permessi sul responsabile.
- medora.cancel_my_appointment(uuid,uuid): annulla senza cancellare la traccia storica.
- Il ruolo professional vede e modifica soltanto i propri appuntamenti; owner/admin/assistant gestiscono l'agenda dello studio; read_only può consultare ma non modificare.
- Le funzioni sono eseguibili da authenticated, non da anon; gli utenti non hanno accesso diretto alle tabelle dell'agenda.

## Verifiche database recenti\n\n- Nell'ambiente principale `eivmktaoxyynjhhwmeri`, i cinque avvisi performance `auth_rls_initplan` sulle policy INSERT di agenda, audit, documenti, versioni paziente e QR non compaiono più dopo l'introduzione dell'helper SQL stabile.\n- Rimane l'avviso `extension_in_public` relativo a `pg_net`. L'estensione risulta non relocatable e ha oggetti dipendenti: non è stata spostata manualmente per evitare una modifica non supportata o rischiosa. La sua gestione va concordata con Supabase.\n\n## Ambienti Supabase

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
5. Distribuire scanner e runtime AI privati; poi completare QR end-to-end con file sintetici, traduzione approvata, informativa dell'ente, stampa/salvataggio e revoca testati.
6. Completare backup, ripristino, audit, gestione incidenti, cancellazione account e test indipendenti.
7. Ottenere le valutazioni e approvazioni necessarie per il contesto specifico; la piattaforma non è dichiarata pronta per ASL/ospedali.

**Regola:** non inserire dati reali di pazienti finché tutti i controlli pertinenti non sono completati e approvati dal titolare e dai suoi referenti privacy/sicurezza.
