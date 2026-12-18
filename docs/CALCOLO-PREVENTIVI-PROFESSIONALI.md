# Calcolo deterministico dei preventivi professionali

Il calcolatore dei preventivi è una funzione deterministica lato applicazione.
Non usa un modello AI per dedurre prezzi, quantità o aliquote.

## Regole aritmetiche

1. La descrizione di ogni voce viene ripulita dagli spazi iniziali e finali.
2. Il prezzo unitario viene arrotondato ai centesimi.
3. Il totale della riga è calcolato moltiplicando la quantità per il prezzo
   unitario arrotondato e arrotondando il risultato ai centesimi.
4. L'imponibile è la somma dei totali delle righe.
5. L'IVA viene calcolata sull'imponibile in centesimi e arrotondata ai centesimi.
6. Il totale è imponibile più IVA.

## Limiti applicativi

- Da 1 a 50 righe per richiesta API.
- Quantità maggiore di zero e non superiore a 1.000.000.
- Prezzo unitario da 0 a 1.000.000.000 euro.
- Aliquota inserita esplicitamente dall'operatore, tra 0 e 100.
- Importi non finiti o totali oltre i limiti numerici sono rifiutati.

Il calcolo non determina il corretto trattamento fiscale: aliquota, esenzioni,
regime, ritenute, contributi, bollo e condizioni contrattuali devono essere
verificati dal professionista prima di inviare il documento.
