# Sanità360 — procedura per richieste privacy degli interessati

**Stato:** procedura operativa da approvare e integrare nel DPA e nelle informative. Sanità360 non deve decidere al posto del titolare cliente sulle richieste relative ai trattamenti clinici.

## 1. Ambito

Questa procedura riguarda richieste di accesso, rettifica, cancellazione, limitazione, portabilità, opposizione e contestazione di decisioni automatizzate presentate da pazienti, operatori o altri interessati.

Per i dati trattati per finalità assistenziali, lo studio/struttura è normalmente il titolare e decide sulla richiesta. Sanità360, quando responsabile ex art. 28 GDPR, assiste il titolare senza rispondere autonomamente all'interessato salvo istruzioni documentate o obblighi di legge.

Sanità360 può essere titolare autonomo per account, fatturazione, sicurezza e rapporti contrattuali: tali richieste vanno gestite separatamente e non confuse con i dati clinici del cliente.

## 2. Canale e presa in carico

1. Ricevere la richiesta attraverso il canale privacy indicato nell'informativa del titolare.
2. Non chiedere né raccogliere documenti clinici non necessari per identificare la richiesta.
3. Verificare l'identità in modo proporzionato e sicuro; per rappresentanti, tutori e caregiver verificare poteri e deleghe.
4. Registrare identificativo richiesta, data di ricezione, titolare interessato, categoria richiesta, stato e scadenza.
5. Trasmettere senza ritardo al titolare competente secondo il DPA.
6. Limitare l'accesso al personale incaricato e conservare la traccia dell'operazione.

## 3. Termine e risposta

Il titolare informa l'interessato sulle azioni intraprese senza ingiustificato ritardo e, in ogni caso, entro un mese dal ricevimento. Il termine può essere prorogato di ulteriori due mesi, tenuto conto della complessità e del numero delle richieste; l'interessato deve essere informato della proroga e dei motivi entro un mese dalla richiesta.

Se il titolare non dà seguito, comunica senza ritardo e al più tardi entro un mese i motivi e la possibilità di reclamo al Garante e di ricorso giurisdizionale.

Il responsabile Sanità360 deve rispettare il termine operativo più breve concordato nel DPA per fornire assistenza al titolare. Non attendere la scadenza legale per avvisare il cliente.

## 4. Regole per tipologia

| Richiesta | Azione del titolare | Supporto Sanità360 |
|---|---|---|
| Accesso | Valutare ambito, identità, diritti di terzi e modalità di consegna | Ricerca e export dei soli dati pertinenti, canale sicuro, tracciamento |
| Rettifica | Correggere dati inesatti; non alterare impropriamente documenti clinici storici | Correzione controllata, versionamento e audit |
| Cancellazione | Valutare art. 17 e le eccezioni/obblighi di conservazione applicabili | Cancellazione mirata secondo istruzioni, inclusi storage e output; evidenza dell'esito |
| Limitazione | Verificare i presupposti dell'art. 18 e sospendere gli usi non consentiti | Bloccare elaborazioni e accessi non necessari mantenendo i dati isolati |
| Portabilità | Valutare presupposti art. 20: trattamento automatizzato basato su consenso o contratto e dati forniti dall'interessato | Export strutturato e sicuro, ove applicabile |
| Opposizione | Valutare art. 21 in relazione alla base giuridica | Applicare istruzioni del titolare e registrare esito |
| Decisioni automatizzate | Valutare art. 22 e l'effettiva presenza di decisioni esclusivamente automatizzate con effetti significativi | Fornire log e informazioni tecniche pertinenti; non qualificare da solo la funzione |

## 5. Cancellazione: controlli obbligatori

La cancellazione non può limitarsi alla riga principale del database. Il titolare deve stabilire e Sanità360 deve documentare il comportamento per:
- record e relazioni nel database;
- file originali, copie, anteprime e oggetti in storage;
- testo OCR, estrazioni e output AI;
- link e token QR, codici di accesso e sessioni;
- cache, code, indici di ricerca e copie temporanee;
- log e audit, quando cancellabili; in alternativa minimizzazione, limitazione e retention legittima;
- copie presso provider e sub-responsabili, nei limiti del DPA e delle loro policy;
- backup: scadenza tecnica, isolamento dal ripristino ordinario e riapplicazione delle cancellazioni dopo un restore.

Non cancellare dati clinici che il titolare deve conservare per obblighi di legge o tutela di diritti. In caso di backup non immediatamente modificabili, informare il titolare della retention residua, impedire il riuso ordinario e documentare il processo di scadenza.

## 6. Registro delle richieste

Campi minimi:
- identificativo casuale della richiesta;
- data ricezione e termine;
- titolare cliente e referente;
- categoria della richiesta;
- verifica identità/delega (esito, non copie eccedenti);
- sistemi e categorie di dati coinvolti;
- istruzioni del titolare;
- azioni e fornitori coinvolti;
- esito, motivazione, data risposta;
- eventuali proroghe o rifiuti e relativa motivazione.

Non inserire diagnosi, referti, testo clinico o dettagli sanitari nel registro delle richieste se non strettamente necessario.

## 7. Lista di controllo go-live

- [ ] Informative indicano canale e contatti privacy reali del titolare e del fornitore.
- [ ] DPA disciplina assistenza alle richieste, tempi, export, rettifica, cancellazione e sub-responsabili.
- [ ] Identità e deleghe possono essere verificate in modo proporzionato.
- [ ] Export non espone dati di altri pazienti o organizzazioni.
- [ ] Cancellazione copre database, storage, OCR, output, QR, provider e cache.
- [ ] Backup hanno retention definita e procedura di cancellazione differita.
- [ ] Test di accesso, export, cancellazione e ripristino sono eseguiti con dati sintetici.
- [ ] Responsabili e sostituti sono assegnati; i tempi interni sono più brevi del termine legale.
- [ ] Il titolare approva la procedura e la include nel proprio processo privacy.

## 8. Riferimenti

- GDPR, artt. 12–22, 28 e 32: https://eur-lex.europa.eu/eli/reg/2016/679/oj/?locale=it
- Garante Privacy: https://www.garanteprivacy.it/

**Blocco:** finché non è dimostrata la cancellazione coerente e il flusso di assistenza al titolare, non dichiarare completata la gestione dei diritti GDPR.
