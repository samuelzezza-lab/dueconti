# Medora — registro fornitori, sub-responsabili e trasferimenti

**Stato: nessun fornitore è approvato per dati sanitari finché la riga non è completata e approvata.**

## 1. Criteri minimi di due diligence
Per ogni servizio raccogliere:
- Ragione sociale e gruppo societario.
- Servizio e SKU/region effettivamente acquistati.
- Ruolo privacy e finalità.
- DPA art. 28 e lista aggiornata sub-responsabili.
- Localizzazione contenuti, metadati, log, backup, supporto e accessi amministrativi.
- Trasferimenti e accessi da paesi terzi; SCC, TIA e misure supplementari se pertinenti.
- Retention, cancellazione e uso per training/analytics.
- Cifratura, gestione chiavi, MFA, audit, incident response e certificazioni con ambito e scadenza.
- SLA, backup, restore, RPO/RTO e supporto.
- Notifica cambiamenti, diritto di audit, uscita e portabilità.
- Costi ricorrenti e costi per volumi/egress.

## 2. Registro iniziale
| Fornitore | Uso previsto | Stato | Blocco |
|---|---|---|---|
| Cloudflare Worker fudget | Attuale hosting frontend/build | NON APPROVATO per dati sanitari | Verificare piano, servizio, regioni, log, sub-responsabili, accessi e DPA; non inviare dati salute |
| Seeweb | Candidato hosting/ambiente SEE e possibile percorso PA | NON SELEZIONATO | Verificare prodotto esatto, scheda ACN, livello, DPA, regioni, supporto, backup, log e costi |
| Mistral AI EU endpoint | Candidato elaborazione AI | NON APPROVATO | Verificare endpoint/region effettiva, DPA, sub-responsabili, retention, ZDR applicabile, metadati, training, log e trasferimenti |
| Google AI Studio / Gemini API gratuita | Prototipi con dati inventati soltanto | ESCLUSO per dati sanitari | I termini dei servizi non pagati non offrono la stessa protezione dei servizi a pagamento; logging e retention dei prompt da verificare. Non inviare dati personali/sanitari |
| Gemini API a pagamento | Candidato solo dopo due diligence | NON APPROVATO | No training dichiarato sui prompt/risposte nei servizi a pagamento, ma restano log di sicurezza, possibili cache/trasferimenti e retention; verificare DPA e condizioni specifiche |
| Vertex AI / Gemini platform EU endpoint | Candidato per futura elaborazione documentale | NON APPROVATO | Verificare modello con supporto UE, endpoint regionale, abuse monitoring, retention/ZDR specifica, DPA, sub-responsabili e trasferimenti. Endpoint global non garantisce residenza UE |
| Google Calendar | Sincronizzazione facoltativa | NON COLLEGATO | OAuth, scope minimo, DPA/termini, regioni/accessi e minimizzazione eventi |
| Microsoft Outlook / Graph | Sincronizzazione facoltativa | NON COLLEGATO | App registration, OAuth, scope minimo, DPA/termini e minimizzazione |
| GipoNext | Agenda gestionale | NON COLLEGATO | App OAuth/API, autorizzazione fornitore, DPA e condizioni contrattuali |
| AlfaDocs | Agenda/gestionale | NON COLLEGATO | API key/OAuth, limiti/costi, autorizzazione fornitore e DPA |

## 3. Criterio di approvazione
Un fornitore passa ad APPROVATO solo dopo:
1. raccolta documenti ufficiali e contratto;
2. verifica del servizio esatto e di tutte le regioni;
3. mappatura sub-responsabili e accessi di supporto;
4. valutazione trasferimenti e retention;
5. test tecnici e cancellazione;
6. approvazione privacy e sicurezza;
7. registrazione data, responsabile della decisione e prossima revisione.

La dichiarazione "server in Europa", una certificazione generica o una pagina marketing non bastano da sole.
