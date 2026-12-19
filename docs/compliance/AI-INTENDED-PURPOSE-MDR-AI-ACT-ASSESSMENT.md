# Sanità360 — destinazione d'uso e verifica MDR / AI Act

**Stato:** valutazione preliminare di prodotto, non parere regolatorio e non classificazione ufficiale. Da sottoporre a consulente MDR/IVDR e legale AI prima del rilascio.

## 1. Perché serve

La qualificazione del software dipende dalla destinazione d'uso dichiarata dal fabbricante e dalle funzioni effettive, incluse le dichiarazioni commerciali, la documentazione e il modo in cui il prodotto viene presentato. Non basta chiamarlo “assistente amministrativo” se in realtà interpreta dati per decisioni cliniche.

La Commissione europea spiega che i sistemi AI destinati a finalità mediche possono ricadere negli obblighi per sistemi ad alto rischio; la classificazione deve essere fatta funzione per funzione e rispetto alla normativa di prodotto applicabile. Riferimenti ufficiali: MDR (UE) 2017/745, AI Act (UE) 2024/1689, guida MDCG 2019-11 rev.1 e pagina Commissione europea sull'AI in sanità.

## 2. Destinazione d'uso prudenziale da sottoporre a verifica

**Bozza da validare:** software professionale di supporto documentale e organizzativo che consente a operatori autorizzati di acquisire, organizzare, estrarre testo, formattare, tradurre e preparare bozze di comunicazioni o istruzioni già definite dal professionista. Il professionista mantiene il controllo, verifica e approva ogni risultato prima dell'uso o della consegna.

Questa formulazione non determina da sola l'esclusione dal MDR. La valutazione deve guardare a ogni funzione e ai claim reali.

## 3. Analisi funzione per funzione

| Funzione | Perimetro prudenziale | Rischio regolatorio da verificare |
|---|---|---|
| OCR e acquisizione documenti | Conversione tecnica di immagini/file in testo | Evitare interpretazione clinica autonoma; verificare se output è usato per finalità mediche |
| Riassunto documentale | Sintesi fedele per consultazione del professionista | Se interpreta risultati o influenza diagnosi/trattamento, possibile software dispositivo medico |
| Traduttore sanitario | Traduzione linguistica di testo fornito e approvato | Validazione umana obbligatoria; errore può incidere sulla sicurezza del paziente |
| Semplificazione linguistica | Riformulazione senza aggiungere indicazioni cliniche | Vietato inventare, omettere o modificare dosaggi, frequenze, avvertenze o istruzioni |
| Controllo pratiche | Controllo amministrativo di completezza e scadenze | Non trasformarlo in valutazione clinica o priorità assistenziale |
| Agenda | Pianificazione e promemoria organizzativi | Non deve assegnare priorità clinica o triage automatizzato |
| PDF paziente | Preparazione di una copia stampabile/salvabile dal browser da contenuto approvato dal professionista; consegna manuale | Verificare che il contenuto non modifichi decisioni cliniche; valutare fedeltà, destinatario, copie e uso previsto. QR ritirato e fuori dal perimetro attivo |
| Chat AI libera | Risposte generiche contestuali al settore | Separare rigorosamente contenuti generali da decisioni cliniche; vietare consigli diagnostici/terapeutici non autorizzati |
| Funzioni finanziarie/legali/tecniche | Supporto documentale non sostitutivo del professionista | Valutare normative settoriali, responsabilità professionale e trasparenza per ogni settore |

## 3-bis. Mappatura preliminare delle attività AI effettivamente presenti nel backend

La lista seguente deriva dagli identificativi delle attività ammessi da `src/server/medora/ai-policy.ts` e dallo schema di richiesta del gateway. È una mappatura tecnica iniziale, non una classificazione MDR definitiva.

