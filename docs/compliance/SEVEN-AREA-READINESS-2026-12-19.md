# Sanità360 — verifica completa delle sette aree

**Verificato:** 19 dicembre 2026  
**Commit sottoposto ai controlli:** `d6202432cdd5a8618bce2b943dfbabd5bde8b10f`  
**Decisione complessiva:** NO-GO per dati sanitari reali, uso clinico e distribuzione ASL/ospedali.

Questo documento distingue i controlli tecnici verificati dai requisiti che dipendono dal titolare, dai clienti, dai fornitori o da verifiche indipendenti. Nessuna voce è considerata chiusa sulla sola base della presenza di codice o documentazione.

## Esito delle sette aree

| # | Area | Verificato ora | Stato e ciò che resta |
|---|---|---|---|
| 1 | Sicurezza applicativa | CI, CodeQL, Gitleaks, audit dipendenze, typecheck e smoke test completati con successo; autenticazione, sessione attiva, MFA, membership, permessi di reparto, rate limit e controlli server-side presenti nei flussi sanitari. | **Parziale.** Mancano penetration test indipendente, verifica TLS/cookie sul runtime distribuito, test live multi-tenant e conferma della configurazione effettiva dell'host. |
| 2 | Database e dati | Progetto Supabase dedicato `mucwnowpslcslgddssbt`, regione `eu-central-1`; 20/20 tabelle applicative con RLS e FORCE RLS; entrambi i bucket documentali privati, limite 15 MiB e MIME allowlist; zero organizzazioni, membership, documenti e versioni paziente; `pg_net` assente. | **Parziale.** Mancano test end-to-end live di isolamento, evidenza completa di cifratura/gestione chiavi e prova autentica di backup/restore su progetto isolato con misurazione RPO/RTO. |
| 3 | AI sanitaria | Gateway server-side con allowlist task/provider, verifica del settore dal server, MFA, rate/budget limit e revisione umana; flag di approvazione globale e settoriale richiesti prima dell'elaborazione. Nessun provider sanitario approvato o runtime privato dimostrato. | **Bloccata intenzionalmente.** Mancano provider/modello e host approvati, DPA/sub-responsabili, prove account-specific di regione, retention, no-training/ZDR, test clinici/linguistici e valutazione MDR/AI Act. I flag restano disattivati. |
| 4 | GDPR e documentazione | Sono presenti bozze e checklist per DPIA, DPA art. 28, informative, registro, retention, incident response, richieste interessati e sub-responsabili. | **Non approvata.** Mancano identità giuridica reale del gestore, ruoli e istruzioni del singolo titolare, basi giuridiche art. 6/9, DPA firmati, DPIA completata quando richiesta, informative definitive, retention approvata e revisione legale/privacy. |
| 5 | Test funzionali | Artefatto CI verificato: **741/741 test superati, 228/228 suite, zero falliti e zero pending**. Build Next.js, OpenNext, smoke test applicativo/API, scanner ClamAV e container voce superati. | **Parziale.** Mancano test live scanner/OCR con corpus sintetico, OAuth Google/Microsoft e sincronizzazione calendario su account di prova, test browser/stampa PDF desktop/mobile e collaudo accessibilità. La CI non dimostra l'esercizio dei servizi remoti. |
| 6 | CI e CodeQL | Sul commit indicato: Sanità360 CI run `50500254539` SUCCESS; PostgreSQL Migration Tests `50500254536` SUCCESS; CodeQL `50500254590` SUCCESS. Il job CI ha completato typecheck, test, build, smoke test, audit dipendenze, Gitleaks e SBOM. | **Controlli automatici superati.** Cloudflare Deploy `50500254513` è SKIPPED intenzionalmente. Non è stato pubblicato alcun deploy con questa verifica. |
| 7 | Preparazione ASL/ospedali | È presente documentazione di readiness, requisiti privacy, sicurezza, governance AI, continuità e percorso PA/ASL. Il progetto non dichiara certificazioni, qualifica ACN o interoperabilità FSE. | **Non autorizzata.** Mancano classificazione del servizio e dei dati, verifica requisiti ACN applicabili, procurement e approvazione dell'ente, SLA/audit/continuità, interoperabilità e test richiesti dal singolo cliente. |

## Regole di rilascio attualmente mantenute

- Non inserire dati sanitari reali, identificativi, referti, prescrizioni o immagini cliniche.
- Upload documenti e trattamento AI restano disabilitati finché i gate server-side e le approvazioni non sono completati.
- Il QR paziente è ritirato dall'MVP; gli endpoint legacy rispondono HTTP 410. Il percorso previsto è un PDF approvato dal professionista e consegnato manualmente, ancora da collaudare.
- Il deploy Cloudflare non è stato eseguito; il dominio resta da configurare per ultimo.
- Nessun test sintetico, esito CI o modello documentale equivale a conformità GDPR, autorizzazione sanitaria, certificazione, parere MDR/AI Act o approvazione ASL.

## Azioni esterne necessarie per passare a un eventuale GO

1. Il titolare del trattamento e il gestore devono definire ruoli, finalità, basi giuridiche, retention e istruzioni reali.
2. Ottenere e verificare contratti e impostazioni effettive di tutti i fornitori e sub-responsabili.
3. Completare DPIA e documenti privacy/contrattuali con professionisti competenti.
4. Distribuire e collaudare scanner/OCR, provider AI e integrazioni su ambiente isolato con soli dati sintetici.
5. Eseguire restore autentico isolato e penetration test indipendente; correggere e ritestare ogni rilievo.
6. Completare collaudo PDF, calendario, ruoli, accessibilità e test end-to-end.
7. Per clienti PA/ASL, ottenere la valutazione dei requisiti e l'approvazione formale dell'ente prima dell'uso.

**Conclusione:** le verifiche automatiche e il controllo del database sono superati per le evidenze indicate. Le sette aree non sono tutte autorizzate al rilascio: le dipendenze esterne sopra elencate restano bloccanti e i gate tecnici non devono essere aperti per aggirarle.
