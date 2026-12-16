import {createHash} from "node:crypto";

const base=process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!base||!key)throw new Error("Configurazione Supabase server mancante.");
const headers={apikey:key,authorization:"Bearer "+key,"content-type":"application/json"};
const agent="PrezzoSpesa-AuthorizedPriceMonitor/1.0 (https://prezzospesa.it)";
const wait=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
type Site={id:string;operatore_id:string;categoria:string;dominio:string;url_sitemap:string;fonte_id:string;intervallo_minuti:number;ultimo_scan:string|null;fonte:{id:string;stato:string;riuso_commerciale:string;licenza:string|null}};
type Candidate={sito_id:string;operatore_id:string;categoria:string;pagina_url:string;nome_servizio:string;prezzo:number|null;prezzo_min:number|null;prezzo_max:number|null;valuta:string;disponibilita_testo:string|null;rilevato_il:string;fingerprint:string;dati_originali:Record<string,unknown>;stato:"da_verificare"};

async function rest(path:string,init?:RequestInit){
 const r=await fetch(base+"/rest/v1/"+path,{...init,headers:{...headers,...(init?.headers||{})},cache:"no-store"});
 const body=await r.text();if(!r.ok)throw new Error("Supabase HTTP "+r.status+": "+body.slice(0,400));return body?JSON.parse(body):null;
}
function hostOf(value:string){const u=new URL(value);if(u.protocol!=="https:")throw new Error("Sono ammessi solo URL HTTPS.");return u.hostname.toLowerCase();}
function allowedHost(url:string,domain:string){const h=hostOf(url),d=domain.toLowerCase().replace(/^www\./,"");return h===d||h==="www."+d;}
async function getText(url:string,domain:string,maxBytes=3_000_000){
 if(!allowedHost(url,domain))throw new Error("URL fuori dal dominio autorizzato.");
 const r=await fetch(url,{headers:{"user-agent":agent,accept:"text/html,application/xml,text/xml"},redirect:"error",signal:AbortSignal.timeout(20000),cache:"no-store"});
 if(!r.ok)throw new Error("HTTP "+r.status+" su "+url);
 const type=(r.headers.get("content-type")||"").toLowerCase();
 if(!(type.includes("html")||type.includes("xml")||type.includes("text/plain")))throw new Error("Content-Type non ammesso: "+type);
 const text=await r.text();if(new TextEncoder().encode(text).byteLength>maxBytes)throw new Error("Pagina oltre il limite consentito.");
 return {text,type};
}
async function robotsAllows(url:string,domain:string){
 const origin=new URL(url).origin;
 const r=await fetch(origin+"/robots.txt",{headers:{"user-agent":agent},redirect:"error",signal:AbortSignal.timeout(10000),cache:"no-store"});
 if(r.status===404)return true;
 if(!r.ok)throw new Error("robots.txt non verificabile: scansione sospesa.");
 const path=new URL(url).pathname,lines=(await r.text()).split(/\r?\n/);let active=false,disallow:string[]=[];
 for(const raw of lines){const line=raw.split("#")[0].trim();if(!line)continue;const i=line.indexOf(":");if(i<0)continue;const k=line.slice(0,i).trim().toLowerCase(),v=line.slice(i+1).trim();
  if(k==="user-agent"){active=v==="*"||v.toLowerCase()==="prezzospesa-authorizedpricemonitor";continue;}
  if(active&&k==="disallow"&&v)disallow.push(v);
 }
 return !disallow.some(rule=>path.startsWith(rule));
}
function xmlLocs(xml:string){return [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map(m=>m[1].trim().replace(/&amp;/g,"&"));}
async function sitemapPages(site:Site){
 if(!await robotsAllows(site.url_sitemap,site.dominio))throw new Error("Sitemap bloccata da robots.txt.");
 const first=await getText(site.url_sitemap,site.dominio,5_000_000);
 let locs=xmlLocs(first.text);
 if(first.text.includes("<sitemapindex")){const children=locs.slice(0,5);locs=[];for(const child of children){if(!await robotsAllows(child,site.dominio))continue;const r=await getText(child,site.dominio,5_000_000);locs.push(...xmlLocs(r.text));await wait(1000);}}
 return [...new Set(locs.filter(u=>{try{return allowedHost(u,site.dominio)&&!u.endsWith(".xml");}catch{return false;}}))].slice(0,30);
}
function numberValue(value:unknown):number|null{if(typeof value==="number"&&Number.isFinite(value)&&value>=0)return value;if(typeof value==="string"){const n=Number(value.replace(",", "."));if(Number.isFinite(n)&&n>=0)return n;}return null;}
function collectOffers(value:unknown,out:Record<string,unknown>[]=[]):Record<string,unknown>[] {
 if(Array.isArray(value)){for(const v of value)collectOffers(v,out);return out;}
 if(!value||typeof value!=="object")return out;
 const obj=value as Record<string,unknown>,types=Array.isArray(obj["@type"])?obj["@type"].map(String):[String(obj["@type"]||"")];
 if(types.some(t=>t==="Offer"||t==="AggregateOffer"))out.push(obj);
 for(const [k,v] of Object.entries(obj)){if(k!=="offers")collectOffers(v,out);else collectOffers(v,out);}
 return out;
}
function extractJsonLd(html:string,pageUrl:string,site:Site):Candidate[]{
 const blocks=[...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
 const found=new Map<string,Candidate>();
 for(const block of blocks){let parsed:unknown;try{parsed=JSON.parse(block[1].trim());}catch{continue;}
  for(const offer of collectOffers(parsed)){
   const price=numberValue(offer.price),priceMin=numberValue(offer.lowPrice),priceMax=numberValue(offer.highPrice);
   const specification=offer.priceSpecification&&typeof offer.priceSpecification==="object"?offer.priceSpecification as Record<string,unknown>:{};
   const actualPrice=price??numberValue(specification.price);
   const item=offer.itemOffered&&typeof offer.itemOffered==="object"?offer.itemOffered as Record<string,unknown>:{};
   const name=String(item.name||offer.name||"").trim();
   const currency=String(offer.priceCurrency||specification.priceCurrency||"EUR").toUpperCase();
   if(!name||currency!=="EUR"||(actualPrice===null&&priceMin===null&&priceMax===null))continue;
   const availability=typeof offer.availability==="string"?offer.availability:null;
   const keyText=[pageUrl,name,actualPrice,priceMin,priceMax,currency].join("|");
   const fingerprint=createHash("sha256").update(site.id+"|"+keyText).digest("hex");
   found.set(fingerprint,{sito_id:site.id,operatore_id:site.operatore_id,categoria:site.categoria,pagina_url:pageUrl,nome_servizio:name,prezzo:actualPrice,prezzo_min:priceMin,prezzo_max:priceMax,valuta:currency,disponibilita_testo:availability,rilevato_il:new Date().toISOString(),fingerprint,dati_originali:offer,stato:"da_verificare"});
  }
 }
 return [...found.values()];
}
async function main(){
 const sites=await rest("radar_siti_autorizzati?attivo=eq.true&autorizzazione_acquisizione=eq.true&riuso_commerciale=eq.true&select=id,operatore_id,categoria,dominio,url_sitemap,fonte_id,intervallo_minuti,ultimo_scan,fonte:fonti(id,stato,riuso_commerciale,licenza)&limit=50") as Site[];
 let checked=0,pagesRead=0,offersFound=0,errors=0;
 for(const site of sites){
  try{
   if(!site.fonte||site.fonte.stato!=="verificata"||site.fonte.riuso_commerciale!=="consentito"||!site.fonte.licenza)throw new Error("Fonte o licenza non approvata.");
   if(site.ultimo_scan&&Date.now()-new Date(site.ultimo_scan).getTime()<site.intervallo_minuti*60000)continue;
   hostOf(site.url_sitemap);
   const pages=await sitemapPages(site);let found:Candidate[]=[];
   for(const page of pages){if(!await robotsAllows(page,site.dominio))continue;const {text}=await getText(page,site.dominio);found.push(...extractJsonLd(text,page,site));pagesRead++;await wait(1000);}
   for(let i=0;i<found.length;i+=250){const chunk=found.slice(i,i+250);await rest("radar_prezzi_candidati?on_conflict=fingerprint",{method:"POST",headers:{prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(chunk)});}
   offersFound+=found.length;checked++;
   await rest("radar_siti_autorizzati?id=eq."+encodeURIComponent(site.id),{method:"PATCH",headers:{prefer:"return=minimal"},body:JSON.stringify({ultimo_scan:new Date().toISOString(),ultimo_esito:"completato",ultimo_errore:null})});
   console.log(JSON.stringify({site:site.dominio,pages:pages.length,priceCandidates:found.length}));
  }catch(error){errors++;const message=error instanceof Error?error.message:String(error);await rest("radar_siti_autorizzati?id=eq."+encodeURIComponent(site.id),{method:"PATCH",headers:{prefer:"return=minimal"},body:JSON.stringify({ultimo_scan:new Date().toISOString(),ultimo_esito:"fallito",ultimo_errore:message.slice(0,500)})}).catch(()=>{});console.error(site.dominio,message);}
 }
 console.log(JSON.stringify({sites:sites.length,checked,pagesRead,offersFound,errors}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
