# Modello economico e prezzi — proposta interna

Stato: ipotesi commerciale da validare con clienti pilota. Non pubblicare come listino definitivo e non promettere utilizzo illimitato.

## 1. Principi

- Vendere per professionista/studio/organizzazione, non un singolo prezzo uguale per tutti.
- Separare prezzo SaaS, consumo AI incluso e servizi extra (OCR, migrazione, formazione, assistenza premium).
- Ogni piano deve avere un budget AI misurato in costo provider o token, rate limit e hard cap.
- Non attivare overage automatico senza consenso esplicito del cliente.
- Mostrare al cliente utilizzo e soglia; notificare al 70%, 90% e 100%.
- Interrompere o degradare in modo controllato le richieste a consumo esaurito, senza perdere documenti o dati.
- Tenere un margine per hosting, database, storage, backup, email, monitoraggio, sicurezza, supporto, pagamenti, imposte e costi di compliance.

## 2. Prezzi iniziali da testare (IVA esclusa)

| Piano | Prezzo mensile indicativo | Perimetro commerciale |
|---|---:|---|
| Essential | €49 | 1 utente, funzioni principali, assistenza standard |
| Professional | €89 | 1 utente, maggiore quota AI e strumenti professionali |
| Studio | €199 | fino a 5 utenti, lavoro condiviso |
| Team | €399 | fino a 15 utenti, gestione team e quota maggiore |
| Enterprise / PA | preventivo | requisiti, SLA, sicurezza, procurement e integrazioni concordati |

Questi prezzi sono una proposta di posizionamento, non una conclusione basata su ricerca di mercato o costi operativi misurati. Prima di fissare il listino occorrono interviste, test di disponibilità a pagare e misurazione dei costi reali.

## 3. Costo del modello Mistral Small 4

Riferimento ufficiale da ricontrollare prima del lancio:
- Input standard: 0,15 USD per milione di token.
- Output standard: 0,60 USD per milione di token.
- Regional inference EU: moltiplicatore 1,1×.
- Stima EU: 0,165 USD/M input e 0,66 USD/M output.

Formula:
`costo USD = (token_input / 1.000.000 × 0,165) + (token_output / 1.000.000 × 0,66)`

Esempio medio puramente illustrativo: 4.000 token input + 1.000 output = circa 0,00132 USD. 10.000 richieste di questa dimensione = circa 13,20 USD. Un documento lungo o una cronologia estesa può moltiplicare il consumo. Non usare il numero di richieste come unica metrica: misurare token effettivi per organizzazione, task e settore.

## 4. Budget AI mensile da testare

Guardrail tecnici interni attualmente configurati in USD (non sono crediti venduti, né promesse contrattuali):
- Pilot / Essential: 3 USD per mese.
- Professional: 8 USD per mese.
- Studio: 25 USD per mese.
- Team: 60 USD per mese.
- Enterprise: budget personalizzato obbligatorio, impostato dal backend.

Il cambio EUR/USD non viene stimato automaticamente: il tetto è espresso nella valuta del costo provider e va confrontato con la fattura Mistral. I budget sono limiti massimi di costo AI, non stime di consumo medio. Il piano predefinito delle organizzazioni esistenti e nuove è Pilot in stato trial, con tetto di 3 USD/mese. Il cambio di piano/stato è riservato al backend e dovrà essere collegato al sistema di pagamento prima di vendere abbonamenti. OCR e altri servizi a consumo restano fuori da questo tetto.

## 5. Protezione tecnica temporanea dei consumi

Il backend applica ora:
- massimo 60 messaggi chat per utente in un'ora;
- massimo 10 elaborazioni AI non-chat per utente in un'ora;
- massimo 500 richieste AI complessive per organizzazione in una finestra di 24 ore;
- un budget economico mensile per organizzazione, con prenotazione preventiva atomica e blocco prima della chiamata al provider se il budget non basta.

Il limite organizzativo usa un identificativo HMAC e non salva l'ID dello studio in chiaro nella tabella dei limiti. I limiti orari/giornalieri restano protezioni anti-abuso, non quote commerciali.

Il registro server-side salva studio, operatore, attività, modello e token di input/output, senza prompt, documenti o risposte. Per Mistral EU calcola il costo stimato con tariffa versionata. Prima della chiamata AI, il backend riserva il costo massimo prudenziale calcolato su byte UTF-8 del contenuto, margine per le istruzioni di sistema e l'intero limite di output del modello. Dopo la risposta, la prenotazione viene regolata sul costo effettivo e il movimento è registrato atomicamente. Le prenotazioni scadono dopo 15 minuti; richieste concorrenti vengono conteggiate insieme. Se il budget è esaurito, il piano è sospeso, il controllo non è disponibile o il provider non è prezzato, la richiesta viene bloccata. Non è previsto overage automatico.

È disponibile anche un endpoint di sola lettura per titolare/amministratore che restituisce budget, spesa, prenotazioni, residuo e soglie 70/90/100. L'interfaccia non è stata modificata e non sono ancora attivi invii automatici di notifiche. Il cambio piano e stato è disponibile solo tramite funzione server-side; il collegamento al pagamento e il pannello visibile al cliente restano da realizzare.

La stima economica non è una fattura: non include cambio EUR/USD, imposte, OCR, hosting o altri costi. Non pubblicizzare questi importi come crediti inclusi prima del pilota e del collegamento del billing. Non pubblicizzare il tetto di 500 richieste come quantità garantita inclusa in un abbonamento.

## 6. Regole di margine e pricing

Per ogni piano calcolare:
`margine di contribuzione = ricavo netto IVA - AI - OCR - hosting variabile - storage/egress - email/pagamenti - supporto variabile`

Obiettivo gestionale iniziale: margine di contribuzione almeno 75% sui piani standard prima dei costi fissi e di acquisizione. Se un cliente supera in modo ricorrente il budget AI incluso, spostarlo a un piano superiore o vendere crediti aggiuntivi prepagati. Non usare un tetto elevato senza hard cap.

Non definire ancora il prezzo Enterprise/ASL: richiede assessment, requisiti contrattuali, SLA, continuità operativa, audit, qualificazione cloud e procurement.

## 7. Cosa misurare nel pilota

Per ogni organizzazione, senza conservare contenuti dei documenti nei log economici:
- numero richieste per task e settore;
- token input/output aggregati;
- costo AI effettivo e costi OCR;
- durata e tasso di errore;
- quota richieste ripetute;
- costo storage e trasferimento;
- ticket di assistenza e tempo di supporto;
- utenti attivi e conversione al rinnovo.

Non inserire prompt, documenti, output o dati personali nei report economici. Aggregare per organizzazione e periodo.

## 8. Condizioni di vendita

Prima di accettare clienti reali devono essere definiti:
- identità legale del venditore, partita IVA, sede e contatti;
- condizioni B2B, rinnovi, recesso, limiti e disponibilità del servizio;
- informativa privacy, DPA e lista sub-responsabili;
- ruoli GDPR, retention, cancellazione e gestione incidenti;
- valutazioni settoriali e DPIA quando necessaria;
- approvazione delle funzioni e delle dichiarazioni commerciali;
- limiti di utilizzo, budget e procedura per blocco/upgrade.

Per ospedali e ASL il listino standard non basta: nessuna promessa di idoneità o qualifica ACN senza verifica della specifica architettura e del servizio cloud nel catalogo applicabile.
