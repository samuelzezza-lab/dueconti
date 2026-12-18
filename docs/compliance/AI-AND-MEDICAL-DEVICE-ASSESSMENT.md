# Sanità360 — valutazione per funzione AI Act e MDR/IVDR

**Stato: valutazione preliminare; non è una classificazione legale definitiva.**

## 1. Destinazione d'uso proposta
Sanità360 è progettato come strumento di supporto documentale e organizzativo per professionisti sanitari. Non è progettato per diagnosticare, prevenire, monitorare, prevedere, prognosticare, trattare o alleviare una malattia, né per guidare decisioni cliniche individuali. La destinazione d'uso effettiva dipende da funzionalità, marketing, istruzioni, output, contesto e uso ragionevolmente prevedibile.

Qualsiasi funzione che analizzi dati del paziente per produrre informazioni utilizzate in decisioni diagnostiche o terapeutiche richiede nuova valutazione MDR/IVDR, incluso Rule 11 MDR e guidance MDCG 2019-11 rev.1. Non è sufficiente aggiungere un disclaimer per evitare la disciplina.

## 2. Matrice preliminare
| Funzione | Scopo ammesso nella prima versione | Rischio da evitare |
|---|---|---|
| Documenti AI | riassunto amministrativo, estrazione fedele con pagina, ricerca nel testo, confronto documentale | interpretazione clinica, diagnosi, suggerimenti terapeutici, priorità cliniche |
| Controllo pratiche | checklist documentale configurata dallo studio e rilevazione di campi mancanti | dichiarare conformità legale/clinica o completezza universale |
| Traduttore | traduzione/semplificazione di testi da approvare dal professionista | alterare dosaggi, istruzioni cliniche o consenso senza verifica |
| QR Paziente | condividere un testo approvato e limitato | diagnosi, decisioni, esposizione non controllata del fascicolo |
| Agenda | pianificazione amministrativa | triage, priorità cliniche automatiche o scoring pazienti |

## 3. AI Act
Per ogni modello e funzione documentare:
- ruolo di Sanità360: provider, deployer o entrambi, in base al servizio effettivo;
- modello GPAI usato e obblighi del provider;
- classificazione del sistema, incluso eventuale high-risk in relazione a MDR/legislazione armonizzata;
- trasparenza verso gli utenti e istruzioni;
- AI literacy per personale che usa il sistema;
- human oversight, logging e monitoraggio;
- qualità dei dati e gestione dei rischi;
- contratti e istruzioni del provider del modello;
- eventuali obblighi per sistemi high-risk e tempistiche vigenti.

Calendario da ricontrollare: il Regolamento (UE) 2024/1689, nel testo consolidato al 27 luglio 2026, si applica in via generale dal 2 agosto 2026; alcune obbligazioni high-risk hanno date differite (2 dicembre 2027 e 2 agosto 2028 per le categorie previste dal testo consolidato). Verificare sempre le disposizioni transitorie e gli atti modificativi vigenti al momento del rilascio.

## 4. MDR/IVDR
- Formalizzare intended purpose per ogni modulo e per il prodotto nel suo complesso.
- Esaminare claim, UI, istruzioni, output, sito, demo, onboarding e contratti.
- Applicare definizioni e regole MDR/IVDR e guidance MDCG aggiornata.
- Se il software è dispositivo medico, definire classe, percorso di conformità, QMS, gestione rischio, clinical evaluation/performance, documentazione tecnica, PMS/vigilanza e organismo notificato ove richiesto.
- Se non lo è, conservare motivazione documentata e monitorare modifiche di funzionalità e marketing.

## 4-bis. Restrizioni del provider AI da verificare

Le condizioni aggiuntive Gemini API (efficaci 23 marzo 2026) richiedono Paid Services per API Client rivolti a utenti EEA/UK/CH e vietano l'uso dei servizi nella pratica clinica, per fornire consigli medici o in modalità soggette ad approvazione di un'autorità regolatoria dei dispositivi medici. Le Service Specific Terms di Google Cloud chiariscono che attività amministrative non cliniche, come scheduling e altre attività amministrative, non sono ristrette, mentre gli usi clinici restano vietati. La classificazione di Sanità360 e la destinazione d'uso di ciascun modulo devono quindi essere valutate prima di scegliere Google come provider. Non attivare Gemini per traduzione di comunicazioni cliniche o analisi di documenti paziente senza un parere scritto sulla compatibilità con i termini del servizio.

Fonte: https://ai.google.dev/gemini-api/terms — https://cloud.google.com/terms/service-terms/

## 5. Modifiche che riaprono la valutazione
- aggiunta di suggerimenti clinici;
- estrazione o interpretazione di referti per supportare decisioni;
- scoring o prioritizzazione di pazienti;
- raccomandazioni di trattamento;
- uso di immagini mediche;
- automazioni che modificano cartelle o inviano istruzioni ai pazienti;
- claim commerciali che attribuiscono finalità mediche.

## 6. Fonti ufficiali da verificare a ogni release
- Regolamento AI Act consolidato: https://eur-lex.europa.eu/eli/reg/2024/1689/2026-07-27/eng
- MDR: https://eur-lex.europa.eu/eli/reg/2017/745/oj
- IVDR: https://eur-lex.europa.eu/eli/reg/2017/746/oj
- MDCG 2019-11 rev.1 (giugno 2025): https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en
- EHDS: https://eur-lex.europa.eu/eli/reg/2025/327/oj/eng

Non usare questa valutazione preliminare come attestazione di non applicabilità MDR o di classificazione AI Act.

## 7. Legge italiana 132/2025 — professionisti e PA

Il testo vigente consultato della Legge 23 settembre 2025, n. 132 richiede di considerare in particolare:
- **Art. 13:** nelle professioni intellettuali l'AI è strumentale e di supporto all'attività professionale, con prevalenza del lavoro intellettuale del professionista; il destinatario deve ricevere informazioni chiare, semplici ed esaustive sui sistemi AI utilizzati.
- **Art. 14:** nella PA l'AI deve essere conoscibile e tracciabile, strumentale e di supporto all'attività provvedimentale; la responsabilità del procedimento e del provvedimento resta alla persona; sono richieste misure tecniche, organizzative e formative.

Conseguenza per Sanità360: informativa AI chiara per professionisti e destinatari, tracciabilità delle funzioni AI effettivamente utilizzate, supervisione umana e formazione documentata. Per clienti PA, il sistema deve consentire all'ente di mantenere la responsabilità decisionale e la tracciabilità richiesta. Fonti: [Normattiva, art. 13](https://www.normattiva.it/atto/caricaDettaglioAtto?atto.articolo.numero=13&atto.articolo.sottoArticolo=1&atto.codiceRedazionale=25G00143&atto.dataPubblicazioneGazzetta=2025-09-25); [Normattiva, art. 14](https://www.normattiva.it/atto/caricaDettaglioAtto?atto.articolo.numero=14&atto.articolo.sottoArticolo=1&atto.codiceRedazionale=25G00143&atto.dataPubblicazioneGazzetta=2025-09-25).
