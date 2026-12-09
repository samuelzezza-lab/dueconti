import { TOP100_COMUNI } from "../../src/config/top100-comuni";

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !serviceKey) throw new Error("SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY sono obbligatori.");

const headers = { apikey: serviceKey, authorization: `Bearer ${serviceKey}`, "content-type": "application/json" };
const userAgent = "PrezzoSpesa-OpenDataDiscovery/1.0 (https://prezzospesa.it; contatto: info@prezzospesa.it)";
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

type City = (typeof TOP100_COMUNI)[number];
type OSMElement = { type: "node" | "way" | "relation"; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string,string> };
type Candidate = {
  osm_type: string; osm_id: number; categoria: string; comune: string; codice_istat_comune: string;
  nome: string; indirizzo: string | null; cap: string | null; sito_web: string | null; telefono: string | null;
  lat: number | null; lng: number | null; osm_tags: Record<string,string>; fonte_url: string;
  fonte_licenza: string; attribuzione: string; ultima_rilevazione_il: string;
};

async function rest(path: string, init?: RequestInit) {
  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, { ...init, headers: { ...headers, ...(init?.headers || {}) }, cache: "no-store" });
  const body = await response.text();
  if (!response.ok) throw new Error(`Supabase HTTP ${response.status}: ${body.slice(0,500)}`);
  return body ? JSON.parse(body) : null;
}

const slugify = (value:string) => value.normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");

async function getCityBoundary(city: City): Promise<{lat:number;lon:number;areaId:number|null}> {
  const cached = await rest(`comuni_coordinate?codice_istat_comune=eq.${city.codiceIstatComune}&select=lat,lng,osm_relation_id&limit=1`);
  if (cached?.[0]) {
    const row = cached[0];
    return {lat:Number(row.lat),lon:Number(row.lng),areaId:row.osm_relation_id?3600000000+Number(row.osm_relation_id):null};
  }
  // One-off geocoding only. The result is cached permanently and never queried again for this ISTAT code.
  const q = encodeURIComponent(`${city.nome}, ${city.provincia}, Italia`);
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&q=${q}`;
  const response = await fetch(url, { headers: { "user-agent": userAgent, accept: "application/json" }, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`Nominatim HTTP ${response.status} per ${city.nome}`);
  const rows = await response.json() as Array<{lat:string;lon:string;osm_type?:string;osm_id?:number}>;
  const match = rows[0];
  if (!match) throw new Error(`Comune non trovato su Nominatim: ${city.nome}`);
  const areaId = match.osm_type === "relation" && match.osm_id ? Number(match.osm_id) : null;
  await rest("comuni_coordinate?on_conflict=slug", {
    method:"POST", headers:{prefer:"resolution=merge-duplicates,return=minimal"},
    body:JSON.stringify([{slug:slugify(city.nome),nome:city.nome,provincia:city.provincia,regione:city.regione,codice_istat_comune:city.codiceIstatComune,lat:Number(match.lat),lng:Number(match.lon),fonte:"OpenStreetMap Nominatim (geocodifica una tantum)",fonte_url:"https://nominatim.openstreetmap.org/",verificato_il:new Date().toISOString(),osm_relation_id:areaId}])
  });
  // Nominatim's public service restricts recurring bulk geocoding to 4 requests/minute.
  await sleep(15000);
  return {lat:Number(match.lat),lon:Number(match.lon),areaId:areaId?3600000000+areaId:null};
}

function categories(tags: Record<string,string>): string[] {
  const out = new Set<string>();
  if (tags.amenity === "dentist" || tags.healthcare === "dentist") out.add("dentisti");
  if (tags.amenity === "veterinary" || tags.healthcare === "veterinary") out.add("veterinari");
  if (["doctors","clinic","hospital"].includes(tags.amenity || "") || ["doctor","clinic","centre","specialty"].includes(tags.healthcare || "")) out.add("sanita");
  if (["car_repair","tyres"].includes(tags.shop || "") || tags.craft === "car_repair") out.add("auto");
  if (["plumber","electrician","roofer","carpenter","painter","hvac"].includes(tags.craft || "")) out.add("casa");
  if (tags.office === "energy_supplier") out.add("energia");
  return [...out];
}

function toCandidate(el: OSMElement, city: City, category: string): Candidate | null {
  const tags = el.tags || {};
  const name = (tags.name || tags["name:it"] || "").trim();
  if (!name) return null;
  const street = [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(" ");
  const address = [street, tags["addr:postcode"], tags["addr:city"] || city.nome].filter(Boolean).join(", ");
  const point = el.type === "node" ? {lat:el.lat,lng:el.lon} : {lat:el.center?.lat,lng:el.center?.lon};
  return {
    osm_type:el.type, osm_id:el.id, categoria:category, comune:city.nome, codice_istat_comune:city.codiceIstatComune,
    nome:name, indirizzo:address || null, cap:tags["addr:postcode"] || null,
    sito_web:tags.website || tags["contact:website"] || null, telefono:tags.phone || tags["contact:phone"] || null,
    lat:point.lat ?? null, lng:point.lng ?? null, osm_tags:tags,
    fonte_url:`https://www.openstreetmap.org/${el.type}/${el.id}`, fonte_licenza:"ODbL-1.0",
    attribuzione:"© OpenStreetMap contributors", ultima_rilevazione_il:new Date().toISOString()
  };
}

