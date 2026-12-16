import { COMPANY_ISSUE_TOPICS } from "./company-intents";
export type AssistKind = "refund" | "appointment" | "offers" | "general";

type Topic = { id: string; label: string; terms: string[]; kind: AssistKind };

// Catalogo di argomenti riconoscibili. Le varianti linguistiche vengono incrociate
// con richieste reali: non sono 1.000 regole legali, ma esempi di comprensione.
export const ASSIST_TOPICS: Topic[] = [
  { id:"rail-delay", label:"ritardo del treno", kind:"refund", terms:["treno in ritardo","ritardo treno","treno ritardo","ritardo trenitalia","trenitalia ritardo","ritardo italo","treno cancellato","coincidenza persa"] },
  { id:"rail-cancel", label:"treno cancellato", kind:"refund", terms:["cancellazione treno","treno soppresso","treno non partito","corsa ferroviaria soppressa"] },
  { id:"rail-strike", label:"sciopero ferroviario", kind:"refund", terms:["sciopero treni","sciopero ferroviario","treno per sciopero","fasce garantite"] },
  { id:"flight-delay", label:"ritardo del volo", kind:"refund", terms:["volo in ritardo","ritardo volo","ritardo di un volo","aereo in ritardo","ritardo aereo","arrivo in ritardo"] },
  { id:"flight-cancel", label:"volo cancellato", kind:"refund", terms:["cancellazione volo","volo soppresso","aereo cancellato","flight cancelled"] },
  { id:"flight-overbook", label:"overbooking aereo", kind:"refund", terms:["overbooking","imbarco negato","negato imbarco","posto venduto due volte"] },
  { id:"flight-baggage", label:"bagaglio aereo smarrito o danneggiato", kind:"refund", terms:["bagaglio smarrito","valigia persa","perso la valigia","mi hanno perso la valigia","bagaglio danneggiato","valigia rotta","bagaglio in ritardo"] },
  { id:"flight-reroute", label:"volo con coincidenza persa", kind:"refund", terms:["coincidenza aerea persa","connessione persa","volo in connessione","scalo perso"] },
  { id:"package-holiday", label:"vacanza o pacchetto turistico", kind:"refund", terms:["pacchetto vacanza","pacchetto turistico","viaggio organizzato","vacanza rovinata","tour operator"] },
  { id:"hotel-cancel", label:"hotel o alloggio cancellato", kind:"refund", terms:["hotel cancellato","prenotazione hotel","albergo non disponibile","alloggio cancellato","casa vacanze"] },
  { id:"hotel-quality", label:"hotel diverso o non conforme", kind:"refund", terms:["hotel diverso dalle foto","camera sporca","struttura non conforme","alloggio non conforme","servizi hotel mancanti"] },
  { id:"car-rental", label:"noleggio auto", kind:"refund", terms:["noleggio auto","auto a noleggio","cauzione noleggio","macchina prenotata","rent a car"] },
  { id:"ecommerce-return", label:"reso acquisto online", kind:"refund", terms:["reso online","recesso acquisto","restituire ordine","reso ecommerce","acquisto su internet"] },
  { id:"ecommerce-undelivered", label:"ordine online mai arrivato", kind:"refund", terms:["pacco mai arrivato","il pacco non e mai arrivato","pacco non arrivato","ordine non consegnato","merce non ricevuta","spedizione persa","tracking fermo"] },
  { id:"ecommerce-defect", label:"prodotto difettoso", kind:"refund", terms:["prodotto difettoso","articolo rotto","merce guasta","prodotto non funziona","difetto di conformità"] },
  { id:"ecommerce-wrong", label:"prodotto diverso da quello ordinato", kind:"refund", terms:["articolo sbagliato","prodotto diverso","ordine errato","merce non corrispondente","colore sbagliato"] },
  { id:"ecommerce-refund-delay", label:"venditore che non restituisce i soldi", kind:"refund", terms:["rimborso non arrivato","venditore non rimborsa","soldi non restituiti","rimborso in ritardo","negozio non restituisce"] },
  { id:"subscription", label:"abbonamento rinnovato o addebitato", kind:"refund", terms:["abbonamento rinnovato","rinnovo automatico","disdetta abbonamento","addebito abbonamento","prova gratuita"] },
  { id:"digital-content", label:"contenuto o servizio digitale", kind:"refund", terms:["servizio digitale","contenuto digitale","app acquistata","software non funziona","acquisto digitale"] },
  { id:"telecom-billing", label:"fattura telefonica errata", kind:"refund", terms:["bolletta telefono","fattura telefonica","addebito telefonico","costi non riconosciuti","credito telefonico"] },
  { id:"telecom-outage", label:"internet o linea non funzionante", kind:"refund", terms:["internet non funziona","fibra guasta","linea telefonica isolata","connessione assente","disservizio telefonico"] },
  { id:"telecom-switch", label:"portabilità o migrazione telefonica", kind:"refund", terms:["portabilità numero","cambio operatore","migrazione linea","numero perso","passaggio operatore"] },
  { id:"energy-bill", label:"bolletta luce o gas errata", kind:"refund", terms:["bolletta luce","bolletta della luce","bolletta luce sbagliata","bolletta gas","fattura energia","lettura stimata","consumo errato"] },
  { id:"energy-double", label:"doppia fatturazione energia", kind:"refund", terms:["doppia bolletta","doppia fatturazione","due bollette stesso periodo","pagato due volte luce","doppio addebito gas"] },
  { id:"energy-switch", label:"cambio fornitore luce o gas", kind:"refund", terms:["cambio fornitore energia","switch luce","switch gas","contratto energia non richiesto","voltura non richiesta"] },
  { id:"energy-interruption", label:"interruzione luce o gas", kind:"refund", terms:["blackout","interruzione corrente","mancanza gas","guasto rete elettrica","corrente saltata"] },
  { id:"bank-unauthorized", label:"pagamento bancario non autorizzato", kind:"refund", terms:["pagamento non autorizzato","carta clonata","addebito sconosciuto","pagamento che non ho fatto","addebito che non riconosco","bonifico non autorizzato","truffa carta"] },
  { id:"bank-card", label:"acquisto pagato con carta contestato", kind:"refund", terms:["contestare pagamento carta","chargeback","acquisto carta non ricevuto","pagamento duplicato carta","rimborso carta"] },
  { id:"bank-transfer", label:"bonifico errato o truffa", kind:"refund", terms:["bonifico sbagliato","bonifico truffa","bonifico errato","recuperare bonifico","beneficiario sbagliato"] },
  { id:"bank-direct-debit", label:"addebito diretto SEPA", kind:"refund", terms:["addebito sepa","domiciliazione non autorizzata","rid bancario","addebito diretto","mandato sepa"] },
  { id:"insurance-claim", label:"sinistro assicurativo", kind:"refund", terms:["sinistro assicurativo","assicurazione non paga","liquidazione sinistro","risarcimento assicurazione","perito assicurativo"] },
  { id:"insurance-policy", label:"polizza assicurativa disdetta", kind:"refund", terms:["polizza disdetta","recesso assicurazione","premio assicurativo","rinnovo polizza","rimborso premio"] },
  { id:"health-private", label:"prestazione sanitaria privata", kind:"refund", terms:["visita privata annullata","clinica privata","prestazione sanitaria pagata","ticket sanitario","rimborso visita"] },
  { id:"health-ticket", label:"ticket sanitario", kind:"refund", terms:["ticket pagato","esenzione ticket","ticket non dovuto","rimborso ticket","ticket sanitario"] },
  { id:"event-cancel", label:"evento o concerto annullato", kind:"refund", terms:["concerto annullato","evento cancellato","spettacolo annullato","biglietto evento","manifestazione annullata"] },
  { id:"sport-event", label:"partita o evento sportivo rinviato", kind:"refund", terms:["partita rinviata","gara annullata","evento sportivo cancellato","biglietto stadio","match rinviato"] },
  { id:"parking", label:"parcheggio o sosta pagata", kind:"refund", terms:["parcheggio pagato","parcometro","sosta non dovuta","multa parcheggio","parcheggio non disponibile"] },
  { id:"public-transport", label:"abbonamento o biglietto trasporto pubblico", kind:"refund", terms:["abbonamento autobus","abbonamento mezzi","metro non funzionante","biglietto bus","trasporto pubblico"] },
  { id:"delivery-food", label:"ordine ristorante o consegna cibo", kind:"refund", terms:["ordine ristorante","cibo mai arrivato","consegna a domicilio","ordine delivery","piatto mancante"] },
  { id:"postal", label:"spedizione postale o corriere", kind:"refund", terms:["pacco danneggiato","corriere ha perso","spedizione danneggiata","consegna in ritardo","raccomandata smarrita"] },
  { id:"tax", label:"rimborso fiscale", kind:"refund", terms:["rimborso irpef","rimborso 730","rimborso agenzia entrate","credito fiscale","rimborso dichiarazione"] },
  { id:"public-admin", label:"rimborso da ente pubblico", kind:"refund", terms:["rimborso comune","rimborso pubblica amministrazione","tributo non dovuto","tassa pagata due volte","rimborso tari"] },
  { id:"school-university", label:"tasse scolastiche o universitarie", kind:"refund", terms:["tasse universitarie","contributo universitario","tassa iscrizione","corso annullato","retta scolastica"] },
  { id:"professional-course", label:"corso di formazione", kind:"refund", terms:["corso formazione","corso online","lezioni non erogate","master annullato","corso non conforme"] },
  { id:"gym", label:"palestra o centro sportivo", kind:"refund", terms:["abbonamento palestra","palestra chiusa","centro sportivo","corso fitness annullato","quota palestra"] },
  { id:"beauty", label:"servizio estetico o parrucchiere", kind:"refund", terms:["centro estetico","parrucchiere","trattamento estetico","servizio non eseguito","caparra appuntamento"] },
  { id:"utility-deposit", label:"deposito cauzionale o conguaglio", kind:"refund", terms:["deposito cauzionale","cauzione non restituita","conguaglio bolletta","rimborso deposito","restituzione cauzione"] },
  { id:"warranty", label:"garanzia legale e riparazione", kind:"refund", terms:["garanzia legale","riparazione in garanzia","sostituzione prodotto","garanzia due anni","difetto dopo acquisto"] },
  { id:"price-reduction", label:"riduzione del prezzo", kind:"refund", terms:["riduzione prezzo","sconto per difetto","rimborso parziale","prezzo pagato troppo","prodotto non conforme"] },
  { id:"appointment", label:"prenotazione di visita o servizio", kind:"appointment", terms:["prenotare visita","appuntamento medico","prima disponibilità","prenotazione cup","visita specialistica"] },
  { id:"grocery-offer", label:"offerta o prezzo di un prodotto", kind:"offers", terms:["offerta supermercato","prezzo prodotto","volantino","sconto negozio","promozione"] }
];

