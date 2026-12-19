# Sanità360 — collaudo manuale PDF paziente

**Stato:** procedura di test pronta; test non ancora eseguiti.  
**Ambiente:** esclusivamente staging isolato e account sintetici.  
**Divieto:** non usare nomi, referti, prescrizioni, immagini o altri dati di pazienti reali.

Questa checklist non è una certificazione né un'autorizzazione al trattamento. Serve a raccogliere evidenze ripetibili prima di sottoporre il flusso al titolare e ai professionisti responsabili.

## Prerequisiti

- [ ] Ambiente di staging isolato, senza collegamento a database o storage di produzione.
- [ ] Account sintetico con MFA e ruolo professionale autorizzato.
- [ ] Documento sintetico creato appositamente per il test; nessun dato identificabile.
- [ ] Versione del documento approvata esplicitamente dall'utente di test.
- [ ] Browser desktop e smartphone aggiornati; annotare nome e versione.
- [ ] Nessun invio email, WhatsApp o QR attivo: la consegna prevista è manuale.

## Test funzionali e di sicurezza

| ID | Prova | Esito richiesto |
|---|---|---|
| PDF-01 | Aprire la stampa solo dopo autenticazione e MFA | Utente anonimo o sessione scaduta non ottiene il documento |
| PDF-02 | Tentare l'accesso con ruolo non autorizzato e con altro tenant/reparto | Accesso negato; nessun contenuto o metadato del documento rivelato |
| PDF-03 | Provare documento non approvato, revocato o non pulito | Esportazione negata |
| PDF-04 | Generare PDF dopo approvazione esplicita | Il contenuto corrisponde esattamente alla versione approvata |
| PDF-05 | Verificare hash e audit della versione esportata | Hash coerente; evento audit presente senza copiare contenuto clinico nei log |
| PDF-06 | Inserire stringhe sintetiche con tag HTML, script, virgolette e caratteri speciali | Tutto è mostrato come testo; nessuna esecuzione HTML/JS |
| PDF-07 | Verificare italiano, inglese, arabo, persiano e urdu | Lingua corretta; direzione RTL per arabo/persiano/urdu; testo leggibile |
| PDF-08 | Aprire la stampa con rete disabilitata | Documento leggibile senza richieste a font, immagini, script o servizi remoti |
| PDF-09 | Stampare/salvare in PDF su desktop (Chrome/Edge e Firefox) | A4, margini, interruzioni pagina, intestazione e piè pagina corretti |
| PDF-10 | Stampare/salvare in PDF da iOS e Android | Nessun taglio, testo sovrapposto o contenuto mancante |
| PDF-11 | Revocare accesso/sessione e ripetere l'operazione | Nuova richiesta negata; nessun link riutilizzabile |
| PDF-12 | Verificare intestazioni HTTP e cache | `Cache-Control: no-store`, protezione framing e referrer policy presenti |
| PDF-13 | Verificare il documento salvato localmente | Nome file neutro; nessun nome, codice fiscale o diagnosi nel filename |
| PDF-14 | Verificare cancellazione e audit secondo retention approvata | Cancellazione tracciata; nessuna copia inattesa in storage o log |

## Scheda evidenze da compilare

Per ogni test registrare:

- ID del test e data/ora con fuso.
- Ambiente e commit esatto.
- Browser, versione, sistema operativo e dispositivo.
- Account sintetico/ruolo utilizzato (mai password o token).
- Passi eseguiti e risultato atteso/osservato.
- Esito PASS/FAIL/BLOCKED.
- Riferimento a screenshot o log redatti, senza dati sanitari.
- Nome e approvazione del revisore.

## Criteri di accettazione

Il flusso PDF resta **non approvato per dati reali** finché:

1. tutti i test applicabili risultano PASS su desktop e mobile;
2. ogni FAIL è corretto e ritestato;
3. non esistono accessi cross-tenant o cross-reparto;
4. la stampa è leggibile per tutte le lingue supportate, incluse quelle RTL;
5. il titolare approva modello, informativa, conservazione, procedura di consegna e responsabilità dello studio;
6. l'esito è allegato al registro di rilascio e verificato da un revisore indipendente quando richiesto.

## Limiti noti

- Il documento generato è una stampa HTML offline destinata al salvataggio/stampa tramite browser; il server non appone una firma digitale qualificata.
- Il PDF consegnato manualmente può essere copiato o conservato dal destinatario: la procedura deve spiegare allo studio come gestire copie, errori e richieste di correzione.
- La presenza di MFA, hash, audit, CSP o test unitari non dimostra da sola la conformità GDPR né la sicurezza complessiva.
- Il QR paziente è ritirato e non deve essere riattivato come alternativa a questa procedura.
