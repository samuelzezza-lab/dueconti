# Sanità360 — incident response, retention e continuità

**Stato: procedura progettuale da approvare e testare prima del go-live.**

## 1. Ruoli e contatti da nominare
- Incident commander:
- Referente sicurezza:
- Referente privacy:
- Contatto tecnico hosting:
- Contatto AI provider:
- Contatto clienti/titolari:
- Escalation fuori orario:
Nessun nome o recapito va inventato. Il registro deve essere compilato prima dell'esercizio.

## 2. Classificazione
- P0: sospetta esposizione di dati sanitari, accesso cross-tenant, compromissione privilegiata, perdita chiavi.
- P1: indisponibilità significativa, ransomware, alterazione dati, accesso non autorizzato circoscritto.
- P2: vulnerabilità senza evidenza di sfruttamento o incidente limitato senza dati particolari.
- P3: evento operativo senza impatto sulla riservatezza, integrità o disponibilità dei dati personali.

In caso di dubbio su dati sanitari o cross-tenant, trattare inizialmente come P0.

## 3. Procedura
1. Ricevere e registrare segnalazione con data/ora UTC, fonte e fatti noti; non inserire dati clinici non necessari nel ticket.
2. Attivare il responsabile reperibile e assegnare un ID incidente.
3. Contenere senza distruggere prove: revoca sessioni/token, sospensione integrazione o funzione, blocco accesso/file, isolamento ambiente.
4. Preservare log, snapshot e metadati in modo integro e con accessi limitati.
5. Determinare sistemi, tenant, categorie di dati, interessati, destinatari, periodo e possibile trasferimento.
6. Coinvolgere immediatamente il Titolare cliente; il Responsabile non decide al posto del Titolare se notificare all'Autorità o agli interessati.
7. Fornire al Titolare le informazioni disponibili senza ingiustificato ritardo e aggiornare man mano.
8. Il Titolare valuta l'obbligo di notifica al Garante entro 72 ore da quando ne è venuto a conoscenza, ove applicabile, e comunicazione agli interessati quando ricorrono le condizioni.
9. Rimediare, ripristinare da backup verificato, ruotare credenziali/chiavi e monitorare.
10. Redigere analisi causa radice, impatto, misure correttive, responsabilità e lessons learned.
11. Verificare che gli interessati e i clienti ricevano comunicazioni coerenti con ruoli e obblighi.

## 4. Retention — regola
Non esiste un periodo universale da inventare per tutti i documenti sanitari. Il Titolare stabilisce tempi per categoria in base a finalità, normativa sanitaria, obblighi professionali, prescrizione e policy documentate. Sanità360 applica solo i tempi istruiti e contrattualizzati.

| Categoria | Regola da definire prima dell'attivazione |
|---|---|
| Documenti paziente | Istruzione del Titolare e obblighi sanitari applicabili |
| File temporanei AI | Eliminazione appena completata la finalità, salvo scelta istruita |
| Output/bozze AI | Conservazione solo se salvati/approvati dal professionista |
| QR e sessioni paziente | Funzione QR ritirata; nessun nuovo flusso disponibile. Verificare e cancellare eventuali record storici residui secondo istruzione del titolare |
| Audit log | Periodo motivato, accessi limitati, niente contenuto clinico non necessario |
| Backup | Rotazione e cancellazione a scadenza documentata; restore testato |
| Account/fatturazione | Periodi previsti da obblighi contrattuali/fiscali separati |

### Controlli tecnici già implementati (17 dicembre 2026)
- QR: funzione ritirata; endpoint legacy restituiscono esclusivamente HTTP 410 e la pagina paziente QR non espone un flusso di condivisione. Il job conserva la pulizia dei soli record QR storici eventualmente presenti, senza creare o distribuire nuovi token.
- OAuth Google/Microsoft: stati di autorizzazione monouso con scadenza; eliminazione automatica 24 ore dopo la scadenza.
- Pulizia: job Supabase Cron giornaliero alle 03:30 UTC, attivo su primary e staging. La funzione elimina solo gli stati OAuth e i record QR effimeri scaduti.
- Documenti e contenuti paziente: non esiste ancora una retention automatica; l'eliminazione documento è manuale, rimuove gli oggetti privati e i metadati collegati e gestisce gli eventuali riferimenti QR storici.
- Nessun periodo di conservazione dei documenti clinici o degli audit log è stato inventato o preimpostato. Va deciso dal Titolare dopo analisi normativa, professionale e contrattuale.
- Backup e restore: non ancora provati; RPO/RTO non definiti. Il job di pulizia non costituisce un backup.

## 5. Continuità
- Obiettivi RPO/RTO: da concordare e testare con il provider.
- Backup cifrati, separati dall'ambiente primario e con protezione contro cancellazione malevola.
- Test di restore periodici documentati.
- Procedure per indisponibilità AI: disabilitare funzione senza bloccare accesso ai documenti originali.
- Procedura per indisponibilità agenda e modalità operative manuali.
- Piano comunicazioni clienti e status page senza dettagli di sicurezza sfruttabili.
- Test annuale e dopo modifiche infrastrutturali significative.

## 6. Registro incidente
Per ogni incidente registrare ID, gravità, date UTC, sistemi, tenant, categorie, stima interessati, causa, misure, decisioni del Titolare, notifiche, prove, ripristino, azioni correttive e data di chiusura.