const FRAMES = [
  "Come posso chiedere il rimborso per {topic}?",
  "Mi spetta un rimborso per {topic}?",
  "Vorrei sapere quali sono i miei diritti per {topic}.",
  "A chi devo rivolgermi se ho un problema con {topic}?",
  "L'azienda non vuole rimborsarmi per {topic}, cosa posso fare?",
  "Ho pagato e non ho ricevuto il servizio: {topic}.",
  "Come faccio un reclamo per {topic}?",
  "Quali documenti servono per contestare {topic}?",
  "Entro quanto tempo posso ottenere i soldi per {topic}?",
  "Esiste un indennizzo previsto dalla legge per {topic}?",
  "Mi hanno addebitato una somma per {topic}, posso contestarla?",
  "Ho perso denaro a causa di {topic}: come lo recupero?",
  "Posso ottenere un rimborso totale per {topic}?",
  "Posso chiedere almeno un rimborso parziale per {topic}?",
  "Qual è la procedura ufficiale per {topic}?",
  "Mi prepari una richiesta scritta per {topic}?",
  "Dove trovo la normativa aggiornata su {topic}?",
  "Il venditore ignora il mio reclamo relativo a {topic}.",
  "Quanto tempo ha l'azienda per rispondere su {topic}?",
  "Ho già inviato un reclamo ma non ho ricevuto risposta per {topic}.",
  "Mi hanno negato il rimborso per {topic}: è legittimo?",
  "Come posso dimostrare il problema relativo a {topic}?",
  "Cosa devo fare prima di rivolgermi a un'autorità per {topic}?",
  "Ho pagato due volte per {topic}, come recupero l'importo?",
  "Il servizio è stato cancellato e riguarda {topic}: quali tutele ho?",
  "Vorrei capire se posso ottenere un risarcimento per {topic}."
] as const;

