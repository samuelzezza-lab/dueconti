# Piano di acquisizione nazionale — sei categorie

## Obiettivo e regole

La copertura geografica deve includere tutti i Comuni italiani in vigore secondo ISTAT (7.894 al 21 febbraio 2026), senza filtro Top 100. Il codice ISTAT del Comune è la chiave territoriale primaria. Il catalogo deve poter registrare anche Comuni minori, frazioni/sedi e indirizzi senza inventare coordinate.

Per ogni record acquisito conservare:
- fonte titolare/editore, URL della singola distribuzione e licenza effettiva;
- data di pubblicazione/aggiornamento della fonte e data di acquisizione;
- checksum SHA-256 dello snapshot originale;
- codice ISTAT del Comune, categoria e servizio normalizzato;
- metodo di acquisizione, eventuale trasformazione e attribuzione richiesta;
- stato di verifica separato dallo stato dei diritti di riuso.

Non basta che una pagina sia consultabile: il riuso commerciale deve essere esplicitamente autorizzato dalla licenza/termini applicabili. Una fonte con termini non valutati può servire per verifica puntuale nei limiti consentiti, ma non per importazione massiva o pubblicazione. Non eseguire scraping che aggiri login, CAPTCHA, limiti tecnici o condizioni d'uso.

## Fonti registrate nel database

| Categoria/uso | Fonte | Riutilizzo | Limite da rispettare |
|---|---|---|---|
| Territorio, tutti i Comuni | Cruscotto Italia / API dati.gov.it | CC BY 4.0 | Dati comunali e indicatori territoriali, non prezzi né anagrafe universale di operatori |
| Sanità | Dataset nazionale Ministero Salute sulle strutture di ricovero e reparti | IODL v2.0 | Dati annuali; ultima data indicata 21/05/2024. Copre ricoveri pubblici/equiparati, non tutti gli studi o listini. |
| Sanità | Dataset strutture sanitarie pubbliche e private del Comune di Bologna | CC BY 4.0 | Solo Bologna; non equivale a tutti gli studi privati e non contiene listini |
| Auto | Open Data autoriparatori Comune di Bologna | CC BY 4.0 | Solo Bologna; non contiene prezzi |
| Casa | Prezzari territoriali 2026 (es. Toscana) | CC BY 4.0 sulle distribuzioni catalogate | Prezzi di riferimento per lavori pubblici, non preventivi di imprese |
| Indicatori economici territoriali | InfoCamere, unità locali per Comune/settore 2025 | CC BY 4.0 | Aggregati statistici, non nomi di singole imprese né prezzi |
| Energia | ARERA / Acquirente Unico, Portale Offerte | CC BY 4.0 secondo regolamento e condizioni della distribuzione | Importare snapshot con data e checksum; non confondere offerta nazionale con prezzo locale fisso |

Le fonti sono state registrate in `public.fonti` con note di copertura e riuso. Le fonti territoriali locali non devono essere presentate come nazionali.

## Strategia per categoria

### Sanità
1. Importare le strutture di ricovero pubbliche/equiparate dal dataset nazionale Ministero Salute (IODL v2.0), controllando la versione perché l'ultimo aggiornamento pubblicato è datato 21/05/2024. Il dataset sanitario Bologna è invece solo locale.
2. Integrare tariffe SSN nazionali e regionali mantenendo distinti nomenclatore, Regione, regime, ticket e data di validità.
3. Per il privato, acquisire listini direttamente dagli operatori o da dataset aperti con riuso commerciale esplicito.
4. Non trasformare tariffe SSN in prezzi privati e non dedurre la disponibilità da un elenco strutture.

### Dentisti
1. Cercare open data regionali/comunali di strutture odontoiatriche e dataset con licenza esplicita.
2. Attivare raccolta diretta dei listini/preventivi pubblicati dagli studi che autorizzano il riuso e adesione volontaria degli operatori.
3. Non fare harvesting massivo degli albi FNOMCeO/OMCeO quando le condizioni vietano la copia o l'uso commerciale. La verifica puntuale dell'iscrizione non autorizza la ripubblicazione dell'albo.

