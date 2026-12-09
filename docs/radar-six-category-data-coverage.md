# Fonti e copertura delle sei categorie Radar Italia

## Regole di pubblicazione
- Un servizio a catalogo non è un operatore verificato.
- Un operatore verificato non implica che esista un prezzo o una disponibilità.
- Prezzi pubblicati solo con stato di verifica valido, data di rilevazione, condizioni e fonte.
- I feed attivi devono avere licenza, termini, modalità tecniche e riuso commerciale confermati. I feed non autorizzati restano disabilitati.
- Nessuno scraping di pagine HTML o acquisizione massiva di albi professionali con divieto di riuso.
- Le fonti con dati scaduti o aggiornamento incerto non possono alimentare disponibilità correnti.

## Stato per categoria

| Categoria | Catalogo attuale | Fonte di validazione / dati | Limite attuale |
|---|---:|---|---|
| Sanità | 32 servizi | Ministero Salute, AGENAS, Regione Piemonte, ASL e tariffari già registrati | Tempi aggregati e tariffari non sono agende live; i dati dimostrativi non vanno pubblicati come ufficiali. |
| Dentisti | 9 servizi | FNOMCeO Albo Unico Nazionale | La consultazione è per interesse pubblico; i termini vietano copia e riuso commerciale dei dati dell'Albo. Non importare massivamente. |
| Veterinari | 10 servizi | FNOVI Albo Unico; catalogo Open Data Ministero Salute | Albo per verifica puntuale; i dataset veterinari del Ministero non equivalgono a un elenco di cliniche o listini. |
| Auto | 5 servizi | MIT — Officine Autorizzate dalla Motorizzazione | Dataset CC BY 4.0, ma l'ultima versione verificata è del 04/03/2022: non usarlo per dichiarare attività o disponibilità correnti senza nuovo controllo. Nessun prezzo di riparazione incluso. |
| Casa | 4 servizi | Camere di Commercio e requisiti DM 37/08 | Le fonti sono territoriali; manca un registro nazionale aperto e riutilizzabile di prezzi/slot. Non importare imprese da directory commerciali senza accordo. |
| Luce e gas | 6 servizi | ARERA / Acquirente Unico — file Open Data XML | Importazione reale del 09/12/2026: 6.140 offerte (3.406 luce, 2.695 gas, 39 dual). Vista pubblica: 1.744 luce, 1.445 gas, 19 dual per clienti domestici, sottoscrivibili, recenti e valide. Job automatico giornaliero; licenza CC-BY 4.0. Il calcolatore stima solo la parte vendita delle offerte fisse monorarie e non la bolletta completa. È attivo anche il monitoraggio anonimo delle variazioni delle componenti e condizioni, con token salvato nel browser; aggiornamento eventi ogni 60 secondi a pagina aperta, senza email o push. |

## Riferimenti ufficiali verificati
- ARERA, Portale Offerte: https://www.arera.it/consumatori/il-portale-offerte
- ARERA / Acquirente Unico, Open Data ufficiali (XML/CSV, CC-BY 4.0): https://www.ilportaleofferte.it/portaleOfferte/it/open-data.page
- Regolamento ARERA, art. 13.2 (CC-BY 4.0 o equivalente): https://www.arera.it/fileadmin/allegati/docs/18/51-18_Allegato_A__valido_dall_1_aprile_2026.pdf
- ARERA, dati sulle offerte disponibili: https://www.arera.it/dati-e-statistiche/dettaglio/offerte-commerciali-disponibili
- MIT, Officine Autorizzate dalla Motorizzazione (CC BY 4.0; aggiornamento del dataset consultato 04/03/2022): https://dati.mit.gov.it/catalog/dataset/officine-autorizzate-dalla-motorizzazione
- FNOMCeO, Albo Unico Nazionale (termini: uso commerciale vietato): https://albounico.fnomceo.it/
- FNOVI, ricerca Albo veterinari: https://fnovi.it/albi-e-iscritti/ricerca-iscritti-per-ambiti-professionali
- Ministero Salute, catalogo Open Data (Italian Open Data License v2.0; verificare ogni dataset): https://www.dati.salute.gov.it/?tag=Veterinari
- Camera di Commercio di Trento, installatori impianti DM 37/08 (fonte territoriale, non nazionale): https://www.tn.camcom.it/imprenditore/attivita-regolamentate-ruoli/installatori-di-impianti

## Pipeline per completare la copertura
1. Ottenere feed/API o accordi scritti con operatori e reti per prezzi e disponibilità.
2. Per ogni feed conservare licenza, termini, prova del consenso, data, checksum e mapping esplicito.
3. Per energia il feed ARERA XML è già integrato e schedulato ogni giorno alle 06:35 UTC; l'interfaccia filtra offerte domestiche attive. Il calcolatore stima solo offerte fisse monorarie con componenti complete, escludendo rete, oneri, imposte, IVA e sconti condizionati.
4. Per auto importare l'elenco MIT solo dopo controllo di aggiornamento e mantenere separata l'autorizzazione alla revisione dai prezzi di manutenzione.
5. Per sanità distinguere liste d'attesa aggregate, tariffe ALPI e slot individuali; gli ultimi richiedono canali di prenotazione autorizzati.
6. Per dentisti e veterinari usare gli albi solo per controlli puntuali consentiti; chiedere direttamente ai professionisti l'autorizzazione per schede, listini e feed.
7. Per casa costruire la rete operatori attraverso adesione diretta e verifica documentale, non scraping di elenchi.
8. Per energia, ogni nuova fotografia giornaliera confronta le condizioni con lo snapshot precedente e crea un evento solo per offerte monitorate; i token sono conservati come hash e gli IP solo come fingerprint hash.
