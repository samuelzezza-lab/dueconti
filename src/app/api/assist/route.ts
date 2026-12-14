import { NextResponse } from "next/server";
import { bestEffortRateLimit } from "../../../lib/rate-limit";

export const dynamic = "force-dynamic";

type Result = { title: string; url: string; snippet: string; official: boolean };
const clean = (s: string) => s.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/\s+/g, " ").trim();

function classify(q: string) {
  const s = q.toLowerCase();
  if (/appuntament|prenot|visita|disponibil|medic|dentist|struttur|centro/.test(s)) return "appointment";
  if (/offert|scont|promoz|prezz|costa meno|risparm|coupon|volo econom|hotel/.test(s)) return "offers";
  if (/rimbor|ritard|cancell|disserv|reclamo|indennizz|bollett|addebito|pacco smarrit/.test(s)) return "refund";
  return "general";
}

function answerFor(q: string, kind: string) {
  const s = q.toLowerCase();
  if (kind === "refund" && /(treno|trenitalia|italo)/.test(s)) {
    const min = Number(s.match(/(\d{1,3})\s*(?:min|minuti)/)?.[1] || 0);
    const priceRaw = s.match(/(?:€|euro)\s*(\d+(?:[,.]\d{1,2})?)|(\d+(?:[,.]\d{1,2})?)\s*(?:€|euro)/)?.slice(1).find(Boolean) || "0";
    const price = Number(priceRaw.replace(",", "."));
    const pct = min >= 120 ? 50 : min >= 60 ? 25 : 0;
    if (min) return "Per un ritardo ferroviario di " + min + " minuti, la percentuale teorica prevista dal Regolamento UE 2021/782 è " + pct + "% (25% tra 60 e 119 minuti; 50% da 120 minuti). " + (price ? "Su un biglietto di " + price.toFixed(2) + " €, la stima lorda è " + (price*pct/100).toFixed(2) + " €." : "Indica anche il prezzo del biglietto per calcolare l’importo.") + " Restano da verificare tratta, titolo di viaggio, condizioni ed eventuali esclusioni.";
  }
  if (kind === "refund" && /(volo|aereo|ryanair|easyjet|ita airways)/.test(s)) return "Per i voli la compensazione dipende da distanza, ritardo effettivo all’arrivo, data del viaggio e circostanze. La regola generale del Regolamento CE 261/2004 prevede 250, 400 o 600 € quando ricorrono le condizioni; eventi eccezionali possono escluderla. Scrivimi data, tratta, compagnia e ritardo all’arrivo per una prima verifica.";
  if (kind === "refund" && /(luce|gas|bollett|energia)/.test(s)) return "Per un reclamo energia, conserva bollette, contratto, letture e numeri delle segnalazioni. Il TIQV ARERA prevede in generale una risposta motivata entro 30 giorni solari; gli indennizzi automatici si applicano solo nei casi e secondo gli standard previsti. Posso aiutarti a preparare un reclamo mirato.";
  if (kind === "refund" && /(banca|carta|bonifico|pagamento)/.test(s)) return "Per i reclami bancari, il termine generale di risposta è 60 giorni; per i servizi di pagamento è 15 giorni lavorativi, con estensione fino a 35 nei casi eccezionali previsti. Se c'è un'operazione non autorizzata, contatta subito la banca e blocca lo strumento.";
  if (kind === "appointment") {
    const isPiemonte = /\\b(torino|piemonte|asti|alessandria|cuneo|novara|biella|vercelli|verbano|cusio|ossola)\\b/.test(s);
    return "Cerco strutture e canali ufficiali. " + (isPiemonte ? "Per il Piemonte puoi usare il CUP regionale, che riunisce le agende delle aziende sanitarie e degli erogatori accreditati. " : "") + "I risultati non mostrano necessariamente agende aggiornate: l'appuntamento è effettivo solo dopo la conferma del CUP o della struttura. Non inserire qui codice fiscale, credenziali SPID/CIE o dati della ricetta.";
  }
  if (kind === "offers") return "Cerco offerte e pagine pubbliche aggiornate. Prezzi, disponibilità e condizioni possono cambiare: controlla sempre la pagina del venditore prima di acquistare. Non invento sconti né prezzi che non riesco a verificare.";
  if (kind === "refund") return "Posso aiutarti a capire la procedura, le regole e il canale ufficiale. Per evitare una stima sbagliata, specifica azienda, servizio, data, cosa è successo e l'eventuale importo pagato.";
  return "Posso cercare informazioni pubbliche, offerte, canali di prenotazione e procedure di reclamo. Scrivi il nome della struttura o dell'azienda e la città, oppure descrivi il problema in modo concreto.";
}

