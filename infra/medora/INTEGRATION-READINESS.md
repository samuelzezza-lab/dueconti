# Medora — stato reale delle integrazioni

Aggiornato: 16 dicembre 2026. Agenda demo aggiunta nel commit `7505408`.

| Area | Presente nel repository | Attiva in produzione |
|---|---|---|
| Ruoli e autorizzazioni applicative | Funzioni pure fail-closed, matrice ruoli e test negativi | No: manca identity provider/sessione verificata e enforcement nelle API |
| Contratti API | Schemi Zod per agenda, upload, QR e traduzione | No: nessun endpoint Medora collegato |
| Token QR e consegna monouso | Token 256-bit, hash, claim atomico SQL monouso, versioni linguistiche immutabili, scadenza massima 30 minuti e revoca sessione; test PostgreSQL RLS/replay | No: manca database, resolver HTTP, cookie sessione, polling medico, rate limit e test concorrenza end-to-end |
| Evidenze documentali | Schema che impone pagina, astensione e revisione umana | No: nessun OCR/AI provider o pipeline file |
| Agenda — interfaccia dimostrativa | Prototipo interattivo: crea/elimina appuntamenti temporanei, controllo sovrapposizioni, vista giorno/settimana, navigazione date ed esportazione .ics; nessuna persistenza | No: manca autenticazione, API, database e permessi; i dati si perdono al refresh |
| Adattatori agenda | Interfaccia e registro vuoto | No: Google, Outlook, GipoNext e AlfaDocs non collegati |
| Database Studio | Schema + migrazioni SQL draft (RLS per ruolo, ultimo owner) | No: database non provisionato e migrazioni non applicate |
| Ultimo proprietario | Migrazione SQL draft | No: da testare e applicare dopo revisione |
| Storage e pre-validazione file | Helper per magic bytes, confronto MIME e verifica struttura Office dai metadati di parser isolato; test unitari | No: helper non collegato; bucket privato, parser isolato, malware scan, limiti anti-zip-bomb e retention mancanti |
| AI | Nessun provider configurato | No: DPA, regione, retention e test mancanti |
| Deploy Cloudflare | Build OpenNext verificata in CI; workflow di deploy presente | No: il workflow salta il deploy se le credenziali Cloudflare non sono configurate; nessun deploy live verificato |

## Regole di rilascio
- Non inserire dati sanitari reali nella demo.
- Non attivare upload, AI, QR o agenda finché autenticazione, autorizzazioni, isolamento tenant, storage, logging e cancellazione non sono implementati e verificati.
- Un adapter presente nel codice non equivale a un'integrazione attiva.
- Le migrazioni sono bozze e non devono essere applicate al database legacy.


## Aggiornamento — request context e account studio

Aggiunti:
- `src/server/medora/request-context.ts`: risoluzione del contesto da identità verificata e membership recuperate server-side; selezione automatica solo quando esiste un unico studio attivo; selezione esplicita e verifica per account multi-studio; comportamento fail-closed.
- `tests/medora-request-context.test.ts`: test per identità assente, studio non associato, account multi-studio, membership sospesa e permesso negato.
- `infra/medora/studio/ACCOUNT-AND-TENANT-CONTEXT.md`: contratto per ruoli, account e isolamento tenant.

**Limite attuale:** il modulo è un componente applicativo testabile, non autentica autonomamente una persona. Non esiste ancora un identity provider collegato né un MembershipReader collegato al database Medora. Le Route Handler non sono ancora protette da questo resolver e nessun dato è stato scritto in un database. Non dichiarare attiva l'area personale o la separazione tenant in produzione.
