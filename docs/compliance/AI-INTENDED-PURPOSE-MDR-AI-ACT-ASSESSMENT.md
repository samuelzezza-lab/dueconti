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
| QR paziente | Consegna sicura di contenuto approvato dal professionista | Rischio privacy e sicurezza elevato; resta bloccato finché verifica destinatario e DPIA non sono approvate |
| Chat AI libera | Risposte generiche contestuali al settore | Separare rigorosamente contenuti generali da decisioni cliniche; vietare consigli diagnostici/terapeutici non autorizzati |
| Funzioni finanziarie/legali/tecniche | Supporto documentale non sostitutivo del professionista | Valutare normative settoriali, responsabilità professionale e trasparenza per ogni settore |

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
