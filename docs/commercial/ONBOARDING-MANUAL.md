# Sanità360 — manuale operativo e onboarding

**Versione di lavoro — 17 dicembre 2026.** Questo manuale descrive i flussi implementati e distingue quelli che richiedono ancora attivazione tecnica. Non autorizza l'inserimento di dati sanitari reali: la pagina Privacy e il gate di rilascio devono essere aggiornati e approvati prima del go-live.

## 1. Prima di attivare uno studio

Il proprietario dello studio deve completare e documentare:
- identificazione del titolare e contatti privacy;
- verifica della base giuridica e delle condizioni dell'art. 9 GDPR per ogni finalità;
- accordo ex art. 28 con Sanità360 e autorizzazione dei sub-responsabili effettivi;
- informativa del titolare, retention per categoria e istruzioni di cancellazione;
- verifica del provider AI, del servizio cloud, dei trasferimenti, dei backup e del supporto;
- formazione dei professionisti e definizione delle responsabilità di approvazione umana.

Non inserire dati reali finché il gate di rilascio non è stato formalmente chiuso.

## 2. Account e studio

1. Crea un account con un indirizzo email controllato dal professionista.
2. Conferma l'indirizzo email tramite il link ricevuto.
3. Accedi e crea lo studio. Il primo account diventa proprietario.
4. Seleziona lo studio attivo dall'Area personale.
5. Usa una password robusta e non condividere le credenziali.

### Collaboratori
Il proprietario o un amministratore può creare un invito:
1. inserisce l'email esatta del collaboratore;
2. seleziona il ruolo disponibile;
3. crea il link personale e lo condivide direttamente con il destinatario;
4. il collaboratore apre il link, si registra o accede con la stessa email e accetta l'invito.

Gli inviti scadono dopo 7 giorni, sono monouso e sono vincolati all'email verificata. Il sistema limita gli inviti in attesa a 25 per studio. L'invio dell'email non è automatico: il link viene condiviso manualmente. Il proprietario/amministratore può vedere gli inviti e revocare quelli ancora in attesa.

### Ruoli
- **Proprietario:** gestione dello studio e dei ruoli, impostazioni e funzioni abilitate.
- **Amministratore:** gestione operativa e collaboratori secondo i limiti previsti.
- **Professionista:** uso delle funzioni professionali autorizzate.
- **Assistente:** supporto operativo con permessi limitati.
- **Sola lettura:** consultazione nei limiti del ruolo.

Le autorizzazioni sono verificate dal server e dal database; l'interfaccia non è l'unico controllo.

### Sessioni e sicurezza
- “Esci da questo dispositivo” termina la sessione locale.
- “Disconnetti tutti i dispositivi” revoca tutte le sessioni dell'account.
- Le API sensibili controllano la sessione Auth attiva; i collegamenti OAuth dell'agenda sono legati alla sessione che li ha avviati.
- In caso di sospetto accesso non autorizzato, revoca le sessioni e contatta il referente sicurezza.

## 3. Agenda

Il professionista può collegare il proprio account Google o Microsoft quando l'integrazione è configurata e autorizzata. Concedi soltanto gli scope richiesti e revoca il collegamento quando non è più necessario.

Non inserire diagnosi, dettagli clinici o informazioni sanitarie non necessarie nei titoli o nelle descrizioni degli eventi esterni. Prima del go-live devono essere completati i test OAuth, conflitti, sincronizzazione, retry e revoca.

GipoNext e AlfaDocs non sono inclusi nel primo flusso OAuth già implementato: non considerarli collegati finché non esistono API ufficiali, autorizzazioni e test specifici.

## 4. Documenti AI

**Funzione da abilitare solo dopo la chiusura dei gate AI, scanner, OCR, storage e privacy.**

Quando attiva:
1. carica un documento ammesso;
2. attendi il controllo di sicurezza e l'estrazione;
3. controlla il documento e le pagine citate;
4. verifica manualmente ogni dato estratto;
5. approva o correggi il risultato prima di condividerlo.

L'output AI è una bozza. Non sostituisce la valutazione del professionista e non deve formulare diagnosi o decisioni cliniche.

## 5. Controllo pratiche

La funzione è un supporto amministrativo basato su checklist e fonti fornite. Non certifica la completezza legale o clinica di una pratica e non inventa scadenze, requisiti o obblighi.

Il professionista deve:
- selezionare la checklist corretta;
- verificare le fonti ufficiali e la loro data;
- marcare solo gli elementi effettivamente verificati;
- registrare le lacune e assegnare un responsabile;
- non considerare il risultato come parere legale o garanzia di rimborso.

## 6. Traduttore sanitario e QR paziente

**Flusso da usare soltanto dopo test linguistici, provider approval, privacy notice e gate di rilascio.**

Flusso previsto:
1. il professionista seleziona la lingua del paziente;
2. inserisce il testo o il documento necessario;
3. controlla la traduzione e la semplificazione;
4. approva la versione destinata al paziente;
5. genera un QR monouso e a scadenza;
6. il paziente apre la pagina, prende visione dell'informativa e conferma quanto richiesto;
7. il contenuto approvato viene mostrato nella lingua scelta.

Il QR non deve contenere nome, codice fiscale, diagnosi o altri dati personali nell'URL. La traduzione deve essere sempre verificata da un professionista; non è un sostituto dell'interprete quando è necessaria una comunicazione clinica qualificata.

## 7. Cancellazione e retention

- L'eliminazione di un documento revoca i QR collegati, interrompe le sessioni paziente, rimuove gli oggetti privati e cancella i metadati collegati.
- Gli stati OAuth scaduti da oltre 24 ore e i QR scaduti da oltre 30 giorni sono puliti da un job giornaliero.
- La retention dei documenti clinici, delle istruzioni paziente e degli audit log non è automatizzata: deve essere definita dal titolare per categoria e secondo gli obblighi applicabili.
- Non promettere cancellazione immediata di backup o copie non ancora sottoposte a una policy verificata.

## 8. Supporto e segnalazione problemi

Per una segnalazione tecnica includere:
- data e ora (con fuso orario);
- funzione e ambiente;
- passaggi per riprodurre il problema;
- codice errore o ID richiesta, se disponibile;
- screenshot oscurato da nomi, email, codici fiscali e dati sanitari.

**Non inviare mai documenti clinici, QR attivi, password, token o dati di pazienti al supporto.**

Il canale ufficiale, gli orari, i tempi di risposta e le escalation devono essere pubblicati e approvati prima della vendita del servizio.
