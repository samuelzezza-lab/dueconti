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
| Google Cloud Translation Advanced EU | Traduzione di testo approvato dal professionista | CANDIDATO — NON ATTIVO | Usare solo endpoint translate-eu.googleapis.com e location UE; Google dichiara no training e processing in-memory. DPA, billing, logging, region e quota di spesa da verificare |
| Google Document AI OCR EU | OCR ed estrazione testo documentale | CANDIDATO — NON ATTIVO | Usare solo location EU e processore OCR non generativo; Google dichiara no training e processing sincrono in memoria. DPA, metadati, quota gratuita, fatturazione e retention da verificare |
| Cloudflare Workers AI | Prototipi con dati inventati | NON APPROVATO per dati sanitari | ZDR e no-training per inference stateless, ma inferenza sulla rete globale e nessuna garanzia UE documentata; verificare sub-processori, trasferimenti e modello specifico |
| Google AI Studio / Gemini API gratuita | Nessun API Client gratuito per utenti EEA; demo non cliniche da valutare | NON APPROVATO | In EEA gli API Client devono usare Paid Services; le condizioni vietano pratica clinica/consigli medici/usi soggetti ad approvazione regolatoria. Verificare destinazione d'uso e log; non inviare dati sanitari |
| Gemini API a pagamento | Eventuali funzioni amministrative non cliniche, solo dopo parere legale | NON APPROVATO | No training dichiarato sui prompt/risposte, ma restano log di sicurezza e possibili cache/trasferimenti globali; i termini vietano pratica clinica e consigli medici. Verificare DPA e destinazione d'uso |
| Vertex AI / Gemini platform EU endpoint | Eventuali funzioni amministrative non cliniche, solo dopo parere legale | NON APPROVATO | Verificare modello con supporto UE, endpoint regionale, abuse monitoring, retention/ZDR specifica, DPA, sub-responsabili e trasferimenti. Le condizioni Google vietano pratica clinica/consigli medici; endpoint global non garantisce residenza UE |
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
