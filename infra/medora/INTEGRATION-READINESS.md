# Medora — stato reale delle integrazioni

Aggiornato: 16 dicembre 2026.

| Area | Presente nel repository | Attiva in produzione |
|---|---|---|
| Ruoli e autorizzazioni applicative | Funzioni pure e test | No: manca identity provider/sessione verificata e enforcement nelle API |
| Contratti API | Schemi Zod per agenda, upload, QR e traduzione | No: nessun endpoint Medora collegato |
| Token QR | Generazione casuale, hash e verifica constant-time | No: manca archivio, endpoint pubblico, scadenza/revoca e rate limit |
| Evidenze documentali | Schema che impone pagina, astensione e revisione umana | No: nessun OCR/AI provider o pipeline file |
| Adattatori agenda | Interfaccia e registro vuoto | No: Google, Outlook, GipoNext e AlfaDocs non collegati |
| Database Studio | Schema + migrazioni SQL draft (RLS per ruolo, ultimo owner) | No: database non provisionato e migrazioni non applicate |
| Ultimo proprietario | Migrazione SQL draft | No: da testare e applicare dopo revisione |
| Storage e pre-validazione file | Rilevamento firme comuni e confronto MIME dichiarato | No: bucket privato, ispezione pacchetti Office, malware scan, parser isolato e retention mancanti |
| AI | Nessun provider configurato | No: DPA, regione, retention e test mancanti |
| Deploy Cloudflare | Workflow CI e fallback manuale | Non verificato in questa sessione |

## Regole di rilascio
- Non inserire dati sanitari reali nella demo.
- Non attivare upload, AI, QR o agenda finché autenticazione, autorizzazioni, isolamento tenant, storage, logging e cancellazione non sono implementati e verificati.
- Un adapter presente nel codice non equivale a un'integrazione attiva.
- Le migrazioni sono bozze e non devono essere applicate al database legacy.
