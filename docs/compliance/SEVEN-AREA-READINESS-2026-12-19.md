# Sanità360 — verifica completa delle sette aree

**Verificato:** 19 dicembre 2026  
**Commit sottoposto ai controlli:** `b572a960de8fe8bcfd70994f5b0eab81fe43e083`  
**Decisione complessiva:** NO-GO per dati sanitari reali, uso clinico e distribuzione ASL/ospedali.

Questo documento distingue i controlli tecnici verificati dai requisiti che dipendono dal titolare, dai clienti, dai fornitori o da verifiche indipendenti. Nessuna voce è considerata chiusa sulla sola base della presenza di codice o documentazione.

## Esito delle sette aree

| # | Area | Verificato ora | Stato e ciò che resta |
|---|---|---|---|
| 1 | Sicurezza applicativa | CI, CodeQL, Gitleaks (rapporto `[]`, zero finding), audit dipendenze, typecheck, build e smoke test completati con successo; autenticazione, sessione attiva, MFA, membership, permessi di reparto, rate limit e controlli server-side presenti. Audit Supabase: nessun finding Security/Health; 45 funzioni, zero SECURITY DEFINER senza search_path fisso e zero SECURITY DEFINER eseguibili da `anon`. | **Parziale.** Mancano penetration test indipendente, verifica TLS/cookie sul runtime distribuito, test live multi-tenant e conferma della configurazione effettiva dell'host. |
| 2 | Database e dati | Progetto Supabase dedicato `mucwnowpslcslgddssbt`, regione `eu-central-1`; 20/20 tabelle applicative con RLS e FORCE RLS e almeno una policy ciascuna; zero tabelle senza policy. `storage.objects` ha RLS attivo e nessuna policy, quindi l'accesso diretto dei client resta chiuso; entrambi i bucket documentali sono privati, limite 15 MiB e MIME allowlist. Zero organizzazioni, membership, documenti, versioni paziente e oggetti Storage; `pg_net` assente. | **Parziale.** Mancano test end-to-end live di isolamento, evidenza completa di cifratura/gestione chiavi e prova autentica di backup/restore su progetto isolato con misurazione RPO/RTO. |
| 3 | AI sanitaria | Gateway server-side con allowlist task/provider, verifica del settore dal server, MFA, rate/budget limit e revisione umana; flag di approvazione globale e settoriale richiesti prima dell'elaborazione. Nessun provider sanitario approvato o runtime privato dimostrato. | **Bloccata intenzionalmente.** Mancano provider/modello e host approvati, DPA/sub-responsabili, prove account-specific di regione, retention, no-training/ZDR, test clinici/linguistici e valutazione MDR/AI Act. I flag restano disattivati. |
| 4 | GDPR e documentazione | Sono presenti bozze e checklist per DPIA, DPA art. 28, informative, registro, retention, incident response, richieste interessati e sub-responsabili. | **Non approvata.** Mancano identità giuridica reale del gestore, ruoli e istruzioni del singolo titolare, basi giuridiche art. 6/9, DPA firmati, DPIA completata quando richiesta, informative definitive, retention approvata e revisione legale/privacy. |
| 5 | Test funzionali | Artefatto CI verificato: **743/743 test superati, 230/230 suite, zero falliti e zero pending**. Build Next.js, OpenNext, smoke test applicativo/API, scanner ClamAV e container voce superati. Il test sintetico backup/ripristino supera anche il rifiuto esplicito di filesystem persistenti per i file temporanei in chiaro. | **Parziale.** Mancano test live scanner/OCR con corpus sintetico, OAuth Google/Microsoft e sincronizzazione calendario su account di prova, test browser/stampa PDF desktop/mobile e collaudo accessibilità. La CI non dimostra l'esercizio dei servizi remoti. |
| 6 | CI e CodeQL | Sul commit indicato: Sanità360 CI run `50503752054` SUCCESS; PostgreSQL Migration Tests `50503752136` SUCCESS; CodeQL `50503752090` SUCCESS. Il job CI ha completato typecheck, test, build, smoke test, audit dipendenze, Gitleaks e SBOM. | **Controlli automatici superati.** Cloudflare Deploy `50503752063` è SKIPPED intenzionalmente. Il workflow richiede inoltre la variable GitHub `SANITA360_PRODUCTION_RELEASE_APPROVED=true` prima di installazione e deploy. Non è stato pubblicato alcun deploy con questa verifica. |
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