### Veterinari
1. Cercare dataset regionali/comunali e open data del Ministero della Salute per strutture/servizi pertinenti.
2. Usare l'anagrafe FNOVI per consultazione e verifica nei limiti dei suoi termini; nessuna estrazione massiva finché la licenza non è chiarita.
3. Acquisire listini e servizi da cliniche/ambulatori che li pubblicano con autorizzazione al riuso o li conferiscono direttamente.

### Auto
1. Importare dataset territoriali CC BY 4.0 (es. autoriparatori Bologna) indicando sempre il Comune di copertura.
2. Cercare analoghi dataset per ogni Regione e Comune nei cataloghi open data.
3. Il registro MIT delle officine autorizzate alla revisione è una fonte distinta, con aggiornamento storico da verificare prima di indicare un'attività come attiva.
4. Raccogliere prezzi da listini/preventivi autorizzati; non inferire il costo della riparazione dal tipo di officina.

### Casa
1. Importare prezzari regionali/provinciali e camerali con licenza compatibile, conservando codice voce, annualità, unità, territorio e note.
2. Classificare i valori come prezziari di riferimento, non come offerte commerciali di imprese.
3. Raccogliere prezzi reali da imprese solo da listini o preventivi conferiti/riutilizzabili con autorizzazione.

### Energia
1. Consolidare il feed ARERA/Acquirente Unico e i 6.140 record presenti nello snapshot del 9 dicembre 2026.
2. Conservare prezzo fisso/variabile, componente energia, commercializzazione, condizioni, durata, profilo cliente e data dello snapshot.
3. Mostrare separatamente stime di spesa calcolate sul profilo e prezzo contrattuale pubblicato; non confondere le due cose.

## Importazione e pubblicazione

- L'importatore deve essere idempotente e non promuovere automaticamente record a `verificato`.
- Una riga di prezzo richiede fonte approvata per il riuso, servizio esistente, operatore/sede identificabili, valore/unità/regime, URL, data e checksum.
- Se mancano dati o diritti, la riga resta in quarantena e non entra nel comparatore pubblico.
- Prezzi fissi, range, "da", tariffe pubbliche, ticket, ALPI, prezziari tecnici, preventivi e stime sono tipologie diverse e non vanno mescolate.
- Le disponibilità/slot richiedono un feed specifico; non si deducono dai prezzi.
- La copertura va misurata per `Comune ISTAT × categoria × servizio × regime`, non con un unico numero di operatori o Comuni.

## Stato iniziale verificato

- Il database ha 81 servizi catalogati complessivamente e 6 categorie principali.
- Il catalogo energia contiene 6.140 offerte nello snapshot con data fonte 9 dicembre 2026.
- Il comparatore generale aveva 38 osservazioni prezzo sanitarie, ma le fonti associate risultavano ancora con riuso commerciale non valutato: non vanno pubblicate finché la verifica diritti non è completata.
- La tabella `comuni_coordinate` risultava vuota al controllo del 10 dicembre 2026. La precedente geocodifica limitata a `TOP100_COMUNI` non è una base valida per copertura nazionale e va sostituita con una pipeline nazionale basata su anagrafica ISTAT e coordinate da fonte aperta autorizzata; evitare geocodifica massiva su servizi che vietano l'uso bulk.

## Prossimi incrementi tecnici

1. Sostituire gli script `TOP100_COMUNI` con una anagrafica ufficiale nazionale versionata (codice ISTAT come testo).
2. Popolare coordinate comunali da fonte aperta con licenza e termini compatibili, non tramite richieste massive a Nominatim.
3. Importare dataset open-data territoriali per Regione/Comune con una mappa di campi e licenze per singola distribuzione.
4. Costruire connettori specifici per ogni formato (CSV/JSON/XML/XLSX/API) con log batch, checksum, retry e report dei record scartati.
5. Ampliare i listini privati tramite adesione operatori e conferimento diretto con autorizzazione al riuso.
