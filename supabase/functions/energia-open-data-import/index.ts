import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const OPEN_DATA_PAGE = "https://www.ilportaleofferte.it/portaleOfferte/it/open-data.page";
const HOST = "www.ilportaleofferte.it";
const HEADERS = { "User-Agent": "RadarItalia/1.0 (+https://github.com/samuelzezza-lab/dueconti)", Accept: "text/html,application/xml" };
const timedFetch: typeof fetch = (input, init = {}) => fetch(input, { ...init, signal: AbortSignal.timeout(30000) });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });

function decodeXml(value: string): string {
  return value.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,"&")
    .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).trim();
}
function block(xml: string, tag: string): string | null {
  const safe = tag.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  const match = xml.match(new RegExp("<(?:[\\w.-]+:)?"+safe+"\\b[^>]*>([\\s\\S]*?)</(?:[\\w.-]+:)?"+safe+"\\s*>","i"));
  return match?.[1] ?? null;
}
function allBlocks(xml: string, tag: string): string[] {
  const safe = tag.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  const regex = new RegExp("<(?:[\\w.-]+:)?"+safe+"\\b[^>]*>([\\s\\S]*?)</(?:[\\w.-]+:)?"+safe+"\\s*>","gi");
  return [...xml.matchAll(regex)].map((m)=>m[1]);
}
function value(xml: string, path: string): string | null {
  let current: string | null = xml;
  for (const tag of path.split("/")) current = current === null ? null : block(current,tag);
  if (current === null) return null;
  const text = current.replace(/<[^>]+>/g," ").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").trim();
  return text ? decodeXml(text) : null;
}
function values(xml: string, path: string): string[] {
  const parts=path.split("/");
  const leaf=parts.pop()!;
  let parent: string | null=xml;
  for(const tag of parts) parent=parent===null?null:block(parent,tag);
  return parent===null?[]:allBlocks(parent,leaf).map(x=>decodeXml(x.replace(/<[^>]+>/g," ").trim())).filter(Boolean);
}
function numberValue(xml:string,path:string):number|null {
  const v=value(xml,path); if(!v) return null;
  const n=Number(v.replace(",", ".")); return Number.isFinite(n)?n:null;
}
function dateValue(v:string|null):string|null {
  if(!v)return null;
  const m=v.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:_(\d{2}):(\d{2}):(\d{2}))?$/);
  if(!m)return null;
  const d=new Date(Date.UTC(Number(m[3]),Number(m[2])-1,Number(m[1]),Number(m[4]??0),Number(m[5]??0),Number(m[6]??0)));
  return Number.isNaN(d.getTime())?null:d.toISOString();
}
function sha256(bytes:Uint8Array):Promise<string> {
  return crypto.subtle.digest("SHA-256",bytes).then((hash)=>[...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,"0")).join(""));
}
function components(xml:string) {
  return allBlocks(xml,"ComponenteImpresa").map(comp=>({
    nome:value(comp,"NOME"), descrizione:value(comp,"DESCRIZIONE"), tipologia:value(comp,"TIPOLOGIA"), macroarea:value(comp,"MACROAREA"),
    prezzi:allBlocks(comp,"IntervalloPrezzi").map(p=>({
      fascia:value(p,"FASCIA_COMPONENTE"), prezzo:numberValue(p,"PREZZO"), unita:value(p,"UNITA_MISURA"),
      consumo_da:numberValue(p,"CONSUMO_DA"), consumo_a:numberValue(p,"CONSUMO_A"), tipo_prezzo:value(p,"TIPO_PREZZO"),
      periodo: block(p,"PeriodoValidita") ? { durata_mesi:numberValue(block(p,"PeriodoValidita")!,"DURATA"), valido_fino:value(block(p,"PeriodoValidita")!,"VALIDO_FINO"), mesi:values(block(p,"PeriodoValidita")!,"MESE_VALIDITA") } : null
    }))
  }));
}
function normalizeOffer(xml:string,commodity:"E"|"G"|"D",sourceDate:string,sourceUrl:string,checksum:string,sourceId:string) {
  const detail=block(xml,"DettaglioOfferta") ?? "";
  const zones=block(xml,"ZoneOfferta") ?? "";
  const contacts=block(detail,"Contatti") ?? "";
  const start=dateValue(value(xml,"ValiditaOfferta/DATA_INIZIO"));
  const end=dateValue(value(xml,"ValiditaOfferta/DATA_FINE"));
  return {
    commodity,
    codice_offerta:value(xml,"IdentificativiOfferta/COD_OFFERTA"),
    partita_iva_venditore:value(xml,"IdentificativiOfferta/PIVA_UTENTE"),
    nome_offerta:value(detail,"NOME_OFFERTA"),
    tipo_cliente:value(detail,"TIPO_CLIENTE"),
    tipo_prezzo:value(detail,"TIPO_OFFERTA"),
    data_inizio:start,
    data_fine:end,
    durata_mesi:numberValue(detail,"DURATA"),
    sottoscrivibile_singolarmente:value(detail,"OFFERTA_SINGOLA") !== "NO",
    zone:{regioni:values(zones,"REGIONE"),province:values(zones,"PROVINCIA"),comuni:values(zones,"COMUNE")},
    componenti:components(xml),
    indici:allBlocks(xml,"RiferimentiPrezzoEnergia").map(x=>({codice:value(x,"IDX_PREZZO_ENERGIA"),coefficiente:numberValue(x,"COEFFICIENTE"),fascia:value(x,"FASCIA_PREZZO")})),
    condizioni:allBlocks(xml,"CondizioniContrattuali").map(x=>({tipologia:value(x,"TIPOLOGIA_CONDIZIONE"),descrizione:value(x,"DESCRIZIONE"),limitante:value(x,"LIMITANTE")==="01"})),
    sconti:allBlocks(xml,"Sconto").map(x=>({nome:value(x,"NOME"),descrizione:value(x,"DESCRIZIONE"),validita:value(x,"VALIDITA"),condizioni:allBlocks(x,"Condizione").map(c=>({codice:value(c,"CONDIZIONE_APPLICAZIONE"),descrizione:value(c,"DESCRIZIONE_CONDIZIONE")}))})),
    contatti:{telefono:value(contacts,"TELEFONO"),sito:value(contacts,"URL_SITO_VENDITORE"),pagina_offerta:value(contacts,"URL_OFFERTA")},
    data_fonte:sourceDate,fonte_url:sourceUrl,checksum_file:checksum,fonte_id:sourceId
  };
}
async function fetchFile(url:string):Promise<{text:string;bytes:Uint8Array}> {
  const parsed=new URL(url);
  if(parsed.protocol!=="https:"||parsed.hostname!==HOST)throw new Error("URL fonte non autorizzato");
  const response=await fetch(url,{headers:HEADERS,redirect:"error",signal:AbortSignal.timeout(90000)});
  if(!response.ok)throw new Error("Download fonte fallito HTTP "+response.status);
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes.length>100_000_000)throw new Error("File open data oltre il limite di 100 MB");
  return {text:new TextDecoder("utf-8").decode(bytes),bytes};
}
Deno.serve(async(req)=>{
  if(req.method!=="POST")return json({error:"Metodo non consentito"},405);
  const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!key)return json({error:"Configurazione backend mancante"},503);
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:timedFetch}});
  try {
    const {data:source,error:sourceError}=await db.from("fonti").select("id,riuso_commerciale,licenza").eq("ente","ARERA / Acquirente Unico").eq("titolo","Portale Offerte — offerte elettricità e gas").single();
    if(sourceError||!source||source.riuso_commerciale!=="consentito"||!String(source.licenza).includes("CC-BY-4.0")) throw new Error("Fonte ARERA non registrata con riuso CC-BY 4.0 autorizzato.");
    const page=await fetch(OPEN_DATA_PAGE,{headers:HEADERS,redirect:"error",signal:AbortSignal.timeout(20000)});
    if(!page.ok)throw new Error("Pagina Open Data non disponibile HTTP "+page.status);
    const html=await page.text();
    const files:Array<{commodity:"E"|"G"|"D";date:string;url:string}>=[];
    const linkRegex=/href=["']([^"']*PO_Offerte_([EGD])_MLIBERO_(\d{8})\.xml)["']/gi;
    for(const match of html.matchAll(linkRegex)){
      const target=new URL(match[1],OPEN_DATA_PAGE);
      if(target.protocol!=="https:"||target.hostname!==HOST)continue;
      files.push({commodity:match[2] as "E"|"G"|"D",date:match[3],url:target.toString()});
    }
    const latest=new Map<string,typeof files[number]>();
    for(const f of files){const prior=latest.get(f.commodity);if(!prior||f.date>prior.date)latest.set(f.commodity,f);}
    const selected=[...latest.values()];
    if(!selected.length)throw new Error("Nessun link XML del mercato libero trovato nella pagina Open Data");
    const newest=selected.reduce((a,b)=>a.date>b.date?a:b).date;
    const sourceDay=new Date(Date.UTC(Number(newest.slice(0,4)),Number(newest.slice(4,6))-1,Number(newest.slice(6,8))));
    const ageDays=Math.floor((Date.now()-sourceDay.getTime())/86400000);
    if(ageDays<0||ageDays>30)return json({status:"stale_source",source_date:newest,age_days:ageDays,imported:0,message:"Nessun dato pubblicato negli ultimi 30 giorni: nessuna offerta viene presentata come corrente."});
    let total=0;const details=[];
    for(const f of selected){
      const downloaded=await fetchFile(f.url);
      const checksum=await sha256(downloaded.bytes);
      const offerBlocks=allBlocks(downloaded.text,"offerta");
      if(!offerBlocks.length)throw new Error("XML senza nodi offerta per "+f.commodity);
      const rows=offerBlocks.map(x=>normalizeOffer(x,f.commodity,f.date.slice(0,4)+"-"+f.date.slice(4,6)+"-"+f.date.slice(6,8),f.url,checksum,source.id))
        .filter(x=>x.codice_offerta&&x.partita_iva_venditore);
      for(let i=0;i<rows.length;i+=200){
        const {error}=await db.from("energia_offerte_open_data").upsert(rows.slice(i,i+200),{onConflict:"commodity,codice_offerta,partita_iva_venditore,data_fonte"});
        if(error)throw new Error("Scrittura offerte "+f.commodity+": "+error.message);
      }
      total+=rows.length;details.push({commodity:f.commodity,date:f.date,read:offerBlocks.length,stored:rows.length,checksum});
    }
    return json({status:"ok",source_date:newest,imported:total,files:details,license:"CC-BY-4.0",attribution:"Fonte: Portale Offerte — ARERA / Acquirente Unico"});
  }catch(error){return json({error:error instanceof Error?error.message:"Errore importazione"},500);}
});