## Hardening del deploy — 19 dicembre 2026

Il workflow Cloudflare è stato aggiornato per richiedere la variable GitHub Actions `SANITA360_PRODUCTION_RELEASE_APPROVED=true` prima di installare dipendenze o pubblicare il Worker. È stato aggiunto un test automatico che controlla la presenza e l'ordine del gate. Sul commit `ec288a209fd567b66a501353303bcf7773461ef0` la CI ha superato **743/743 test in 230/230 suite**, PostgreSQL Migration Tests e CodeQL sono SUCCESS; Cloudflare Deploy è SKIPPED. Il gate aggiuntivo non autorizza il rilascio: la variabile deve restare non impostata fino all'approvazione documentata dei requisiti esterni.


## Verifiche aggiuntive e hardening backup — 19 dicembre 2026

- Sul progetto Supabase live, la verifica cataloghi conferma 20/20 tabelle applicative con RLS e FORCE RLS, tutte con policy; nessuna tabella applicativa senza policy. La tabella Storage `storage.objects` ha RLS attivo e nessuna policy, mantenendo chiuso l'accesso diretto ai client; le due cartelle documentali sono private. La verifica ha contato 45 funzioni nello schema `medora`: zero funzioni SECURITY DEFINER senza `search_path` fissato e zero funzioni SECURITY DEFINER eseguibili da `anon`. Gli advisor Supabase Security e Health non hanno restituito finding; l'advisor Performance segnala 15 indici mai usati, informativi e non rimossi perché il database non ha traffico reale.
- Il rapporto Gitleaks allegato alla CI contiene `[]` (zero segreti trovati nella cronologia scansionata). `npm audit --audit-level=moderate` è terminato con successo; SBOM CycloneDX generato.
- I file SQL e gli oggetti Storage in chiaro durante backup/ripristino devono ora essere temporaneamente creati soltanto su `SANITA360_SECURE_TMPDIR`, un mount `tmpfs` con opzione `noswap`. Gli script rifiutano un filesystem persistente. Il runbook è stato aggiornato e il test CI sintetico copre il rifiuto di un mount `ext4` e l'orchestrazione simulata del ripristino.
- Sul commit `bba9037429073cc7b0495db4a6ab4bc0f3be4eb3`: CI `50503461108`, PostgreSQL `50503461100` e CodeQL `50503461079` SUCCESS; deploy `50503461034` SKIPPED. Vitest: 743/743 test e 230/230 suite superati.

La prova backup/ripristino resta **sintetica**: non è stato creato un archivio di dati reali né ripristinato un secondo progetto Supabase. Il test RLS multi-tenant rimane coperto dal workflow PostgreSQL; il test diretto sul progetto live non è stato possibile tramite la sessione SQL privilegiata usata per l'audit. Nessun dato reale è stato inserito.


### Permessi archivio cifrato — verifica aggiuntiva

Lo script di backup applica ora `chmod 700` alla cartella di destinazione dell'archivio cifrato. Il test CI verifica cartella `700`, archivio `600` e checksum `600`, oltre al rifiuto del filesystem persistente per i file temporanei in chiaro. Sul commit `b572a960de8fe8bcfd70994f5b0eab81fe43e083` CI `50503752054`, PostgreSQL `50503752136` e CodeQL `50503752090` sono SUCCESS; Cloudflare Deploy `50503752063` è SKIPPED.