| Identificativo tecnico | Attività prevista da verificare | Punto critico per la qualificazione |
|---|---|---|
| `voice_report_from_transcript` | Bozza di report da dettatura/trascrizione | Se genera contenuto clinico relativo a un paziente, verificare finalità medica e impatto sulle decisioni |
| `patient_history_summary` | Sintesi di anamnesi/storia paziente | Priorità alta di valutazione: una sintesi usata per diagnosi, prognosi o trattamento può ricadere nel MDR |
| `professional_document_assistance` | Assistenza su documenti professionali | Attività troppo ampia: definire input, output e usi ammessi; non basta la revisione del medico per escludere MDR |
| `physio_cycle_report` | Report relativo a ciclo fisioterapico | Verificare se valuta progressi, risultati o orienta il percorso riabilitativo individuale |
| `colleague_letter_draft` | Bozza di comunicazione/lettera tra professionisti | Distinguere formattazione e traduzione da sintesi/interpretazione clinica |
| `patient_instruction_sheet` | Preparazione di istruzioni per il paziente | Priorità alta: un contenuto che influenza cura o trattamento individuale richiede valutazione MDR |
| `practice_reimbursement_check` | Controllo pratiche di rimborso | Mantenere il controllo su completezza amministrativa e requisiti documentali; evitare giudizi clinici |
| `practice_record_audit` | Controllo documentale di pratiche | Definire checklist amministrative e fonti; evitare valutazioni cliniche o decisioni sul paziente |
| `practice_prescription_check` | Controllo di prescrizioni | Priorità alta: chiarire se controlla solo presenza/formato/campi o anche appropriatezza, dosi, interazioni e terapia |
| `practice_fse_readiness` | Preparazione documentale/tecnica FSE | Limitare a requisiti tecnici e completezza documentale; nessuna valutazione clinica |
| `practice_studio_status` | Stato operativo dello studio | Ambito organizzativo; verificare che non produca priorità cliniche o decisioni sui pazienti |
| `patient_communication_translation` | Traduzione di comunicazioni sanitarie | Separare traduzione fedele da generazione/modifica di istruzioni cliniche; test di fedeltà e revisione qualificata |
| `appointment_administrative_message` | Messaggi organizzativi sugli appuntamenti | Escludere triage, priorità clinica e interpretazione di sintomi |
| `assistant_chat` | Chat di assistenza contestuale | Definire limiti effettivi, perché una chat libera può sconfinare in consigli clinici |
| `professional_assistant_chat` | Assistente professionale per settore | La policy di settore non basta: verificare prompt, strumenti, output e claim della variante sanitaria |

### Condizioni tecniche da applicare alla mappatura

- Nessuna attività deve essere descritta nel marketing con capacità più ampie di quelle effettivamente verificate.
- La revisione umana è una misura di sicurezza, ma **non esclude automaticamente** la qualificazione come dispositivo medico.
- I controlli di prescrizione devono distinguere in modo verificabile controllo amministrativo/formale e valutazione clinica.
- La traduzione deve preservare fedelmente testo, numeri, unità, dosaggi, frequenze, negazioni e avvertenze; non deve completare informazioni mancanti né inventare indicazioni.
- Il PDF paziente è una modalità di consegna di una versione approvata, non una certificazione clinica né un'approvazione normativa del contenuto.
- Le chat devono avere limiti server-side e test avversariali, non soltanto istruzioni nel prompt.
- Ogni attività deve avere un proprietario di prodotto, una destinazione d'uso, esempi di input/output, rischi di errore, test di validazione e decisione regolatoria documentata.
- Finché la classificazione non è conclusa, il gate di elaborazione AI per dati sanitari reali resta chiuso.

## 4. Claim vietati finché non verificati

Non usare nel sito, nelle demo, nelle offerte o nei contratti:
- “diagnostica”, “diagnosi automatica”, “individua patologie”;
- “decide la terapia”, “prescrive”, “triage automatico”;
- “clinicamente validato”, “certificato MDR”, “dispositivo medico”;
- “conforme GDPR”, “approvato dal Garante”, “certificato ASL/SSN”;
- “pronto per ospedali e ASL”, “FSE interoperabile”;
- “zero data retention” o “dati sempre solo in Europa” senza prova contrattuale e tecnica.

## 5. Obblighi AI Act da mappare

- Alfabetizzazione AI per le persone che operano e usano il sistema, secondo ruolo.
- Trasparenza quando si interagisce direttamente con AI o quando contenuti sintetici devono essere identificati.
- Se il sistema è ad alto rischio: sistema di gestione del rischio, governance dei dati ove applicabile, documentazione tecnica, logging, trasparenza verso deployer, supervisione umana, accuratezza, robustezza, cybersecurity, valutazione di conformità e monitoraggio post-market secondo ruolo e categoria.
- Valutare separatamente obblighi del provider del modello GPAI e del provider/deployer del sistema AI.
- Verificare date di applicazione e disposizioni transitorie vigenti al momento del rilascio; non assumere un'unica data per tutto il regolamento.

## 6. Evidenze richieste prima della decisione

- Specifiche funzionali e schermate reali di ogni funzione.
- Destinazione d'uso e utenti previsti.
- Claim commerciali, sito, brochure, istruzioni e output di esempio.
- Analisi dei possibili danni e gravità degli errori.
- Valutazione della regola 11 MDR e classe eventuale.
- Parere scritto di consulente regolatorio MDR/AI Act.
- Piano di gestione rischio, validazione, usabilità e sorveglianza se applicabile.
- Decisione documentata per ogni funzione: fuori perimetro MDR / dispositivo medico / non determinato.
- Valutazione AI Act collegata alla qualificazione del prodotto e all'uso previsto.

## 7. Decisione temporanea

Fino al parere scritto:
- mantenere funzioni documentali e amministrative in ambiente di test;
- non formulare claim clinici;
- non utilizzare output AI come decisione clinica;
- mantenere bloccata l'elaborazione AI di dati sanitari reali;
- mantenere bloccato il QR paziente;
- non vendere a strutture sanitarie come dispositivo medico o sistema clinico approvato.

**Esito:** classificazione MDR/AI Act aperta. La destinazione d'uso prudenziale è una proposta da sottoporre a verifica, non una garanzia di esclusione dal MDR.
