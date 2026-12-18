# Sanità360 — procedura di risposta agli incidenti e data breach

**Stato:** procedura tecnica di lavoro. Deve essere approvata, adattata ai fornitori effettivi e resa operativa con referenti e contatti reali prima del go-live. Non sostituisce le procedure del titolare cliente o gli obblighi NIS2 eventualmente applicabili.

## 1. Obiettivi e regole

La procedura si applica a sospetti o confermati:
- accessi non autorizzati a organizzazioni, account, documenti o QR;
- divulgazione, perdita, alterazione o indisponibilità di dati personali, soprattutto sanitari;
- compromissione di credenziali, chiavi API, sessioni o provider;
- malware, ransomware, esfiltrazione, errore di configurazione o accesso improprio da parte di supporto;
- invio non autorizzato di contenuti a un provider AI, calendario, email o altro sub-responsabile.

**Regola di priorità:** proteggere le persone, contenere l'incidente e preservare le prove. Non cancellare log o evidenze per “ripulire” il sistema.

## 2. Ruoli da assegnare prima dell'attivazione

| Ruolo | Responsabilità | Nominativo/contatto |
|---|---|---|
| Incident lead Sanità360 | Coordina contenimento, decisioni tecniche e aggiornamenti | [DA ASSEGNARE] |
| Referente privacy Sanità360 | Valuta impatto, supporta il titolare e gestisce il registro incidenti | [DA ASSEGNARE] |
| Referente sicurezza | Analisi tecnica, credenziali, log, ripristino | [DA ASSEGNARE] |
| Referente del cliente/titolare | Decide le misure e le notifiche per il proprio trattamento | [DA ASSEGNARE PER CLIENTE] |
| DPO/RPD | Consulenza e supporto quando nominato | [DA COMPILARE] |
| Contatti fornitori | Supabase, Cloudflare, Mistral, calendario, OCR/email effettivamente usati | [DA COMPILARE] |

Non inventare nominativi, recapiti o reperibilità. Se un ruolo non è coperto, il servizio non è pronto per dati sanitari reali.

## 3. Procedura operativa

### Fase A — Segnalazione e triage

1. Ricevere la segnalazione tramite il canale sicuro indicato al cliente.
2. Registrare data/ora UTC, segnalante, sistema interessato, organizzazione coinvolta e descrizione minima.
3. Non inserire diagnosi, testo dei referti o contenuti clinici nel ticket se non indispensabili.
4. Classificare come sospetto finché non è verificato; non ritardare il contenimento per completare la classificazione.
5. Avvisare immediatamente incident lead, privacy e sicurezza.

### Fase B — Contenimento

A seconda dell'incidente:
- sospendere account/sessioni e revocare token compromessi;
- disabilitare temporaneamente la funzione, il provider o l'integrazione coinvolta;
- revocare QR e link esposti;
- bloccare nuove elaborazioni AI se è sospettato un invio improprio;
- ruotare i segreti compromessi esclusivamente nei pannelli sicuri;
- isolare storage, bucket o processi coinvolti senza distruggere le prove;
- preservare snapshot e log necessari con accesso ristretto.

### Fase C — Valutazione e impatto

Determinare e documentare:
- categorie e volume approssimativo dei dati;
- se sono coinvolti dati sanitari, minori o persone vulnerabili;
- organizzazioni e interessati potenzialmente coinvolti;
- destinatari, provider e paesi eventualmente coinvolti;
- accesso, acquisizione, alterazione, perdita o indisponibilità;
- durata dell'esposizione e possibilità di abuso;
- misure già applicate e rischio per diritti e libertà delle persone.

La valutazione deve distinguere incidente di sicurezza, violazione di dati personali GDPR e incidente cyber soggetto a eventuali obblighi NIS2: possono sovrapporsi ma non sono la stessa cosa.

### Fase D — Comunicazione al titolare

Se Sanità360 opera come responsabile, informa il titolare **senza ingiustificato ritardo** dal momento in cui viene a conoscenza della violazione, usando il canale concordato nel DPA. Il contratto dovrebbe fissare un obiettivo interno più rapido (ad esempio prima segnalazione entro 12 ore dalla conferma ragionevole), da validare con il titolare e i fornitori.

Fornire aggiornamenti progressivi, anche se la valutazione non è conclusa. Il responsabile non decide al posto del titolare se notificare al Garante o agli interessati.

