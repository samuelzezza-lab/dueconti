# Sanità360 — politica di trasparenza e uso dell'intelligenza artificiale

**Versione 0.1 — 18 dicembre 2026. Bozza operativa, da validare con legale regolatorio, privacy e professionisti sanitari prima della pubblicazione.**

## 1. Destinazione d'uso iniziale

Sanità360 è concepito come strumento di supporto documentale e organizzativo per professionisti. Per la prima versione sanitaria, le funzioni devono limitarsi a:
- estrazione fedele di testo da documenti;
- riassunto descrittivo di contenuti forniti dall'operatore, senza interpretazione clinica;
- traduzione e semplificazione linguistica di testi che il professionista ha predisposto o selezionato;
- checklist documentali configurate dallo studio;
- organizzazione amministrativa e agenda.

Non sono autorizzati: diagnosi, triage, prognosi, prescrizione, raccomandazioni terapeutiche, interpretazione autonoma di immagini diagnostiche, scoring clinico, prioritizzazione di pazienti o decisioni automatizzate che influenzano cura e accesso ai servizi.

La destinazione d'uso effettiva dipende da funzione, output, istruzioni, marketing e uso prevedibile. Un disclaimer non esclude l'applicazione del MDR se il software ha una finalità medica.

## 2. Ruoli ai sensi dell'AI Act

Per ogni funzione e modello deve essere documentato se Sanità360 opera come provider del sistema AI, deployer o in entrambi i ruoli. Il ruolo non può essere scelto solo per contratto.

Il fascicolo per funzione deve includere:
- nome/versione del sistema e modello;
- finalità prevista, utenti e ambiente;
- provider del modello e condizioni d'uso;
- classificazione AI Act, motivazione e data di riesame;
- valutazione MDR/IVDR se applicabile;
- dati in ingresso, output e log;
- istruzioni e limitazioni;
- supervisione umana e procedure di escalation;
- test di qualità, robustezza, bias e sicurezza;
- formazione/AI literacy degli utilizzatori;
- gestione modifiche, incidenti e monitoraggio.

## 3. Trasparenza verso gli utenti

Prima di usare una funzione AI, l'interfaccia e la documentazione devono comunicare in modo comprensibile:
- che l'utente sta interagendo con una funzione AI;
- quali dati vengono inviati e a quale fornitore, se autorizzato;
- per quale scopo è generato l'output;
- limiti, possibilità di errore e necessità di verifica;
- chi è responsabile della revisione e approvazione;
- se l'output viene salvato o condiviso.

La presente policy non autorizza alcun invio di dati reali: il gate server-side AI resta chiuso finché non sono completati DPA, opt-out training, ZDR quando applicabile, trasferimenti, DPIA e approvazione del titolare.

## 4. Supervisione professionale

- Ogni sintesi o traduzione sanitaria è una bozza.
- Il professionista verifica completezza, fedeltà, numeri, dosaggi, date, unità e istruzioni.
- L'output non viene inviato automaticamente al paziente.
- Le modifiche e approvazioni devono essere tracciate con utente e data, senza duplicare contenuti clinici nei log.
- Se il testo è ambiguo, incompleto o il modello non è sicuro, il sistema deve chiedere verifica umana e non inventare informazioni.
- L'utente deve poter rifiutare l'output e tornare al documento originale.

## 5. AI literacy

Prima dell'uso produttivo, il gestore deve predisporre un programma documentato di alfabetizzazione AI adeguato a ruoli e conoscenze degli utenti, ai sensi dell'art. 4 AI Act. Il programma comprende:
- cosa fa e cosa non fa il sistema;
- limiti, allucinazioni e bias;
- rischi di prompt injection e documenti malevoli;
- protezione dei dati e divieto di caricare dati non autorizzati;
- verifica di traduzioni, numeri, dosaggi e riferimenti;
- supervisione, escalation e segnalazione incidenti;
- uso responsabile e divieto di delegare decisioni cliniche all'AI.

Registrare contenuti, data, destinatari e verifica di apprendimento. Non dichiarare formazione completata finché non viene erogata.

## 6. Gestione dei modelli e dei provider

- Modelli e provider devono essere inseriti nel registro fornitori.
- Vietato inviare dati sanitari prima di approvazione contrattuale e tecnica.
- Vietato l'uso dei dati del cliente per training, fine-tuning, benchmark o miglioramento del modello, salvo separato progetto e base giuridica/contratto validi.
- Training opt-out e ZDR sono controlli separati: devono essere verificati direttamente nel tenant del provider.
- Usare esclusivamente endpoint e modelli approvati; bloccare endpoint alternativi o non regionali.
- Mantenere versioni, parametri, data e motivazione di ogni aggiornamento.
- Prevedere fallback sicuro: nessun provider alternativo automatico se non è stato approvato.

## 7. AI Act — calendario e obblighi

Il Regolamento (UE) 2024/1689 è applicabile in via generale dal 2 agosto 2026; gli obblighi di AI literacy e le pratiche vietate si applicano secondo le date specifiche. Nel testo consolidato consultato, alcune disposizioni per sistemi ad alto rischio dell'Allegato III decorrono dal 2 dicembre 2027 e quelle per sistemi collegati a prodotti dell'Allegato I dal 2 agosto 2028. Le date devono essere ricontrollate a ogni release perché il testo è stato modificato e può essere ulteriormente aggiornato.

L'art. 50 richiede trasparenza per le categorie di sistemi e contenuti ivi previste; la sua applicabilità deve essere valutata per ciascun flusso e non presunta in modo generico. Gli obblighi del provider di modello GPAI e quelli del provider/deployer del sistema sono distinti.

## 8. MDR/IVDR — riesame obbligatorio

Ogni modifica che aggiunga interpretazione clinica, decisione terapeutica, triage, previsione, monitoraggio, immagini mediche o suggerimenti clinici riapre la valutazione MDR/IVDR. Applicare la guida MDCG 2019-11 rev.1 e la regola 11 MDR quando pertinente. Se il software è dispositivo medico, il rilascio è sospeso fino al completamento del percorso di conformità, gestione rischio, valutazione clinica, documentazione tecnica e sorveglianza applicabili.

## 9. Registrazione e riesame

Il responsabile prodotto/regolatorio deve aggiornare il fascicolo:
- prima di ogni nuova funzione o provider;
- a ogni modifica significativa del modello;
- almeno annualmente;
- dopo incidente, reclamo o errore clinicamente rilevante.

**Stato attuale:** nessuna funzione AI sanitaria è autorizzata a trattare dati reali; il gate runtime resta chiuso.


## 10. Registro fonti normative aggiornato

Il calendario AI Act e le fonti MDR sono verificati nel documento `LEGAL-SOURCE-VERIFICATION-REGISTER.md`. Prima di ogni rilascio, aggiornare questa policy in base al testo consolidato vigente e alla classificazione documentata del singolo modulo. La formazione AI literacy deve essere realmente erogata e registrata: la policy da sola non prova l'adempimento.
