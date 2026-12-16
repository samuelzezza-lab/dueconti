# Guida di test — Operator

## Prima di iniziare
Usa un account email di test e un workspace con nome fittizio. Non inserire dati reali di pazienti, clienti, fornitori, fatture, coordinate bancarie o documenti sanitari.

## Accesso e workspace
1. Apri l'anteprima pubblica: deve essere consultabile senza registrazione.
2. Crea un account con email e password oppure accedi a un account di test esistente.
3. Se la conferma email è attiva, conferma l'indirizzo e torna ad accedere.
4. Crea il workspace. L'account che lo crea deve ricevere automaticamente il ruolo proprietario.
5. Ricarica la pagina e verifica che il workspace venga ritrovato.

## Clinic Ops
1. Crea una voce di checklist amministrativa.
2. Imposta area e scadenza.
3. Modifica il titolo o le note e cambia lo stato.
4. Verifica che le modifiche restino salvate dopo il ricaricamento.

## Incasso
1. Registra una fattura fittizia con numero, cliente, date e importo.
2. Modifica i dati e controlla che la scadenza venga aggiornata.
3. Cambia lo stato in incassata, contestata e aperta.
4. Prepara un CSV di prova con intestazioni `cliente;numero_fattura;data_emissione;scadenza;importo;note`.
5. Carica il CSV, controlla l'anteprima e importa.
6. Riprova a importare la stessa fattura: il duplicato deve essere bloccato.

## Buyer
1. Crea una richiesta d'acquisto fittizia.
2. Registra almeno due preventivi con prezzi e tempi diversi.
3. Verifica l'ordinamento per prezzo, modifica un preventivo e aggiorna lo stato della richiesta.
4. Conferma che nessun ordine venga inviato.

## Registro attività e isolamento
1. Crea o modifica un elemento in ciascun reparto.
2. Apri il Registro attività: devono comparire gli eventi senza note o dati personali.
3. Crea un secondo account e un secondo workspace.
4. Verifica che il secondo account non possa leggere i dati del primo.
5. Esci, rientra e verifica la persistenza della sessione e dei dati.

## Perimetro
Il pilota non invia email, non paga, non emette fatture, non ordina, non si collega a banche e non usa un motore AI. Il test valuta i flussi manuali, la persistenza, l'usabilità e l'isolamento tra aziende.
