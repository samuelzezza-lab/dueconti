const MAX_BYTES=20*1024*1024;
const USER_AGENT="RadarItaliaDataBot/1.0 (+https://radar-italia.it/metodo)";
function allowed(host:string,domains:string[]){return domains.some(d=>host===d||host.endsWith("."+d));}
export async function fetchOfficialFeed(urlText:string,domains:string[]){
 const url=new URL(urlText);
 if(url.protocol!=="https:"||!allowed(url.hostname,domains))throw new Error("URL non HTTPS o dominio fuori allowlist.");
 const robotsUrl=new URL("/robots.txt",url.origin);
 const robots=await fetch(robotsUrl,{headers:{"user-agent":USER_AGENT},signal:AbortSignal.timeout(10000),redirect:"error"});
 let delayMs=1200;
 if(robots.ok){
  const lines=(await robots.text()).split(/\r?\n/);let applies=false;
  for(const raw of lines){const line=raw.trim();if(!line||line.startsWith("#"))continue;const i=line.indexOf(":");if(i<0)continue;const k=line.slice(0,i).trim().toLowerCase(),v=line.slice(i+1).trim();
   if(k==="user-agent"){applies=v==="*"||v.toLowerCase()==="radaritaliadataBot".toLowerCase();continue;}
   if(applies&&k==="disallow"&&v&&(url.pathname===v||url.pathname.startsWith(v)))throw new Error("Percorso vietato da robots.txt.");
   if(applies&&k==="crawl-delay"){const seconds=Number(v);if(Number.isFinite(seconds)&&seconds>=0)delayMs=Math.max(delayMs,seconds*1000);}
  }
 }else if(robots.status!==404)throw new Error("robots.txt non verificabile: watcher sospeso.");
 await new Promise(resolve=>setTimeout(resolve,delayMs));
 const response=await fetch(url,{headers:{"user-agent":USER_AGENT,accept:"application/json, text/csv;q=0.9"},signal:AbortSignal.timeout(30000),redirect:"error",cache:"no-store"});
 if(!response.ok)throw new Error("Fonte non disponibile: HTTP "+response.status);
 const contentType=(response.headers.get("content-type")||"").toLowerCase();
 if(!(contentType.includes("json")||contentType.includes("csv")||contentType.includes("text/plain")))throw new Error("Formato non ammesso: solo feed JSON/CSV, niente HTML o PDF.");
 const bytes=new Uint8Array(await response.arrayBuffer());if(bytes.byteLength>MAX_BYTES)throw new Error("Feed oltre 20 MB.");
 return {text:new TextDecoder().decode(bytes),contentType,etag:response.headers.get("etag"),lastModified:response.headers.get("last-modified")};
}