### Fase E — Notifica e comunicazione

Il titolare valuta:
- notifica al Garante entro 72 ore da quando ne è venuto a conoscenza, salvo che sia improbabile un rischio per diritti e libertà;
- motivazione dell'eventuale ritardo;
- comunicazione agli interessati senza ingiustificato ritardo quando la violazione presenta un rischio elevato, salvo eccezioni previste dal GDPR;
- ulteriori notifiche a CSIRT/ACN o autorità competenti quando il soggetto e l'incidente ricadono in NIS2 o altre norme.

Ogni decisione di notificare o non notificare deve essere documentata dal soggetto obbligato, con motivazione e data.

### Fase F — Eradicazione, ripristino e verifica

1. Rimuovere la causa e correggere la configurazione vulnerabile.
2. Ruotare credenziali e invalidare sessioni/token quando necessario.
3. Ripristinare da backup verificati e puliti.
4. Testare accessi, isolamento tenant, integrità e funzionalità.
5. Riaprire il servizio soltanto con approvazione dell'incident lead e del referente privacy/sicurezza.
6. Per incidenti sanitari, ottenere anche l'approvazione del titolare cliente prima di riattivare il trattamento coinvolto.

### Fase G — Chiusura e miglioramento

- redigere cronologia, causa radice, impatto, misure e decisioni;
- registrare l'incidente anche quando non è notificabile;
- documentare gli obblighi contrattuali e normativi assolti;
- aggiornare DPIA, registro trattamenti, analisi rischi e DPA se necessario;
- assegnare azioni correttive, proprietario e scadenza;
- eseguire un test di efficacia delle correzioni.

## 4. Tempi interni proposti

| Evento | Obiettivo operativo |
|---|---|
| Presa in carico segnalazione critica | Immediata, con reperibilità da definire |
| Contenimento iniziale | Appena ragionevolmente possibile |
| Prima comunicazione al titolare | Obiettivo entro 12 ore dalla conferma ragionevole, da inserire nel DPA |
| Aggiornamenti | Appena emergono fatti materiali nuovi |
| Valutazione notifica GDPR | In tempo utile affinché il titolare rispetti il termine di 72 ore ove applicabile |
| Rapporto post-incidente | Entro 5 giorni lavorativi dalla chiusura tecnica, salvo complessità |

Questi sono obiettivi operativi proposti, non termini legali universali. I contratti e le procedure del cliente possono richiedere tempi più brevi.

## 5. Registro minimo dell'incidente

Per ogni incidente conservare in area ad accesso ristretto:
- identificativo univoco;
- date/ore di scoperta, presa in carico, contenimento, comunicazioni e chiusura;
- organizzazioni e sistemi coinvolti;
- categorie di dati e interessati, senza copiare contenuti clinici;
- descrizione, causa e impatto;
- destinatari e fornitori interessati;
- misure adottate;
- decisioni del titolare su notifica/comunicazione e motivazioni;
- prove conservate e persone che vi hanno avuto accesso;
- azioni correttive, responsabili e scadenze.

Definire una retention specifica per questo registro e limitarne l'accesso.

## 6. Esercitazioni obbligatorie prima del go-live

- [ ] QR condiviso con destinatario errato: revoca e verifica dell'accesso.
- [ ] Account professionista compromesso: revoca sessioni, MFA e audit.
- [ ] Documento accessibile da un altro tenant: blocco, raccolta prove e analisi.
- [ ] Chiave AI esposta: blocco provider, rotazione e controllo log.
- [ ] Provider AI con incidente/retention non conforme: sospensione invio e notifica titolare.
- [ ] Ransomware o perdita storage: restore e verifica integrità.
- [ ] Cancellazione richiesta: dimostrare eliminazione da database, storage, cache e provider secondo le regole approvate.

Registrare esito, tempi, lacune e azioni correttive di ogni esercitazione.

## 7. Fonti normative

- GDPR, artt. 33–34 e 32: https://eur-lex.europa.eu/eli/reg/2016/679/oj/?locale=it
- D.lgs. 138/2024 (NIS2), ove applicabile: https://www.normattiva.it/eli/stato/DECRETO_LEGISLATIVO/2024/09/04/138/ORIGINAL

**Go-live:** non attivare dati sanitari reali finché ruoli, reperibilità, canali, DPA, test di esercitazione e responsabilità di notifica non sono formalmente assegnati.
