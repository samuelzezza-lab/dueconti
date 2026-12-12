# Flusso — stato prodotto e specifica operativa

Aggiornato: 12 dicembre 2026

Questo documento distingue ciò che è già visibile nella demo da ciò che richiede integrazioni reali. La demo non deve essere presentata come un servizio già operativo.

## Stato delle funzionalità

| Funzione | Stato verificato |
|---|---|
| Dashboard e navigazione | Demo presente |
| Agenda | Demo locale; non sincronizzata |
| QR personalizzato | Generazione funzionante e pagina dimostrativa |
| Database multiutente | Da collegare |
| Segretaria telefonica Retell | Da integrare |
| WhatsApp e SMS | Da integrare |
| Invio automatico QR dopo prenotazione | Da integrare |
| Pagina cliente con accesso sicuro | Da completare |
| Pagamenti e abbonamenti | Da integrare |

## Decisione di prodotto: appuntamenti da confermare dal professionista

La regola predefinita è: **l'assistente AI raccoglie la richiesta e propone uno slot, ma non conferma autonomamente la visita**. Il professionista mantiene il controllo finale.

### Flusso end-to-end

1. **Risposta alla chiamata** — l'assistente risponde anche quando il professionista è impegnato o fuori orario. Si presenta chiaramente come assistente virtuale.
2. **Raccolta della richiesta** — identifica il servizio richiesto, raccoglie nome e recapito, capisce le preferenze di giorno/orario e registra solo le informazioni necessarie.
3. **Proposta di disponibilità** — consulta la disponibilità reale e propone uno o più slot compatibili con durata, orari e regole configurate.
4. **Richiesta provvisoria** — il sistema crea una richiesta con stato in_attesa_di_conferma. Lo slot può essere tenuto temporaneamente per evitare doppie proposte, con scadenza configurabile; non è ancora una prenotazione confermata.
5. **Notifica al professionista** — invia una notifica sul pannello e, se configurato, push/email. La scheda mostra servizio, data/ora proposte, nome e recapito, canale e riepilogo della richiesta.
6. **Decisione con un clic** — il professionista può:
   - **Accetta**: conferma l'appuntamento e blocca lo slot.
   - **Proponi un altro orario**: invia una o più alternative; l'appuntamento resta in attesa finché il cliente non accetta.
   - **Rifiuta**: chiude la richiesta e invia un messaggio neutro al cliente.
   - **Chiedi di essere ricontattato**: rimette la richiesta nella coda della segreteria.
7. **Messaggio al cliente** — solo dopo la decisione viene inviato il messaggio tramite il canale disponibile (SMS o WhatsApp), con esito e dettagli corretti.
8. **QR Pre-Visita** — dopo la conferma, il sistema invia il link/QR con le istruzioni approvate dal professionista per quello specifico servizio.
9. **Promemoria e aggiornamenti** — reminder configurabili; ogni spostamento o annullamento aggiorna l'agenda e genera la comunicazione al cliente.
10. **Tracciabilità** — ogni azione registra autore, data/ora, stato precedente e nuovo stato, esito dell'invio e identificativo del messaggio.

### Stati della richiesta/appuntamento

- nuova_richiesta
- in_attesa_di_conferma
- alternativa_proposta
- confermata
- rifiutata
- annullata_dal_cliente
- annullata_dal_professionista
- scaduta

Le transizioni devono essere validate lato server. Un doppio clic o due operatori che agiscono contemporaneamente non devono creare doppie prenotazioni o inviare messaggi duplicati.

## Numero del chiamante e consenso

Il numero può essere acquisito dal dato CLI/ANI fornito dal provider telefonico, se disponibile e consentito dalla configurazione della linea. Non va dato per scontato: numeri nascosti, centralini, inoltri e provider possono non trasmetterlo o trasmetterlo in formato non utilizzabile. In questi casi l'assistente chiede il recapito e lo ripete per verificarlo. Il numero va salvato come dato di contatto della richiesta, con informativa e regole di conservazione appropriate. La disponibilità del numero non equivale automaticamente al consenso a comunicazioni promozionali.

## Architettura tecnica prevista

- **Core multi-verticale**: un solo motore di richieste, disponibilità, approvazioni, notifiche e checklist; modelli configurabili per dentisti, idraulici, studi legali, centri estetici e studi tecnici.
- **Telefonia/voce**: Retell come provider da integrare; webhook firmati e idempotenti per creare/aggiornare le richieste.
- **Backend e database**: database multi-tenant con isolamento rigoroso per attività; utenti e ruoli (titolare, professionista, segreteria); audit log; vincoli transazionali per evitare sovrapposizioni.
- **Agenda**: disponibilità, durata, buffer, orari, ferie, risorse e blocchi; sincronizzazione con calendari esterni solo dopo autorizzazione OAuth.
- **Notifiche professionista**: inbox in-app come fonte di verità; push/email come canali aggiuntivi, con fallback.
- **Messaggistica cliente**: provider SMS e WhatsApp Business da selezionare e collegare; template approvati, stato consegna e retry controllati.
- **QR**: token casuale non prevedibile, revocabile e con scadenza; mai dati personali o sanitari nell'URL; pagina cliente servita dal backend con accesso minimo necessario.
- **Pagamenti**: abbonamento del professionista separato da eventuali pagamenti del cliente per la prestazione. Non attivare pagamenti fittizi.

## Regole di sicurezza e qualità

- L'assistente dichiara di essere un sistema AI.
- Non formula diagnosi né prende decisioni cliniche; passa a una persona le urgenze o le richieste delicate secondo regole definite dallo studio.
- Nella prima versione non registrare né conservare l'audio, salvo necessità valutata e configurata separatamente.
- Minimizzare i dati raccolti, soprattutto quelli sanitari; definire ruoli privacy, informative, accordi con fornitori, retention e valutazione DPIA quando necessaria.
- Non inviare SMS/WhatsApp finché numero, template, provider e stato della richiesta non sono validati.
- Nessun invio deve dichiarare una visita confermata prima dell'accettazione del professionista.
- Gli esempi presenti nella demo restano dati fittizi; nessuna integrazione va descritta come attiva finché non è stata testata end-to-end.

## Priorità di implementazione

1. Database multi-tenant, autenticazione, ruoli e modello stati/transizioni.
2. Agenda transazionale e coda richieste da confermare.
3. Pannello professionista con azioni Accetta / Proponi orario / Rifiuta e audit log.
4. Notifiche professionista.
5. Integrazione Retell e test di acquisizione del numero chiamante; fallback per numero nascosto.
6. SMS e WhatsApp con template, retry e tracciamento consegna.
7. Invio automatico QR solo dopo conferma; token sicuri e pagina cliente protetta.
8. Abbonamenti e billing, dopo misurazione dei costi telefonici e di messaggistica.
