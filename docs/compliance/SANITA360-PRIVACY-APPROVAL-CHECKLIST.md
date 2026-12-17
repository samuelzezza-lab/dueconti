# Sanità360 — checklist privacy, sicurezza e valutazione del prodotto

**Modello di lavoro da compilare con il Titolare, DPO/RPD, consulenti legali e responsabili IT. Non è una DPIA, un DPA firmato, una certificazione o un parere legale.**

## A. Ruoli e perimetro

- [ ] Identificare per ogni flusso il Titolare del trattamento e i suoi recapiti.
- [ ] Stabilire formalmente se il fornitore Sanità360 agisce come Responsabile ex art. 28 GDPR o con un ruolo diverso.
- [ ] Elencare eventuali sub-responsabili, hosting, database, OCR, AI, email, monitoraggio e assistenza.
- [ ] Definire le istruzioni documentate del Titolare e le finalità consentite.
- [ ] Escludere usi secondari, addestramento modelli, pubblicità e riutilizzo dei documenti senza una base giuridica autonoma e valida.
- [ ] Definire categorie di interessati, dati, destinatari, sistemi, paesi e flussi transfrontalieri.

## B. Registro dei trattamenti e basi giuridiche

Per ogni funzione compilare una scheda distinta:

| Funzione | Dati trattati | Finalità | Base giuridica / condizione art. 9 | Conservazione |
|---|---|---|---|---|
| Documenti AI | Da mappare | Assistenza amministrativa documentale | Da determinare dal Titolare | Da definire |
| Controllo pratiche | Da mappare | Checklist amministrativa | Da determinare dal Titolare | Da definire |
| Traduttore sanitario | Da mappare | Traduzione comunicazioni/documenti | Da determinare dal Titolare | Da definire |
| QR paziente | Da mappare | Consegna temporanea di messaggio approvato | Da determinare dal Titolare | Da definire |
| Agenda | Dati organizzativi e riferimenti minimizzati | Organizzazione appuntamenti | Da determinare dal Titolare | Da definire |

Non trattare la spunta “ho letto l'informativa” come consenso generale al trattamento sanitario. Ogni consenso eventualmente necessario deve avere finalità specifica, base giuridica e prova separate.

## C. Valutazione d'impatto (DPIA)

Il Titolare e il DPO devono valutare se il trattamento richiede una DPIA ai sensi dell'art. 35 GDPR. La valutazione deve almeno descrivere:

- [ ] natura, ambito, contesto e finalità;
- [ ] necessità e proporzionalità dei trattamenti;
- [ ] rischi per diritti e libertà delle persone;
- [ ] misure per affrontare i rischi, incluse garanzie e sicurezza;
- [ ] rischi residui e decisione motivata;
- [ ] necessità di consultazione preventiva dell'Autorità, ove applicabile.

## D. Contratto Responsabile (DPA)

Prima di attivare dati reali, il contratto deve essere verificato e firmato dalle parti competenti. Verificare almeno: oggetto/durata/natura/finalità, categorie di dati e interessati, istruzioni, riservatezza, misure art. 32, sub-responsabili, assistenza per diritti e DPIA, incidenti, audit, cancellazione/restituzione, localizzazione e trasferimenti.

## E. Misure tecniche e organizzative

- [ ] Test indipendenti di isolamento tra studi, autorizzazioni e RLS.
- [ ] MFA per ruoli privilegiati e processo sicuro di recupero account.
- [ ] Gestione e rotazione dei secrets; nessun service-role key nel browser o Git.
- [ ] Cifratura in transito e a riposo; gestione e rotazione chiavi documentata.
- [ ] Scansione malware, parser isolati, limiti CPU/memoria/tempo e protezione da decompression bomb.
- [ ] Rate limiting, protezione brute force, log redatti e alerting.
- [ ] Backup DB e Storage separati, accessi limitati, restore testato.
- [ ] Retention per categoria e cancellazione verificata anche su copie e backup secondo policy approvata.
- [ ] Procedura di gestione incidenti, registro e contatti reperibili.
- [ ] Test accessibilità, browser/mobile, disponibilità e continuità.

## F. AI, OCR e traduzione

Per ogni fornitore o modello verificare prima della configurazione: identità giuridica, DPA, regione effettiva, subprocessori, retention, logging, training, trasferimenti internazionali, licenza commerciale, sicurezza, SLA e costi.

- [ ] Nessun dato sanitario inviato a endpoint consumer o provider non approvato.
- [ ] Nessun fallback automatico verso AI pubblica.
- [ ] Output sempre marcato come bozza da revisionare.
- [ ] OCR e traduzione non considerati certificazione di autenticità o correttezza.
- [ ] Valutazione MDR/qualificazione software come dispositivo medico, se applicabile al caso d'uso.
- [ ] Valutazione AI Act e obblighi applicabili al ruolo e al contesto d'uso.

## G. QR e paziente

- [ ] Informativa completa fornita dal Titolare, approvata dal DPO/legale.
- [ ] Verifica del destinatario e istruzioni di consegna definite.
- [ ] QR monouso, breve scadenza, sessione breve, revoca verificata.
- [ ] Test che nessun token compaia in log, analytics, URL query, referrer o support tickets.
- [ ] Lingua scelta dal professionista e testo approvato prima della pubblicazione.
- [ ] Test end-to-end su browser mobile, revoca, scadenza e tentativi di riutilizzo.

## H. Gate di rilascio

Non abilitare l'upload e non usare dati sanitari reali finché ogni voce pertinente non ha un proprietario, una prova allegata e una firma/approvazione competente. Il codice e i test CI non sostituiscono la verifica contrattuale, organizzativa, legale e indipendente.

**Stato attuale:** checklist non compilata; approvazioni non acquisite; nessuna dichiarazione di conformità o idoneità per ASL/ospedali.
