# Flusso — baseline privacy, sicurezza e conformità

Data di revisione: 12 dicembre 2026
Stato: requisiti di progettazione; **non è una certificazione di conformità né un parere legale**.

Questa baseline si applica a tutti i verticali e a tutti i clienti professionali/aziendali. Prima di un lancio commerciale occorrono revisione legale/privacy italiana ed europea, verifica dei fornitori effettivamente scelti e test tecnici.

## 1. Ruoli e responsabilità privacy

- In via ordinaria, l'attività cliente decide finalità e mezzi essenziali del trattamento dei dati dei propri contatti: va valutata come titolare del trattamento.
- Flusso, se tratta i dati per conto dell'attività, opererà normalmente come responsabile del trattamento e dovrà stipulare un accordo ex art. 28 GDPR, con istruzioni documentate, riservatezza, misure di sicurezza, gestione sub-responsabili, assistenza agli interessati e restituzione/cancellazione dei dati.
- Flusso sarà titolare autonomo per i trattamenti propri (ad esempio account, fatturazione, sicurezza e gestione del rapporto commerciale), da descrivere separatamente.
- I ruoli reali dipendono dalle finalità e dai mezzi effettivi: non si assegnano soltanto scrivendoli nei contratti.
- Pubblicare informativa trasparente per professionista e chiamante/cliente; documentare finalità, basi giuridiche, destinatari, trasferimenti, retention e diritti.
- Non riutilizzare conversazioni o dati dei clienti per addestramento, profilazione o marketing proprio senza una base giuridica distinta e informativa adeguata.

## 2. Trasparenza dell'assistente AI

- All'inizio di ogni chiamata l'assistente si identifica come assistente virtuale basato su AI e indica per conto di quale attività risponde.
- Non deve fingere di essere il professionista o una persona umana.
- Rendere disponibile l'informativa privacy in forma breve durante la chiamata e tramite link/SMS o pagina web, con canale alternativo per chi non può consultare il link.
- La piattaforma e l'attività cliente devono coordinare le rispettive responsabilità come provider/deployer ai sensi dell'AI Act.
- Prevedere istruzioni comprensibili, escalation umana e un modo semplice per chiedere di parlare con una persona.
- Tenere un registro delle versioni dei prompt, delle configurazioni e dei messaggi approvati.

L'articolo 50 AI Act prevede trasparenza per sistemi che interagiscono direttamente con persone; le relative obbligazioni si applicano dal 2 agosto 2026. La configurazione concreta va verificata sul caso d'uso e sulle linee guida aggiornate della Commissione.

## 3. Telefonate, identificativo chiamante e registrazioni

- Il numero CLI/ANI può essere acquisito solo se il provider telefonico lo trasmette e la configurazione lo consente. Non è garantito per numeri nascosti, inoltri, centralini o chiamate VoIP.
- Se il numero non è disponibile o non è affidabile, chiedere al chiamante di comunicarlo e ripeterlo per conferma.
- Non considerare la mera disponibilità del numero come consenso a marketing.
- MVP: non registrare né conservare l'audio. Conservare solo un riepilogo operativo minimizzato e i dati strettamente necessari alla richiesta.
- Se in futuro si introduce registrazione o trascrizione, effettuare una valutazione giuridica specifica, definire finalità, base giuridica, informativa preventiva, accessi, retention e modalità di opposizione/gestione; verificare anche regole nazionali sulle comunicazioni e i contratti con i fornitori.
- Separare messaggi transazionali (ricezione richiesta, conferma, modifica, reminder) da marketing/promozioni. Le comunicazioni promozionali richiedono una base giuridica e, quando previsto, consenso preventivo; non inserire pubblicità nei messaggi di servizio.

## 4. Minimizzazione e dati particolari

- Raccogliere soltanto nome o identificativo necessario, recapito, servizio richiesto, preferenze, slot e informazioni organizzative pertinenti.
- Non chiedere codice fiscale, documenti completi, dati di pagamento, credenziali, dettagli clinici o informazioni giudiziarie per impostazione predefinita.
- Per sanità e altri casi dell'art. 9 GDPR: non raccogliere dati sanitari nella demo; nel prodotto reale abilitare solo campi indispensabili, con condizione di liceità appropriata, accessi ristretti, retention breve e valutazione DPIA quando necessaria.
- Per avvocati, commercialisti e settori con segreto professionale: evitare contenuti sostanziali delle pratiche nella segreteria AI; raccogliere soltanto la categoria della richiesta e organizzare un passaggio riservato al professionista.
- Non usare l'AI per diagnosi, triage clinico, pareri legali/fiscali, valutazioni di solvibilità o decisioni professionali autonome.

## 5. Appuntamenti e approvazione umana

