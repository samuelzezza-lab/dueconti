import { NextResponse } from "next/server";
import { bestEffortRateLimit } from "../../../lib/rate-limit";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = "force-dynamic";

type Result = { title: string; url: string; snippet: string; official: boolean; accessLabel?: string };
const clean = (s: string) => s.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/\s+/g, " ").trim();

function classify(q: string) {
  const s = q.toLowerCase();
  if (/appuntament|prenot|visita|disponibil|medic|dentist|struttur|centro|\bcup\b|\basl\b|ricett|cardiolog|dermatolog|oculist|ortoped|ginecolog|neurolog|pediatr|oncolog|radiolog|ecograf|analisi del sangue/.test(s)) return "appointment";
  if (/rimbor|ritard|cancell|disserv|reclam|indennizz|bollett|addebito|pacco smarrit/.test(s)) return "refund";
  if (/offert|scont|promoz|prezz|costa meno|risparm|coupon|volo econom|hotel/.test(s)) return "offers";
  return "general";
}

function answerFor(q: string, kind: string) {
  const s = q.toLowerCase();
  if (kind === "refund" && /(treno|trenitalia|italo)/.test(s)) {
    const min = Number(s.match(/(\d{1,3})\s*(?:min|minuti)/)?.[1] || 0);
    const priceRaw = s.match(/(?:€|euro)\s*(\d[\d.,]*|\d[\d.,]*)|(\d[\d.,]*)\s*(?:€|euro)/)?.slice(1).find(Boolean) || "0";
    const comma = priceRaw.lastIndexOf(",");
    const dot = priceRaw.lastIndexOf(".");
    let normalizedPrice = priceRaw;
    if (comma >= 0 && dot >= 0) {
      normalizedPrice = comma > dot
        ? priceRaw.replace(/\./g, "").replace(",", ".")
        : priceRaw.replace(/,/g, "");
    } else if (comma >= 0) {
      normalizedPrice = priceRaw.replace(",", ".");
    } else if (dot >= 0 && priceRaw.length - dot - 1 === 3) {
      normalizedPrice = priceRaw.replace(/\./g, "");
    }
    const price = Number(normalizedPrice);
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

const regionalCupSources = [
{key:"abruzzo",name:"Abruzzo",aliases:["abruzzo","l aquila","teramo","pescara","chieti","avezzano","sulmona"],url:"https://sanitaonline.regione.abruzzo.it/portaleservizi/#/pages/login",label:"Abruzzo Sanità Online — prenotazioni",snippet:"Servizi online regionali, call center 800 827 827 da fisso e 0872 226 da mobile, farmacie e sportelli."},
{key:"basilicata",name:"Basilicata",aliases:["basilicata","potenza","matera"],url:"https://www.salute.basilicata.it/servizi-agli-assistiti/prenotazioni/",label:"Salute Basilicata — prenotazioni",snippet:"Pagina ufficiale per prenotare visite ed esami. Servizio online in progressivo aggiornamento; call center 800 814 814."},
{key:"calabria",name:"Calabria",aliases:["calabria","catanzaro","cosenza","crotone","reggio calabria","vibo valentia"],url:"https://prenota.regione.calabria.it/",label:"CUP Calabria — portale regionale",snippet:"Portale regionale per la gestione delle prenotazioni sanitarie. Verifica le prestazioni e le modalità disponibili."},
{key:"campania",name:"Campania",aliases:["campania","napoli","salerno","caserta","avellino","benevento"],url:"https://sinfonia.regione.campania.it/preview/cup",label:"Sinfonia — CUP Campania",snippet:"Portale ufficiale per prenotare visite ed esami presso gli enti aderenti, gestire appuntamenti e pagare le prestazioni. Può essere richiesto il numero NRE."},
{key:"emilia-romagna",name:"Emilia-Romagna",aliases:["emilia romagna","bologna","modena","parma","reggio emilia","ferrara","ravenna","rimini","forli","cesena","piacenza"],url:"https://salute.regione.emilia-romagna.it/cure-primarie/visite-ed-esami/per-prenotare",label:"Salute Emilia-Romagna — come prenotare",snippet:"La Regione indica CUP, farmacie, sportelli, Fascicolo Sanitario Elettronico, app ER Salute e CupWeb."},
{key:"friuli-venezia-giulia",name:"Friuli Venezia Giulia",aliases:["friuli venezia giulia","friuli","fvg","trieste","udine","pordenone","gorizia"],url:"https://servizionline.sanita.fvg.it/prenotazioni/#/index_rossa",label:"Servizi online Sanità FVG — prenotazioni",snippet:"Portale regionale dei servizi online per la prenotazione sanitaria. Verifica nel portale le prestazioni e le modalità di accesso."},
{key:"lazio",name:"Lazio",aliases:["lazio","roma","latina","frosinone","viterbo","rieti"],url:"https://prenotasmart.regione.lazio.it/main/home",label:"Prenota Smart — Lazio",snippet:"Pagina ufficiale che raccoglie Prenota Smart, Fascicolo Sanitario, ReCUP telefonico e altri canali. Non tutte le prestazioni sono prenotabili online."},
{key:"liguria",name:"Liguria",aliases:["liguria","genova","savona","imperia","la spezia","spezia"],url:"https://prenotosalute.regione.liguria.it/",label:"Prenoto Salute — Liguria",snippet:"La Regione indica Prenoto Salute, CUP 010 538 3400, sportelli, farmacie e medici aderenti."},
{key:"lombardia",name:"Lombardia",aliases:["lombardia","milano","bergamo","brescia","como","cremona","lecco","lodi","mantova","monza","pavia","sondrio","varese"],url:"https://www.prenotasalute.regione.lombardia.it/sito/",label:"Prenota Salute — Lombardia",snippet:"Portale regionale per prenotare visite ed esami, consultare le prime disponibilità e gestire gli appuntamenti. Per alcune prenotazioni servono ricetta e tessera sanitaria."},
{key:"marche",name:"Marche",aliases:["marche","ancona","pesaro","urbino","macerata","fermo","ascoli piceno"],url:"https://mycupmarche.it/prenotazionecittadino/",label:"MyCupMarche — prenotazioni",snippet:"Portale regionale per prenotare e gestire visite ed esami online. Verifica requisiti e prestazioni ammesse."},
{key:"molise",name:"Molise",aliases:["molise","campobasso","isernia","termoli"],url:"https://www.regione.molise.it/flex/cm/pages/ServeBLOB.php/L/IT/IDPagina/17990",label:"Regione Molise — Call Center Sanitario",snippet:"Per prenotare, spostare e annullare visite: 800 639 595 da fisso e 0875 75 26 26 da cellulare. Disponibili anche sportelli CUP e app."},
{key:"piemonte",name:"Piemonte",aliases:["piemonte","torino","asti","alessandria","cuneo","novara","biella","vercelli","verbano","cusio","ossola","verbania"],url:"https://cup.sistemapiemonte.it/web/guest/consultazione-offerta",label:"CUP Piemonte — consultazione offerta",snippet:"Portale ufficiale per consultare l'offerta e cercare la prima disponibilità. Numero verde 800 000 500. Alcune operazioni richiedono ricetta o autenticazione."},
{key:"puglia",name:"Puglia",aliases:["puglia","bari","taranto","brindisi","foggia","lecce","barletta","andria","trani"],url:"https://www.sanita.puglia.it/web/pugliasalute",label:"PugliaSalute — servizi sanitari regionali",snippet:"Portale regionale con servizi CUP online, prenotazione e disdetta di visite ed esami. I canali possono variare per azienda sanitaria e prestazione."},
{key:"sardegna",name:"Sardegna",aliases:["sardegna","cagliari","sassari","nuoro","oristano","olbia","carbonia","iglesias","lanusei","sanluri"],url:"https://cupweb.sardegnasalute.it/prenota",label:"CUP Web — Sardegna",snippet:"Portale regionale per consultare disponibilità e prenotare, modificare o annullare prestazioni specialistiche."},
{key:"sicilia",name:"Sicilia",aliases:["sicilia","palermo","catania","messina","siracusa","ragusa","trapani","agrigento","enna","caltanissetta"],url:"https://sovracup.regione.sicilia.it/home",label:"SovraCUP — Sicilia",snippet:"Portale regionale per la prenotazione di prestazioni sanitarie. Le prestazioni accessibili possono dipendere dalla struttura e dalla ricetta."},
{key:"toscana",name:"Toscana",aliases:["toscana","firenze","prato","pistoia","lucca","pisa","livorno","arezzo","siena","grosseto","massa","carrara"],url:"https://prenota.sanita.toscana.it/#/prenotazione",label:"CUP Online — Toscana",snippet:"Portale regionale per prenotare visite specialistiche e diagnostica. Per molte prestazioni servono codice fiscale e NRE; alcune seguono canali separati."},
{key:"umbria",name:"Umbria",aliases:["umbria","perugia","terni","foligno","spoleto","citta di castello"],url:"https://cup.regione.umbria.it/cup/",label:"CUP Online — Umbria",snippet:"Scheda ufficiale del servizio CUP regionale: prenotazione online, app UmbriaFacile e numeri 800 636363 / 075 5402963."},
{key:"valle-aosta",name:"Valle d’Aosta",aliases:["valle d aosta","valle d'aosta","aosta"],url:"https://www.fse.vda.it/fse-home/home.html",label:"Fascicolo Sanitario — Valle d’Aosta",snippet:"Accesso ai servizi sanitari digitali regionali. Per modalità CUP e canali telefonici consulta le indicazioni dell'Azienda USL regionale."},
{key:"veneto",name:"Veneto",aliases:["veneto","venezia","verona","padova","treviso","vicenza","belluno","rovigo"],url:"https://salute.regione.veneto.it/fse-e-servizi-online/fascicolo-sanitario-elettronico-regionale/fse-prenotare-visite-ed-esami",label:"Sanità km zero — prenotazioni Veneto",snippet:"Portale regionale per prenotare alcune visite ed esami dal Fascicolo Sanitario. È possibile scegliere un CUP del SSR; la disponibilità varia per prestazione."},
{key:"trento",name:"Provincia autonoma di Trento",aliases:["provincia di trento","provincia autonoma di trento","trentino","trento","rovereto","arco","cles","cavalese","borgo valsugana"],url:"https://trec.trentinosalute.net/web/guest/login-idm",label:"TreC+ — prenotazioni Trentino",snippet:"Dal 1° dicembre 2025 il precedente portale CUP online è stato dismesso: le prenotazioni digitali sono su TreC+. Resta il CUP telefonico 0461 379400."},
{key:"bolzano",name:"Provincia autonoma di Bolzano",aliases:["provincia di bolzano","provincia autonoma di bolzano","alto adige","sudtirolo","bolzano","merano","bressanone","brunico"],url:"https://appcuppmobile.civis.bz.it/welcome?lang=IT",label:"SaniBook — Alto Adige",snippet:"Portale provinciale per prenotare e gestire appuntamenti sanitari, con accesso SPID/CIE o modalità senza registrazione tramite tessera sanitaria."}
] as const;
function normalizeRegionText(value:string){return " "+value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim()+" ";}
function regionalAccessLabel(key:string){
 const labels:Record<string,string>={
  abruzzo:"Portale regionale — accesso alle prenotazioni",
  basilicata:"Informazioni e canali CUP",
  calabria:"Prenotazione online — CUP Calabria",
  campania:"Prenotazione online — Sinfonia",
  "emilia-romagna":"Istruzioni e canali per prenotare",
  "friuli-venezia-giulia":"Servizi CUP online",
  lazio:"Portale regionale — più canali di prenotazione",
  liguria:"Prenotazione online — Prenoto Salute",
  lombardia:"Prenotazione online — Prenota Salute",
  marche:"Prenotazione online — MyCupMarche",
  molise:"Informazioni e canali CUP",
  piemonte:"Consultazione dell’offerta CUP",
  puglia:"Servizi CUP online",
  sardegna:"Prenotazione online — CUP Web",
  sicilia:"Prenotazione online — SovraCUP",
  toscana:"Prenotazione online — CUP Online",
  umbria:"Prenotazione online — CUP Online",
  "valle-aosta":"Informazioni e accesso ai servizi sanitari",
  veneto:"Prenotazione dal Fascicolo Sanitario",
  trento:"Prenotazione online — TreC+",
  bolzano:"Prenotazione online — SaniBook"
 };
 return labels[key] ?? "Verifica le modalità CUP regionali";
}
function regionalSourcesForQuery(query:string){
 const normalized=normalizeRegionText(query);
 if(normalized.includes(" trentino alto adige "))return regionalCupSources.filter(x=>x.key==="trento"||x.key==="bolzano");
 return regionalCupSources.filter(region=>region.aliases.some(alias=>normalized.includes(normalizeRegionText(alias))));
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
    const isPiemonte=/\b(torino|piemonte|asti|alessandria|cuneo|novara|biella|vercelli|verbano|cusio|ossola)\b/.test(s);
    const base=[q+" prenotazione CUP sito ufficiale",q+" prenota online struttura sanitaria",q+" ASL CUP contatti prenotazioni"];
    const regional=regionalSourcesForQuery(q);
    for(const source of regional)base.unshift("site:"+new URL(source.url).hostname+" "+q+" prenotazioni sanitarie");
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
async function answerWithWorkersAI(message: string): Promise<string | null> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const { env } = getCloudflareContext();
    const ai = (env as unknown as { AI?: { run: (model: string, input: unknown) => Promise<unknown> } }).AI;
    if (!ai) return null;

    // Non lasciare che un'inferenza lenta blocchi la risposta dell'assistente.
    const timeout = new Promise<null>(resolve => {
      timeoutId = setTimeout(() => resolve(null), 8_000);
    });
    const inference = ai.run("@cf/meta/llama-3.1-8b-instruct-fast", {
      messages: [
        { role: "system", content: "Sei l'assistente informativo di Portale Italia, in italiano. Rispondi in modo concreto e prudente. Non inventare prezzi, disponibilità, leggi, link o appuntamenti. Distingui sempre le informazioni verificate dalle ipotesi; se non hai dati sufficienti, dichiaralo e indica cosa verificare. Non presentare una ricerca web come conferma di disponibilità in tempo reale. Per questioni legali, sanitarie o finanziarie chiarisci i limiti e indica cosa verificare. Non chiedere codici fiscali, credenziali SPID/CIE o dati sanitari identificativi." },
        { role: "user", content: message }
      ],
      max_tokens: 420,
      temperature: 0.2
    }).then(result => {
      const response = (result as { response?: unknown })?.response;
      return typeof response === "string" && response.trim()
        ? response.trim().slice(0, 3_000)
        : null;
    }).catch(() => null);
    return await Promise.race([inference, timeout]);
  } catch {
    return null;
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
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
      if (valid.protocol !== "https:") continue;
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
  if(kind==="appointment"){
    const regional=regionalSourcesForQuery(q);
    for(const source of regional.slice().reverse()){
      if(!merged.some(item=>item.url===source.url))merged.unshift({title:source.label+" — "+source.name,url:source.url,snippet:source.snippet,official:true,accessLabel:regionalAccessLabel(source.key)});
    }
    if(!regional.length&&!merged.some(item=>item.url==="https://www.salute.gov.it/new/it/tema/ricetta-elettronica-e-cup/cerca-il-cup-della-tua-regione-0/")){
      merged.unshift({title:"Ministero della Salute — cerca il CUP della tua Regione",url:"https://www.salute.gov.it/new/it/tema/ricetta-elettronica-e-cup/cerca-il-cup-della-tua-regione-0/",snippet:"Mappa istituzionale per individuare il portale e le modalità di accesso al CUP della propria Regione o Provincia autonoma.",official:true,accessLabel:"Mappa e istruzioni regionali"});
    }
  }
  return merged.sort((a,b)=>Number(b.official)-Number(a.official)).slice(0,8);
}

function methodNotAllowed() {
  return NextResponse.json(
    { error: "Metodo HTTP non consentito. Usa POST per inviare la richiesta." },
    { status: 405, headers: { Allow: "POST, OPTIONS", "Cache-Control": "no-store" } }
  );
}

// Return structured errors instead of Next.js' default plain-text 405 response.
export async function GET() { return methodNotAllowed(); }
export async function PUT() { return methodNotAllowed(); }
export async function PATCH() { return methodNotAllowed(); }
export async function DELETE() { return methodNotAllowed(); }
export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: { Allow: "POST, OPTIONS", "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const rate = bestEffortRateLimit(request, "assist", 10, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Hai effettuato troppe richieste. Riprova tra poco." }, { status: 429, headers: { "Retry-After": String(rate.retryAfter), "Cache-Control": "no-store" } });
  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 4096) return NextResponse.json({ error: "La richiesta è troppo lunga." }, { status: 413 });
    let raw: string;
    try { raw = await request.text(); }
    catch { return NextResponse.json({ error: "Formato della richiesta non valido." }, { status: 400 }); }
    if (new TextEncoder().encode(raw).byteLength > 4096) return NextResponse.json({ error: "La richiesta è troppo lunga." }, { status: 413 });
    let parsed: unknown;
    try { parsed = JSON.parse(raw); }
    catch { return NextResponse.json({ error: "Formato della richiesta non valido." }, { status: 400 }); }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return NextResponse.json({ error: "Formato della richiesta non valido." }, { status: 400 });
    const body = parsed as { message?: unknown };
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 700) : "";
    if (message.length < 3) return NextResponse.json({ error: "Scrivi una richiesta di almeno 3 caratteri." }, { status: 400 });
    const kind = classify(message);
    let answer = answerFor(message, kind);
    const needsAI = kind === "general" || (kind === "refund" && answer.startsWith("Posso aiutarti"));
    const aiAnswerPromise = needsAI ? answerWithWorkersAI(message) : Promise.resolve(null);
    let results: Result[] = [];
    let searchNote = "";
    try {
      results = await searchMany(message, kind);
      if (!results.length) searchNote = "La ricerca pubblica non ha restituito risultati leggibili in questo momento. Prova con il nome esatto della struttura o dell'azienda.";
    } catch {
      searchNote = "Il motore di ricerca pubblico non è raggiungibile in questo momento. Puoi riprovare tra poco.";
    }
    const aiAnswer = await aiAnswerPromise;
    if (aiAnswer) answer = aiAnswer;
    return NextResponse.json({ answer, kind, aiUsed: Boolean(aiAnswer), results, searchNote, checkedAt: new Date().toISOString(), limitations: kind === "appointment" ? "I risultati non equivalgono a disponibilità in tempo reale o a una prenotazione." : kind === "offers" ? "Verifica prezzo finale, disponibilità, spedizione e condizioni sul sito del venditore." : "Le informazioni sono orientative: verifica le condizioni del singolo caso e la fonte ufficiale." }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Non riesco a elaborare la richiesta. Riprova tra poco." }, { status: 500 });
  }
}
