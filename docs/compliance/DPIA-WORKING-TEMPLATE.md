# Sanità360 — modello di supporto alla DPIA

**Stato: BOZZA NON APPROVATA — da compilare e validare prima del trattamento.**  
La responsabilità della DPIA ex art. 35 GDPR resta del titolare del trattamento (normalmente lo studio/ente per i dati dei pazienti). Sanità360 può fornire informazioni tecniche e supporto, non approvare o firmare la valutazione al posto del titolare.

## 1. Identificazione
- Titolare:
- DPO/RPD, se designato:
- Referente clinico:
- Responsabile sicurezza:
- Responsabile del trattamento (fornitore Sanità360):
- Versione del servizio e data:
- Data prevista di avvio:
- Ambito: ☐ Sanità360 Studio ☐ Sanità360 Public
- Funzioni: ☐ Documenti AI ☐ Controllo pratiche ☐ Traduttore ☐ PDF paziente (approvazione e consegna manuale) ☐ Agenda ☐ integrazioni
- QR paziente: escluso/ritirato dal perimetro iniziale; un eventuale futuro ripristino richiede nuova valutazione e approvazione.

## 2. Descrizione sistematica
Per ogni finalità indicare: operazione, categorie di interessati, dati, fonte, destinatari, sistema, luogo, durata, base giuridica art. 6, condizione art. 9, eventuali obblighi professionali o sanitari.
- Finalità:
- Dati identificativi:
- Dati relativi alla salute:
- Dati amministrativi/assicurativi:
- Dati di autenticazione e audit:
- Dati di minori o persone vulnerabili:
- Origine dei dati:
- Destinatari e sub-responsabili:
- Trasferimenti fuori SEE:
- Retention e cancellazione:
- Riutilizzo per analytics/addestramento: deve essere disabilitato salvo valutazione autonoma, base giuridica e informativa.

## 3. Necessità e proporzionalità
- Perché il trattamento è necessario?
- Quali alternative meno invasive sono state considerate?
- Quali campi possono essere eliminati o pseudonimizzati?
- È possibile evitare che dati identificativi arrivino al provider AI?
- Quali dati sono mostrati al collaboratore e al paziente?
- I dati nei calendari esterni sono minimizzati?
- Le notifiche contengono solo informazioni organizzative?
- Come vengono gestiti diritti, rettifica, limitazione, opposizione e cancellazione?
- Quali obblighi di conservazione sanitaria prevalgono e su quali categorie?

## 4. Flussi e destinatari
Allegare diagramma che comprenda browser, API, database, object storage, backup, AI gateway, provider AI, log, telemetria, email/SMS, integrazioni calendario/gestionale, flusso PDF manuale e assistenza. Il QR va riportato solo come funzione ritirata/non attiva, non come destinatario o canale attuale.
Per ogni fornitore: ragione sociale, servizio preciso, ruolo privacy, paese, regione, sub-responsabili, DPA, trasferimenti, retention, accessi di supporto, certificazioni/attestazioni e data di verifica.

## 5. Valutazione dei rischi per gli interessati
Valutare probabilità e gravità, con motivazione e misure, almeno per:
- accesso non autorizzato a cartelle/documenti;
- commistione dati tra studi o professionisti;
- account compromesso o abuso privilegi;
- errore AI, allucinazione, traduzione imprecisa o citazione errata;
- prompt injection in documenti caricati;
- esposizione tramite URL, log, notifiche, calendari o consegna errata di PDF/copie;
- eventuale riattivazione non autorizzata di endpoint o funzionalità QR (attualmente ritirati);
- indisponibilità, perdita o alterazione dei dati;
- retention e cancellazione non corrette;
- provider o sub-responsabile non idoneo;
- trasferimento internazionale non previsto;
- riutilizzo secondario non autorizzato;
- errori di associazione paziente/documento/appuntamento;
- accessibilità insufficiente o esclusione di utenti vulnerabili.

Per ogni rischio: scenario, asset, interessati, impatto, probabilità, gravità, rischio inerente, misure, rischio residuo, proprietario, scadenza, prova di chiusura.

## 6. Misure previste
- minimizzazione e pseudonimizzazione;
- isolamento tenant verificato lato server e database;
- autenticazione robusta, MFA privilegiata, ruoli e revoca;
- cifratura in transito e a riposo e gestione chiavi;
- file privati, URL firmati a scadenza, scansione malware e parser isolati;
- logging di sicurezza senza contenuti clinici non necessari;
- backup cifrati e restore testato;
- AI con provider approvato, DPA, regione verificata, retention limitata, no training non autorizzato, output con fonti e supervisione;
- PDF paziente da versione approvata, consegna manuale e verifica del destinatario; nessun invio automatico.
- QR escluso dal perimetro iniziale; se riaperto, richiede una DPIA aggiornata e una nuova valutazione di sicurezza.
- calendario con scopes minimi e nessun dettaglio clinico non necessario;
- incident response, vulnerability management e test indipendenti;
- formazione e istruzioni agli utenti.

## 7. Consultazione e decisione
- Parere DPO/RPD:
- Parere responsabile sicurezza:
- Parere professionista sanitario:
- Consultazione interessati/rappresentanti, se appropriata:
- Consultazione preventiva Autorità ex art. 36, se il rischio residuo resta elevato:
- Decisione motivata del titolare:
- Data e prossima revisione:

## 8. Esito
☐ Non avviare: misure insufficienti  
☐ Avviare solo dopo chiusura dei rischi elencati  
☐ Avviare con rischio residuo accettato e motivato dal titolare  
☐ Consultazione preventiva necessaria

**Non usare questo modello come prova che la DPIA sia stata completata.**