const regionalOfficialDomains = ["cup.sistemapiemonte.it","regione.piemonte.it","salutepiemonte.it"];
function isOfficialUrl(value:string){
  try{
    const host=new URL(value).hostname.toLowerCase().replace(/^www\./,"");
    return host.endsWith(".gov.it")||host==="gov.it"||host==="europa.eu"||host.endsWith(".europa.eu")||
      ["arera.it","agcom.it","bancaditalia.it","enac.gov.it","trenitalia.com","italotreno.it",...regionalOfficialDomains].some(domain=>host===domain||host.endsWith("."+domain));
  }catch{return false;}
}
function searchQueries(q:string,kind:string){
  if(kind==="appointment"){
    const s=q.toLowerCase();
    const isPiemonte=/\\b(torino|piemonte|asti|alessandria|cuneo|novara|biella|vercelli|verbano|cusio|ossola)\\b/.test(s);
    const base=[q+" prenotazione CUP sito ufficiale",q+" prenota online struttura sanitaria",q+" ASL CUP contatti prenotazioni"];
    if(isPiemonte)base.unshift("site:cup.sistemapiemonte.it "+q+" consultazione offerta prenotazione");
    return base;
  }
  if(kind==="refund"){
    const s=q.toLowerCase();
    const official=/(treno|trenitalia|italo)/.test(s)?"site:trenitalia.com OR site:italotreno.it":
      /(volo|aereo|ryanair|easyjet|ita airways)/.test(s)?"site:europa.eu OR site:enac.gov.it":
      /(luce|gas|bollett|energia)/.test(s)?"site:arera.it":
      /(banca|carta|bonifico|pagamento)/.test(s)?"site:bancaditalia.it":"";
    return [q+" reclamo rimborso procedura ufficiale",official?official+" "+q+" diritti rimborso":q+" autorità competente normativa"];
  }
  if(kind==="offers")return [q+" offerte promozioni prezzi aggiornati",q+" prezzo volantino offerta sito venditore"];
  return [q,q+" fonte ufficiale Italia"];
}
async function searchWeb(q: string): Promise<Result[]> {
  const url = "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(q);
  const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; PortaleItalia/1.0)", "Accept": "text/html" }, signal: AbortSignal.timeout(9000) });
  if (!response.ok) throw new Error("search_unavailable");
  const html = await response.text();
  const results: Result[] = [];
  const re = /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:<a[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/a>|<div[^>]*class="result__snippet"[^>]*>([\s\S]*?)<\/div>)/g;
  for (const match of html.matchAll(re)) {
    let href = match[1];
    try {
      if (href.startsWith("//")) href = "https:" + href;
      const parsed = new URL(href);
      const target = parsed.searchParams.get("uddg");
      if (target) href = target;
      const valid = new URL(href);
      if (!["http:", "https:"].includes(valid.protocol)) continue;
    } catch { continue; }
    const title = clean(match[2] || "");
    const snippet = clean(match[3] || match[4] || "");
    if (title && !results.some(r => r.url === href)) results.push({ title, url: href, snippet, official:isOfficialUrl(href) });
    if (results.length >= 8) break;
  }
  return results;
}
async function searchMany(q:string,kind:string):Promise<Result[]>{
  const batches=await Promise.allSettled(searchQueries(q,kind).map(searchWeb));
  const merged:Result[]=[];
  for(const batch of batches)if(batch.status==="fulfilled")for(const item of batch.value)if(!merged.some(x=>x.url===item.url))merged.push(item);
  if(kind==="appointment" && /\\b(torino|piemonte|asti|alessandria|cuneo|novara|biella|vercelli|verbano|cusio|ossola)\\b/i.test(q) && !merged.some(x=>x.url==="https://cup.sistemapiemonte.it/web/guest/consultazione-offerta")){
    merged.unshift({title:"CUP Piemonte — prenota visite ed esami",url:"https://cup.sistemapiemonte.it/web/guest/consultazione-offerta",snippet:"Portale ufficiale regionale per consultare l'offerta e cercare appuntamenti. Il CUP indica la prima disponibilità; puoi anche contattare il numero verde 800 000 500. Per alcune funzioni sono richiesti i dati della ricetta o l'autenticazione prevista dal servizio.",official:true});
  }
  return merged.sort((a,b)=>Number(b.official)-Number(a.official)).slice(0,8);
}

export async function POST(request: Request) {
  const rate = bestEffortRateLimit(request, "assist", 10, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Hai effettuato troppe richieste. Riprova tra poco." }, { status: 429, headers: { "Retry-After": String(rate.retryAfter), "Cache-Control": "no-store" } });
  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 4096) return NextResponse.json({ error: "La richiesta è troppo lunga." }, { status: 413 });
    let parsed: unknown;
    try { parsed = await request.json(); }
    catch { return NextResponse.json({ error: "Formato della richiesta non valido." }, { status: 400 }); }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return NextResponse.json({ error: "Formato della richiesta non valido." }, { status: 400 });
    const body = parsed as { message?: unknown };
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 700) : "";
    if (message.length < 3) return NextResponse.json({ error: "Scrivi una richiesta di almeno 3 caratteri." }, { status: 400 });
    const kind = classify(message);
    const answer = answerFor(message, kind);
    let results: Result[] = [];
    let searchNote = "";
    try {
      results = await searchMany(message, kind);
      if (!results.length) searchNote = "La ricerca pubblica non ha restituito risultati leggibili in questo momento. Prova con il nome esatto della struttura o dell'azienda.";
    } catch {
      searchNote = "Il motore di ricerca pubblico non è raggiungibile in questo momento. Puoi riprovare tra poco.";
    }
    return NextResponse.json({ answer, kind, results, searchNote, checkedAt: new Date().toISOString(), limitations: kind === "appointment" ? "I risultati non equivalgono a disponibilità in tempo reale o a una prenotazione." : kind === "offers" ? "Verifica prezzo finale, disponibilità, spedizione e condizioni sul sito del venditore." : "Le informazioni sono orientative: verifica le condizioni del singolo caso e la fonte ufficiale." }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Non riesco a elaborare la richiesta. Riprova tra poco." }, { status: 500 });
  }
}
