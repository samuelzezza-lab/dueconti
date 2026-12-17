# Sanità360 — registro dei trattamenti (modello di lavoro)

**Stato: modello vuoto. Non compilare con supposizioni.**  
Ogni titolare mantiene il proprio registro ex art. 30 GDPR quando dovuto. Questo file aiuta Sanità360 a documentare i trattamenti svolti come titolare autonomo e quelli effettuati per conto dei clienti. I registri devono essere separati per ruolo e finalità.

## A. Registro Sanità360 come titolare autonomo
| Campo | Da completare |
|---|---|
| Ragione sociale e contatti | [dato societario reale] |
| DPO/RPD, se designato | [contatto o motivazione assenza] |
| Finalità | account, gestione contrattuale, fatturazione, sicurezza e supporto nei limiti effettivi |
| Interessati | utenti professionali, referenti clienti, amministratori |
| Dati | identificativi, contatti, credenziali tecniche, fatturazione, log minimizzati |
| Base art. 6 | [valutare per ciascuna finalità] |
| Destinatari | [fornitori effettivi] |
| Trasferimenti | [verificare per ogni servizio] |
| Retention | [periodo e motivazione per categoria] |
| Misure | [controlli implementati e prove] |

## B. Registro Sanità360 come responsabile
Per ogni cliente/studio, mantenere una scheda con:
- identificativo cliente e contatto titolare;
- oggetto, durata, natura e finalità del trattamento;
- categorie di interessati e dati;
- categorie particolari e istruzione esplicita;
- istruzioni documentate e funzioni abilitate;
- sub-responsabili autorizzati e localizzazione;
- trasferimenti e garanzie;
- misure tecniche e organizzative;
- retention, restituzione, cancellazione e backup;
- richieste interessati e assistenza;
- audit e verifiche;
- data contratto art. 28 e versioni.

## C. Scheda attività — da duplicare per ogni funzione
- Nome attività:
- Ambiente: Studio / Public
- Versione prodotto:
- Finalità specifica:
- Ruolo Sanità360:
- Titolare:
- Base art. 6 (decisione del titolare):
- Condizione art. 9 (decisione del titolare):
- Interessati:
- Dati raccolti e obbligatorietà:
- Origine:
- Destinatari:
- Sub-responsabili:
- Regione di trattamento:
- Trasferimenti extra SEE:
- Retention:
- Misure:
- Dati tecnici anti-abuso: chiavi HMAC pseudonimizzate da IP/sessione/account, usate per rate limiting; nessun identificativo grezzo persistito nei record di rate limit; soglia di cancellazione 48 ore con job giornaliero (retention massima indicativa circa 72 ore). Trattare come dati pseudonimizzati, non anonimi.
- DPIA necessaria? motivazione:
- Rischio residuo:
- Responsabile interno:
- Prove:
- Ultima revisione:

## D. Regola di accuratezza
Non inserire nel registro basi giuridiche, tempi di conservazione, destinatari, regioni, certificazioni o misure che non siano stati verificati. La base giuridica per i dati sanitari del paziente è determinata dal titolare per la specifica finalità; Sanità360 non deve sostituirsi allo studio in tale valutazione.
