import { parseCurrencyAmount } from "./italian-number";
import { matchAssistTopic } from "./assist-intents";
import { matchServiceAppointment } from "./service-appointment-intents";

export function isPosteAppointmentRequest(q: string) {
  const s = q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const mentionsPoste = /\bposte(?: italiane)?\b|\buffici?o postale\b/.test(s);
  const asksAppointment = /appuntament|prenot|visita|andare allo sportello|sportello|ticket|turno|mettermi in fila/.test(s);
  return mentionsPoste && asksAppointment;
}

function classify(q: string) {
  const matchedTopic = matchAssistTopic(q);
  if (matchedTopic?.providerId) return matchedTopic.kind;
  const s = q.toLowerCase();
  if (/rimbor|indennizz|risarciment|reclam|addebito|fattur|pacco smarrit/.test(s)) return "refund";
  if (matchServiceAppointment(q)) return "appointment";
  if (matchedTopic) return matchedTopic.kind;
  if (/appuntament|prenot|visita|disponibil|medic|dentist|odontoiatr|struttur|centro|\bcup\b|\basl\b|ricett|cardiolog|dermatolog|oculist|ortoped|ginecolog|neurolog|pediatr|oncolog|radiolog|ecograf|mammograf|risonanz|tomograf|\btac\b|fisioterap|psicolog|psichiatr|otorinolaring|urolog|endocrinolog|gastroenterolog|reumatolog|ematolog|allergolog|preliev|analisi del sangue|esame del sangue|vaccin|medico di base|medico di famiglia/.test(s)) return "appointment";
  if (/ritard|cancell|disserv|bollett/.test(s)) return "refund";
  if (/offert|scont|promoz|prezz|costa meno|risparm|coupon|volo econom|hotel/.test(s)) return "offers";
  return "general";
}

function answerFor(q: string, kind: string) {
  const s = q.toLowerCase();
  if (kind === "refund" && /ryanair/.test(s) && /(cancell|ritard|modific|rimbor)/.test(s)) {
    return "Per un volo Ryanair cancellato, in ritardo o modificato, la compagnia indica che invia un'e-mail con le opzioni disponibili: rimborso, cambio gratuito o volo alternativo, secondo il caso. Puoi controllare anche la sezione Le mie prenotazioni. Se hai acquistato tramite un'agenzia online, potrebbe essere richiesta una verifica del cliente. La compensazione prevista dal Regolamento CE 261/2004 è una valutazione separata dal rimborso del biglietto.";
  }
  if (kind === "refund" && /easyjet/.test(s) && /(cancell|ritard|imbarco|rimbor)/.test(s)) {
    return "Per easyJet, in caso di cancellazione o negato imbarco puoi verificare le opzioni di rimborso o volo alternativo; in caso di ritardo possono spettare assistenza e, se ricorrono i presupposti, compensazione. Conserva comunicazioni e ricevute delle spese necessarie. La pagina ufficiale easyJet e il Regolamento CE 261/2004 vanno verificati sulla tratta e sulla causa del disservizio.";
  }
  if (kind === "refund" && /(ita airways|lufthansa)/.test(s) && /(cancell|ritard|rimbor)/.test(s)) {
    const company = /lufthansa/.test(s) ? "Lufthansa" : "ITA Airways";
    return "Per " + company + ", il canale ufficiale indicato è la gestione della prenotazione, nella sezione dedicata al rimborso; in alternativa può essere disponibile un modulo per la gestione manuale. L'esito dipende dalla tariffa e dalla causa della richiesta. Per una cancellazione imputabile alla compagnia, verifica anche il diritto europeo a rimborso o riprotezione.";
  }
  if (kind === "refund" && /vueling/.test(s) && /(cancell|ritard|rimbor)/.test(s)) {
    return "Vueling indica, in caso di cancellazione, la scelta tra rimborso e trasporto alternativo. La pagina ufficiale descrive un termine massimo di 7 giorni per il rimborso dopo la richiesta. Verifica la prenotazione e conserva la comunicazione ricevuta; la compensazione europea è distinta dal rimborso.";
  }
  if (kind === "refund" && /volotea/.test(s) && /(cancell|rinunci|rimbor)/.test(s)) {
    return "Volotea distingue la rinuncia volontaria al viaggio dai disservizi del vettore. Le condizioni pubblicate indicano limitazioni al rimborso volontario del prezzo, con specifiche regole per tasse, servizi e piani flessibili. In caso di cancellazione o ritardo imputabile alla compagnia restano da verificare separatamente i diritti previsti dal Regolamento CE 261/2004.";
  }
  if (kind === "refund" && /tim/.test(s) && /(fattur|reclam|addeb|disdett|rimbor)/.test(s)) {
    return "Per un reclamo TIM puoi usare MyTIM, nella sezione Assistenza, scegliendo Invia Segnalazioni e Reclami; da lì puoi anche seguire lo stato della pratica. Indica il servizio e la fattura contestata e conserva la ricevuta del reclamo. Per eventuali indennizzi e termini consulta la Carta dei Servizi applicabile al tuo contratto.";
  }
  if (kind === "refund" && /(treno|trenitalia|italo)/.test(s)) {
    const min = Number(s.match(/(\d{1,3})\s*(?:min|minuti)/)?.[1] || 0);
    const priceRaw = s.match(/(?:€|euro)\s*(\d[\d.,\s]*)|(\d[\d.,\s]*)\s*(?:€|euro)/)?.slice(1).find(Boolean);
    const price = priceRaw ? parseCurrencyAmount(priceRaw) ?? 0 : 0;
    const pct = min >= 120 ? 50 : min >= 60 ? 25 : 0;
    if (min >= 30 && min < 60 && /(frecciarossa|frecciargento|frecciabianca|freccialink)/.test(s)) {
      return "Per i servizi Freccia di Trenitalia, un ritardo all'arrivo tra 30 e 59 minuti dà diritto, secondo le condizioni pubblicate dalla compagnia, a un bonus pari al 25% del prezzo del biglietto. Il bonus non è monetizzabile e non si cumula con l'indennità per ritardi da 60 minuti. Verifica la corsa e le condizioni aggiornate nella pagina ufficiale Trenitalia.";
    }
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
