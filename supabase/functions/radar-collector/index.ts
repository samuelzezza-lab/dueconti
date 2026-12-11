import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const CITIES = [{"rank":1,"nome":"Roma","provincia":"RM","codiceIstatComune":"058091","regione":"Lazio"},{"rank":2,"nome":"Milano","provincia":"MI","codiceIstatComune":"015146","regione":"Lombardia"},{"rank":3,"nome":"Napoli","provincia":"NA","codiceIstatComune":"063049","regione":"Campania"},{"rank":4,"nome":"Torino","provincia":"TO","codiceIstatComune":"001272","regione":"Piemonte"},{"rank":5,"nome":"Palermo","provincia":"PA","codiceIstatComune":"082053","regione":"Sicilia"},{"rank":6,"nome":"Genova","provincia":"GE","codiceIstatComune":"010025","regione":"Liguria"},{"rank":7,"nome":"Bologna","provincia":"BO","codiceIstatComune":"037006","regione":"Emilia-Romagna"},{"rank":8,"nome":"Firenze","provincia":"FI","codiceIstatComune":"048017","regione":"Toscana"},{"rank":9,"nome":"Bari","provincia":"BA","codiceIstatComune":"072006","regione":"Puglia"},{"rank":10,"nome":"Catania","provincia":"CT","codiceIstatComune":"087015","regione":"Sicilia"},{"rank":11,"nome":"Verona","provincia":"VR","codiceIstatComune":"023091","regione":"Veneto"},{"rank":12,"nome":"Venezia","provincia":"VE","codiceIstatComune":"027042","regione":"Veneto"},{"rank":13,"nome":"Messina","provincia":"ME","codiceIstatComune":"083048","regione":"Sicilia"},{"rank":14,"nome":"Padova","provincia":"PD","codiceIstatComune":"028060","regione":"Veneto"},{"rank":15,"nome":"Brescia","provincia":"BS","codiceIstatComune":"017029","regione":"Lombardia"},{"rank":16,"nome":"Parma","provincia":"PR","codiceIstatComune":"034027","regione":"Emilia-Romagna"},{"rank":17,"nome":"Trieste","provincia":"TS","codiceIstatComune":"032006","regione":"Friuli-Venezia Giulia"},{"rank":18,"nome":"Prato","provincia":"PO","codiceIstatComune":"100005","regione":"Toscana"},{"rank":19,"nome":"Taranto","provincia":"TA","codiceIstatComune":"073027","regione":"Puglia"},{"rank":20,"nome":"Modena","provincia":"MO","codiceIstatComune":"036023","regione":"Emilia-Romagna"},{"rank":21,"nome":"Reggio nell'Emilia","provincia":"RE","codiceIstatComune":"035033","regione":"Emilia-Romagna"},{"rank":22,"nome":"Reggio di Calabria","provincia":"RC","codiceIstatComune":"080063","regione":"Calabria"},{"rank":23,"nome":"Perugia","provincia":"PG","codiceIstatComune":"054039","regione":"Umbria"},{"rank":24,"nome":"Ravenna","provincia":"RA","codiceIstatComune":"039014","regione":"Emilia-Romagna"},{"rank":25,"nome":"Livorno","provincia":"LI","codiceIstatComune":"049009","regione":"Toscana"},{"rank":26,"nome":"Rimini","provincia":"RN","codiceIstatComune":"099014","regione":"Emilia-Romagna"},{"rank":27,"nome":"Cagliari","provincia":"CA","codiceIstatComune":"118006","regione":"Sardegna"},{"rank":28,"nome":"Foggia","provincia":"FG","codiceIstatComune":"071024","regione":"Puglia"},{"rank":29,"nome":"Ferrara","provincia":"FE","codiceIstatComune":"038008","regione":"Emilia-Romagna"},{"rank":30,"nome":"Latina","provincia":"LT","codiceIstatComune":"059011","regione":"Lazio"},{"rank":31,"nome":"Salerno","provincia":"SA","codiceIstatComune":"065116","regione":"Campania"},{"rank":32,"nome":"Giugliano in Campania","provincia":"NA","codiceIstatComune":"063034","regione":"Campania"},{"rank":33,"nome":"Monza","provincia":"MB","codiceIstatComune":"108033","regione":"Lombardia"},{"rank":34,"nome":"Bergamo","provincia":"BG","codiceIstatComune":"016024","regione":"Lombardia"},{"rank":35,"nome":"Sassari","provincia":"SS","codiceIstatComune":"112050","regione":"Sardegna"},{"rank":36,"nome":"Trento","provincia":"TN","codiceIstatComune":"022205","regione":"Trentino-Alto Adige/Südtirol"},{"rank":37,"nome":"Pescara","provincia":"PE","codiceIstatComune":"068028","regione":"Abruzzo"},{"rank":38,"nome":"Forlì","provincia":"FC","codiceIstatComune":"040012","regione":"Emilia-Romagna"},{"rank":39,"nome":"Siracusa","provincia":"SR","codiceIstatComune":"089017","regione":"Sicilia"},{"rank":40,"nome":"Vicenza","provincia":"VI","codiceIstatComune":"024116","regione":"Veneto"},{"rank":41,"nome":"Bolzano/Bozen","provincia":"BZ","codiceIstatComune":"021008","regione":"Trentino-Alto Adige/Südtirol"},{"rank":42,"nome":"Terni","provincia":"TR","codiceIstatComune":"055032","regione":"Umbria"},{"rank":43,"nome":"Piacenza","provincia":"PC","codiceIstatComune":"033032","regione":"Emilia-Romagna"},{"rank":44,"nome":"Novara","provincia":"NO","codiceIstatComune":"003106","regione":"Piemonte"},{"rank":45,"nome":"Ancona","provincia":"AN","codiceIstatComune":"042002","regione":"Marche"},{"rank":46,"nome":"Udine","provincia":"UD","codiceIstatComune":"030129","regione":"Friuli-Venezia Giulia"},{"rank":47,"nome":"Andria","provincia":"BT","codiceIstatComune":"110001","regione":"Puglia"},{"rank":48,"nome":"Arezzo","provincia":"AR","codiceIstatComune":"051002","regione":"Toscana"},{"rank":49,"nome":"Cesena","provincia":"FC","codiceIstatComune":"040007","regione":"Emilia-Romagna"},{"rank":50,"nome":"Pesaro","provincia":"PU","codiceIstatComune":"041044","regione":"Marche"},{"rank":51,"nome":"Lecce","provincia":"LE","codiceIstatComune":"075035","regione":"Puglia"},{"rank":52,"nome":"Alessandria","provincia":"AL","codiceIstatComune":"006003","regione":"Piemonte"},{"rank":53,"nome":"La Spezia","provincia":"SP","codiceIstatComune":"011015","regione":"Liguria"},{"rank":54,"nome":"Barletta","provincia":"BT","codiceIstatComune":"110002","regione":"Puglia"},{"rank":55,"nome":"Pisa","provincia":"PI","codiceIstatComune":"050026","regione":"Toscana"},{"rank":56,"nome":"Guidonia Montecelio","provincia":"RM","codiceIstatComune":"058047","regione":"Lazio"},{"rank":57,"nome":"Pistoia","provincia":"PT","codiceIstatComune":"047014","regione":"Toscana"},{"rank":58,"nome":"Lucca","provincia":"LU","codiceIstatComune":"046017","regione":"Toscana"},{"rank":59,"nome":"Treviso","provincia":"TV","codiceIstatComune":"026086","regione":"Veneto"},{"rank":60,"nome":"Busto Arsizio","provincia":"VA","codiceIstatComune":"012026","regione":"Lombardia"},{"rank":61,"nome":"Fiumicino","provincia":"RM","codiceIstatComune":"058120","regione":"Lazio"},{"rank":62,"nome":"Como","provincia":"CO","codiceIstatComune":"013075","regione":"Lombardia"},{"rank":63,"nome":"Catanzaro","provincia":"CZ","codiceIstatComune":"079023","regione":"Calabria"},{"rank":64,"nome":"Grosseto","provincia":"GR","codiceIstatComune":"053011","regione":"Toscana"},{"rank":65,"nome":"Brindisi","provincia":"BR","codiceIstatComune":"074001","regione":"Puglia"},{"rank":66,"nome":"Marsala","provincia":"TP","codiceIstatComune":"081011","regione":"Sicilia"},{"rank":67,"nome":"Varese","provincia":"VA","codiceIstatComune":"012133","regione":"Lombardia"},{"rank":68,"nome":"Sesto San Giovanni","provincia":"MI","codiceIstatComune":"015209","regione":"Lombardia"},{"rank":69,"nome":"Torre del Greco","provincia":"NA","codiceIstatComune":"063084","regione":"Campania"},{"rank":70,"nome":"Cinisello Balsamo","provincia":"MI","codiceIstatComune":"015077","regione":"Lombardia"},{"rank":71,"nome":"Aprilia","provincia":"LT","codiceIstatComune":"059001","regione":"Lazio"},{"rank":72,"nome":"Pozzuoli","provincia":"NA","codiceIstatComune":"063060","regione":"Campania"},{"rank":73,"nome":"Corigliano-Rossano","provincia":"CS","codiceIstatComune":"078157","regione":"Calabria"},{"rank":74,"nome":"Ragusa","provincia":"RG","codiceIstatComune":"088009","regione":"Sicilia"},{"rank":75,"nome":"Carpi","provincia":"MO","codiceIstatComune":"036005","regione":"Emilia-Romagna"},{"rank":76,"nome":"Asti","provincia":"AT","codiceIstatComune":"005005","regione":"Piemonte"},{"rank":77,"nome":"Casoria","provincia":"NA","codiceIstatComune":"063023","regione":"Campania"},{"rank":78,"nome":"Caserta","provincia":"CE","codiceIstatComune":"061022","regione":"Campania"},{"rank":79,"nome":"Pavia","provincia":"PV","codiceIstatComune":"018110","regione":"Lombardia"},{"rank":80,"nome":"Cremona","provincia":"CR","codiceIstatComune":"019036","regione":"Lombardia"},{"rank":81,"nome":"L'Aquila","provincia":"AQ","codiceIstatComune":"066049","regione":"Abruzzo"},{"rank":82,"nome":"Altamura","provincia":"BA","codiceIstatComune":"072004","regione":"Puglia"},{"rank":83,"nome":"Gela","provincia":"CL","codiceIstatComune":"085007","regione":"Sicilia"},{"rank":84,"nome":"Imola","provincia":"BO","codiceIstatComune":"037032","regione":"Emilia-Romagna"},{"rank":85,"nome":"Quartu Sant'Elena","provincia":"CA","codiceIstatComune":"118038","regione":"Sardegna"},{"rank":86,"nome":"Lamezia Terme","provincia":"CZ","codiceIstatComune":"079160","regione":"Calabria"},{"rank":87,"nome":"Viterbo","provincia":"VT","codiceIstatComune":"056059","regione":"Lazio"},{"rank":88,"nome":"Vittoria","provincia":"RG","codiceIstatComune":"088012","regione":"Sicilia"},{"rank":89,"nome":"Massa","provincia":"MS","codiceIstatComune":"045010","regione":"Toscana"},{"rank":90,"nome":"Pomezia","provincia":"RM","codiceIstatComune":"058079","regione":"Lazio"},{"rank":91,"nome":"Vigevano","provincia":"PV","codiceIstatComune":"018177","regione":"Lombardia"},{"rank":92,"nome":"Cosenza","provincia":"CS","codiceIstatComune":"078045","regione":"Calabria"},{"rank":93,"nome":"Potenza","provincia":"PZ","codiceIstatComune":"076063","regione":"Basilicata"},{"rank":94,"nome":"Castellammare di Stabia","provincia":"NA","codiceIstatComune":"063024","regione":"Campania"},{"rank":95,"nome":"Olbia","provincia":"OT","codiceIstatComune":"113017","regione":"Sardegna"},{"rank":96,"nome":"Afragola","provincia":"NA","codiceIstatComune":"063002","regione":"Campania"},{"rank":97,"nome":"Legnano","provincia":"MI","codiceIstatComune":"015118","regione":"Lombardia"},{"rank":98,"nome":"Viareggio","provincia":"LU","codiceIstatComune":"046033","regione":"Toscana"},{"rank":99,"nome":"Anzio","provincia":"RM","codiceIstatComune":"058007","regione":"Lazio"},{"rank":100,"nome":"Fano","provincia":"PU","codiceIstatComune":"041013","regione":"Marche"}] as Array<{rank:number;nome:string;provincia:string;codiceIstatComune:string;regione:string}>;
const URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const timedFetch: typeof fetch = (input, init = {}) => fetch(input, { ...init, signal: AbortSignal.timeout(20000) });
const db = createClient(URL, SERVICE_KEY, {auth:{persistSession:false,autoRefreshToken:false},global:{fetch:timedFetch}});
const UA = "PrezzoSpesa-RadarCollector/1.0 (https://prezzospesa.it)";
const wait = (ms:number) => new Promise(resolve=>setTimeout(resolve,ms));
const slug = (s:string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const hex = (bytes:Uint8Array) => [...bytes].map(b=>b.toString(16).padStart(2,"0")).join("");
async function sha256(value:string){return hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))));}
const json = (body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json; charset=utf-8"}});
async function authorize(req:Request){
 const token=req.headers.get("x-radar-collector-token")||"";
 if(!token)return false;
 const {data,error}=await db.from("radar_collector_auth").select("token_hash").eq("id",1).maybeSingle();
 if(error||!data?.token_hash)return false;
 return (await sha256(token))===data.token_hash;
}
async function fetchOverpass(query:string){
 let lastError="errore sconosciuto";
 for(let attempt=0;attempt<4;attempt++){
  try{
   const r=await fetch("https://ovp.dresel.systems/api/interpreter",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded","user-agent":UA},body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(120000)});
   const raw=await r.text();
   if(!r.ok){
    lastError="Overpass HTTP "+r.status+": "+raw.slice(0,500);
    if([429,502,503,504].includes(r.status)){await wait(8000*(attempt+1));continue;}
    throw new Error(lastError);
   }
   try{
    const payload=JSON.parse(raw) as {elements?:Array<{type:string;id:number;lat?:number;lon?:number;center?:{lat:number;lon:number};tags?:Record<string,string>}>};
    return payload.elements||[];
   }catch{
    lastError="Overpass non JSON: "+raw.slice(0,500);
    if(raw.includes("duplicate_query")||raw.includes("currently")||raw.includes("dispatcher")){await wait(10000*(attempt+1));continue;}
    throw new Error(lastError);
   }
  }catch(error){
   lastError=error instanceof Error?error.message:String(error);
   if(attempt<3&&(lastError.includes("connection closed")||lastError.includes("timed out")||lastError.includes("duplicate_query"))){await wait(10000*(attempt+1));continue;}
   throw new Error(lastError);
  }
 }
 throw new Error(lastError);
}
async function queryCity(city:typeof CITIES[number]){
 const aliases:Record<string,string>={"Reggio nell'Emilia":"Reggio Emilia"};
 const osmName=aliases[city.nome]||city.nome;
 const name=osmName.replace(/"/g,'\\"');
 const selectors=[
  'nwr["amenity"~"^(doctors|clinic|hospital|dentist|veterinary)$"]',
  'nwr["healthcare"~"^(doctor|clinic|centre|specialty|dentist|veterinary)$"]',
  'nwr["shop"~"^(car_repair|tyres)$"]',
  'nwr["craft"~"^(car_repair|plumber|electrician|roofer|carpenter|painter|hvac)$"]',
  'nwr["office"="energy_supplier"]'
 ];
 const areaQuery='[out:json][timeout:90]; rel["boundary"="administrative"]["admin_level"~"^(6|7|8)$"]["name"="'+name+'"]->.city; .city map_to_area->.searchArea; (.city;'+selectors.map(s=>s+'(area.searchArea);').join('')+'); out center tags;';
 let elements=await fetchOverpass(areaQuery);
 let boundary=elements.find(el=>el.type==="relation"&&el.tags?.boundary==="administrative"&&["6","7","8"].includes(el.tags?.admin_level||""));
 let center=boundary?.center||null;
 let scope="municipal_area";
 if(!boundary||!center){
  const pointQuery='[out:json][timeout:30]; node["place"~"^(city|town)$"]["name"="'+name+'"]; out;';
  const points=await fetchOverpass(pointQuery);
  const point=points.find(el=>el.type==="node"&&typeof el.lat==="number"&&typeof el.lon==="number");
  if(point){center={lat:point.lat!,lon:point.lon!};}
  else{
   const geocodeUrl="https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q="+encodeURIComponent(city.nome+", "+city.provincia+", Italia");
   let geoRows:Array<{lat:string;lon:string}>=[];
   try{
    const geo=await fetch(geocodeUrl,{headers:{"user-agent":UA,accept:"application/json"},signal:AbortSignal.timeout(12000)});
    if(geo.ok)geoRows=await geo.json();
   }catch{}
   if(!geoRows[0]){
    const knownCenters:Record<string,{lat:number;lon:number}>={"Cagliari":{lat:39.2238,lon:9.1217},"Sassari":{lat:40.7259,lon:8.5557},"Bolzano/Bozen":{lat:46.4983,lon:11.3548},"Quartu Sant'Elena":{lat:39.2413,lon:9.1839}};
    const known=knownCenters[city.nome];
    if(known)center=known;
    else{
     const photonUrl="https://photon.komoot.io/api/?limit=1&q="+encodeURIComponent(city.nome+", "+city.provincia+", Italia");
     const photon=await fetch(photonUrl,{headers:{"user-agent":UA,accept:"application/json"},signal:AbortSignal.timeout(15000)});
     if(!photon.ok)throw new Error("Geocodifica non disponibile: HTTP "+photon.status);
     const data=await photon.json() as {features?:Array<{geometry?:{coordinates?:[number,number]}}>} ;
     const coords=data.features?.[0]?.geometry?.coordinates;
     if(!coords)throw new Error("Comune non trovato nelle fonti cartografiche: "+city.nome);
     center={lat:coords[1],lon:coords[0]};
    }
   }else{center={lat:Number(geoRows[0].lat),lon:Number(geoRows[0].lon)};}
  }
  scope="7km_radius_fallback";
  const aroundQuery='[out:json][timeout:90]; ('+selectors.map(s=>s+'(around:7000,'+center.lat+','+center.lon+');').join('')+'); out center tags;';
  elements=await fetchOverpass(aroundQuery);
 }else{
  const candidates=elements.filter(el=>el.type!=="relation"||el.id!==boundary.id);
  if(candidates.length===0){
   scope="7km_radius_fallback";
   const aroundQuery='[out:json][timeout:90]; ('+selectors.map(s=>s+'(around:7000,'+center.lat+','+center.lon+');').join('')+'); out center tags;';
   elements=await fetchOverpass(aroundQuery);
  }
 }
 const relationId=boundary?.id||null;
 const {error}=await db.from("comuni_coordinate").upsert({
  slug:slug(city.nome),nome:city.nome,provincia:city.provincia,regione:city.regione,codice_istat_comune:city.codiceIstatComune,
  lat:center.lat,lng:center.lon,fonte:"OpenStreetMap (confine comunale o centro città)",
  fonte_url:relationId?"https://www.openstreetmap.org/relation/"+relationId:"https://www.openstreetmap.org/",
  verificato_il:new Date().toISOString(),osm_relation_id:relationId
 },{onConflict:"slug"});
 if(error)throw error;
 return {elements:center&&scope==="municipal_area"?elements.filter(el=>el.type!=="relation"||el.id!==relationId):elements,scope};
}
function categoryTags(t:Record<string,string>){
 const out=new Set<string>();
 if(t.amenity==="dentist"||t.healthcare==="dentist")out.add("dentisti");
 if(t.amenity==="veterinary"||t.healthcare==="veterinary")out.add("veterinari");
 if(["doctors","clinic","hospital"].includes(t.amenity||"")||["doctor","clinic","centre","specialty"].includes(t.healthcare||""))out.add("sanita");
 if(["car_repair","tyres"].includes(t.shop||"")||t.craft==="car_repair")out.add("auto");
 if(["plumber","electrician","roofer","carpenter","painter","hvac"].includes(t.craft||""))out.add("casa");
 if(t.office==="energy_supplier")out.add("energia");
 return [...out];
}
async function queryOSM(point:{lat:number;lon:number;areaId:number|null}){
 const selectors=[
  'nwr["amenity"~"^(doctors|clinic|hospital|dentist|veterinary)$"]',
  'nwr["healthcare"~"^(doctor|clinic|centre|specialty|dentist|veterinary)$"]',
  'nwr["shop"~"^(car_repair|tyres)$"]',
  'nwr["craft"~"^(car_repair|plumber|electrician|roofer|carpenter|painter|hvac)$"]',
  'nwr["office"="energy_supplier"]'
 ];
 const text=point.areaId?selectors.map(s=>s+"(area.searchArea);").join("\n"):selectors.map(s=>s+"(around:7000,"+point.lat+","+point.lon+");").join("\n");
 const prefix=point.areaId?"area("+point.areaId+")->.searchArea;\n":"";
 const query="[out:json][timeout:90];\n"+prefix+"("+text+")\nout center tags;";
 const r=await fetch("https://ovp.dresel.systems/api/interpreter",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded","user-agent":UA},body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(120000)});
 if(!r.ok)throw new Error("Overpass HTTP "+r.status);
 const payload=await r.json() as {elements?:Array<{type:string;id:number;lat?:number;lon?:number;center?:{lat:number;lon:number};tags?:Record<string,string>}>};
 return payload.elements||[];
}
async function discoverOperators(batchSize:number){
 const {data:cursor,error}=await db.from("radar_discovery_cursore").select("prossimo_rank").eq("id",1).single();
 if(error)throw error;
 const start=Number(cursor.prossimo_rank||1);
 const cities=Array.from({length:batchSize},(_,i)=>CITIES[(start-1+i)%CITIES.length]);
 let processed=0,found=0,upserted=0;const failures:string[]=[];
 for(const city of cities){
  try{
   const cityData=await queryCity(city);
   const elements=cityData.elements;
   const candidates=elements.flatMap(el=>{
    const t=el.tags||{},name=(t.name||t["name:it"]||"").trim();if(!name)return [];
    const street=[t["addr:street"],t["addr:housenumber"]].filter(Boolean).join(" ");
    const address=[street,t["addr:postcode"],t["addr:city"]||city.nome].filter(Boolean).join(", ");
    const coords=el.type==="node"?{lat:el.lat,lng:el.lon}:{lat:el.center?.lat,lng:el.center?.lon};
    return categoryTags(t).map(categoria=>({
     osm_type:el.type,osm_id:el.id,categoria,comune:city.nome,codice_istat_comune:city.codiceIstatComune,nome:name,
     indirizzo:address||null,cap:t["addr:postcode"]||null,sito_web:t.website||t["contact:website"]||null,
     telefono:t.phone||t["contact:phone"]||null,lat:coords.lat??null,lng:coords.lng??null,osm_tags:{...t,__radar_scope:cityData.scope},
     fonte_url:"https://www.openstreetmap.org/"+el.type+"/"+el.id,fonte_licenza:"ODbL-1.0",
     attribuzione:"© OpenStreetMap contributors",ultima_rilevazione_il:new Date().toISOString()
    }));
   });
   found+=candidates.length;
   for(let i=0;i<candidates.length;i+=400){
    const {error}=await db.from("radar_candidati_operatori").upsert(candidates.slice(i,i+400),{onConflict:"osm_type,osm_id,categoria"});
    if(error)throw error;upserted+=Math.min(400,candidates.length-i);
   }
   processed++;
  }catch(e){failures.push(city.nome+": "+(e instanceof Error?e.message:String(e)));}
  await wait(3000);
 }
 const firstFailed=cities.find(city=>failures.some(message=>message.startsWith(city.nome+":")));
 const next=firstFailed?firstFailed.rank:((start-1+batchSize)%CITIES.length)+1;
 const {error:updateError}=await db.from("radar_discovery_cursore").update({prossimo_rank:next,ultimo_batch_il:new Date().toISOString(),ultimo_risultato:{start,batchSize,processed,found,upserted,failures}}).eq("id",1);
 if(updateError)throw updateError;
 return {start,next,batchSize,processed,found,upserted,failures};
}
function allowedHost(url:string,domain:string){const u=new URL(url);if(u.protocol!=="https:")return false;const d=domain.toLowerCase().replace(/^www\./,"");return u.hostname.toLowerCase()===d||u.hostname.toLowerCase()==="www."+d;}
async function robotsAllows(url:string,domain:string){
 if(!allowedHost(url,domain))return false;
 const r=await fetch(new URL("/robots.txt",url).toString(),{headers:{"user-agent":UA},redirect:"error",signal:AbortSignal.timeout(10000)});
 if(r.status===404)return true;if(!r.ok)return false;
 const path=new URL(url).pathname,lines=(await r.text()).split(/\r?\n/);let active=false;const disallow:string[]=[];
 for(const raw of lines){const line=raw.split("#")[0].trim();if(!line)continue;const i=line.indexOf(":");if(i<0)continue;const k=line.slice(0,i).trim().toLowerCase(),v=line.slice(i+1).trim();if(k==="user-agent"){active=v==="*"||v.toLowerCase()==="prezzospesa-radarcollector";continue;}if(active&&k==="disallow"&&v)disallow.push(v);}
 return !disallow.some(rule=>path.startsWith(rule));
}
async function fetchSiteText(url:string,domain:string){
 if(!allowedHost(url,domain))throw new Error("URL fuori dominio autorizzato.");
 const r=await fetch(url,{headers:{"user-agent":UA,accept:"text/html,application/xml,text/xml"},redirect:"error",signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw new Error("HTTP "+r.status);
 const type=(r.headers.get("content-type")||"").toLowerCase();if(!(type.includes("html")||type.includes("xml")||type.includes("text/plain")))throw new Error("Formato non ammesso.");
 const text=await r.text();if(new TextEncoder().encode(text).byteLength>3000000)throw new Error("Pagina oltre 3 MB.");
 return text;
}
function locs(xml:string){return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map(m=>m[1].trim().replace(/&amp;/g,"&"));}
async function getSitePages(site:Record<string,any>){
 if(!await robotsAllows(site.url_sitemap,site.dominio))throw new Error("Sitemap non consentita da robots.txt.");
 const xml=await fetchSiteText(site.url_sitemap,site.dominio);let urls=locs(xml);
 if(xml.includes("<sitemapindex")){const children=urls.slice(0,3);urls=[];for(const child of children){if(await robotsAllows(child,site.dominio))urls.push(...locs(await fetchSiteText(child,site.dominio)));await wait(1000);}}
 return [...new Set(urls.filter(u=>allowedHost(u,site.dominio)&&!u.endsWith(".xml")))].slice(0,8);
}
function numberValue(v:unknown):number|null{if(typeof v==="number"&&Number.isFinite(v)&&v>=0)return v;if(typeof v==="string"){const n=Number(v.replace(",","."));if(Number.isFinite(n)&&n>=0)return n;}return null;}
function offersFrom(value:unknown,out:Record<string,unknown>[]=[]):Record<string,unknown>[]{
 if(Array.isArray(value)){for(const v of value)offersFrom(v,out);return out;}
 if(!value||typeof value!=="object")return out;
 const obj=value as Record<string,unknown>,types=Array.isArray(obj["@type"])?obj["@type"].map(String):[String(obj["@type"]||"")];
 if(types.includes("Offer")||types.includes("AggregateOffer"))out.push(obj);
 for(const v of Object.values(obj))offersFrom(v,out);return out;
}
async function monitorPrices(){
 const {data:sites,error}=await db.from("radar_siti_autorizzati")
  .select("id,operatore_id,categoria,dominio,url_sitemap,fonte_id,intervallo_minuti,ultimo_scan,fonti(id,stato,riuso_commerciale,licenza)")
  .eq("attivo",true).eq("autorizzazione_acquisizione",true).eq("riuso_commerciale",true).limit(2);
 if(error)throw error;let checked=0,pagesRead=0,offersFound=0;const failures:string[]=[];
 for(const site of sites||[]){
  try{
   const source=Array.isArray(site.fonti)?site.fonti[0]:site.fonti;
   if(!source||source.stato!=="verificata"||source.riuso_commerciale!=="consentito"||!source.licenza)throw new Error("Fonte o licenza non approvata.");
   if(site.ultimo_scan&&Date.now()-new Date(site.ultimo_scan).getTime()<Number(site.intervallo_minuti||1440)*60000)continue;
   const pages=await getSitePages(site);const rows=[];
   for(const page of pages){
    if(await robotsAllows(page,site.dominio)){
     const html=await fetchSiteText(page,site.dominio);
     const blocks=[...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
     for(const block of blocks){let parsed:unknown;try{parsed=JSON.parse(block[1].trim());}catch{continue;}
      for(const offer of offersFrom(parsed)){
       const price=numberValue(offer.price),min=numberValue(offer.lowPrice),max=numberValue(offer.highPrice);
       const spec=offer.priceSpecification&&typeof offer.priceSpecification==="object"?offer.priceSpecification as Record<string,unknown>:{};
       const amount=price??numberValue(spec.price);
       const item=offer.itemOffered&&typeof offer.itemOffered==="object"?offer.itemOffered as Record<string,unknown>:{};
       const name=String(item.name||offer.name||"").trim(),currency=String(offer.priceCurrency||spec.priceCurrency||"EUR").toUpperCase();
       if(!name||currency!=="EUR"||(amount===null&&min===null&&max===null))continue;
       const fingerprint=await sha256(site.id+"|"+page+"|"+name+"|"+amount+"|"+min+"|"+max+"|"+currency);
       rows.push({sito_id:site.id,operatore_id:site.operatore_id,categoria:site.categoria,pagina_url:page,nome_servizio:name,prezzo:amount,prezzo_min:min,prezzo_max:max,valuta:currency,disponibilita_testo:typeof offer.availability==="string"?offer.availability:null,rilevato_il:new Date().toISOString(),fingerprint,dati_originali:offer,stato:"da_verificare"});
      }
     }
     pagesRead++;
    }
    await wait(1000);
   }
   if(rows.length){const {error:upsertError}=await db.from("radar_prezzi_candidati").upsert(rows,{onConflict:"fingerprint"});if(upsertError)throw upsertError;}
   offersFound+=rows.length;checked++;
   await db.from("radar_siti_autorizzati").update({ultimo_scan:new Date().toISOString(),ultimo_esito:"completato",ultimo_errore:null}).eq("id",site.id);
  }catch(e){const message=e instanceof Error?e.message:String(e);failures.push(site.dominio+": "+message);await db.from("radar_siti_autorizzati").update({ultimo_scan:new Date().toISOString(),ultimo_esito:"fallito",ultimo_errore:message.slice(0,500)}).eq("id",site.id);}
 }
 return {sites:sites?.length||0,checked,pagesRead,offersFound,failures};
}
Deno.serve(async(req:Request)=>{
 if(req.method!=="POST")return json({error:"Metodo non consentito."},405);
 if(!URL||!SERVICE_KEY)return json({error:"Configurazione Supabase mancante."},503);
 if(!await authorize(req))return json({error:"Non autorizzato."},401);
 let batch=4;try{if(Number(req.headers.get("content-length")||0)>2048)return json({error:"Richiesta troppo grande."},413);const raw=await req.text();if(new TextEncoder().encode(raw).byteLength>2048)return json({error:"Richiesta troppo grande."},413);const body=raw?JSON.parse(raw):{};batch=Math.max(1,Math.min(4,Number(body.batch_size)||4));}catch{return json({error:"Richiesta non valida."},400);}
 try{const discovery=await discoverOperators(batch);const prices=await monitorPrices();return json({ok:true,discovery,prices,completedAt:new Date().toISOString()});}
 catch(e){return json({ok:false,error:e instanceof Error?e.message:String(e)},500);}
});
