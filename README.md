# VigilaMed — Medical Device Safety Workspace

MVP dimostrativo per inventariare dispositivi medici, confrontarli con avvisi pubblici di sicurezza e registrare verifiche operative.

## Funzioni
- Inventario dispositivi con inserimento manuale e import CSV.
- Matching testuale preliminare tra fabbricante/modello/codice catalogo e avvisi campione.
- Registro delle verifiche con note ed esportazione JSON.
- Interfaccia responsive desktop/mobile.

## Limiti attuali
- I dati sono salvati solo nel browser (`localStorage`): non esistono ancora account, database cloud o sincronizzazione multiutente.
- Gli avvisi sono esempi ricavati da pagine pubbliche del Ministero; non esiste ancora un feed automatico o monitoraggio in tempo reale.
- Il matching è testuale e può produrre falsi positivi o mancare varianti. Ogni avviso va verificato sulla comunicazione ufficiale.
- Non inserire dati personali o dati di pazienti.
- Il prodotto non certifica conformità, non sostituisce le comunicazioni del fabbricante e non impartisce indicazioni cliniche.

Fonte: https://www.salute.gov.it/new/it/avvisi/avvisi-di-sicurezza-sui-dispositivi-medici/
