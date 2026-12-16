# Dati reali — Batch 1

Questa cartella contiene solo estratti normalizzati tracciabili e manifest dei download. Non contiene righe demo.

## Regole
- Ogni riga CSV deve conservare fonte HTTPS, periodo di riferimento e tipo di affidabilità.
- I valori non pubblicati restano vuoti/null; non trasformare assenze in zero.
- Banca d'Italia pubblica medie aggregate, non una mediana nazionale per categoria nell'indagine: la colonna mediana resta esplicitamente null.
- ISTAT 2023/24: 31,6 è il rapporto nazionale di posti disponibili per 100 bambini 0-2 anni, non il tasso di frequenza; il totale posti è descritto come "quasi 378.500", non come conteggio esatto.
- I file grezzi scaricati vengono salvati in `data/reali/raw/`. XLSX/PDF non vengono trasformati automaticamente in record ufficiali senza una mappatura verificata.

## File
- `bancaditalia_conti_2024.csv`: medie aggregate trascritte dalle pp. 5 e 10 della pubblicazione ufficiale.
- `istat_nidi_2023_2024.csv`: indicatore nazionale pubblicato da ISTAT.
- `sources.json`: URL e licenze/fonti dichiarate.
- `raw/`: download originali, generati da `npm run import:reali`.

## Stato
Questi estratti sono pronti per importazione, ma richiedono gli ID delle fonti già registrate e verificate nella tabella `fonti`. I file XLSX/PDF grezzi sono conservati per la fase di normalizzazione analitica.
