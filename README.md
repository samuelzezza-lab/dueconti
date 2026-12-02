# 5 Soluzioni

Sito statico in italiano con cinque strumenti pratici. Non richiede account e i calcoli vengono eseguiti nel browser.

## Strumenti
1. **Sto pagando troppo?** — calcolo della spesa periodica, confronto di due importi e somma di abbonamenti.
2. **Mi spetta o ci rientro?** — confronto guidato tra requisiti riportati dall'utente e risposte personali. Non certifica l'idoneità e non contiene soglie normative non verificate.
3. **Quanto mi costa davvero?** — somma anticipo, rate e spese accessorie e confronto con un prezzo base.
4. **Quale scelgo?** — confronto ponderato di due o tre alternative con criteri espliciti.
5. **Non dimenticare nulla** — checklist con progressi salvati nel localStorage del browser.

## Struttura
- `assets/css/`: token, stili base, layout e componenti.
- `assets/js/`: formattazione e memoria locale condivise.
- `data/`: criteri e contenuti statici.
- `strumenti/`: pagine HTML dei cinque strumenti.
- `js-strumenti/`: logica specifica di ogni strumento.

## Esecuzione locale
Apri il progetto tramite un server statico locale (necessario per gli import JavaScript ES modules), ad esempio:
```bash
python -m http.server 8000
```
Poi visita `http://localhost:8000`.

## Principi
- Nessun dato di input viene inviato a un backend dal codice degli strumenti.
- Non sono incorporate tariffe o soglie normative senza verifica documentata.
- I risultati sono orientativi e non sostituiscono contratti, avvisi o fonti ufficiali.
- La checklist salva localmente le spunte nel browser.
