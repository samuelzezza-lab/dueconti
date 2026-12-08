import { readFile, writeFile } from "node:fs/promises";

const OUTPUT = new URL("../../dati-mercato.json", import.meta.url);
const MIMIT_URL = process.env.MIMIT_CARBURANTI_URL || "https://carburanti.mise.gov.it/OssPrezziSearch/ricerca/localita";
const ENERGY_URL = process.env.ENERGY_INDEX_URL || "https://energyindex.it/api/v1/today";
const REGIONS = Array.from({ length: 20 }, (_, i) => i + 1);
const FUEL_TYPES = [
  { key: "benzina", code: "1-x", label: "Benzina", min: 0.8, max: 4.5, unit: "€/L" },
  { key: "gasolio", code: "2-x", label: "Gasolio", min: 0.8, max: 4.5, unit: "€/L" },
  { key: "gpl", code: "3-x", label: "GPL", min: 0.2, max: 2.5, unit: "€/L" }
];
const now = new Date().toISOString();
const readPrevious = async () => {
  const parsed = JSON.parse(await readFile(OUTPUT, "utf8"));
  if (!parsed || typeof parsed !== "object" || !parsed.values || typeof parsed.values !== "object" || Array.isArray(parsed.values)) {
    throw new Error("dati-mercato.json precedente non valido: interrompo senza sovrascriverlo.");
  }
  return parsed;
};
const previous = await readPrevious();
const values = { ...(previous.values || {}) };
const valid = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;
const median = xs => { const a = xs.slice().sort((x,y)=>x-y), m=Math.floor(a.length/2); return a.length%2?a[m]:(a[m-1]+a[m])/2; };

function parseCsvRow(line) {
  const cells=[]; let value="", quoted=false;
  for(let i=0;i<line.length;i++){
    const ch=line[i];
    if(ch==='"' && line[i+1]==='"' && quoted){value+='"';i++;}
    else if(ch==='"') quoted=!quoted;
    else if(ch==="," && !quoted){cells.push(value);value="";}
    else value+=ch;
  }
  cells.push(value); return cells;
}
let fuelFeedLoaded=false;
try {
  const response=await fetch("https://optenergy.it/dati/carburanti-italia-giornaliero.csv",{
    headers:{accept:"text/csv,text/plain","user-agent":"RisparmioSubitoItaliaMarketBot/1.0"},
    signal:AbortSignal.timeout(25000)
  });
  if(!response.ok) throw new Error("CSV carburanti HTTP "+response.status);
  const csv=await response.text();
  const lines=csv.trim().split(/\r?\n/);
  const header=parseCsvRow(lines.shift()).map(x=>x.trim().toLowerCase());
  const ix={date:header.indexOf("giorno"),fuel:header.indexOf("carburante"),median:header.indexOf("mediana"),unit:header.indexOf("unita")};
  if(Object.values(ix).some(n=>n<0)) throw new Error("Intestazioni CSV non riconosciute");
  const latest={};
  const mapping={benzina:"benzina_self",gasolio:"gasolio_self",gpl:"gpl_servito"};
  for(const line of lines){
    const row=parseCsvRow(line);
    const day=row[ix.date],fuel=row[ix.fuel],price=Number(String(row[ix.median]).replace(",","."));
    if(!day || !valid(price,.2,4.5)) continue;
    for(const [key,expected] of Object.entries(mapping)){
      if(fuel!==expected) continue;
      if(!latest[key] || day>latest[key].date) latest[key]={date:day,value:price,unit:row[ix.unit]};
    }
  }
  for(const [key,item] of Object.entries(latest)){
    const age=(Date.now()-new Date(item.date+"T12:00:00Z").getTime())/86400000;
    if(!Number.isFinite(age)||age>7||age< -1) continue;
    values[key]={value:Number(item.value.toFixed(3)),previous_value:values[key]?.value==null?null:Number(values[key].value),
      unit:"€/L",source:"Elaborazione OptEnergy su dati MIMIT · IODL 2.0",
      source_url:"https://optenergy.it/dati/",official_source_url:"https://carburanti.mise.gov.it/OssPrezziSearch/",
      observations:null,updated_at:item.date,status:"ok",
      method:"Mediana nazionale giornaliera aggregata da dati MIMIT; serie elaborata da OptEnergy, non pubblicazione ufficiale del Ministero."};
  }
  fuelFeedLoaded=Object.keys(latest).filter(k=>values[k]?.status==="ok").length>=2;
  console.log("CSV giornaliero carburanti: ",Object.keys(latest).filter(k=>values[k]?.status==="ok").join(", ")||"nessun dato recente");
} catch(error) {
  console.warn("CSV aggregato non disponibile; provo l'endpoint MIMIT:",error.message);
}


