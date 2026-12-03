# SpesaFacile

SpesaFacile è un servizio informativo per cercare offerte, confrontare prezzi, organizzare la lista della spesa e stimare il costo di una ricetta.

## Funzioni principali

- Ricerca di offerte per prodotto e città tramite la fonte esterna Prezzi in Vista.
- Mappa dei supermercati e dei discount tramite Google Places API lato Worker, con fallback OpenStreetMap/Overpass.
- Lista della spesa salvata nel browser, con confronto delle offerte disponibili per insegna.
- Calcolatore **Quanto costa il piatto**: quantità e prezzi degli ingredienti, consumo stimato di gas o elettricità e costo per porzione.
- Guide al risparmio, consigli pratici, FAQ e pagine istituzionali.

## Trasparenza dei dati

Le offerte dipendono dalla copertura e dagli aggiornamenti della fonte esterna. Il confronto del carrello usa associazioni testuali e non certifica l'identità di marca, formato o codice a barre. I punti vendita provengono da una banca dati collaborativa e possono essere incompleti o non aggiornati.

Il calcolatore del piatto usa valori iniziali indicativi e modificabili per i prezzi degli ingredienti, i consumi degli apparecchi e le tariffe energetiche. Non rappresenta una tariffa ufficiale né una bolletta personalizzata. L'utente deve verificare i prezzi dei prodotti e i propri costi effettivi.

## Pagine

- `src/index.html`: homepage e ricerca.
- `src/offerte.html`, `src/confronta.html`: ricerca e confronto.
- `src/supermercati.html`: mappa dei punti vendita.
- `src/lista.html`: lista e confronto del carrello.
- `src/quanto-costa-il-piatto.html` e `src/piatto.js`: calcolatore della ricetta.
- `src/guide*.html`, `src/consigli-faq.html`: contenuti editoriali.
- `src/chi-siamo.html`, `src/come-funziona.html`, `src/contatti.html`, `src/privacy-policy.html`, `src/cookie-policy.html`, `src/termini-e-condizioni.html`: pagine istituzionali e informative.
- `src/style.css`: grafica, accessibilità e layout responsive.
- `src/app.js`, `src/stores.js`, `src/compliance.js`: interazioni del sito, mappa e interfaccia delle preferenze.
- `worker.js`: API offerte, geocodifica e punti vendita; Cloudflare Assets serve le pagine statiche con URL puliti.
- `wrangler.toml`: configurazione Cloudflare Workers.

## Sviluppo e controlli

Richiede Node.js 22.

```bash
npm run build
```

La pipeline GitHub Actions controlla la build, la sintassi JavaScript, la presenza delle pagine, i collegamenti interni e l'assenza di alcuni refusi e testi segnaposto.

## Pubblicazione e compliance

Il Worker è configurato per Cloudflare Workers Builds con servizio `fudget`, asset statici nella cartella `src` (`assets.directory = "./src"`, binding `ASSETS`) e comando di pubblicazione `npx wrangler deploy`.

Prima di una pubblicazione commerciale, il titolare deve inserire e verificare i propri dati reali nelle pagine Chi siamo e Privacy, confermare i recapiti, verificare i fornitori e le basi giuridiche dei trattamenti, e configurare una CMP idonea e certificata da Google prima di attivare gli annunci per i mercati in cui è richiesta. Il pannello locale delle preferenze presente nel progetto non è una CMP certificata e non blocca da solo gli script di terze parti.

Verificare inoltre termini, licenza, attribuzione e autorizzazione alla redistribuzione dei dati presso le fonti esterne utilizzate.


## Sicurezza e pubblicazione in produzione

Il Worker applica agli endpoint API e alle pagine statiche intestazioni di sicurezza (CSP, HSTS, `nosniff`, Referrer-Policy, protezione anti-iframe e Permissions-Policy), timeout alle richieste esterne, validazione dei dati ricevuti e risposte di errore generiche. Il browser usa rendering testuale per i contenuti dinamici e valida gli input prima delle richieste.

