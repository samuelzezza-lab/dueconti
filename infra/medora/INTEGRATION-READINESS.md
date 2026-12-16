# Medora — stato operativo delle 10 aree

**Stato al 16 dicembre 2026: prototipo e fondamenta software; non pronto per dati sanitari reali.**

Questa matrice evita di confondere una schermata, un contratto TypeScript o una migrazione non applicata con un servizio operativo.

| Area | Stato verificato | Lavoro ancora necessario |
|---|---|---|
| 1. Documenti AI | UI dimostrativa; contratto di output con citazioni per pagina aggiunto | Provider SEE approvato, estrazione/OCR isolati, storage privato, controlli anti prompt-injection, valutazione qualità, approvazione umana e retention |
| 2. Controllo pratiche | Checklist manuale dimostrativa | Regole configurabili per pratica/ente, test con professionisti, evidenze e revisione umana; non promettere completezza legale universale |
| 3. Traduttore sanitario | UI e validazione input; nessun servizio di traduzione attivo | Provider approvato, traduzione server-side, test terminologici, protezione dati, revisione professionale |
| 4. QR Paziente | Schema e generazione token sicuro preparati; nessun endpoint pubblico | Pagina di destinazione, verifica hash, scadenza, revoca, PIN, limiti visualizzazioni, log e test abuso |
| 5. Agenda interna | UI dimostrativa; schema appuntamenti preparato | CRUD server-side, calendario giorno/settimana/mese, permessi, conflitti, fusi orari, promemoria e audit |
| 6. Google Calendar | Provider previsto, nessun adapter collegato | OAuth client, API attivata, redirect URI, scope minimo, token storage cifrato, sync e revoca |
| 7. Microsoft Outlook | Provider previsto, nessun adapter collegato | App registration Entra, permessi Graph, consenso, token storage cifrato, sync e revoca |
| 8. GipoNext e AlfaDocs | Contratti adapter predisposti; nessun adapter collegato | App/API credentials e autorizzazione dei fornitori; verificare condizioni, scope, costi e limiti prima di implementare |
| 9. Accesso e area personale | Policy ruoli e contratti dati preparati; login non attivo | Identity provider OIDC, MFA, inviti, recovery, session revocation, gestione team, profilo e fatturazione |
| 10. Backend sicuro e Medora Public | Schema Studio separato preparato; Public non provisionato | Provider SEE e database/storage scelti, migrazioni testate, API, log/backup, disaster recovery; ambiente Public separato, percorso ACN e requisiti PA |

## Regole di rilascio
- Nessuna funzione viene dichiarata attiva solo perché esiste una schermata.
- Nessun documento sanitario viene caricato o elaborato finché identità, tenant isolation, storage, provider AI, contratti e test non sono chiusi.
- Nessun collegamento calendario viene mostrato come connesso senza OAuth/API realmente completati.
- Nessun QR viene reso accessibile senza token non indovinabile, scadenza, revoca e audit.
- Medora Public non condivide database, storage, chiavi, log o backup con Medora Studio.
- Le migrazioni in questa cartella sono bozze: non sono state applicate a un database.
- Le bozze DPA/DPIA e questa matrice non sono approvazioni legali, certificazioni o qualifiche ACN.
