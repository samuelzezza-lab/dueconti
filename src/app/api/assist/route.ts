import { NextResponse } from "next/server";
import { bestEffortRateLimit } from "../../../lib/rate-limit";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { answerFor, classify } from "../../../lib/assist-rules";
import { matchAssistTopic } from "../../../lib/assist-intents";
import { matchServiceAppointment } from "../../../lib/service-appointment-intents";
import { getServicePreparation } from "../../../lib/service-preparation";
import { getServiceKnowledge } from "../../../lib/service-knowledge";
import { getServiceActionPlan } from "../../../lib/service-action-plans";
import { getRefundLawReferences } from "../../../lib/refund-law-library";
import { getCompanyPolicyReferences } from "../../../lib/company-policy-library";

export const dynamic = "force-dynamic";

type Result = { title: string; url: string; snippet: string; official: boolean; accessLabel?: string };
const clean = (s: string) => s.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/\s+/g, " ").trim();

const regionalCupSources = [
{key:"abruzzo",name:"Abruzzo",aliases:["abruzzo","l aquila","teramo","pescara","chieti","avezzano","sulmona"],url:"https://sanitaonline.regione.abruzzo.it/portaleservizi/#/pages/login",label:"Abruzzo Sanità Online — prenotazioni",snippet:"Servizi online regionali, call center 800 827 827 da fisso e 0872 226 da mobile, farmacie e sportelli."},
{key:"basilicata",name:"Basilicata",aliases:["basilicata","potenza","matera"],url:"https://www.salute.basilicata.it/servizi-agli-assistiti/prenotazioni/prenota-visita/",label:"Salute Basilicata — prenota visite ed esami",snippet:"Pagina ufficiale per accedere alla prenotazione tramite Fascicolo Sanitario Elettronico. Le prestazioni online sono in aggiornamento progressivo; CUP 800 814 814."},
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
  basilicata:"Prenotazione online — Salute Basilicata",
  calabria:"Prenotazione online — CUP Calabria",
  campania:"Prenotazione online — Sinfonia",
  "emilia-romagna":"Istruzioni e canali per prenotare",
  "friuli-venezia-giulia":"Servizi CUP online",
  lazio:"Portale regionale — più canali di prenotazione",
  liguria:"Prenotazione online — Prenoto Salute",
  lombardia:"Prenotazione online — Prenota Salute",
  marche:"Prenotazione online — MyCupMarche",
  molise:"Informazioni e canali CUP",
  piemonte:"Prenotazione online — Salute Piemonte",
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
const officialAuthorityDomains = [
  "normattiva.it","autorita-trasporti.it","ivass.it","agcm.it","consob.it",
  "arbitrobancariofinanziario.it","garanteprivacy.it","arera.it","agcom.it",
  "bancaditalia.it","enac.gov.it","mimit.gov.it"
];
const officialCompanyDomains = [
  "ryanair.com","easyjet.com","ita-airways.com","wizzair.com","lufthansa.com","airfrance.com","klm.com","vueling.com","iberia.com","britishairways.com","emirates.com","qatarairways.com","turkishairlines.com","volotea.com","eurowings.com","austrian.com","swiss.com","flytap.com","norwegian.com","transavia.com",
  "trenitalia.com","italotreno.com","trenord.it","amazon.it","ebay.it","zalando.it","aliexpress.com","temu.com","shein.com","unieuro.it","mediaworld.it","eprice.it","decathlon.it",
  "tim.it","vodafone.it","windtre.it","iliad.it","fastweb.it","sky.it","enel.it","eniplenitude.com","edisonenergia.it","sorgenia.it","a2a.it","heracomm.it","irenlucegas.it","acea.it",
  "intesasanpaolo.com","unicredit.it","bancobpm.it","bper.it","finecobank.com","poste.it","revolut.com","ing.it","generali.it","allianz.it","unipolsai.it","axa.it","zurich.it","realemutua.it","prima.it","verti.it",
  "brt.it","gls-group.com","dhl.com","ups.com","fedex.com","tnt.com","booking.com","airbnb.it","expedia.it","edreams.it","lastminute.com","netflix.com","disneyplus.com","primevideo.com","spotify.com","dazn.com","nowtv.it"
];

function isOfficialUrl(value:string){
  try{
    const host=new URL(value).hostname.toLowerCase().replace(/^www\./,"");
    return host.endsWith(".gov.it")||host==="gov.it"||host==="europa.eu"||host.endsWith(".europa.eu")||
      [...officialAuthorityDomains,"italotreno.com",...officialCompanyDomains,...regionalOfficialDomains].some(domain=>host===domain||host.endsWith("."+domain)) ||
      regionalCupSources.some(source=>{const domain=new URL(source.url).hostname.toLowerCase().replace(/^www\./,"");return host===domain||host.endsWith("."+domain);});
  }catch{return false;}
}
function isHealthcareAppointmentQuery(q:string){
  return /medic|dentist|odontoiatr|cardiolog|dermatolog|oculist|ortoped|ginecolog|neurolog|pediatr|oncolog|radiolog|ecograf|mammograf|risonanz|tomograf|\btac\b|fisioterap|psicolog|psichiatr|otorinolaring|urolog|endocrinolog|gastroenterolog|reumatolog|ematolog|allergolog|preliev|analisi del sangue|esame del sangue|vaccin|\bcup\b|\basl\b|ricett|consultorio/.test(q.toLowerCase());
}

function sanitizedAppointmentSearchQuery(message:string, serviceCategory:{label:string;group:string}|null){
  const region=regionalSourcesForQuery(message)[0]?.name ?? "";
  const label=serviceCategory?.label ?? (isHealthcareAppointmentQuery(message) ? "prenotazione sanitaria" : "servizio richiesto");
  return [label, region].filter(Boolean).join(" ");
}

function searchQueries(q:string,kind:string,providerName?:string,serviceCategory?:{label:string;group:string}|null){
  if(kind==="appointment"){
    // Non inviare mai il testo libero dell'utente al motore di ricerca: usa soltanto categoria e Regione.
    const safeQuery=sanitizedAppointmentSearchQuery(q,serviceCategory ?? null);
    if(serviceCategory ? serviceCategory.group!=="health" : !isHealthcareAppointmentQuery(q)){
      return [
        safeQuery+" prenotazione appuntamento sito ufficiale",
        safeQuery+" contatti e modalità di prenotazione",
        safeQuery+" come fissare appuntamento"
      ];
    }
    const base=[safeQuery+" prenotazione CUP sito ufficiale",safeQuery+" portale regionale prenotazioni sanitarie"];
    const regional=regionalSourcesForQuery(q);
    for(const source of regional)base.unshift("site:"+new URL(source.url).hostname+" "+safeQuery+" prenotazioni sanitarie");
    return base;
  }
  if(kind==="refund"){
    const s=q.toLowerCase();
    const official=/(treno|trenitalia|italo)/.test(s)?"site:trenitalia.com OR site:italotreno.com":
      /(volo|aereo|ryanair|easyjet|ita airways)/.test(s)?"site:europa.eu OR site:enac.gov.it":
      /(luce|gas|bollett|energia)/.test(s)?"site:arera.it":
      /(banca|carta|bonifico|pagamento)/.test(s)?"site:bancaditalia.it":"";
    const companySearch = providerName ? [providerName+" sito ufficiale rimborso reclamo condizioni "+q] : [];
    return [...companySearch, q+" reclamo rimborso procedura ufficiale", official?official+" "+q+" diritti rimborso":q+" autorità competente normativa"];
  }
  if(kind==="offers")return [q+" offerte promozioni prezzi aggiornati",q+" prezzo volantino offerta sito venditore"];
  return [q,q+" fonte ufficiale Italia"];
}
async function answerWithWorkersAI(message: string, legalContext = ""): Promise<string | null> {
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
        { role: "system", content: "Sei l'assistente informativo di Portale Italia, in italiano. Rispondi in modo concreto e prudente. Non inventare prezzi, disponibilità, leggi, articoli, scadenze, importi, link o appuntamenti. Distingui rimborso del prezzo, compensazione, indennizzo e risarcimento: non sono sinonimi. Verifica prima settore, data, tipo di contratto, causa del disservizio e prove disponibili. Se le fonti fornite non disciplinano il caso, dichiaralo e chiedi i dettagli mancanti; non estendere una norma per analogia come se fosse certa. Distingui sempre le informazioni verificate dalle ipotesi. Non presentare una ricerca web come conferma di disponibilità in tempo reale. Per questioni legali, sanitarie o finanziarie chiarisci i limiti. Non chiedere codici fiscali, credenziali SPID/CIE o dati sanitari identificativi. Per le prenotazioni usa esclusivamente i risultati ufficiali forniti: non inventare disponibilità, date, orari, documenti obbligatori o conferme; distingui sempre una checklist orientativa dai requisiti pubblicati dall’ente; non dichiarare di aver prenotato o modificato un appuntamento. Se le fonti non bastano, dillo chiaramente. Le condizioni commerciali di un'azienda non possono ridurre o sostituire i diritti previsti dalla legge; distingui sempre le due fonti e segnala eventuali conflitti." + (legalContext ? "\n\nFONTI UFFICIALI DISPONIBILI (NORME E CONDIZIONI AZIENDALI):\n" + legalContext : "") },
        { role: "user", content: message }
      ],
      max_tokens: 760,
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
async function searchMany(q:string,kind:string,providerName?:string,serviceCategory?:{label:string;group:string}|null):Promise<Result[]>{
  const batches=await Promise.allSettled(searchQueries(q,kind,providerName,serviceCategory).map(searchWeb));
  const merged:Result[]=[];
  for(const batch of batches)if(batch.status==="fulfilled")for(const item of batch.value)if(!merged.some(x=>x.url===item.url))merged.push(item);
  if(kind==="appointment" && (serviceCategory?.group==="health" || (!serviceCategory && isHealthcareAppointmentQuery(q)))){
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
    const matchedTopic = matchAssistTopic(message);
    const kind = classify(message);
    const serviceAppointment = kind === "appointment" ? matchServiceAppointment(message) : null;
    const legalTopicId = matchedTopic?.id?.split(":").pop() ?? matchedTopic?.id;
    if (kind === "appointment" && serviceAppointment?.id === "post-office") {
      return NextResponse.json({
        answer: "Per prenotare un appuntamento o un turno alle Poste, usa il servizio ufficiale “Cerca ufficio e prenota”. Puoi scegliere l’Ufficio Postale, il servizio e tra le date e gli orari effettivamente disponibili. Poste indica anche la prenotazione tramite App Poste Italiane o al numero 06 4526 4526, attivo 24 ore su 24 e 7 giorni su 7. Non posso vedere o confermare da qui gli slot del tuo account: la scelta e la conferma restano sul portale ufficiale.",
        kind: "appointment",
        bookingCategory: "STANDARD",
        recognizedTopic: { id: "post-office", label: "Appuntamento presso Poste Italiane", provider: "Poste Italiane", providerId: "poste-italiane", sector: "servizi postali" },
        preparation: getServicePreparation("post-office", "general", "Poste Italiane"),
        serviceKnowledge: getServiceKnowledge(message, null, "post-office"),
        actionPlan: getServiceActionPlan(message, null, "post-office"),
        legalReferences: [],
        companyPolicyReferences: [],
        results: [{ title: "Poste Italiane — Cerca ufficio e prenota", url: "https://www.poste.it/uffici-postali/", snippet: "Cerca un Ufficio Postale, scegli il servizio e prenota un appuntamento allo sportello o con un consulente. Le date e gli orari vengono mostrati dal sistema ufficiale.", official: true, accessLabel: "Prenotazione ufficiale Poste Italiane" }],
        aiUsed: false,
        searchNote: "",
        checkedAt: new Date().toISOString(),
        limitations: "Le disponibilità effettive sono visibili e confermabili soltanto nel sistema ufficiale Poste Italiane."
      }, { headers: { "Cache-Control": "no-store" } });
    }
    const legalReferences = kind === "refund" ? getRefundLawReferences(legalTopicId) : [];
    const companyPolicyReferences = kind === "refund" ? getCompanyPolicyReferences(matchedTopic?.providerId) : [];
    const serviceKnowledge = kind === "offers" ? null : getServiceKnowledge(message, legalTopicId, serviceAppointment?.id);
    const actionPlan = kind === "offers" ? null : getServiceActionPlan(message, legalTopicId, serviceAppointment?.id);
    const legalContext = [
      ...(serviceKnowledge ? ["SETTORE RICONOSCIUTO: " + serviceKnowledge.label] : []),
      ...(serviceKnowledge?.principles ?? []).map(x => "Principio: " + x),
      ...(serviceKnowledge?.workflow ?? []).map((x,i) => "Procedura " + (i+1) + ": " + x),
      ...(serviceKnowledge?.sources ?? []).map(ref => [ref.title, ref.basis, ref.applies, "Limiti: " + ref.limitation, ref.url].join(" | ")),
      ...(serviceKnowledge?.directories ?? []).map(ref => ["Canale ufficiale: " + ref.title, ref.basis, ref.applies, "Limiti: " + ref.limitation, ref.url].join(" | ")),
      ...legalReferences.map(ref => [ref.title, ref.legalBasis, ref.principle, "Limiti: " + ref.caveat, ref.url].join(" | ")),
      ...companyPolicyReferences.map(ref => ["Condizioni aziendali " + ref.company, ref.title, ref.scope, "Limiti: " + ref.caveat, ref.url].join(" | "))
    ].join("\n");
    let answer = serviceAppointment
      ? serviceAppointment.group === "health" && regionalSourcesForQuery(message).some(source => source.key === "piemonte")
        ? "Ho riconosciuto la richiesta: " + serviceAppointment.label + ". Se si tratta di una prestazione tramite Servizio Sanitario Nazionale, a Torino il riferimento è il CUP regionale del Piemonte (CUP Piemonte): puoi consultare l’offerta e verificare il percorso di prenotazione. Alcune operazioni richiedono ricetta elettronica e autenticazione SPID/CIE. Per una visita privata, invece, il canale può essere quello diretto della struttura. Non mostro date o orari finché non sono verificati nel sistema ufficiale."
        : "Ho riconosciuto il servizio richiesto: " + serviceAppointment.label + ". Sto cercando il canale ufficiale nella località indicata. Le disponibilità e l’eventuale prenotazione saranno considerate confermate soltanto se mostrate dal sistema del fornitore."
      : answerFor(message, kind);
    let results: Result[] = [];
    let searchNote = "";
    try {
      const searchInput = kind === "appointment" ? sanitizedAppointmentSearchQuery(message, serviceAppointment ? { label: serviceAppointment.label, group: serviceAppointment.group } : null) : message;
      results = await searchMany(searchInput, kind, matchedTopic?.provider, serviceAppointment ? { label: serviceAppointment.label, group: serviceAppointment.group } : null);
      if (!results.length) searchNote = "La ricerca pubblica non ha restituito risultati leggibili in questo momento. Prova con il nome esatto della struttura o dell'azienda.";
    } catch {
      searchNote = "Il motore di ricerca pubblico non è raggiungibile in questo momento. Puoi riprovare tra poco.";
    }
    const appointmentContext = serviceAppointment ? ["Categoria riconosciuta: " + serviceAppointment.label, "Preparazione orientativa: " + JSON.stringify(getServicePreparation(serviceAppointment.id, serviceAppointment.group, serviceAppointment.label)), "Risultati ufficiali trovati: " + JSON.stringify(results.filter(item => item.official).map(item => ({ title: item.title, url: item.url, snippet: item.snippet })))].join("\n") : "";
    const verifiedContext = [legalContext, "RISPOSTA BASE DA MANTENERE SE CORRETTA: " + answer, appointmentContext, "RISULTATI UFFICIALI: " + JSON.stringify(results.filter(item => item.official).map(item => ({title:item.title,url:item.url,snippet:item.snippet})))].filter(Boolean).join("\n");
    const aiAnswer = kind === "offers" || kind === "appointment" ? null : await answerWithWorkersAI(message, verifiedContext);
    if (aiAnswer) answer = aiAnswer;
    return NextResponse.json({ answer, kind, bookingCategory: serviceAppointment ? (serviceAppointment.group === "health" ? "HEALTH" : "STANDARD") : null, bookingAvailable: false, recognizedTopic: serviceAppointment ? { id: serviceAppointment.id, label: serviceAppointment.label, provider: null, providerId: null, sector: serviceAppointment.group } : matchedTopic ? { id: matchedTopic.id, label: matchedTopic.label, provider: matchedTopic.provider ?? null, providerId: matchedTopic.providerId ?? null, sector: matchedTopic.sector ?? null } : null, preparation: serviceAppointment ? getServicePreparation(serviceAppointment.id, serviceAppointment.group, serviceAppointment.label) : null, serviceKnowledge, actionPlan, legalReferences, companyPolicyReferences, results, aiUsed: Boolean(aiAnswer), searchNote, checkedAt: new Date().toISOString(), limitations: kind === "appointment" ? "Questa versione individua i canali ufficiali ma non esegue prenotazioni automatiche: non risultano connettori attivi e autorizzati. Non chiediamo nome, telefono, email o codice fiscale finché non esiste un connettore concreto. Per le richieste sanitarie, il testo libero non viene inoltrato a motori di ricerca esterni o a Workers AI; la ricerca usa solo la categoria del servizio e la Regione individuata." : kind === "offers" ? "Verifica prezzo finale, disponibilità, spedizione e condizioni sul sito del venditore." : "Le informazioni sono orientative: verifica le condizioni del singolo caso e la fonte ufficiale." }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Non riesco a elaborare la richiesta. Riprova tra poco." }, { status: 500 });
  }
}
