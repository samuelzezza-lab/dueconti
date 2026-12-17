# Sanità360 — supporto, incidenti e SLA

**Bozza commerciale non contrattuale — da completare e approvare prima della vendita.**

## 1. Dati da completare prima del lancio

| Elemento | Valore approvato |
|---|---|
| Ragione sociale del fornitore | [da completare] |
| Sede legale e P.IVA | [da completare] |
| Email supporto | [da creare e verificare] |
| Portale/ticket supporto | [da configurare] |
| Orari e fuso orario | [da approvare] |
| Lingue supportate dal supporto | [da approvare] |
| Referente privacy | [da nominare] |
| Referente sicurezza / incident commander | [da nominare] |
| Contatto per incidenti fuori orario | [da configurare] |
| RPO / RTO | [da misurare e contrattualizzare] |
| Disponibilità mensile | [da misurare e approvare] |

Non pubblicare indirizzi, numeri, disponibilità o tempi non realmente presidiati.

## 2. Classificazione delle richieste

- **P0 — Critica:** sospetta esposizione di dati sanitari, accesso tra studi, compromissione di credenziali privilegiate, perdita o alterazione significativa di dati.
- **P1 — Alta:** indisponibilità importante, blocco di una funzione essenziale, perdita di sincronizzazione con impatto operativo.
- **P2 — Media:** errore circoscritto con workaround, problema funzionale non critico.
- **P3 — Bassa:** richiesta informativa, miglioramento o problema cosmetico.

In caso di dubbio su dati sanitari o isolamento tenant, trattare inizialmente come P0.

## 3. Tempi di presa in carico

I seguenti valori sono campi da concordare, non impegni già assunti:

| Priorità | Presa in carico obiettivo | Aggiornamenti | Ripristino obiettivo |
|---|---|---|---|
| P0 | [da definire, presidio 24/7 se promesso] | [da definire] | [RTO da testare] |
| P1 | [da definire] | [da definire] | [da definire] |
| P2 | [da definire] | [da definire] | [da definire] |
| P3 | [da definire] | [da definire] | [da definire] |

Non dichiarare uno SLA di disponibilità finché monitoraggio, manutenzione, dipendenze esterne, backup, ripristino e capacità non sono misurati.

## 4. Informazioni da includere in un ticket

- ID organizzazione/studio tecnico, non nome paziente;
- ID richiesta e timestamp;
- ambiente e versione;
- funzione coinvolta;
- passaggi per riprodurre;
- messaggio di errore;
- screenshot con ogni dato personale oscurato;
- impatto operativo e workaround disponibili.

Non allegare dati sanitari, documenti, credenziali, QR attivi o token. Se un incidente coinvolge dati personali, usare il canale riservato da definire, non un ticket ordinario.

## 5. Gestione incidenti privacy e sicurezza

1. Registrare ID incidente, orario UTC e fatti osservati.
2. Attivare il referente sicurezza e classificare P0/P1/P2/P3.
3. Contenere preservando le prove; revocare sessioni/token e isolare la funzione quando necessario.
4. Coinvolgere immediatamente il Titolare cliente secondo il DPA.
5. Fornire le informazioni disponibili senza ingiustificato ritardo e aggiornare progressivamente.
6. Il Titolare decide le notifiche all'Autorità e agli interessati secondo il GDPR; il fornitore non decide al suo posto.
7. Documentare causa, impatto, misure, ripristino e azioni correttive.

Il canale di notifica, il tempo massimo contrattuale e la reperibilità devono essere definiti prima di trattare dati reali.

## 6. Manutenzione e cambiamenti

- comunicare finestre di manutenzione e impatti secondo il contratto;
- pubblicare le modifiche che incidono su sicurezza, sub-responsabili o trattamento;
- mantenere un registro versioni e release;
- eseguire test di regressione e restore dopo cambiamenti significativi;
- prevedere un piano di rollback e una procedura di comunicazione ai clienti.

## 7. Esclusioni da specificare nel contratto

Da valutare con il legale: indisponibilità dei provider terzi, errori dei sistemi del cliente, manutenzione programmata, uso non conforme, mancata connettività, integrazioni non autorizzate, eventi di forza maggiore. Le esclusioni non possono annullare gli obblighi inderogabili GDPR o gli impegni espressamente assunti.

## 8. Gate prima di pubblicare lo SLA

- [ ] Fornitore e recapiti reali verificati.
- [ ] Canale supporto testato e presidiato.
- [ ] Orari e reperibilità approvati.
- [ ] Metriche uptime misurate su un periodo adeguato.
- [ ] RPO/RTO verificati con prove di backup/restore.
- [ ] Dipendenze e manutenzioni documentate.
- [ ] Procedura P0 esercitata.
- [ ] Tempi contrattuali approvati da legale e responsabile operativo.
