# Connettori per il monitoraggio prezzi

Aggiornato: 15 dicembre 2026. Vincolo operativo: nessun abbonamento, credito API a pagamento o servizio a canone.

Questa pagina distingue le integrazioni tecnicamente predisposte dalle fonti che possono essere attivate davvero. Una fonte resta disabilitata finché non sono verificati accesso in produzione, credenziali, limiti API e diritti di memorizzazione/visualizzazione.

## eBay Browse API
- Marketplace richiesto: `EBAY_IT`.
- Identificazione preferita: GTIN; fallback su marca + MPN/modello.
- OAuth client-credentials. Segreti Vault: `pi_ebay_client_id`, `pi_ebay_client_secret`; opzionale `pi_ebay_campaign_id` per EPN.
- Link: conservare separatamente URL item e URL affiliato quando restituito.
- Attenzione: la documentazione eBay indica che molte Buy APIs sono Limited Release e l'uso in produzione è destinato ai partner; l'approvazione non è garantita. Il solo account sviluppatore consente l'uso sandbox, non implica accesso production.
- Fonte: https://developer.ebay.com/api-docs/buy/buy-requirements.html

## Keepa API — Amazon.it
- Marketplace Keepa: domain ID `8`.
- Identificazione preferita: ASIN; GTIN/EAN solo se il prodotto viene risolto senza ambiguità.
- Segreto Vault: `pi_keepa_api_key`.
- Il connettore campiona il prezzo corrente disponibile e salva le variazioni osservate dal portale; non importa in blocco l'intera serie storica Keepa. Il trattamento e la visualizzazione dei dati devono rispettare il piano e i termini Keepa.
- Correzione importante: la pagina ufficiale descrive piani API prepagati mensili con rinnovo automatico e token al minuto; non va considerata una API gratuita. Il costo cresce con il numero di prodotti e il tipo di richiesta.
- Fonte: https://keepa.com/api-docs/plans-tokens.html

## Awin Product Feeds
- La registrazione publisher Awin Italia è dichiarata gratuita e senza deposito nella FAQ italiana; serve comunque l'approvazione dell'account e l'adesione ai singoli advertiser.
- Non considerare la registrazione come accesso automatico ai feed o a tutti i negozi.

- Segreti Vault: `pi_awin_publisher_id` e `pi_awin_product_feed_key`.
- Il data-feed key è distinto dal Publisher API key.
- Prima si scarica la lista CSV dei feed accessibili, poi si scaricano soltanto i feed cambiati. La lista contiene regione, stato di adesione, formato, data ultimo aggiornamento e URL di download.
- Feed Awin legacy CSV e feed Enhanced/Google JSONL hanno mapping diversi; il parser deve riconoscere il formato per ogni feed.
- Campi utili: product ID, product name, price, delivery cost, currency, deep link, brand, model number, stock, image. L'EAN/GTIN/MPN va usato per collegare il prodotto canonico; product ID Awin identifica il listing, non il prodotto universale.
- Fonte: https://help.awin.com/developers/docs/downloading-a-list-of-your-product-feeds

## TradeTracker Web Services
- La registrazione publisher TradeTracker Italia è dichiarata gratuita; il sito e il profilo promozionale vengono valutati e ogni campagna ha condizioni e approvazioni proprie.

- Il servizio web per publisher è basato su SOAP e può esporre product feed data.
- Segreti previsti: `pi_tradetracker_username` e `pi_tradetracker_password`.
- Endpoint, metodi, parametri e permessi vanno confermati nell'account publisher e con l'account manager: non si deve indovinare un WSDL o chiamare un endpoint non verificato.
- Fonte: https://tradetracker.com/it/knowledge-centre/for-publishers/

## Kelkoo Group Shopping API
- Segreto Vault: `pi_kelkoo_publisher_jwt`, generato dal Publisher Center.
- Search è sincrona; Feeds sono pensati per importazione asincrona. Il feed offers supporta country, parti, formati JSON/XML/CSV/TSV e compressione gzip.
- Campi disponibili includono `codeEan`, `codeGtin`, `codeMpn`, `price`, `priceWithoutRebate`, `deliveryCost`, `totalPrice`, `availabilityStatus`, `condition`, `goUrl` e merchant.
- Il prezzo barrato è mostrato solo quando `priceWithoutRebate` è fornito dal partner; non viene ricostruito artificialmente.
- Fonti: https://docs.kelkoogroup.com/for-publishers/shopping-api-search e https://docs.kelkoogroup.com/for-publishers/shopping-api-feeds

## Regole di qualità e deduplicazione
1. GTIN/EAN/UPC esatto ha priorità; ASIN identifica Amazon; MPN deve essere associato alla marca.
2. Non fondere automaticamente listing con varianti diverse: taglia, capacità, colore, dimensioni, tessuto, versione e condizione (nuovo/ricondizionato/usato) sono attributi d'identità.
3. Ogni offerta conserva la propria chiave del provider. Lo storico è per listing/negozio, non una singola curva che mescola prezzi di prodotti o condizioni diverse.
4. Prezzo articolo, spedizione, disponibilità e prezzo di listino sono campi distinti. Se la spedizione è ignota, il grafico e l'avviso lo dichiarano; non si assume che sia gratuita.
5. Le righe storiche vengono inserite solo se cambia prezzo, spedizione, prezzo di listino, valuta, condizione o certezza della spedizione.
6. Il dato di un partner non diventa automaticamente riutilizzabile a tempo indeterminato. Prima di attivare la fonte va verificato se il contratto consente caching, storico, confronto pubblico, immagini e link affiliati, e per quanto tempo.
7. Non si dichiara che un prodotto è al minimo storico assoluto se lo storico parte dal primo rilevamento Portale Italia; la dicitura corretta è «minimo registrato da Portale Italia dal …».

## Stato operativo
- Database catalogo/storico e code: predisposti.
- Worker API: eBay Browse è l'unico connettore API mantenuto nel percorso a budget zero; resta disabilitato fino ad approvazione production e credenziali gratuite.
- Keepa e Kelkoo sono esclusi e disabilitati perché non compatibili con il vincolo di zero spesa.
- Worker alert in-app/Web Push: distribuito e schedulato.
- Awin e TradeTracker: registrazione publisher dichiarata gratuita, ma i feed richiedono approvazione del publisher e dei singoli advertiser; importatori bulk ancora da completare e testare.
- Interfaccia EAN/GTIN/MPN e grafico storico: integrati nella sezione Monitora Prezzi; la raccolta resta esplicitamente inattiva finché non è collegata una fonte gratuita autorizzata.
