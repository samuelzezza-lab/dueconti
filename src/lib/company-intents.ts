import type { AssistKind } from "./assist-intents";

export type ProviderSector =
  | "airline" | "rail" | "ecommerce" | "telecom" | "energy"
  | "bank" | "insurance" | "courier" | "travel-platform" | "streaming";

type Provider = { id: string; name: string; aliases: string[]; sector: ProviderSector };
type Issue = { id: string; label: string; aliases: string[] };

const PROVIDERS: Provider[] = [
  ...[
    ["ryanair","Ryanair",["ryanair","ryan air"]],
    ["easyjet","easyJet",["easyjet","easy jet"]],
    ["ita-airways","ITA Airways",["ita airways","ita","alitalia"]],
    ["wizz-air","Wizz Air",["wizz air","wizzair"]],
    ["lufthansa","Lufthansa",["lufthansa"]],
    ["air-france","Air France",["air france"]],
    ["klm","KLM",["klm"]],
    ["vueling","Vueling",["vueling"]],
    ["iberia","Iberia",["iberia"]],
    ["british-airways","British Airways",["british airways","british"]],
    ["emirates","Emirates",["emirates"]],
    ["qatar-airways","Qatar Airways",["qatar airways","qatar"]],
    ["turkish-airlines","Turkish Airlines",["turkish airlines","turkish"]],
    ["volotea","Volotea",["volotea"]],
    ["eurowings","Eurowings",["eurowings"]],
    ["austrian-airlines","Austrian Airlines",["austrian airlines"]],
    ["swiss","SWISS",["swiss airlines","swiss"]],
    ["tap","TAP Air Portugal",["tap air portugal","tap portugal"]],
    ["norwegian","Norwegian",["norwegian air","norwegian"]],
    ["transavia","Transavia",["transavia"]]
  ].map(([id,name,aliases])=>({id:String(id),name:String(name),aliases:aliases as string[],sector:"airline" as const})),
  ...[
    ["trenitalia","Trenitalia",["trenitalia","frecciarossa","frecciargento","frecciabianca","intercity","regionale"]],
    ["italo","Italo",["italo","italo treno","ntv"]],
    ["trenord","Trenord",["trenord"]]
  ].map(([id,name,aliases])=>({id:String(id),name:String(name),aliases:aliases as string[],sector:"rail" as const})),
  ...[
    ["amazon","Amazon",["amazon"]],
    ["ebay","eBay",["ebay","e bay"]],
    ["zalando","Zalando",["zalando"]],
    ["aliexpress","AliExpress",["aliexpress","ali express"]],
    ["temu","Temu",["temu"]],
    ["shein","Shein",["shein"]],
    ["unieuro","Unieuro",["unieuro"]],
    ["mediaworld","MediaWorld",["mediaworld","media world"]],
    ["eprice","ePrice",["eprice","e price"]],
    ["decathlon","Decathlon",["decathlon"]]
  ].map(([id,name,aliases])=>({id:String(id),name:String(name),aliases:aliases as string[],sector:"ecommerce" as const})),
  ...[
    ["tim","TIM",["tim","telecom italia"]],
    ["vodafone","Vodafone",["vodafone"]],
    ["windtre","WindTre",["windtre","wind tre","wind","tre"]],
    ["iliad","Iliad",["iliad"]],
    ["fastweb","Fastweb",["fastweb"]],
    ["sky","Sky",["sky italia","sky"]]
  ].map(([id,name,aliases])=>({id:String(id),name:String(name),aliases:aliases as string[],sector:"telecom" as const})),
  ...[
    ["enel-energia","Enel Energia",["enel energia","enel"]],
    ["eni-plenitude","Eni Plenitude",["eni plenitude","plenitude","eni gas e luce"]],
    ["edison","Edison",["edison energia","edison"]],
    ["sorgenia","Sorgenia",["sorgenia"]],
    ["a2a","A2A",["a2a"]],
    ["hera","Hera Comm",["hera comm","hera"]],
    ["iren","Iren",["iren luce gas"]],
    ["acea","Acea Energia",["acea energia","acea"]]
  ].map(([id,name,aliases])=>({id:String(id),name:String(name),aliases:aliases as string[],sector:"energy" as const})),
  ...[
    ["intesa","Intesa Sanpaolo",["intesa sanpaolo","intesa"]],
    ["unicredit","UniCredit",["unicredit","un credit"]],
    ["banco-bpm","Banco BPM",["banco bpm","bpm"]],
    ["bper","BPER",["bper"]],
    ["fineco","Fineco",["fineco"]],
    ["poste","Poste Italiane / PostePay",["postepay","poste italiane","poste"]],
    ["revolut","Revolut",["revolut"]],
    ["ing","ING",["ing bank","ing"]]
  ].map(([id,name,aliases])=>({id:String(id),name:String(name),aliases:aliases as string[],sector:"bank" as const})),
  ...[
    ["generali","Generali",["generali"]],
    ["allianz","Allianz",["allianz"]],
    ["unipolsai","UnipolSai",["unipolsai","unipol sai"]],
    ["axa","AXA",["axa"]],
    ["zurich","Zurich",["zurich"]],
    ["reale-mutua","Reale Mutua",["reale mutua"]],
    ["prima","Prima Assicurazioni",["prima assicurazioni","prima"]],
    ["verti","Verti",["verti"]]
  ].map(([id,name,aliases])=>({id:String(id),name:String(name),aliases:aliases as string[],sector:"insurance" as const})),
  ...[
    ["poste-delivery","Poste Italiane / SDA",["poste italiane","sda","poste"]],
    ["brt","BRT",["brt","bartolini"]],
    ["gls","GLS",["gls"]],
    ["dhl","DHL",["dhl"]],
    ["ups","UPS",["ups"]],
    ["fedex","FedEx",["fedex","tnt"]]
  ].map(([id,name,aliases])=>({id:String(id),name:String(name),aliases:aliases as string[],sector:"courier" as const})),
  ...[
    ["booking","Booking.com",["booking.com","booking"]],
    ["airbnb","Airbnb",["airbnb"]],
    ["expedia","Expedia",["expedia"]],
    ["edreams","eDreams",["edreams","e dreams"]],
    ["lastminute","lastminute.com",["lastminute","last minute"]]
  ].map(([id,name,aliases])=>({id:String(id),name:String(name),aliases:aliases as string[],sector:"travel-platform" as const})),
  ...[
    ["netflix","Netflix",["netflix"]],
    ["disney","Disney+",["disney plus","disney+"]],
    ["prime-video","Prime Video",["prime video","amazon prime video"]],
    ["spotify","Spotify",["spotify"]],
    ["dazn","DAZN",["dazn"]],
    ["now","NOW",["now tv","now"]]
  ].map(([id,name,aliases])=>({id:String(id),name:String(name),aliases:aliases as string[],sector:"streaming" as const}))
];