const APPOINTMENT_FRAMES = [
  "Come posso prenotare {topic}?",
  "Vorrei fissare un appuntamento per {topic}.",
  "Qual è il sito ufficiale per prenotare {topic}?",
  "Come posso spostare un appuntamento relativo a {topic}?",
  "Ci sono disponibilità per {topic}?",
  "Vorrei sapere come accedere al servizio {topic}.",
  "Devo prenotare una visita o un servizio: {topic}.",
  "Come posso contattare la struttura per {topic}?",
  "Quali documenti servono per prenotare {topic}?",
  "Vorrei cancellare o modificare la prenotazione per {topic}.",
  "Quali sono gli orari e i canali per {topic}?",
  "Mi aiuti a trovare il canale ufficiale per {topic}?"
] as const;

const OFFER_FRAMES = [
  "Quanto costa {topic}?",
  "Dove posso trovare {topic}?",
  "Mi trovi un'offerta aggiornata per {topic}?",
  "Quali negozi propongono {topic}?",
  "Vorrei confrontare i prezzi per {topic}.",
  "Ci sono sconti o promozioni su {topic}?",
  "Qual è il prezzo più conveniente per {topic}?",
  "Mi cerchi il volantino con {topic}?",
  "Quali alternative economiche ci sono per {topic}?",
  "Vorrei acquistare {topic}: dove conviene?",
  "Controlla disponibilità e prezzo di {topic}.",
  "Puoi cercare offerte reali relative a {topic}?"
] as const;