async function queryOverpass(areaId:number|null, lat:number, lon:number): Promise<OSMElement[]> {
  const selectors = [
    'nwr["amenity"~"^(doctors|clinic|hospital|dentist|veterinary)$"]',
    'nwr["healthcare"~"^(doctor|clinic|centre|specialty|dentist|veterinary)$"]',
    'nwr["shop"~"^(car_repair|tyres)$"]',
    'nwr["craft"~"^(car_repair|plumber|electrician|roofer|carpenter|painter|hvac)$"]',
    'nwr["office"="energy_supplier"]'
  ];
  const selectorText = areaId
    ? selectors.map(s => `${s}(area.searchArea);`).join("\n")
    : selectors.map(s => `${s}(around:7000,${lat},${lon});`).join("\n");
  const areaPrefix = areaId ? `area(${areaId})->.searchArea;\n` : "";
  const query = `[out:json][timeout:90];\n${areaPrefix}(${selectorText})\nout center tags;`;
  const response = await fetch("https://overpass.private.coffee/api/interpreter", {
    method:"POST", headers:{"content-type":"application/x-www-form-urlencoded","user-agent":userAgent},
    body:new URLSearchParams({data:query}), signal:AbortSignal.timeout(120000)
  });
  if (!response.ok) throw new Error(`Overpass HTTP ${response.status}`);
  const data = await response.json() as {elements?:OSMElement[]};
  return data.elements || [];
}

async function main() {
  const cursorRows = await rest("radar_discovery_cursore?id=eq.1&select=prossimo_rank");
  const start = Number(cursorRows?.[0]?.prossimo_rank || 1);
  const batchSize = Math.max(1, Math.min(20, Number(process.env.RADAR_DISCOVERY_BATCH_SIZE || 20)));
  const cities = Array.from({length:batchSize},(_,i)=>TOP100_COMUNI[(start - 1 + i) % TOP100_COMUNI.length]);
  let processed = 0, found = 0, upserted = 0, errors = 0;
  const errorsByCity: Array<{city:string;error:string}> = [];

  for (const city of cities) {
    try {
      const point = await geocode(city);
      await sleep(1100); // Nominatim usage policy: max 1 request/second.
      let elements: OSMElement[];
      try { elements = await queryOverpass(point.areaId,point.lat,point.lon); }
      catch (error) {
        if (!point.areaId) throw error;
        // If the relation is not available as an Overpass area, retry a limited radius around the municipal centre.
        elements = await queryOverpass(null,point.lat,point.lon);
      }
      const candidates = elements.flatMap(el => categories(el.tags || {}).map(cat => toCandidate(el,city,cat)).filter((v):v is Candidate=>Boolean(v)));
      found += candidates.length;
      for (let offset=0;offset<candidates.length;offset+=500) {
        const chunk = candidates.slice(offset,offset+500);
        await rest("radar_candidati_operatori?on_conflict=osm_type,osm_id,categoria", {
          method:"POST", headers:{prefer:"resolution=merge-duplicates,return=minimal"},
          body:JSON.stringify(chunk)
        });
        upserted += chunk.length;
      }
      processed++;
      console.log(JSON.stringify({rank:city.rank,city:city.nome,found:candidates.length,area:point.areaId?"municipal_area":"7km_radius"}));
    } catch (error) {
      errors++; errorsByCity.push({city:city.nome,error:error instanceof Error?error.message:String(error)});
      console.error(`Discovery failed for ${city.nome}:`,error);
    }
    await sleep(1500); // Serial requests; avoid concurrent load on the shared Overpass service.
  }

  const nextRank = ((start - 1 + batchSize) % TOP100_COMUNI.length) + 1;
  await rest("radar_discovery_cursore?id=eq.1", {
    method:"PATCH", headers:{prefer:"return=minimal"},
    body:JSON.stringify({prossimo_rank:nextRank,ultimo_batch_il:new Date().toISOString(),ultimo_risultato:{start,batchSize,processed,found,upserted,errors,errorsByCity}})
  });
  console.log(JSON.stringify({start,nextRank,batchSize,processed,found,upserted,errors,errorsByCity},null,2));
  if (processed === 0) throw new Error("Nessuna città elaborata: il cursore non viene considerato completato.");
}

main().catch(error=>{console.error(error);process.exitCode=1;});
