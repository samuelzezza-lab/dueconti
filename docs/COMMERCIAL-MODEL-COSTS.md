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

Come prima ipotesi interna, non ancora da esporre come quota contrattuale:
- Essential: budget provider massimo €3/mese.
- Professional: budget provider massimo €8/mese.
- Studio: budget provider massimo €25/mese.
- Team: budget provider massimo €60/mese.

Questi budget sono guardrail di costo, non stime di consumo medio né garanzia di capienza. Ricalibrarli dopo un pilota di 30 giorni. OCR e altri servizi a consumo devono avere budget separato o essere addebitati da un credito esplicito.

## 5. Protezione tecnica temporanea dei consumi

Il backend applica ora due limiti di sicurezza:
- massimo 60 messaggi chat per utente in un'ora;
- massimo 10 elaborazioni AI non-chat per utente in un'ora;
- massimo 500 richieste AI complessive per organizzazione in una finestra di 24 ore.

Il limite organizzativo usa un identificativo HMAC, non salva l'ID dello studio in chiaro nella tabella dei limiti e si applica a tutti i membri dello studio. È un tetto anti-abuso temporaneo, non una quota contrattuale.

È stato aggiunto anche un registro server-side dei consumi: per ogni elaborazione riuscita salva studio, operatore, attività, modello e token di input/output. Non salva prompt, documenti o risposte. Per Mistral EU calcola una stima in micro-dollari con tariffa versionata; per gli altri provider registra i token ma non inventa un prezzo se la tariffa non è configurata. Il risultato AI non viene consegnato se il registro dei consumi non è disponibile o se il provider non restituisce i token necessari.

La stima economica non è ancora una fattura né una quota di abbonamento: non include cambio EUR/USD, imposte, OCR, hosting e altri costi. Prima della vendita occorre aggiungere budget mensili per piano, soglie al 70/90/100%, blocco automatico al tetto e una vista cliente dei consumi. Non pubblicizzare il tetto di 500 richieste come quantità garantita inclusa in un abbonamento.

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