function collectFuelRows(data, out = []) {
  if (!data || typeof data !== "object") return out;
  if (Array.isArray(data)) { for (const x of data) collectFuelRows(x, out); return out; }
  if (Array.isArray(data.carburanti)) {
    for (const f of data.carburanti) out.push({ ...f, station: data.name || data.nome || "" });
  }
  for (const [k,v] of Object.entries(data)) if (k !== "carburanti" && v && typeof v === "object") collectFuelRows(v, out);
  return out;
}
async function fetchFuelRegion(region, fuel) {
  const body = new URLSearchParams({ region: String(region), carb: fuel.code, ordPrice: "asc" });
  const response = await fetch(MIMIT_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded; charset=UTF-8", "accept": "application/json, text/plain, */*", "user-agent": "RisparmioSubitoItaliaMarketBot/1.0", "origin": "https://carburanti.mise.gov.it", "referer": "https://carburanti.mise.gov.it/ospzSearch/" },
    body, signal: AbortSignal.timeout(18000)
  });
  if (!response.ok) throw new Error("MIMIT HTTP " + response.status);
  const json = await response.json();
  return collectFuelRows(json);
}
if (!fuelFeedLoaded) {
for (const fuel of FUEL_TYPES) {
  const prices = [];
  for (const region of REGIONS) {
    try {
      const rows = await fetchFuelRegion(region, fuel);
      for (const row of rows) {
        const name = String(row.carb || row.carburante || "").toLowerCase();
        if (name && !name.includes(fuel.label.toLowerCase())) continue;
        if (row.isSelf !== undefined && String(row.isSelf) !== "1") continue;
        const price = Number(String(row.prezzo || row.price || "").replace(",", "."));
        if (valid(price, fuel.min, fuel.max)) prices.push(price);
      }
    } catch (error) {
      console.warn("MIMIT regione", region, fuel.label, error.message);
    }
  }
  if (prices.length >= 10) {
    const value = Number(median(prices).toFixed(3));
    values[fuel.key] = { value, previous_value: values[fuel.key]?.value == null ? null : Number(values[fuel.key].value), unit: fuel.unit, source: "MIMIT · Osservaprezzi carburanti", source_url: "https://carburanti.mise.gov.it/ospzSearch/", observations: prices.length, updated_at: now, status: "ok", method: "Mediana dei prezzi self-service comunicati dagli impianti, aggregata sulle regioni disponibili." };
  } else {
    console.warn("Campione insufficiente per", fuel.label, ":", prices.length, "prezzi; mantengo il valore precedente.");
    if (values[fuel.key]) values[fuel.key] = { ...values[fuel.key], status: "stale" };
  }
}
}
try {
  const response = await fetch(ENERGY_URL, { headers: { accept: "application/json", "user-agent": "RisparmioSubitoItaliaMarketBot/1.0" }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Energy Index HTTP " + response.status);
  const data = await response.json();
  const indexes = data.values || data;
  for (const [key, label, min, max, unit] of [
    ["PUN", "pun", 0.01, 2, "€/kWh"],
    ["PSV", "psv", 0.005, 2, "€/kWh"]
  ]) {
    const raw = indexes[key] || indexes[key.toLowerCase()];
    const n = Number(raw?.value);
    if (valid(n, min, max)) {
      values[label] = { value: Number(n.toFixed(5)), previous_value: values[label]?.value == null ? null : Number(values[label].value), unit, source: "GME via Energy Index (API pubblica)", source_url: "https://energyindex.it/it/api", updated_at: raw.date || now, status: "ok", method: "Indice di mercato all'ingrosso; non equivale alla tariffa domestica finale." };
    } else if (values[label]) values[label] = { ...values[label], status: "stale" };
  }
} catch (error) {
  console.warn("Indici PUN/PSV non aggiornati:", error.message);
}
const successCount = Object.values(values).filter(x => x?.status === "ok").length;
if (successCount === 0) {
  console.warn("Nessuna fonte ha restituito dati validi: dati-mercato.json precedente preservato.");
  process.exit(0);
}
const output = {
  schema_version: 1,
  updated_at: now,
  status: successCount === Object.keys(values).length ? "ok" : successCount ? "partial" : "stale",
  note: "Valori di mercato indicativi. Prezzi carburanti da comunicazioni MIMIT; indici PUN/PSV tramite API pubblica Energy Index con attribuzione GME. Il PUN/PSV non è la tariffa finale al cliente.",
  values
};
const changed = Object.keys(values).some(key => Number(values[key]?.value) !== Number(previous.values?.[key]?.value) || values[key]?.unit !== previous.values?.[key]?.unit || values[key]?.source !== previous.values?.[key]?.source || values[key]?.status !== previous.values?.[key]?.status || values[key]?.updated_at !== previous.values?.[key]?.updated_at);
if (changed || !previous.updated_at) {
  await writeFile(OUTPUT, JSON.stringify(output, null, 2) + "\n");
  console.log("dati-mercato.json scritto; valori aggiornati:", successCount, "/", Object.keys(values).length);
} else {
  console.log("Nessuna variazione numerica: file lasciato invariato.");
}
