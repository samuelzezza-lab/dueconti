# Sanità360 — bozza di accordo sul trattamento ex art. 28 GDPR

**BOZZA DI LAVORO — NON FIRMARE E NON UTILIZZARE CON CLIENTI SENZA REVISIONE LEGALE.**  
Le parti, i servizi, le istruzioni, i tempi di conservazione, i sub-responsabili, i trasferimenti e le misure devono essere completati e verificati. Non costituisce un contratto pronto all'uso.

## 1. Parti e ruoli
- Titolare: [ragione sociale, sede, CF/P.IVA, referente]
- Responsabile: [ragione sociale del soggetto che gestisce Sanità360, sede, CF/P.IVA]
- Contatto privacy/DPO: [dati]
- Servizio: [Sanità360 Studio / ambiente dedicato]
- Decorrenza e durata: [da definire]

Il Titolare determina finalità e mezzi essenziali del trattamento dei dati dei pazienti. Il Responsabile tratta i dati esclusivamente per conto del Titolare e secondo istruzioni documentate. I ruoli devono essere verificati per ogni finalità; questo accordo non disciplina i trattamenti per i quali il fornitore agisce da titolare autonomo.

## 2. Oggetto, durata, natura e finalità
- Oggetto: erogazione delle funzioni effettivamente attivate nel contratto.
- Durata: durata del servizio e periodo tecnico necessario alla restituzione/cancellazione.
- Natura: accesso, hosting, archiviazione, consultazione, estrazione, trasformazione e trasmissione strettamente necessarie.
- Finalità: supporto documentale e amministrativo allo studio, secondo istruzioni del Titolare.
- Vietato: diagnosi, decisioni cliniche, addestramento di modelli, marketing, profilazione o finalità autonome non autorizzate.

## 3. Categorie
- Interessati: pazienti, utenti, collaboratori, professionisti, referenti.
- Dati: identificativi, contatti, documenti e dati sanitari eventualmente presenti, informazioni amministrative e dati tecnici di accesso.
- Dati particolari: dati relativi alla salute e altre categorie ex art. 9, solo se strettamente necessari e autorizzati dal Titolare.
- Dati tecnici di sicurezza/anti-abuso: identificativi HMAC pseudonimizzati derivati da IP client, sessione paziente o account professionale per applicare limiti di richiesta; non viene conservato il valore grezzo dell'identificativo nei record di rate limit. Soglia di cancellazione 48 ore con job giornaliero (retention effettiva massima indicativa circa 72 ore). Questi valori restano dati pseudonimizzati e non vanno trattati come anonimi.

## 4. Istruzioni del Titolare
Il Responsabile:
1. tratta i dati solo su istruzioni documentate, incluse istruzioni sui trasferimenti;
2. informa il Titolare se ritiene che un'istruzione violi il GDPR o altra norma applicabile;
3. garantisce riservatezza alle persone autorizzate;
4. applica le misure tecniche e organizzative dell'allegato A;
5. assiste il Titolare per i diritti degli interessati, sicurezza, violazioni, DPIA e consultazione preventiva;
6. cancella o restituisce i dati alla cessazione del servizio, salvo obblighi legali di conservazione;
7. mette a disposizione informazioni necessarie a dimostrare il rispetto degli obblighi e consente audit ragionevoli;
8. non determina finalità proprie sui dati dei pazienti.

## 5. Sub-responsabili
Nessun sub-responsabile è autorizzato finché non è inserito nell'allegato B con servizio, ragione sociale, paese, dati, finalità, accessi, garanzie e DPA. L'autorizzazione generale, se scelta, deve prevedere notifica preventiva delle modifiche e diritto di opposizione motivata del Titolare. Il Responsabile impone obblighi equivalenti e resta responsabile verso il Titolare per gli obblighi del sub-responsabile nei limiti dell'art. 28.

## 6. Trasferimenti internazionali
Nessun trasferimento fuori SEE o accesso da paese terzo è consentito senza istruzioni, verifica del capo V GDPR, strumento di trasferimento valido, valutazione del paese e misure supplementari ove necessarie. La sola localizzazione dichiarata del datacenter non esclude accessi remoti o trasferimenti.

## 7. Violazioni e incidenti
Il Responsabile informa il Titolare senza ingiustificato ritardo dopo essere venuto a conoscenza di una violazione dei dati personali, fornendo le informazioni disponibili e aggiornamenti progressivi. Il canale e il tempo massimo contrattuale devono essere concordati prima della firma. Il Responsabile conserva evidenze e collabora a contenimento, indagine e obblighi del Titolare.

## 8. Diritti, DPIA e audit
Il Responsabile assiste il Titolare, tenendo conto della natura del trattamento, per le richieste degli interessati e per gli artt. 32–36 GDPR. Audit, evidenze, accessi e costi devono essere definiti nell'allegato C.

## 9. Restituzione e cancellazione
Alla cessazione, il Titolare sceglie restituzione in formato interoperabile e/o cancellazione. Specificare tempi per dati attivi, repliche, backup, log, cache e supporto. Ogni eccezione deve essere giustificata da obbligo legale, limitata e documentata.

## 10. Allegati obbligatori
- A: misure tecniche e organizzative effettivamente implementate e testate.
- B: sub-responsabili autorizzati e localizzazione dei trattamenti.
- C: audit, assistenza, incidenti, retention, export e cancellazione.
- D: istruzioni documentate del Titolare e funzioni abilitate.
- E: trasferimenti internazionali e relative garanzie, se applicabili.

**Condizione di firma:** non firmare finché gli allegati non corrispondono alla configurazione reale, il fornitore è stato verificato e la revisione legale è stata completata.