export const ASSIST_ALL_TOPICS = [...ASSIST_TOPICS, ...COMPANY_ISSUE_TOPICS];

export const ASSIST_TRAINING_EXAMPLES = [
  ...ASSIST_TOPICS.flatMap(topic =>
    (topic.kind === "appointment" ? APPOINTMENT_FRAMES : topic.kind === "offers" ? OFFER_FRAMES : FRAMES).map((frame, index) => ({
      id: topic.id + "-" + String(index + 1).padStart(2, "0"),
      kind: topic.kind,
      topicId: topic.id,
      text: frame.replaceAll("{topic}", topic.label)
    }))
  ),
  ...COMPANY_ISSUE_TOPICS.flatMap(topic =>
    [FRAMES[0], FRAMES[6], FRAMES[16]].map((frame, index) => ({
      id: topic.id + "-" + String(index + 1).padStart(2, "0"),
      kind: topic.kind,
      topicId: topic.id,
      text: frame.replaceAll("{topic}", topic.label)
    }))
  )
];

function normalize(value: string) {
  return " " + value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ").trim() + " ";
}

export function matchAssistTopic(message: string) {
  const normalized = normalize(message);
  const stopWords = new Set(["del","dello","della","dei","degli","delle","di","da","dal","dai","dalle","in","con","per","tra","fra","il","lo","la","i","gli","le","un","uno","una","e","o","a","che","mi","ho"]);
  const messageTokens = new Set(normalized.trim().split(/\s+/).filter(token => token.length > 2 && !stopWords.has(token)));
  const termScore = (term: string, minimumOverlap = 2) => {
    const candidate = normalize(term);
    if (normalized.includes(candidate)) return 100 + candidate.trim().split(/\s+/).length;
    const tokens = candidate.trim().split(/\s+/).filter(token => token.length > 2 && !stopWords.has(token));
    const overlap = tokens.filter(token => messageTokens.has(token)).length;
    return overlap >= minimumOverlap ? overlap * 12 + (overlap === tokens.length ? 6 : 0) : 0;
  };
  let best: { id: string; label: string; kind: AssistKind; score: number; providerId?: string; provider?: string; sector?: string } | null = null;

  for (const topic of COMPANY_ISSUE_TOPICS) {
    // Un termine generico come "luce", "gas" o "carta" non deve identificare
    // da solo un'azienda: il nome del fornitore deve comparire davvero.
    const companyScore = Math.max(...topic.companyAliases.map(alias => {
      const candidate = normalize(alias);
      if (normalized.includes(candidate)) return 100 + candidate.trim().split(/\s+/).length;
      const tokens = candidate.trim().split(/\s+/).filter(token => token.length > 2 && !stopWords.has(token));
      if (tokens.length < 2) return 0;
      const overlap = tokens.filter(token => messageTokens.has(token)).length;
      return overlap >= 2 ? overlap * 12 + (overlap === tokens.length ? 6 : 0) : 0;
    }), 0);
    const issueScore = Math.max(...[topic.issue, ...topic.issueAliases].map(alias => termScore(alias, 1)), 0);
    if (companyScore === 0 || issueScore === 0) continue;
    const score = companyScore + issueScore + 80;
    if (!best || score > best.score) best = {
      id: topic.id, label: topic.label, kind: topic.kind, score,
      providerId: topic.providerId, provider: topic.provider, sector: topic.sector
    };
  }

  for (const topic of ASSIST_TOPICS) {
    let score = 0;
    for (const term of [topic.label, ...topic.terms]) score = Math.max(score, termScore(term, 2));
    if (score > 0 && (!best || score > best.score)) best = { id: topic.id, label: topic.label, kind: topic.kind, score };
  }
  return best;
}