- Stato predefinito: richiesta in attesa di conferma.
- L'AI può proporre disponibilità, ma la conferma, il rifiuto o lo spostamento sono eseguiti solo dal professionista o da un utente autorizzato, oppure tramite una regola di conferma automatica attivata esplicitamente dal titolare per servizi semplici.
- Non inviare messaggi che dichiarino una conferma finché la transizione non è stata completata lato server.
- Le alternative proposte al cliente restano in attesa finché il cliente non le accetta.
- Ogni azione deve essere autenticata, autorizzata, registrata e idempotente.
- Nessun modello AI può modificare disponibilità, prezzi, politiche di cancellazione o istruzioni senza una configurazione approvata.

## 6. QR e pagine cliente

- Non inserire nome, telefono, email, codice fiscale, dati sanitari o dettagli della richiesta nei parametri URL o nel contenuto visibile a terzi.
- In produzione usare token casuali crittograficamente sicuri, non enumerabili, con scadenza, revoca e limitazione dei tentativi.
- I link devono esporre soltanto il minimo indispensabile; evitare dati sensibili nei log, analytics, referrer e notifiche push.
- Richiedere autenticazione o verifica aggiuntiva prima di mostrare documenti o informazioni riservate.
- La pagina demo attuale con parametri URL non è un portale sicuro e non deve ricevere dati reali.

## 7. Sicurezza applicativa e multi-tenant

Requisiti bloccanti prima di usare dati reali:
- Autenticazione robusta, MFA per ruoli amministrativi ove possibile, sessioni sicure e revoca delle sessioni.
- Isolamento dei tenant imposto dal server/database (RLS o controlli equivalenti), mai affidato soltanto all'interfaccia.
- Autorizzazione per ruolo e principio del minimo privilegio.
- Cifratura in transito e a riposo; gestione e rotazione segreti; nessun segreto nel client o nel repository.
- Webhook autenticati con firma verificata, timestamp, protezione replay e idempotency key.
- Validazione server-side, rate limiting, protezione da abuso, log senza contenuti sensibili, backup cifrati e prove di ripristino.
- Audit log non alterabile dagli utenti ordinari per accessi e modifiche rilevanti.
- Piano di gestione vulnerabilità, incidenti e data breach; procedura per supportare il titolare negli obblighi GDPR e nei tempi previsti.
- Retention configurabile per tenant e cancellazione/esportazione dei dati su istruzione del titolare, fatte salve le conservazioni obbligatorie.
- Nessun ambiente demo con dati reali; separazione tra sviluppo, test e produzione.

## 8. Fornitori e trasferimenti

Prima di collegare Retell, provider SMS/WhatsApp, Make, Google o altri servizi:
- mappare i dati trasmessi e la finalità di ciascun flusso;
- verificare DPA, sub-responsabili, localizzazione, trasferimenti extra SEE e garanzie applicabili;
- configurare retention e disabilitare registrazioni o training non necessari;
- verificare API scope, permessi OAuth minimi, revoca e rotazione credenziali;
- aggiornare registro trattamenti, informative, DPA e valutazione dei rischi.
Nessun provider è considerato conforme per il solo fatto di essere tecnicamente integrabile.

## 9. Checklist go-live (bloccante)

- [ ] Mappatura dati e ruoli privacy approvati da consulente competente.
- [ ] Informative e DPA art. 28 pronte e coerenti con i flussi effettivi.
- [ ] Basi giuridiche e retention definite per ogni finalità.
- [ ] DPIA svolta quando richiesta o indicata dal rischio.
- [ ] Disclosure AI testata su chiamate reali e fallback umano disponibile.
- [ ] Registrazione audio disabilitata nell'MVP e verificata nei provider.
- [ ] Isolamento tenant e autorizzazioni testati con test negativi.
- [ ] Webhook firmati, replay protection e idempotenza verificati.
- [ ] Approvazione appuntamenti e messaggi testati end-to-end.
- [ ] QR sicuro con token opaco, scadenza e revoca; nessun dato personale nell'URL.
- [ ] Template SMS/WhatsApp transazionali distinti da marketing e regole opt-out verificate.
- [ ] Backup, ripristino, logging, incident response e cancellazione testati.
- [ ] Contratti e configurazioni dei fornitori approvati.
- [ ] Test accessibilità, sicurezza e carico superati.

## Fonti normative da verificare prima del rilascio

- Regolamento (UE) 2016/679 (GDPR), in particolare artt. 5, 6, 9, 12-14, 25, 28, 30, 32-35 e 44-49.
- Regolamento (UE) 2024/1689 (AI Act), in particolare artt. 3, 4 e 50 e linee guida applicabili.
- Direttiva 2002/58/CE e normativa italiana di recepimento, incluso art. 130 del Codice Privacy per comunicazioni promozionali automatizzate.
- Normativa consumeristica e contrattuale applicabile ai servizi offerti dai singoli clienti.

Questo documento è una baseline di progettazione. Non sostituisce consulenza legale, valutazione del DPO o verifica tecnica indipendente.