Prima della pubblicazione:
- Attivare in Cloudflare **Always Use HTTPS** e verificare che ogni hostname e sottodominio usato sia servito esclusivamente in HTTPS. HSTS è impostato senza `includeSubDomains`; abilitarlo per i sottodomini solo dopo aver verificato che supportino tutti HTTPS.
- Creare regole **WAF / Rate Limiting** per `/api/offers`, `/api/geocode` e `/api/stores`, con soglie tarate sul traffico reale e azioni progressive (limitazione o challenge).
- Conservare eventuali chiavi future esclusivamente come **Cloudflare Worker Secrets** o variabili d'ambiente server-side; non inserirle mai in HTML, JavaScript pubblico o repository.
- Dopo aver aggiunto servizi esterni (per esempio pubblicità, analytics o widget), aggiornare la CSP solo per gli host effettivamente necessari e verificare la console del browser.
- Il modulo contatti attuale prepara una bozza `mailto:`: honeypot e controllo temporale sono difese lato browser e non possono fermare un bot che chiami direttamente un backend. Per ricevere e filtrare invii sul server occorrono un endpoint dedicato, rate limiting, verifica anti-bot server-side e un servizio email configurato con segreti.
- Verificare in produzione gli header effettivi con un controllo HTTP e testare ricerca offerte, mappa, segnalazioni e moduli dopo ogni modifica alla CSP.

Le regole WAF, l'obbligo HTTPS nel pannello Cloudflare, gli eventuali segreti e l'invio email server-side non vengono configurati dal repository e richiedono accesso all'account di hosting e ai relativi fornitori.


## Prezzi inseriti dagli utenti nel carrello

Il confronto mantiene separati i prezzi ufficiali recuperati da Prezzi in Vista e i prezzi manuali/segnalati. Quando non c'è un'offerta valida per un prodotto, il carrello cerca un prezzo locale corrispondente a prodotto normalizzato + città normalizzata + insegna (se indicata). I prezzi locali sono marcati come "Prezzo inserito da te" o "Segnalato da te", includono la data e scadono dopo 30 giorni. La memoria è limitata a 200 record per dispositivo e usa `localStorage`; non costituisce un archivio condiviso tra utenti.

Dal modulo "Segnala prezzo", i dettagli strutturati sono validati e salvati sul dispositivo, poi aggiunti alla bozza email. L'invio effettivo avviene dal programma di posta dell'utente. Per raccogliere segnalazioni centralmente e renderle disponibili agli altri utenti serve un endpoint backend con autenticazione/anti-abuso, validazione server-side, database e moderazione prima della pubblicazione.


## Ricerca supermercati e modalità di riserva

La ricerca dei punti vendita controlla prima la Cache API Cloudflare per città/zona (12 ore). Se la cache non è valida, il Worker interroga Google Places API Text Search con chiave segreta server-side e FieldMask limitato a ID, nome, indirizzo formattato, coordinate e tipi. Se Google non risponde o non restituisce risultati, usa più istanze Overpass/OpenStreetMap in sequenza. Non sovrascrive una cache non vuota con risultati vuoti e può restituire l’ultimo elenco riuscito come fallback. Il browser mantiene fino a 12 elenchi locali per città/area, validi 24 ore, con coordinate, insegna, indirizzo, fonte e data di aggiornamento. I dati salvati sono un aiuto di continuità, non una garanzia che il negozio sia ancora aperto o che i dettagli siano attuali.

I punti vendita ottenuti vengono anche pubblicati nella chiave locale `spesafacile-store-map-v1`, utilizzata dall’abbinamento prudente delle insegne nelle schede delle offerte. Se l’offerta contiene già un indirizzo diretto, viene preferito; altrimenti il sito cerca un’insegna corrispondente nella stessa città e mostra l’indirizzo solo quando l’abbinamento è sufficientemente univoco. La mappa continua a costruire marker e popup con testo DOM e `textContent`, senza inserire markup ricevuto dalle fonti.

## Confronto del prezzo al kg e al litro

Le offerte mostrano il prezzo normalizzato per kg, litro o pezzo quando il formato è riconoscibile. Tra offerte dello stesso risultato vengono evidenziati i formati con il prezzo unitario più basso; nel confronto carrello il dato viene mostrato per ogni prodotto e insegna. Formati diversi si confrontano solo se condividono la stessa unità (kg con kg, litri con litri, pezzi con pezzi). Se il formato manca o usa unità diverse, il sito non inventa una conversione. Il calcolo divide il prezzo della confezione per la quantità dichiarata e rifiuta quantità non positive o non valide.


Per attivare Google Places, configurare `GOOGLE_PLACES_API_KEY` come **Worker Secret** nel progetto Cloudflare (`npx wrangler secret put GOOGLE_PLACES_API_KEY` oppure Dashboard → Workers & Pages → `fudget` → Settings → Variables and Secrets). Non inserirla in `src/`, nel frontend o nel repository. Abilitare Places API (New) e la fatturazione sul progetto Google Cloud; limitare la chiave alle API necessarie e, se possibile, alle richieste server-side. Il Worker usa Text Search con `X-Goog-FieldMask` mirato e non restituisce mai la chiave al browser.
