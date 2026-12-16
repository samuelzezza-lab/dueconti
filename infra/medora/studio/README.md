# Sanità360 — backend Supabase

**Stato: schema applicativo e migrazioni QR/account/agenda applicati nei due progetti collegati. L'account e l'agenda hanno funzioni reali; documenti, AI, traduzione e QR completo restano non attivi. Non inserire dati sanitari reali.**

## Database

- eivmktaoxyynjhhwmeri — ambiente principale collegato al client pubblico.
- cetoufgylarhsvjbmbxb — secondo ambiente separato per verifiche.
- Regione: eu-west-1.
- Entrambi contengono lo schema medora e le tabelle organizations, memberships, appointments, documents, qr_shares, audit_events e patient_message_versions.
- Le vecchie tabelle applicative sono isolate nello schema legacy_archive_20261216; i dati archiviati non sono stati cancellati.
- Il bucket sanita360-private-documents è privato.

## Migrazioni

- 0000: ruoli tecnici dedicati.
- 0001: organizzazioni, membership, agenda, documenti, QR e audit.
- 0002: protezione dell'ultimo proprietario.
- 0003: policy RLS per ruolo.
- 0004–0006: QR monouso, risoluzione atomica e revoca sessione.
- 0007: privilegi minimi per il ruolo applicativo.
- 0008–0009: isolamento archivio legacy, bucket privato e disattivazione job legacy.
- 0010: lingua scelta dal medico, versione approvata e dichiarazioni del paziente.
- 0011: bootstrap studio e agenda persistente con funzioni SQL protette.
- 0012: conflitti di agenda per professionista, prenotazioni parallele tra responsabili diversi e blocco delle date passate.
- 0013: modifica e riprogrammazione sicura degli appuntamenti.
- 0014: visibilità e gestione agenda limitate in base al ruolo del collaboratore.

## Funzioni attive nel codice

- Account Supabase Auth email/password.
- Creazione del primo studio e ruolo proprietario.
- Elenco degli studi associati all'utente.
- Agenda persistente con tipo generico, data, ora e durata; modifica, annullamento, esportazione .ics e permessi diversi per proprietario, amministratore, professionista e sola lettura.
- Vista giorno/settimana, annullamento e controllo delle sovrapposizioni.
- Isolamento per studio e audit delle operazioni.

L'agenda non deve contenere nomi, recapiti, diagnosi, note cliniche o identificativi dei pazienti. Registra soltanto tipo generico, orari, responsabile e autore.

## Configurazione

Il client usa il progetto principale e una chiave publishable, che è pubblica per definizione. Può essere sovrascritto con:
- NEXT_PUBLIC_MEDORA_SUPABASE_URL
- NEXT_PUBLIC_MEDORA_SUPABASE_PUBLISHABLE_KEY

Le route server-side per QR e documenti richiedono secrets server-side:
- MEDORA_SUPABASE_URL
- MEDORA_SUPABASE_ANON_KEY
- MEDORA_SUPABASE_SERVICE_ROLE_KEY

Non inviare chiavi o password in chat, non inserirle nel browser e non committarle nel repository. La chiave service role è esclusivamente server-side.

## Supabase Auth — impostazioni richieste

- Provider email/password: abilitato; conferma email obbligatoria.
- Google OAuth: disabilitato e non mostrato nell'interfaccia.
- Prima del test pubblico verificare nel pannello Auth → URL Configuration che Site URL e Redirect URLs includano il dominio effettivo (attualmente https://prezzospesa.it e https://prezzospesa.it/**). La configurazione allowlist non è stata verificata via API.
- La registrazione e il recupero password ritornano a /?account=confirm e /?account=recovery.
- Se il dominio cambia, aggiornare Site URL e Redirect URLs prima di riattivare la registrazione.

## Limiti attuali

- Le tabelle Sanità360 risultano vuote; le prove SQL di agenda sono state eseguite con ROLLBACK.
- Il flusso di registrazione deve essere verificato sul dominio definitivo, inclusi conferma email e redirect URL.
- Inviti collaboratori, recupero password verificato e gestione completa dei ruoli sono da completare.
- Il bucket privato esiste; l'endpoint upload resta disattivato finché non esistono scansione malware, parser isolato, retention e cancellazione verificate.
- Le route AI sono presenti ma non costituiscono un servizio attivo finché non vengono configurate e approvate le credenziali e il runtime AI.
- Il QR non è end-to-end: richiede un documento scansionato e una versione tradotta approvata, ma la pipeline di caricamento, scansione, traduzione e approvazione non è attiva.
- Nessuna integrazione Google Calendar, Outlook, GipoNext o AlfaDocs è collegata.
- La presenza dello schema non costituisce certificazione GDPR, qualifica ACN o approvazione per ASL/ospedali.

## Sicurezza

Le funzioni di account e agenda verificano auth.uid() e membership attiva nello stesso studio. Le funzioni SQL sono eseguibili solo dal ruolo authenticated e gli utenti non hanno accesso diretto alle tabelle dell'agenda. Il ruolo medora_qr_resolver è NOLOGIN BYPASSRLS ed è dedicato esclusivamente alle funzioni QR; non deve essere concesso a ruoli applicativi.

**Regola:** non usare dati sanitari reali finché upload, AI, QR end-to-end, cancellazione, backup/ripristino, contratti, DPIA e verifiche indipendenti non sono completati.
