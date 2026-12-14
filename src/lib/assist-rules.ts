import { parseCurrencyAmount } from "./italian-number";
import { matchAssistTopic } from "./assist-intents";

function classify(q: string) {
  const matchedTopic = matchAssistTopic(q);
  if (matchedTopic) return matchedTopic.kind;
  const s = q.toLowerCase();
  if (/appuntament|prenot|visita|disponibil|medic|dentist|odontoiatr|struttur|centro|\bcup\b|\basl\b|ricett|cardiolog|dermatolog|oculist|ortoped|ginecolog|neurolog|pediatr|oncolog|radiolog|ecograf|mammograf|risonanz|tomograf|\btac\b|fisioterap|psicolog|psichiatr|otorinolaring|urolog|endocrinolog|gastroenterolog|reumatolog|ematolog|allergolog|preliev|analisi del sangue|esame del sangue|vaccin|medico di base|medico di famiglia/.test(s)) return "appointment";
  if (/rimbor|ritard|cancell|disserv|reclam|indennizz|bollett|addebito|pacco smarrit/.test(s)) return "refund";
  if (/offert|scont|promoz|prezz|costa meno|risparm|coupon|volo econom|hotel/.test(s)) return "offers";
  return "general";
}

function answerFor(q: string, kind: string) {
  const s = q.toLowerCase();
  if (kind === "refund" && /(treno|trenitalia|italo)/.test(s)) {
    const min = Number(s.match(/(\d{1,3})\s*(?:min|minuti)/)?.[1] || 0);
    const priceRaw = s.match(/(?:€|euro)\s*(\d[\d.,\s]*)|(\d[\d.,\s]*)\s*(?:€|euro)/)?.slice(1).find(Boolean);
    const price = priceRaw ? parseCurrencyAmount(priceRaw) ?? 0 : 0;
    const pct = min >= 120 ? 50 : min >= 60 ? 25 : 0;
    if (min) { const gross = price * pct / 100; const estimate = price ? (gross > 0 && gross < 4 ? " Il calcolo percentuale sarebbe " + gross.toFixed(2) + " €, ma non viene normalmente corrisposto perché inferiore alla soglia minima di 4 €." : " Su un biglietto di " + price.toFixed(2) + " €, la stima è " + gross.toFixed(2) + " €.") : "Indica anche il prezzo del biglietto per calcolare l’importo."; return "Per un ritardo ferroviario di " + min + " minuti, la percentuale teorica prevista dal Regolamento UE 2021/782 è " + pct + "% (25% tra 60 e 119 minuti; 50% da 120 minuti)." + estimate + " Restano da verificare tratta, titolo di viaggio, condizioni ed eventuali esclusioni."; }
  }
  if (kind === "refund" && /(volo|aereo|ryanair|easyjet|ita airways)/.test(s)) return "Per i voli la compensazione dipende da distanza, ritardo effettivo all’arrivo, data del viaggio e circostanze. La regola generale del Regolamento CE 261/2004 prevede 250, 400 o 600 € quando ricorrono le condizioni; eventi eccezionali possono escluderla. Scrivimi data, tratta, compagnia e ritardo all’arrivo per una prima verifica.";
  if (kind === "refund" && /(luce|gas|bollett|energia)/.test(s)) return "Per un reclamo energia, conserva bollette, contratto, letture e numeri delle segnalazioni. Il TIQV ARERA prevede in generale una risposta motivata entro 30 giorni solari; gli indennizzi automatici si applicano solo nei casi e secondo gli standard previsti. Posso aiutarti a preparare un reclamo mirato.";
  if (kind === "refund" && /(banca|carta|bonifico|pagamento)/.test(s)) return "Per i reclami bancari, il termine generale di risposta è 60 giorni; per i servizi di pagamento è 15 giorni lavorativi, con estensione fino a 35 nei casi eccezionali previsti. Se c'è un'operazione non autorizzata, contatta subito la banca e blocca lo strumento.";
  if (kind === "appointment") {
    const isPiemonte = /\b(torino|piemonte|asti|alessandria|cuneo|novara|biella|vercelli|verbano|cusio|ossola)\b/.test(s);
    return "Cerco strutture e canali ufficiali. " + (isPiemonte ? "Per il Piemonte puoi usare il CUP regionale, che riunisce le agende delle aziende sanitarie e degli erogatori accreditati. " : "") + "I risultati non mostrano necessariamente agende aggiornate: l'appuntamento è effettivo solo dopo la conferma del CUP o della struttura. Non inserire qui codice fiscale, credenziali SPID/CIE o dati della ricetta.";
  }
  if (kind === "offers") return "Cerco offerte e pagine pubbliche aggiornate. Prezzi, disponibilità e condizioni possono cambiare: controlla sempre la pagina del venditore prima di acquistare. Non invento sconti né prezzi che non riesco a verificare.";
  if (kind === "refund") return "Posso aiutarti a capire la procedura, le regole e il canale ufficiale. Per evitare una stima sbagliata, specifica azienda, servizio, data, cosa è successo e l'eventuale importo pagato.";
  return "Posso cercare informazioni pubbliche, offerte, canali di prenotazione e procedure di reclamo. Scrivi il nome della struttura o dell'azienda e la città, oppure descrivi il problema in modo concreto.";
}

export { classify, answerFor };
