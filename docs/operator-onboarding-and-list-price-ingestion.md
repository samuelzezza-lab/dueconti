# Adesione operatori e acquisizione listini

## Flusso operativo

1. L'operatore invia il modulo pubblico `/operatori/adesione` solo dopo che l'informativa privacy è stata completata e configurata.
2. La richiesta viene salvata in `richieste_adesione_operatori`, tabella privata con RLS attiva. Le chiavi di servizio sono usate solo dalle route server-side.
3. La richiesta appare nell'area protetta `/admin/operatori/adesioni`.
4. La moderazione verifica identità dell'attività, titolarità della sede, categoria professionale quando richiesta, fonte dei dati, licenza e autorizzazione al riutilizzo commerciale.
5. Solo dopo la verifica si possono creare/aggiornare record in `operatori`, `sedi_operatori`, `operatori_categorie` e `operatori_servizi`.
6. Prezzi e disponibilità sono record distinti in `osservazioni_prezzi` e `osservazioni_disponibilita`; non derivano automaticamente dall'approvazione dell'operatore.

## Stato tecnico del modulo\n\n- La pagina e l'endpoint sono implementati; la raccolta è disattivata finché non sono configurati `OPERATOR_PRIVACY_CONTROLLER`, `OPERATOR_PRIVACY_CONTACT` e `OPERATOR_PRIVACY_RETENTION_MONTHS`.\n- La pagina `/privacy` mostra l'informativa generata con questi dati; l'email privacy deve essere valida e il periodo di conservazione deve essere compreso tra 1 e 60 mesi.\n- Il campo URL del listino/feed viene raccolto come riferimento da verificare. Non viene ancora scaricato o importato automaticamente: ogni connettore deve essere approvato, mappato e schedulato separatamente.\n- I documenti probatori e le candidature restano privati; l'accesso pubblico alle tabelle operative è limitato a colonne non sensibili.\n\n## Materiali accettati

- Listino pubblico ufficiale con URL stabile e data/periodo di validità.
- Feed CSV, JSON o XML con documentazione del formato.
- API con credenziali o autorizzazione rilasciata dall'operatore.
- Listino trasmesso direttamente dall'operatore, accompagnato da dichiarazione di titolarità e autorizzazione al riutilizzo.
- Per disponibilità/agenda, integrazione diretta con il sistema di prenotazione o feed esplicitamente autorizzato; non dedurre posti liberi da pagine informative o tempi medi.

Non acquisire listini da directory concorrenti, albi o pagine web tramite scraping quando i termini non autorizzano il riuso. Non importare dati personali dei clienti.

## Checklist di verifica

- [ ] Identità dell'operatore e ragione sociale coerenti.
- [ ] Partita IVA o identificativo professionale controllato quando pertinente.
- [ ] Sede e territorio verificati; sedi multiple separate.
- [ ] Fonte primaria identificata e raggiungibile.
- [ ] Licenza o autorizzazione al riutilizzo commerciale esplicita e archiviata.
- [ ] Documento, data di pubblicazione, data di acquisizione e checksum conservati.
- [ ] Servizio mappato a una voce di catalogo realmente comparabile.
- [ ] Prezzo classificato: fisso, da/a, tariffa, promozione o preventivo.
- [ ] Inclusioni, esclusioni, IVA, materiali, uscita, urgenza e condizioni registrati.
- [ ] Validità e scadenza definite; dato scaduto escluso automaticamente.
- [ ] Disponibilità verificata separatamente dal prezzo.
- [ ] Verifica umana completata e tracciata prima della pubblicazione.

## Regole di pubblicazione

La vista pubblica `v_operatori_servizi_pubblici` richiede operatore, servizio, sede (se presente) e relative fonti con stato verificato e riuso commerciale consentito. Le policy RLS applicano lo stesso filtro anche quando si interrogano direttamente le tabelle esposte: non basta nascondere i record nell'interfaccia.

Le richieste di adesione non diventano automaticamente operatori pubblici. Lo stato interno "approvata" indica la conclusione della revisione della candidatura, non l'approvazione automatica di ogni listino o disponibilità.

## Categorie e canali di acquisizione

| Categoria | Operatori da coinvolgere | Dati prioritari |
|---|---|---|
| Sanità | Aziende sanitarie, ospedali, cliniche, poliambulatori, laboratori, reti diagnostiche | Prestazioni, tariffe SSN/ALPI/privato, inclusioni, tempi aggregati; slot solo da canali autorizzati |
| Dentisti | Studi, cliniche odontoiatriche e reti | Igiene, conservativa, endodonzia, impianti, protesi, ortodonzia; preventivi con materiali e fasi |
| Veterinari | Ambulatori, cliniche, ospedali veterinari e reti | Visite, vaccini, esami, diagnostica, chirurgia; distinguere specie, peso, anestesia e urgenze |
| Auto | Officine indipendenti, reti, centri revisioni e assistenza | Revisione, tagliando, ricambi, manodopera, pneumatici, freni; specificare modello e motorizzazione |
| Casa | Idraulici, elettricisti, installatori, manutentori e reti | Uscita, manodopera, materiali, urgenza, fascia oraria, garanzia e area servita |
| Luce e gas | Venditori e operatori energia | Feed ARERA/Acquirente Unico già integrato; adesione diretta per eventuali dati ulteriori, senza sostituire la fonte regolatoria |

## Sicurezza e protezione dati

- Le candidature restano private e non sono leggibili con chiavi anonime o utenti autenticati.
- Il form usa un campo anti-spam, validazione server-side e un limite di invio per email.
- Non sono richiesti documenti d'identità o dati dei clienti tramite il modulo pubblico.
- I documenti probatori vanno acquisiti tramite canale controllato, non caricati su URL pubblici.
- Prima della pubblicazione del modulo in produzione va completata l'informativa privacy con identità e contatti del titolare del trattamento e tempi di conservazione approvati.

## Stato iniziale

Il catalogo delle sei categorie è disponibile (32 sanità, 9 dentisti, 10 veterinari, 5 auto, 4 casa, 6 energia). Il comparatore energia utilizza il feed ARERA/Acquirente Unico. Le altre categorie non devono mostrare prezzi o disponibilità finché non esistono fonti e autorizzazioni adeguate. La presenza di record storici o di operatori in bozza non equivale a copertura pubblicabile.

## Controlli RLS e privacy aggiuntivi

- La tabella `documenti_prova` non è più leggibile da `anon` o `authenticated`.
- Le tabelle operative non concedono più accesso indiscriminato a tutte le colonne: codice fiscale, partita IVA, email private e altri campi non necessari non sono esposti tramite Data API.
- Le policy RLS di prezzi, disponibilità, sedi e operatori richiedono fonti verificate con riuso commerciale consentito.
- Anche i trigger che generano notifiche Radar ignorano prezzi, slot e disponibilità se manca la prova di riutilizzo commerciale.