const ISSUES: Record<ProviderSector, Issue[]> = {
  airline: [
    {id:"flight-cancel",label:"cancellazione del volo",aliases:["volo cancellato","cancellazione volo","volo soppresso"]},
    {id:"flight-delay",label:"ritardo all'arrivo",aliases:["volo in ritardo","ritardo volo","arrivo in ritardo"]},
    {id:"flight-overbooking",label:"negato imbarco e overbooking",aliases:["overbooking","imbarco negato","negato imbarco"]},
    {id:"flight-baggage-lost",label:"bagaglio smarrito",aliases:["bagaglio smarrito","valigia persa","perso la valigia","smarrito la valigia","bagaglio non arrivato"]},
    {id:"flight-baggage-damage",label:"bagaglio danneggiato",aliases:["bagaglio danneggiato","valigia rotta","valigia danneggiata"]},
    {id:"flight-baggage-delay",label:"consegna bagaglio in ritardo",aliases:["bagaglio in ritardo","valigia in ritardo","bagaglio consegnato tardi"]},
    {id:"flight-connection",label:"coincidenza persa",aliases:["coincidenza persa","scalo perso","connessione persa"]},
    {id:"flight-reroute",label:"riprotezione su volo alternativo",aliases:["volo alternativo","riprotezione","cambio volo per cancellazione"]},
    {id:"flight-refund",label:"rimborso del biglietto",aliases:["rimborso volo","rimborso biglietto aereo","soldi del volo"]},
    {id:"flight-expenses",label:"spese di assistenza non rimborsate",aliases:["spese hotel volo","pasti aeroporto","spese sostenute per volo"]},
    {id:"flight-schedule",label:"modifica dell'orario del volo",aliases:["cambio orario volo","volo anticipato","volo posticipato"]},
    {id:"flight-seat",label:"posto assegnato o acquistato non rispettato",aliases:["posto non assegnato","posto a pagamento","posto diverso aereo"]}
  ],
  rail: [
    {id:"rail-delay",label:"ritardo ferroviario",aliases:["treno in ritardo","ritardo treno","arrivo treno in ritardo"]},
    {id:"rail-cancel",label:"treno cancellato o soppresso",aliases:["treno cancellato","treno soppresso","corsa soppressa"]},
    {id:"rail-strike",label:"sciopero ferroviario",aliases:["sciopero treni","treno per sciopero","fasce garantite"]},
    {id:"rail-connection",label:"coincidenza ferroviaria persa",aliases:["coincidenza treno persa","perso coincidenza treno","coincidenza persa"]},
    {id:"rail-refund",label:"rimborso per rinuncia al viaggio",aliases:["rimborso biglietto treno","rinuncia viaggio treno","non parto treno"]},
    {id:"rail-seat",label:"posto prenotato non disponibile",aliases:["posto non disponibile","posto prenotato","posto occupato treno"]},
    {id:"rail-class",label:"classe o servizio inferiore",aliases:["classe inferiore","servizio inferiore","declassamento treno"]},
    {id:"rail-accessibility",label:"assistenza e accessibilità",aliases:["assistenza disabili treno","carrozza accessibile","pedana treno"]},
    {id:"rail-bicycle",label:"bicicletta non trasportata",aliases:["bici non caricata","trasporto bicicletta","posto bici treno"]},
    {id:"rail-cleaning",label:"pulizia e condizioni della carrozza",aliases:["treno sporco","carrozza sporca","toilette guasta treno"]},
    {id:"rail-luggage",label:"bagaglio smarrito o danneggiato",aliases:["bagaglio treno perso","valigia treno rubata","bagaglio danneggiato treno"]},
    {id:"rail-pass",label:"abbonamento o carnet non utilizzabile",aliases:["abbonamento treno","carnet treno","pass ferroviario"]}
  ],
  ecommerce: [
    {id:"ecom-undelivered",label:"ordine non consegnato",aliases:["pacco mai arrivato","ordine non consegnato","spedizione non arrivata"]},
    {id:"ecom-late",label:"consegna in ritardo",aliases:["pacco in ritardo","consegna tardiva","ordine arrivato tardi"]},
    {id:"ecom-defect",label:"prodotto difettoso",aliases:["prodotto difettoso","articolo rotto","non funziona"]},
    {id:"ecom-wrong",label:"articolo errato o diverso",aliases:["articolo sbagliato","prodotto diverso","ordine errato"]},
    {id:"ecom-return",label:"reso e diritto di recesso",aliases:["reso online","diritto di recesso","restituire prodotto"]},
    {id:"ecom-refund",label:"rimborso non ricevuto",aliases:["rimborso non arrivato","non mi hanno rimborsato","soldi non restituiti"]},
    {id:"ecom-warranty",label:"garanzia e riparazione",aliases:["garanzia prodotto","riparazione in garanzia","sostituzione prodotto"]},
    {id:"ecom-price",label:"prezzo diverso o sconto non applicato",aliases:["prezzo diverso","sconto non applicato","prezzo aumentato ordine"]},
    {id:"ecom-cancel",label:"ordine annullato dal venditore",aliases:["ordine annullato","venditore ha cancellato ordine","acquisto cancellato"]},
    {id:"ecom-fraud",label:"venditore sospetto o prodotto contraffatto",aliases:["venditore truffa","prodotto falso","articolo contraffatto"]},
    {id:"ecom-installment",label:"pagamento rateale contestato",aliases:["pagamento a rate","rate addebitate","finanziamento acquisto"]},
    {id:"ecom-marketplace",label:"controversia con venditore marketplace",aliases:["venditore marketplace","venditore terzo","garanzia marketplace"]}
  ],
  telecom: [
    {id:"tel-billing",label:"fatturazione telefonica errata",aliases:["bolletta telefono","fattura telefonica","addebito telefonico"]},
    {id:"tel-outage",label:"interruzione di linea o Internet",aliases:["internet non funziona","linea assente","fibra guasta"]},
    {id:"tel-switch",label:"portabilità o migrazione non riuscita",aliases:["portabilità numero","cambio operatore","migrazione linea"]},
    {id:"tel-cancel",label:"recesso e fatture dopo disdetta",aliases:["fattura dopo disdetta","recesso operatore","costi disattivazione"]},
    {id:"tel-refund",label:"credito residuo o rimborso non restituito",aliases:["credito residuo","rimborso operatore","credito sim non restituito"]},
    {id:"tel-contract",label:"contratto o servizio non richiesto",aliases:["contratto non richiesto","servizio mai attivato","attivazione non autorizzata"]},
    {id:"tel-price",label:"modifica unilaterale del prezzo",aliases:["aumento tariffa","rimodulazione tariffaria","prezzo aumentato telefono"]},
    {id:"tel-roaming",label:"addebiti roaming contestati",aliases:["roaming addebitato","costi estero telefono","internet estero"]},
    {id:"tel-device",label:"telefono o modem a rate",aliases:["modem a rate","telefono a rate","restituzione modem"]},
    {id:"tel-tv",label:"pay TV e streaming non funzionanti",aliases:["pay tv non funziona","sky non funziona","canali mancanti"]}
  ],
  energy: [
    {id:"energy-bill",label:"bolletta luce o gas errata",aliases:["bolletta luce","bolletta gas","fattura energia sbagliata"]},
    {id:"energy-estimate",label:"consumi stimati o autolettura ignorata",aliases:["consumo stimato","autolettura ignorata","lettura contatore errata"]},
    {id:"energy-double",label:"doppia fatturazione",aliases:["doppia bolletta","pagato due volte luce","doppio addebito gas"]},
    {id:"energy-switch",label:"cambio fornitore non richiesto",aliases:["cambio fornitore non richiesto","switch non autorizzato","contratto luce non richiesto"]},
    {id:"energy-cancel",label:"recesso, voltura o subentro errato",aliases:["voltura errata","subentro non richiesto","disdetta contratto luce"]},
    {id:"energy-outage",label:"interruzione o sbalzo di tensione",aliases:["blackout","corrente saltata","sbalzo tensione"]},
    {id:"energy-refund",label:"rimborso credito o deposito",aliases:["rimborso bolletta","deposito cauzionale luce","credito bolletta"]},
    {id:"energy-price",label:"prezzo o condizioni contrattuali contestate",aliases:["prezzo energia aumentato","offerta luce diversa","costo gas contestato"]},
    {id:"energy-meter",label:"contatore guasto o lettura anomala",aliases:["contatore guasto","contatore luce difettoso","contatore gas bloccato"]},
    {id:"energy-compensation",label:"indennizzo automatico per disservizio",aliases:["indennizzo arera","indennizzo automatico luce","indennizzo gas"]}
  ],
  bank: [
    {id:"bank-unauthorized",label:"operazione non autorizzata",aliases:["pagamento non autorizzato","addebito sconosciuto","carta clonata"]},
    {id:"bank-card",label:"pagamento con carta contestato",aliases:["contestare pagamento carta","chargeback","acquisto carta non ricevuto"]},
    {id:"bank-transfer",label:"bonifico errato o truffa",aliases:["bonifico sbagliato","bonifico truffa","beneficiario sbagliato"]},
    {id:"bank-direct-debit",label:"addebito diretto SEPA",aliases:["addebito sepa","domiciliazione non autorizzata","rid bancario"]},
    {id:"bank-fees",label:"commissioni bancarie non dovute",aliases:["commissioni non dovute","costi conto corrente","spese bancarie"]},
    {id:"bank-account",label:"conto bloccato o chiuso",aliases:["conto bloccato","conto corrente chiuso","saldo bloccato"]},
    {id:"bank-atm",label:"contante non erogato o trattenuto",aliases:["bancomat non eroga","atm ha trattenuto","prelievo non ricevuto"]},
    {id:"bank-refund",label:"rimborso carta non accreditato",aliases:["rimborso carta non arrivato","storno non ricevuto","rimborso pos"]},
    {id:"bank-fraud",label:"truffa online e frode bancaria",aliases:["truffa online banca","phishing banca","finto operatore banca"]},
    {id:"bank-credit",label:"finanziamento o rata contestata",aliases:["rata finanziamento errata","prestito contestato","credito al consumo"]}
  ],
  insurance: [
    {id:"ins-claim",label:"sinistro non liquidato",aliases:["sinistro non pagato","assicurazione non rimborsa","liquidazione sinistro"]},
    {id:"ins-delay",label:"ritardo nella gestione del sinistro",aliases:["perizia in ritardo","sinistro fermo","assicurazione non risponde"]},
    {id:"ins-denial",label:"sinistro respinto",aliases:["sinistro respinto","assicurazione nega rimborso","rifiuto indennizzo"]},
    {id:"ins-policy",label:"recesso o disdetta polizza",aliases:["disdetta polizza","recesso assicurazione","annullare assicurazione"]},
    {id:"ins-premium",label:"premio o rata assicurativa contestata",aliases:["premio assicurativo","rata assicurazione","costo polizza aumentato"]},
    {id:"ins-car",label:"assicurazione auto e riparazione",aliases:["assicurazione auto","rc auto sinistro","riparazione auto assicurazione"]},
    {id:"ins-home",label:"danno all'abitazione",aliases:["danno casa assicurazione","allagamento casa","danno da incendio"]},
    {id:"ins-health",label:"rimborso spese sanitarie",aliases:["rimborso spese mediche","polizza sanitaria","spese mediche assicurazione"]},
    {id:"ins-travel",label:"annullamento viaggio assicurato",aliases:["assicurazione viaggio","annullamento viaggio assicurazione","bagaglio assicurato"]},
    {id:"ins-legal",label:"tutela legale e spese legali",aliases:["tutela legale","spese avvocato assicurazione","polizza legale"]}
  ],
  courier: [
    {id:"courier-lost",label:"pacco smarrito",aliases:["pacco perso","spedizione smarrita","corriere ha perso pacco","smarrito il pacco","pacco smarrito"]},
    {id:"courier-damage",label:"pacco danneggiato",aliases:["pacco rotto","collo danneggiato","merce rotta consegna"]},
    {id:"courier-delay",label:"consegna in ritardo",aliases:["corriere in ritardo","pacco consegnato tardi","spedizione ferma"]},
    {id:"courier-delivered",label:"consegnato ma non ricevuto",aliases:["risulta consegnato ma non ricevuto","pacco non ricevuto","consegnato a sconosciuto"]},
    {id:"courier-pickup",label:"mancato ritiro o passaggio corriere",aliases:["corriere non è passato","ritiro mancato","mancato ritiro pacco"]},
    {id:"courier-customs",label:"blocco doganale e oneri contestati",aliases:["pacco fermo in dogana","dazi doganali","oneri dogana"]},
    {id:"courier-address",label:"indirizzo errato o modifica consegna",aliases:["indirizzo consegna sbagliato","cambiare indirizzo pacco","consegna a indirizzo errato"]},
    {id:"courier-refund",label:"rimborso spedizione",aliases:["rimborso spedizione","rimborso costo corriere","rimborso consegna"]}
  ],
  "travel-platform": [
    {id:"travel-hotel-cancel",label:"alloggio cancellato dalla piattaforma",aliases:["hotel cancellato","prenotazione cancellata","alloggio non disponibile"]},
    {id:"travel-host-cancel",label:"host che annulla la prenotazione",aliases:["host ha cancellato","host annulla","proprietario ha annullato"]},
    {id:"travel-refund",label:"rimborso prenotazione non arrivato",aliases:["rimborso booking","rimborso airbnb","rimborso prenotazione"]},
    {id:"travel-mismatch",label:"alloggio non conforme all'annuncio",aliases:["alloggio diverso dalle foto","camera non conforme","casa diversa annuncio"]},
    {id:"travel-overcharge",label:"addebito doppio o prezzo errato",aliases:["doppio addebito hotel","prezzo prenotazione errato","addebito doppio booking"]},
    {id:"travel-fees",label:"commissioni o costi non dichiarati",aliases:["costi nascosti hotel","commissione prenotazione","tassa non dichiarata"]},
    {id:"travel-change",label:"modifica date o condizioni",aliases:["cambiare date hotel","modifica prenotazione","cambio date soggiorno"]},
    {id:"travel-support",label:"assistenza piattaforma assente",aliases:["booking non risponde","airbnb non risponde","assistenza prenotazione"]}
  ],
  streaming: [
    {id:"stream-billing",label:"addebito o rinnovo non voluto",aliases:["abbonamento rinnovato","addebito streaming","rinnovo automatico"]},
    {id:"stream-cancel",label:"disdetta non registrata",aliases:["disdetta non registrata","abbonamento non disdetto","continuano ad addebitare"]},
    {id:"stream-price",label:"aumento del prezzo",aliases:["aumento abbonamento","prezzo streaming aumentato","aumento tariffa streaming"]},
    {id:"stream-refund",label:"rimborso abbonamento",aliases:["rimborso netflix","rimborso spotify","rimborso abbonamento streaming"]},
    {id:"stream-access",label:"account bloccato o accesso negato",aliases:["account bloccato streaming","non riesco ad accedere","account sospeso"]},
    {id:"stream-service",label:"servizio non funzionante",aliases:["streaming non funziona","video non parte","servizio interrotto"]},
    {id:"stream-trial",label:"prova gratuita trasformata in abbonamento",aliases:["prova gratuita addebitata","periodo prova","free trial"]},
    {id:"stream-duplicate",label:"doppio abbonamento o doppio addebito",aliases:["doppio abbonamento","pagato due volte streaming","due abbonamenti"]}
  ]
};

export type CompanyIssueTopic = {
  id: string;
  label: string;
  kind: AssistKind;
  providerId: string;
  provider: string;
  sector: ProviderSector;
  issueId: string;
  issue: string;
  companyAliases: string[];
  issueAliases: string[];
};

export const COMPANY_ISSUE_TOPICS: CompanyIssueTopic[] = PROVIDERS.flatMap(provider =>
  ISSUES[provider.sector].map(issue => ({
    id: provider.id + ":" + issue.id,
    label: provider.name + " — " + issue.label,
    kind: "refund" as const,
    providerId: provider.id,
    provider: provider.name,
    sector: provider.sector,
    issueId: issue.id,
    issue: issue.label,
    companyAliases: provider.aliases,
    issueAliases: issue.aliases
  }))
);

export const PROVIDER_DIRECTORY = PROVIDERS;
export const COMPANY_TOPIC_COUNT = COMPANY_ISSUE_TOPICS.length;
