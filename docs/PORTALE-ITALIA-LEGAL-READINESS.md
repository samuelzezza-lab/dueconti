# Portale Italia — verifica legale e readiness

Data revisione: 15 dicembre 2026  
Ambito: repository `samuelzezza-lab/dueconti`, sito previsto `prezzospesa.it`.  
Stato: baseline tecnica e documentale; **non è una certificazione di conformità né un parere legale**.

## Funzioni e limiti effettivi

- Area cittadini gratuita.
- Area aziende attualmente accessibile senza pagamenti o abbonamenti. Stripe e qualsiasi checkout sono rinviati; non pubblicare prezzi o condizioni commerciali finché non esistono.
- L'assistente è un sistema AI e lo dichiara nell'intestazione e nel primo messaggio. Le guide dichiarano il supporto AI e l'assenza di revisione professionale indipendente.
- Le ricerche di appuntamenti non inoltrano il testo libero al motore esterno: inviano categoria del servizio e Regione. Le richieste di appuntamento non vengono inoltrate a Workers AI.
- Non esistono connettori di prenotazione attivi: nessuna disponibilità o prenotazione viene letta o confermata dal portale.
- L'agenda è locale al browser. Importazione/esportazione .ics; nessuna sincronizzazione Google/Outlook, nessun invio al server.
- Le funzioni di monitoraggio offerte usano Supabase; il testo della chat non viene conservato in una tabella applicativa.
- Nel codice esaminato non risultano tag AdSense o analytics di terze parti. Verificare nuovamente il dominio pubblico e le richieste effettive prima del lancio.

## Migliorie applicate

- Informazione esplicita che la chat è un sistema AI, coerente con la trasparenza dell'art. 50 del Regolamento (UE) 2024/1689.
- Informativa privacy aggiornata sui dati dell'agenda locale, sulla minimizzazione delle query appuntamento e sui fornitori.
- Termini aggiornati per chiarire che non sono attivi pagamenti o abbonamenti e che l'area aziende è in configurazione.
- Focus visibile da tastiera, collegamenti per saltare al contenuto e rispetto di `prefers-reduced-motion` nelle nuove aree.
- Importazione/esportazione .ics limitata a file di dimensioni contenute, con parsing di base di eventi e date.
- Test automatico che controlla che nome, telefono e dettagli personali non vengano inclusi nelle query esterne per appuntamenti non sanitari.

## Blocchi prima di dichiarare la conformità GDPR

1. Confermare con il titolare i recapiti completi da pubblicare e verificare se l'attività è svolta come persona fisica, impresa individuale o società.
2. Far validare la base art. 6(1)(b) per le richieste e i monitoraggi, e completare/documentare il test di bilanciamento per il legittimo interesse art. 6(1)(f) usato per sicurezza e anti-abuso.
3. Verificare i ruoli effettivi di Cloudflare, Supabase, DuckDuckGo, Prezzi in Vista, Google Fonts e servizi push; acquisire DPA ex art. 28 quando necessari, elenco sub-responsabili, localizzazione, trasferimenti extra SEE e garanzie.
4. Verificare i tempi reali di conservazione nei log, backup, sistemi di osservabilità e provider. Le retention del database non dimostrano la cancellazione dei log dei fornitori.
5. Valutare il rischio di inserimento spontaneo di dati sanitari o di altre categorie particolari. Il portale non deve raccogliere referti, diagnosi o credenziali; qualsiasi nuova funzione sanitaria richiede analisi specifica dell'art. 9 GDPR e DPIA quando necessaria.
6. Eseguire un inventario cookie/storage/network sul sito pubblicato. Se vengono introdotti analytics non esenti, pubblicità o profilazione, aggiornare informativa, CMP e gestione del consenso prima dell'attivazione.
7. Predisporre procedura operativa per accesso, rettifica, cancellazione, opposizione, portabilità, reclami e data breach; verificare che le richieste inviate alla casella condivisa siano gestite nei termini GDPR.
8. Eseguire un audit indipendente di accessibilità e sicurezza. Le migliorie di tastiera e movimento ridotto non costituiscono una certificazione WCAG/EN 301 549.

## Blocchi prima di attivare abbonamenti o vendite

- Verificare forma giuridica, posizione fiscale, eventuale partita IVA, obblighi di fatturazione e informazioni identificative del professionista/fornitore.
- Definire se l'offerta è B2B o B2C e predisporre condizioni, prezzo totale, imposte, rinnovo, disdetta, recesso/rimborso e assistenza in base al modello effettivo.
- Implementare autenticazione, autorizzazioni, gestione account, checkout, webhook firmati, idempotenza, fatture e cancellazione account; non simulare pagamenti.
- Verificare la normativa applicabile ai servizi digitali e al commercio elettronico prima di offrire il servizio ai consumatori.

## Accessibilità

Il D.Lgs. 82/2022 attua l'European Accessibility Act per specifici prodotti e servizi, tra cui servizi di commercio elettronico e servizi bancari per consumatori; le microimprese che forniscono servizi sono escluse dal decreto secondo le FAQ AgID. Occorre valutare il perimetro effettivo di Portale Italia e la dimensione/qualifica del fornitore prima di concludere se l'obbligo si applichi. In ogni caso mantenere navigazione da tastiera, focus visibile, contrasto adeguato, etichette, errori comprensibili e alternative ai gesti.

## Fonti primarie da verificare

- GDPR: Regolamento (UE) 2016/679, artt. 5, 6, 9, 12–14, 25, 28, 30, 32–35 e 44–49.
- AI Act: Regolamento (UE) 2024/1689, art. 50 e art. 113.
- Accessibilità: D.Lgs. 82/2022 e Direttiva (UE) 2019/882; FAQ AgID sul campo di applicazione e sull'esenzione delle microimprese.
- Cookie: Linee guida del Garante del 10 giugno 2021 e art. 122 del Codice Privacy.
- Prima di ogni risposta legale puntuale, verificare il testo vigente in Normattiva/Gazzetta Ufficiale/EUR-Lex.

## Esito

La piattaforma è stata resa più trasparente e prudente sul piano tecnico. **Non dichiarare Portale Italia legalmente certificato o pienamente conforme** finché i blocchi sopra non siano verificati dal titolare e da un professionista privacy/legale.