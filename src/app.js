const API_BASE="/api/offers";
const OPEN_PRICES_API="/api/open-prices";
const $=(s,r=document)=>r.querySelector(s);
const listKey="spesameno-list-v1";
const cityKey="spesameno-city-v1";
const userPriceKey="spesafacile-user-prices-v1";
const state={list:loadList(),toastTimer:null,comparing:false,lastOffers:[],lastQuery:'',lastCity:'',lastData:{}};
function safeText(value,max=180){return String(value??"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/[<>]/g,"").replace(/\s+/g," ").trim().slice(0,max)}
function validSearch(value,min,max){const raw=String(value??"");const clean=safeText(raw,max);return clean.length>=min&&!/[<>]/.test(raw)?clean:""}
function loadList(){try{const v=JSON.parse(localStorage.getItem(listKey)||"[]");return Array.isArray(v)?v.filter(x=>x&&typeof x.name==="string").slice(0,100).map(x=>({id:safeText(x.id,80)||String(Date.now()),name:safeText(x.name,90),quantity:Math.max(1,Math.min(99,Number.isFinite(Number(x.quantity))?Number(x.quantity):1)),checked:x.checked===true})).filter(x=>x.name):[]}catch{return[]}}
function saveList(){try{localStorage.setItem(listKey,JSON.stringify(state.list))}catch{}}
function toast(message){const el=$("#toast");if(!el)return;el.textContent=message;el.classList.add("show");clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.remove("show"),2400)}
function addItem(name){const clean=safeText(name,90);if(!clean)return;if(state.list.some(x=>x.name.toLocaleLowerCase("it")===clean.toLocaleLowerCase("it"))){toast("Questo prodotto è già nel carrello.");return}state.list.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random(),name:clean,quantity:1,checked:false});saveList();renderList();toast("Aggiunto al carrello.")}
function renderList(){
 const root=$("#shopping-list"),count=$("#list-count"),side=$("#sidebar-list-count");
 if(side)side.textContent=String(state.list.length);
 if(!root||!count)return;
 count.textContent=state.list.length+(state.list.length===1?" prodotto":" prodotti");
 root.replaceChildren();
 if(!state.list.length){const li=document.createElement("li");li.className="list-empty";li.textContent="Il carrello è vuoto. Cerca un prodotto e aggiungilo.";root.append(li);return}
 state.list.forEach(item=>{
  const li=document.createElement("li"),label=document.createElement("label"),check=document.createElement("input"),name=document.createElement("span"),qty=document.createElement("input"),remove=document.createElement("button"),tools=document.createElement("div");
  li.className="basket-item";check.type="checkbox";check.checked=!!item.checked;check.setAttribute("aria-label","Segna "+item.name+" come già acquistato");
  check.addEventListener("change",()=>{item.checked=check.checked;saveList();renderList()});
  name.textContent=item.name;if(item.checked)label.classList.add("checked");label.append(check,name);
  tools.className="basket-item-tools";qty.type="number";qty.min="1";qty.max="99";qty.value=String(item.quantity||1);qty.setAttribute("aria-label","Quantità per "+item.name);
  qty.addEventListener("change",()=>{item.quantity=Math.max(1,Math.min(99,Number(qty.value)||1));saveList();renderList()});
  remove.type="button";remove.className="remove-item";remove.textContent="×";remove.setAttribute("aria-label","Rimuovi "+item.name);
  remove.addEventListener("click",()=>{state.list=state.list.filter(x=>x.id!==item.id);saveList();renderList()});
  tools.append(qty,remove);li.append(label,tools);root.append(li);
 });
}
async function fetchOpenPricesFallback(query,city){
 try{
  const url=new URL(OPEN_PRICES_API,location.origin);url.searchParams.set("query",query);if(city)url.searchParams.set("city",city);
  const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(8500)});
  if(!response.ok||!response.headers.get("content-type")?.includes("application/json"))return null;
  const data=await response.json(),price=data?.normal_price,date=String(price?.date||"");
  const parsed=/^\d{4}-\d{2}-\d{2}$/.test(date)?Date.parse(date+"T00:00:00Z"):NaN;
  if(!price||typeof price!=="object"||!Number.isFinite(Number(price.price))||Number(price.price)<=0||price.currency!=="EUR"||
     !Number.isFinite(parsed)||parsed>Date.now()||parsed<Date.now()-365*86400000||price.source!=="Open Prices")return null;
  return data;
 }catch{return null}
}
function getItems(data){if(Array.isArray(data))return data.slice(0,100).filter(x=>x&&typeof x==="object"&&!Array.isArray(x));if(!data||typeof data!=="object"||Array.isArray(data))return[];for(const k of ["offers","results","items","data"]){if(Array.isArray(data[k]))return data[k].slice(0,100).filter(x=>x&&typeof x==="object"&&!Array.isArray(x));if(data[k]&&Array.isArray(data[k].offers))return data[k].offers.slice(0,100).filter(x=>x&&typeof x==="object"&&!Array.isArray(x))}return[]}
function val(o,keys){for(const k of keys)if(o?.[k]!==undefined&&o[k]!==null&&o[k]!=="")return o[k];return""}
function parsePrice(v){if(typeof v==="number")return Number.isFinite(v)?v:null;if(typeof v!=="string")return null;let s=v.replace(/[^0-9,.-]/g,"");if(!s)return null;if(s.includes(",")&&s.includes("."))s=s.replace(/\./g,"").replace(",",".");else if(s.includes(","))s=s.replace(",",".");const n=Number(s);return Number.isFinite(n)&&n>=0&&n<=100000?n:null}
function userPriceRecords(){
 try{const rows=JSON.parse(localStorage.getItem(userPriceKey)||"[]");if(!Array.isArray(rows))return[];const cutoff=Date.now()-30*24*60*60*1000;return rows.filter(x=>x&&typeof x==="object"&&Number.isFinite(Number(x.price))&&Number(x.price)>0&&Number(x.price)<=10000&&Number.isFinite(Date.parse(x.createdAt))&&Date.parse(x.createdAt)>=cutoff).slice(-200)}catch{return[]}
}
function saveUserPrice(product,city,retailer,rawPrice,source="manual",rawFormat=""){
 const name=safeText(product,90),area=safeText(city,60),store=safeText(retailer,100),format=safeText(rawFormat,80),price=Number(String(rawPrice).replace(",","."));
 if(name.length<2||(area&&area.length<2)||/[<>]/.test(String(product)+String(city)+String(retailer)+String(rawFormat))||!Number.isFinite(price)||price<=0||price>10000||!/^\d{1,5}(?:[.,]\d{1,2})?$/.test(String(rawPrice).trim()))return false;
 const record={product:name,productKey:normalizeProductText(name),city:area,cityKey:normalizeProductText(area),retailer:store,retailerKey:normalizeProductText(store)||"__senza_insegna__",format,price:Math.round(price*100)/100,source:source==="reported"?"reported":"manual",createdAt:new Date().toISOString()};
 const rows=userPriceRecords().filter(x=>!(x.productKey===record.productKey&&x.cityKey===record.cityKey&&(x.retailerKey||"__senza_insegna__")===record.retailerKey));
 rows.push(record);
 try{localStorage.setItem(userPriceKey,JSON.stringify(rows.slice(-200)));return true}catch{return false}
}
function getSavedUserPrice(product,city){
 const p=normalizeProductText(product),c=normalizeProductText(city);
 return userPriceRecords().filter(x=>x.productKey===p&&x.cityKey===c).sort((a,b)=>a.price-b.price||Date.parse(b.createdAt)-Date.parse(a.createdAt))[0]||null;
}
function userPriceDate(value){return new Intl.DateTimeFormat("it-IT",{day:"2-digit",month:"2-digit",year:"numeric"}).format(new Date(value))}
function money(v){const n=typeof v==="number"?v:parsePrice(v);return n===null?"Prezzo non indicato":new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(n)}
function parseUnitMeasure(size){
 const text=String(size??"").toLocaleLowerCase("it").replace(/,/g,".").replace(/×/g,"x").replace(/\s+/g," ").trim();
 if(!text||text.length>120||/-\s*\d/.test(text))return null;
 let m=text.match(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*(kg|chilogrammi?|gr|g|lt|litri?|ml|millilitri?|l)\b/i),amount,unit;
 if(m){amount=Number(m[1])*Number(m[2]);unit=m[3].toLowerCase()}else{
  m=text.match(/(\d+(?:\.\d+)?)\s*(kg|chilogrammi?|gr|g|lt|litri?|ml|millilitri?|l)\b/i);
  if(m){amount=Number(m[1]);unit=m[2].toLowerCase()}else{
   m=text.match(/(\d+(?:\.\d+)?)\s*(pezzi?|pz|unit[aà])\b/i);
   if(!m)return null;amount=Number(m[1]);unit="pz";
  }
 }
 if(!Number.isFinite(amount)||amount<=0||amount>1000000)return null;
 if(["g","gr"].includes(unit)){amount/=1000;unit="kg"}
 else if(["ml","millilitro","millilitri"].includes(unit)){amount/=1000;unit="l"}
 else if(["lt","litro","litri"].includes(unit))unit="l";
 else if(["chilogrammo","chilogrammi"].includes(unit))unit="kg";
 else if(["pezzo","pezzi","unità"].includes(unit))unit="pz";
 return {amount,unit};
}
function unitPriceInfo(item){
 const size=val(item,["size","format","formatted_size","weight","volume","quantity_description"]);
 const measure=parseUnitMeasure(size),price=parsePrice(val(item,["price_eur","price","offer_price","current_price","amount","bestPrice"]));
 if(!measure||price===null||price<=0||!Number.isFinite(price/measure.amount))return null;
 return {amount:measure.amount,unit:measure.unit,price:price/measure.amount};
}
function isBetterBasketOffer(candidate,current){
 if(!current)return true;
 const comparable=current.unitInfo&&candidate.unitInfo&&current.unitInfo.unit===candidate.unitInfo.unit;
 return comparable?candidate.unitInfo.price<current.unitInfo.price:candidate.price<current.price;
}
function formatUnitPrice(info){
 return info&&Number.isFinite(info.price)&&info.price>0?money(info.price)+"/"+(info.unit==="pz"?"pezzo":info.unit):"";
}
function bestUnitOffers(entries){
 const priced=entries.map(item=>({item,info:unitPriceInfo(item)})).filter(row=>row.info),dimensions=[...new Set(priced.map(row=>row.info.unit))],best=new Set();
 for(const dimension of dimensions){const same=priced.filter(row=>row.info.unit===dimension);if(same.length<2)continue;const minimum=Math.min(...same.map(row=>row.info.price));same.filter(row=>Math.abs(row.info.price-minimum)<0.000001).forEach(row=>best.add(row.item))}
 return {best,hasIncomparable:dimensions.length>1};
}
function normalizeProductText(value){return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("it").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ")}
function offerName(item){return String(val(item,["name","product_name","title","product","description"])||"")}
function classifyOfferMatch(item,query){
 const q=normalizeProductText(query),name=normalizeProductText(offerName(item));
 if(!q||!name)return "other";
 const escaped=q.replace(/[.*+?^\${}()|[\]\\]/g,"\\$&").replace(/\s+/g,"\\s+");
 const exact=new RegExp("(^|\\b)"+escaped+"($|\\b)","i");
 if(!exact.test(name))return "other";
 const category=normalizeProductText(val(item,["category","category_name","department","family","product_category"])||"");
 const foodQuery=/\b(caffe|caffe macinato|caffe in grani|arance|arancia|uva|mele|pere|banane|fragole|pomodori|patate|carote|insalata)\b/.test(q);
 if(foodQuery){
  const nonFoodObject=/\b(tazzin[ae]|tazzinette|tazze|bicchier[ei]|ciotol[ae]|scodelle|piatt[io]|stoviglie|posate|vasi|contenitori|arredamento|decorazioni|decorazione|tovagli[ae]|tovaglioli|portacandele|soprammobili|cuscini|tessili|profum[oi]|deodoranti|detergenti|shampoo|saponi|creme|cosmetici|candela|candele|diffusori|accessori)\b/;
  const flavorOrColor=/(?:\bcolor[ei]?\s+|\bcolore\s+|\bprofumo\s+di\s+|\bal\s+profumo\s+di\s+|\bgusto\s+|\baroma\s+)(?:uva|arancia|arance|caffe)\b/;
  if(nonFoodObject.test(name)||flavorOrColor.test(name))return "other";
  if(/\b(arance|arancia)\b/.test(q)&&/\b(aranciata|bibita|gassata|soft drink|soda|succo|nettare)\b/.test(name))return "other";
  if(/\buva\b/.test(q)&&/\b(color|colore|polvere|malva)\b/.test(name))return "other";
  if(/\bcaffe\b/.test(q)&&/\b(tazzina|tazza|macchina da caffe|moka|capsule vuote|portacapsule)\b/.test(name)&&!(/\b(caffe macinato|caffe in grani|caffe solubile|miscela di caffe)\b/.test(name)))return "other";
  if(category&&/\b(non alimentare|casa|arredo|arredamento|casalinghi|cura persona|profumeria)\b/.test(category))return "other";
 }
 const at=name.indexOf(q),before=name.slice(0,at).trim().split(" ");
 const connectors=["al","allo","alla","alle","agli","ai","all","a","del","dello","della","delle","degli","dei","di","con","gusto","sapore","aroma","aromatizzato","aromatizzata","ripieno","ripiena","ripieni","ripiene","profumo","profumata","profumato"];
 return connectors.includes(before[before.length-1])?"secondary":"primary";
}
function sortOfferMatches(items,query){const rank={primary:0,secondary:1,other:2},price=item=>parsePrice(val(item,["price_eur","price","offer_price","current_price","amount","bestPrice"]));return items.slice().sort((a,b)=>rank[classifyOfferMatch(a,query)]-rank[classifyOfferMatch(b,query)]||(price(a)??Infinity)-(price(b)??Infinity)||offerName(a).localeCompare(offerName(b),"it"))}
function offerCategory(item){
 const explicit=String(val(item,["category","category_name","department","family","product_category"])||"").trim();
 if(explicit)return explicit;
 const name=String(val(item,["name","product_name","title","product","description"])||"").toLocaleLowerCase("it");
 const groups=[
  ["Bevande",/acqua|succo|succhi|bibita|cola|aranciata|birra|vino|bevanda|caff[eè]|t[eè] /],
  ["Latte, uova e yogurt",/latte|uova|yogurt|burro|panna|mozzarella|ricotta/],
  ["Pasta, riso e dispensa",/pasta|riso|farina|olio|passata|pomodoro|legumi|fagioli|ceci|lenticchie|zucchero|sale|conserva|biscotti/],
  ["Carne e pesce",/carne|pollo|manzo|suino|pesce|salmone|tonno fresco|prosciutto/],
  ["Frutta e verdura",/frutta|verdura|mele|pere|banane|insalata|zucchine|pomodori|patate|carote/],
  ["Cura della casa",/detersivo|detergente|ammorbidente|candeggina|sgrassatore|carta igienica|carta casa|spugne/],
  ["Cura della persona",/shampoo|bagnoschiuma|dentifricio|sapone|deodorante|crema|rasoio|assorbenti/],
  ["Colazione e dolci",/merendine|torta|cioccolato|marmellata|confettura|cornetto|cereali|fette biscottate/]
 ];
 return groups.find(([,pattern])=>pattern.test(name))?.[0]||"Altro";
}
function updateOfferCategoryOptions(){
 const select=$("#offer-category");if(!select)return;
 const previous=select.value,categories=[...new Set(state.lastOffers.map(offerCategory))].sort((a,b)=>a.localeCompare(b,"it"));
 select.replaceChildren(new Option("Tutte le categorie",""));
 categories.forEach(category=>select.add(new Option(category,category)));
 if(categories.includes(previous))select.value=previous;
}
function applyOfferFilters(){
 const category=$("#offer-category")?.value||"",sort=$("#offer-sort")?.value||"price-asc";
 const price=item=>parsePrice(val(item,["price_eur","price","offer_price","current_price","amount","bestPrice"]));
 const rank={primary:0,secondary:1,other:2};
 let items=state.lastOffers.filter(item=>!category||offerCategory(item)===category);
 items.sort((a,b)=>{
  const relevance=rank[classifyOfferMatch(a,state.lastQuery)]-rank[classifyOfferMatch(b,state.lastQuery)];
  if(relevance)return relevance;
  if(sort==="price-asc")return (price(a)??Infinity)-(price(b)??Infinity);
  if(sort==="price-desc")return (price(b)??-Infinity)-(price(a)??-Infinity);
  return offerName(a).localeCompare(offerName(b),"it");
 });
 renderOffers(items,state.lastQuery,state.lastCity,state.lastData,true);
}
function normalizeLocality(value){return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("it").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ")}
function distanceBetween(a,b){const rad=n=>n*Math.PI/180,r=6371,dLat=rad(b.lat-a.lat),dLon=rad(b.lon-a.lon),x=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2;return 2*r*Math.asin(Math.sqrt(x))}
function findOfferStoreLocation(item,chain,city){
 const direct=val(item,["store_address","retailer_address","branch_address","outlet_address","address","store_location"]);
 const directCity=val(item,["store_city","municipality","city"]);
 if(direct)return {text:[direct,directCity].filter(Boolean).join(" · "),kind:"source"};
 let saved;
 try{saved=JSON.parse(localStorage.getItem("spesafacile-store-map-v1")||"null")}catch{}
 const sameCity=!!city&&normalizeLocality(saved?.city)===normalizeLocality(city);const deviceContext=!city&&saved?.positionSource==="device"&&saved.position;if(!saved||(!sameCity&&!deviceContext)||!Array.isArray(saved.stores)||Date.now()-Number(saved.savedAt)>24*60*60*1000)return {text:"Punto vendita da verificare sulla mappa",kind:"map"};
 const chainNorm=normalizeLocality(chain);
 if(!chainNorm)return {text:"Punto vendita da verificare sulla mappa",kind:"map"};
 const aliases=["risparmio casa","happy casa","eurospin","eurospar","aldi","penny","cadoro","spar"];
 const recognized=aliases.filter(alias=>chainNorm.includes(alias)).sort((x,y)=>y.length-x.length).slice(0,1);
 const matches=saved.stores.filter(store=>{
  const candidate=normalizeLocality((store.brand||"")+" "+(store.name||""));
  return recognized.length?recognized.some(alias=>candidate.includes(alias)):candidate===chainNorm||candidate.startsWith(chainNorm+" ")||chainNorm.startsWith(candidate+" ");
 });
 if(!matches.length)return {text:"Punto vendita da verificare sulla mappa",kind:"map"};
 if(matches.length>1&&saved.positionSource==="device"&&saved.position&&Number.isFinite(Number(saved.position.lat))&&Number.isFinite(Number(saved.position.lon))){
  matches.sort((a,b)=>distanceBetween(saved.position,a)-distanceBetween(saved.position,b));
  const nearest=matches[0];
  return nearest.address?{text:"Più vicino: "+nearest.address,kind:"osm"}:{text:"Più punti vendita in città",kind:"map"};
 }
 if(matches.length>1)return {text:"Più punti vendita in città",kind:"map"};
 return matches[0].address?{text:matches[0].address,kind:"osm"}:{text:"Punto vendita da verificare sulla mappa",kind:"map"};
}
function appendPriceFallbackCard(target,query,city,normalData){
 const normal=normalData?.normal_price||null,saved=getSavedUserPrice(query,city);
 const article=document.createElement("article");article.className="offer-card normal-price-card";
 const info=document.createElement("div");info.className="offer-info";
 const title=document.createElement("h3");title.textContent=normal?(normalData.match_type==="category"?"Prezzo normale indicativo di categoria":"Prezzo normale rilevato"):(saved?"Prezzo locale salvato":"Inserisci un prezzo normale");
 const name=document.createElement("div");name.className="offer-meta";name.textContent=normal?(normal.product_name||query):query;
 const amount=document.createElement("div");amount.className="offer-price";
 const meta=document.createElement("div");meta.className="offer-validity";
 if(normal){
  amount.textContent=money(Number(normal.price))+(normal.unit_label&&normal.unit_label!=="€/confezione"?" "+normal.unit_label:"");
  const date=new Date(normal.date+"T00:00:00").toLocaleDateString("it-IT");
  meta.textContent="Fonte: Open Prices / Open Food Facts · Rilevato il "+date+(normal.store?" · "+normal.store:" · Insegna non indicata")+(normal.city?" · "+normal.city:" · Località non indicata");
  info.append(title,name,amount,meta);
  const formatLine=document.createElement("div");formatLine.className="offer-meta";formatLine.textContent="Formato: "+(normal.format||"non indicato");info.append(formatLine);
  if(normal.unit_price!==null&&normal.unit_price!==undefined&&normal.unit_price_label){const unit=document.createElement("div");unit.className="offer-unit-price";unit.textContent=money(Number(normal.unit_price))+" "+normal.unit_price_label;info.append(unit)}else{const unit=document.createElement("div");unit.className="offer-unit-price";unit.textContent="Prezzo al kg/l non calcolabile: formato o unità non disponibili";info.append(unit)}
  if(normalData?.match_type==="category"){const note=document.createElement("p");note.className="results-note";note.textContent="Rilevazione di categoria, non di una confezione identica: non usarla per confrontare formati diversi.";info.append(note)}
  if(normalData?.locality_match==="Italy"&&city){const note=document.createElement("p");note.className="results-note";note.textContent="Nessuna rilevazione nella località indicata: il dato è riferito a un altro punto vendita in Italia.";info.append(note)}
 }else if(saved){
  amount.textContent=money(saved.price);meta.textContent=(saved.source==="reported"?"Segnalato da te":"Inserito da te")+" · "+userPriceDate(saved.createdAt)+" · "+(saved.retailer||"Negozio non indicato");
  info.append(title,name,amount,meta);
  if(saved.format){const formatLine=document.createElement("div");formatLine.className="offer-meta";formatLine.textContent="Formato: "+saved.format;info.append(formatLine);const measure=parseUnitMeasure(saved.format);if(measure){const unit=document.createElement("div");unit.className="offer-unit-price";unit.textContent=formatUnitPrice({unit:measure.unit,price:saved.price/measure.amount});info.append(unit)}}
 }else{meta.textContent="Nessuna offerta o rilevazione Open Prices disponibile. Puoi salvare un prezzo locale, senza presentarlo come promozione.";info.append(title,name,meta)}
 const fields=document.createElement("div");fields.className="basket-manual-price-controls";
 const price=document.createElement("input");price.type="number";price.min="0.01";price.max="10000";price.step="0.01";price.inputMode="decimal";price.placeholder="Prezzo €";price.value=saved?String(saved.price):"";price.setAttribute("aria-label","Prezzo normale in euro per "+query);
 const retailer=document.createElement("input");retailer.type="text";retailer.maxLength=100;retailer.placeholder="Negozio (facoltativo)";retailer.value=saved?.retailer||"";retailer.setAttribute("aria-label","Negozio per "+query);
 const format=document.createElement("input");format.type="text";format.maxLength=80;format.placeholder="Formato (es. 500 g, 1 l)";format.value=saved?.format||normal?.format||"";format.setAttribute("aria-label","Formato del prodotto "+query);
 const save=document.createElement("button");save.type="button";save.textContent=saved?"Aggiorna prezzo locale":"Salva prezzo locale";
 save.addEventListener("click",()=>{if(!saveUserPrice(query,city,retailer.value,price.value,"manual",format.value)){toast("Inserisci un prezzo valido tra 0,01 € e 10.000 €.");price.focus();return}toast("Prezzo locale salvato su questo dispositivo.");article.remove();appendPriceFallbackCard(target,query,city,normalData)});
 fields.append(price,retailer,format,save);info.append(fields);
 const actions=document.createElement("div");actions.className="offer-actions";
 const badge=document.createElement("span");badge.className="source-badge";badge.textContent=normal?"PREZZO NORMALE":(saved?"PREZZO LOCALE":"INSERIMENTO MANUALE");
 const add=document.createElement("button");add.type="button";add.className="add-offer";add.textContent="+ Carrello";add.addEventListener("click",()=>addItem(query));
 actions.append(badge,add);article.append(info,actions);target.append(article);
 if(normal&&saved){const local=document.createElement("p");local.className="results-note";local.textContent="Hai anche un prezzo locale salvato: "+money(saved.price)+(saved.format?" · "+saved.format:"")+(saved.retailer?" · "+saved.retailer:"")+" · "+userPriceDate(saved.createdAt)+". Il dato Open Prices resta prioritario; puoi aggiornare qui sotto il tuo prezzo locale.";article.insertBefore(local,actions)}
}
function renderOffers(items,query,city,data,filtered=false){
 const root=$("#results");if(!root)return;
 if(!filtered){items=sortOfferMatches(items,query);state.lastOffers=items.slice();state.lastQuery=query;state.lastCity=city;state.lastData=data;updateOfferCategoryOptions()}
 root.replaceChildren();
 const head=document.createElement("div");head.className="results-head";
 const title=document.createElement("b");title.textContent=items.length?"Risultati per “"+query+"”":"Nessuna offerta trovata";
 const total=document.createElement("span");total.textContent=(city||"Ricerca generica")+" · "+(data.total??items.length)+" risultati";head.append(title,total);root.append(head);const sourceNote=document.createElement("p");sourceNote.className="results-note";const sourceDate=data.updated_at||data.retrieved_at;const fetched=sourceDate?new Date(sourceDate).toLocaleString("it-IT"):"data non fornita";sourceNote.textContent="Fonte: "+(data.source||"Prezzi in Vista")+" · Dati consultati: "+fetched+".";root.append(sourceNote);if(data.fallback){const fallbackNote=document.createElement("p");fallbackNote.className="results-note";fallbackNote.textContent="La fonte non ha risposto: sono mostrati gli ultimi dati disponibili in cache, non un aggiornamento in tempo reale.";root.append(fallbackNote)}if(data.cache_hit){const cacheNote=document.createElement("p");cacheNote.className="results-note";cacheNote.textContent="Risultati riutilizzati dalla cache per questa ricerca e località; aggiornamento automatico entro 45 minuti.";root.append(cacheNote)}
 if(data.typical_price?.price_eur!=null){const b=document.createElement("div");b.className="benchmark-card";const label=document.createElement("span");label.textContent="PREZZO TIPICO NEI VOLANTINI";const amount=document.createElement("strong");amount.textContent=money(data.typical_price.price_eur)+(data.typical_price.per?" / "+data.typical_price.per:"");b.append(label,amount);root.append(b)}
 if(!items.length){const empty=document.createElement("div");empty.className="empty-state";const strong=document.createElement("b");strong.textContent="Non abbiamo trovato offerte per questa ricerca";const p=document.createElement("p");p.textContent="Mostriamo un prezzo normale da Open Prices, se disponibile, oppure puoi inserirne uno tu.";empty.append(strong,p);root.append(empty);appendPriceFallbackCard(root,query,city,data.open_prices||null);return}
 if(!items.some(item=>classifyOfferMatch(item,query)==="primary"&&(parsePrice(val(item,["price_eur","price","offer_price","current_price","amount","bestPrice"]))||0)>0))appendPriceFallbackCard(root,query,city,data.open_prices||null);
 const appendOfferCards=(target,entries)=>{const grid=document.createElement("div");grid.className="offer-grid result-grid";const unitRanking=bestUnitOffers(entries);
 entries.slice(0,40).forEach(item=>{
  const card=document.createElement("article");card.className="offer-card";const icon=document.createElement("div");icon.className="offer-icon";icon.textContent="▧";
  const info=document.createElement("div");info.className="offer-info";const h=document.createElement("h3");h.textContent=val(item,["name","product_name","title","product","description"])||"Prodotto";
  const size=val(item,["size","format","formatted_size"]),brand=val(item,["brand","marca"]);const meta=document.createElement("div");meta.className="offer-meta";meta.textContent=[brand,size].filter(Boolean).join(" · ")||"Formato non specificato";
  const rawPrice=val(item,["price_eur","price","offer_price","current_price","amount","bestPrice"]);const price=document.createElement("div");price.className="offer-price";price.textContent=money(rawPrice);const unitInfo=unitPriceInfo(item);const unitLine=document.createElement("div");unitLine.className="offer-unit-price";if(unitInfo){unitLine.textContent=formatUnitPrice(unitInfo);if(unitRanking.best.has(item)){const bestTag=document.createElement("span");bestTag.className="unit-best-tag";bestTag.textContent="Più conveniente al "+(unitInfo.unit==="pz"?"pezzo":unitInfo.unit);unitLine.append(" ",bestTag)}}else unitLine.textContent="Prezzo unitario non calcolabile: formato non disponibile";
  const store=document.createElement("div");store.className="offer-store";const storeName=val(item,["chain","retailer","retailer_name","store","store_name","supermarket","brand_store"])||"Punto vendita non specificato";store.textContent=storeName;
  const storeLocation=document.createElement("div");storeLocation.className="offer-store-location";const locationInfo=findOfferStoreLocation(item,storeName,city);const locationText=document.createElement("span");locationText.textContent=locationInfo.text+(locationInfo.kind==="osm"?" · OpenStreetMap":"");storeLocation.append(locationText);if(locationInfo.kind==="map"){const mapLink=document.createElement("a");mapLink.href="/supermercati.html?city="+encodeURIComponent(city||"");mapLink.textContent="Apri mappa";mapLink.className="offer-map-link";storeLocation.append(" · ",mapLink);}
  const validity=document.createElement("div");validity.className="offer-validity";const date=val(item,["valid_until","end_date","expires_at","validity","date_to"]);const checkedAt=data.updated_at||data.retrieved_at;const checkedDate=checkedAt?new Date(checkedAt).toLocaleDateString("it-IT"):"non indicata";validity.textContent=(date?"Validità: "+date:"Validità da verificare")+" · Dati consultati: "+checkedDate;
  info.append(h,meta,price);if(unitLine.textContent)info.append(unitLine);info.append(store,storeLocation,validity);
  const actions=document.createElement("div");actions.className="offer-actions";const badge=document.createElement("span");badge.className="source-badge";badge.textContent="OFFERTA";
  const add=document.createElement("button");add.type="button";add.className="add-offer";add.textContent="+ Carrello";add.addEventListener("click",()=>addItem(h.textContent+(size?" "+size:"")));actions.append(badge,add);
  const url=val(item,["url","link","source_url"]);const link=document.createElement("a");let safeUrl="https://www.prezzinvista.it/";try{const parsed=new URL(String(url),location.origin);if(parsed.protocol==="https:"&&!parsed.username&&!parsed.password)safeUrl=parsed.href}catch{}link.href=safeUrl;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Fonte: Prezzi in Vista ↗";link.className="offer-validity";actions.append(link);const report=document.createElement("a");report.className="offer-validity";report.textContent="Segnala prezzo";report.href="/contatti?tipo="+encodeURIComponent("Segnalazione prezzo")+"&prodotto="+encodeURIComponent(h.textContent+(size?" "+size:""))+"&negozio="+encodeURIComponent(store.textContent)+"&prezzo="+encodeURIComponent(price.textContent)+"&citta="+encodeURIComponent(state.lastCity||"");actions.append(report);
  card.append(icon,info,actions);grid.append(card);
 });
 target.append(grid);if(unitRanking.hasIncomparable){const note=document.createElement("p");note.className="unit-compare-note";note.textContent="Attenzione: alcuni formati si misurano in modo diverso (per esempio kg e pezzi). Non li confrontiamo tra loro.";target.append(note)}};
 const primaryItems=items.filter(item=>classifyOfferMatch(item,query)==="primary");
 const secondaryItems=items.filter(item=>classifyOfferMatch(item,query)==="secondary");
 if(primaryItems.length)appendOfferCards(root,primaryItems);
 if(secondaryItems.length){const secondary=document.createElement("section");secondary.className="secondary-offers";const heading=document.createElement("h3");heading.textContent="Altri risultati che citano “"+query+"”";const explain=document.createElement("p");explain.textContent="Qui trovi prodotti in cui il termine cercato compare come condimento, gusto o ripieno, non come prodotto principale.";secondary.append(heading,explain);if($("#offer-show-secondary")?.checked!==false)appendOfferCards(secondary,secondaryItems);else{const hidden=document.createElement("p");hidden.className="results-note";hidden.textContent=secondaryItems.length+" risultati secondari nascosti dal filtro.";secondary.append(hidden)}root.append(secondary)}
 const note=document.createElement("p");note.className="results-note";note.textContent="Prezzi e disponibilità possono variare per punto vendita. Verifica sempre fonte, date e condizioni prima dell'acquisto.";root.append(note);
}
async function search(form){
 const query=validSearch($("#query",form)?.value,2,70),city=validSearch($("#city",form)?.value,2,60),button=$(".search-btn",form),root=$("#results");
 if(!query||!root){toast("Controlla il prodotto: inserisci almeno 2 caratteri e non usare tag o caratteri non validi.");$("#query",form)?.focus();return}if($("#city",form)?.value.trim()&&!city){toast("Controlla la città o località inserita.");$("#city",form)?.focus();return}
 if(button){button.disabled=true;const label=$("span",button);if(label)label.textContent="Cerco…"}
 root.replaceChildren();const loading=document.createElement("div");loading.className="loading-state";loading.textContent="Cerco prima le offerte e, se non ci sono, un prezzo normale…";root.append(loading);
 let data={offers:[],total:0,source:"Prezzi in Vista",city:city||"Ricerca generica"},pvFailed=false;
 try{
  const url=new URL(API_BASE,location.origin);url.searchParams.set("query",query);if(city)url.searchParams.set("city",city);
  const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(12000)});
  if(!response.headers.get("content-type")?.includes("application/json"))throw new Error("invalid_response");
  const payload=await response.json();if(!response.ok)throw new Error("service_unavailable");
  if(payload&&typeof payload==="object"&&!Array.isArray(payload))data=payload;
 }catch{pvFailed=true}
 const items=getItems(data),hasPrimary=items.some(item=>classifyOfferMatch(item,query)==="primary"&&(parsePrice(val(item,["price_eur","price","offer_price","current_price","amount","bestPrice"]))||0)>0);
 if(!hasPrimary){
  const fallback=await fetchOpenPricesFallback(query,city);
  data.open_prices=fallback||{normal_price:null};
 }
 if(pvFailed)data.pv_unavailable=true;
 renderOffers(items,query,city,data);
 if(pvFailed&&data.open_prices?.normal_price){const note=document.createElement("p");note.className="results-note";note.textContent="Prezzi in Vista non è momentaneamente disponibile: mostriamo il dato normale di Open Prices.";root.prepend(note)}
 if(button){button.disabled=false;const label=$("span",button);if(label)label.textContent=form.closest("body")?.dataset.page==="confronta"?"Confronta":"Trova offerte"}
}
function renderBasketComparison(groups,items,city,failed,normalPrices=new Map()){
 const root=$("#basket-comparison");if(!root)return;root.replaceChildren();
 const complete=groups.filter(g=>g.rows.length===items.length).sort((a,b)=>a.total-b.total);
 const partial=groups.filter(g=>g.rows.length>0&&g.rows.length<items.length).sort((a,b)=>b.rows.length-a.rows.length||a.total-b.total);
 const multiRows=items.map(item=>{
  const choices=groups.map(group=>({store:group.name,offer:group.byItem?.get(item.id)})).filter(choice=>choice.offer);
  if(!choices.length)return null;
  choices.sort((a,b)=>a.offer.price-b.offer.price);
  return {...choices[0].offer,store:choices[0].store};
 });
 const multi=document.createElement("article");multi.className="basket-store-card basket-multi-store";
 const multiTitle=document.createElement("h3");multiTitle.textContent="Spesa divisa: prezzo più basso per ogni prodotto";multi.append(multiTitle);
 const found=multiRows.filter(Boolean);
 if(found.length===items.length){
  const multiTotal=found.reduce((sum,row)=>sum+row.price*row.quantity,0);
  const multiAmount=document.createElement("strong");multiAmount.className="basket-multi-total";multiAmount.textContent=money(multiTotal);multi.append(multiAmount);
  const multiNote=document.createElement("p");multiNote.textContent="Combinazione teorica delle offerte più economiche trovate per ciascun prodotto. Richiede "+new Set(found.map(row=>row.store)).size+" punti vendita e non include spostamenti, parcheggio o tempo.";multi.append(multiNote);
  const multiList=document.createElement("ul");multiList.className="basket-price-rows";
  found.forEach(row=>{const li=document.createElement("li"),left=document.createElement("span"),right=document.createElement("b");left.textContent=row.query+" × "+row.quantity+" · "+row.productName+" — "+row.store;right.textContent=money(row.price*row.quantity);li.append(left,right);multiList.append(li)});
  multi.append(multiList);
  if(complete.length){const saving=document.createElement("p");saving.className="basket-saving";const delta=complete[0].total-multiTotal;saving.textContent=delta>0?"Risparmio teorico rispetto al miglior carrello in un solo negozio: "+money(delta)+".":delta<0?"La spesa divisa costa "+money(Math.abs(delta))+" in più del miglior carrello in un solo negozio.":"Il totale coincide con il miglior carrello in un solo negozio.";multi.append(saving)}
 }else{
  const missing=document.createElement("p");missing.textContent="Offerte trovate per "+found.length+" prodotti su "+items.length+". Non calcoliamo un totale completo perché mancano prezzi per alcuni articoli.";multi.append(missing);
 }
 root.append(multi);
 const intro=document.createElement("div");intro.className="basket-compare-summary";
 const heading=document.createElement("h2");heading.textContent="Ecco dove puoi risparmiare";
 const sub=document.createElement("p");sub.textContent="Confronto delle offerte trovate per "+items.length+" prodotti a "+city+". Le quantità del tuo carrello sono incluse.";intro.append(heading,sub);root.append(intro);
 if(!complete.length&& !partial.length){const empty=document.createElement("div");empty.className="empty-state";const emptyTitle=document.createElement("b");emptyTitle.textContent="Nessuna offerta ufficiale trovata";empty.append(emptyTitle);const p=document.createElement("p");p.textContent="Se disponibile, il prezzo normale di Open Prices viene mostrato separatamente dalle offerte. In alternativa puoi inserire un prezzo letto in negozio: resterà indicato come prezzo locale.";empty.append(p);root.append(empty)}
 if(complete.length>0){
  const best=complete[0],highest=complete[complete.length-1];
  complete.forEach((g,index)=>{
   const card=document.createElement("article");card.className="basket-store-card"+(index===0?" basket-store-best":"");
   const top=document.createElement("div");top.className="basket-store-top";
   const name=document.createElement("h3");name.textContent=g.name;
   const total=document.createElement("strong");total.textContent=money(g.total);top.append(name,total);card.append(top);
   const count=document.createElement("p");count.className="basket-store-count";count.textContent="Tutti i "+items.length+" prodotti trovati";card.append(count);
   const rows=document.createElement("ul");rows.className="basket-price-rows";
   g.rows.forEach(row=>{const li=document.createElement("li");const left=document.createElement("span");left.textContent=row.query+" × "+row.quantity+" · "+row.productName+(row.size?" ("+row.size+")":"");const right=document.createElement("b");right.textContent=money(row.price*row.quantity);li.append(left,right);if(row.unitInfo){const unitNote=document.createElement("small");unitNote.className="basket-unit-price";unitNote.textContent=formatUnitPrice(row.unitInfo);li.append(unitNote)}if(row.bestUnitCandidate){const bestNote=document.createElement("small");bestNote.className="basket-unit-price unit-best-in-basket";bestNote.textContent="Formato più conveniente: "+row.bestUnitCandidate.size+" · "+formatUnitPrice(row.bestUnitCandidate.unitInfo);li.append(bestNote)}if(row.unitIncomparable){const warning=document.createElement("small");warning.className="basket-unit-warning";warning.textContent="Formati non confrontabili tra loro";li.append(warning)}rows.append(li)});
   card.append(rows);
   if(index===0){const tag=document.createElement("span");tag.className="basket-best-tag";tag.textContent="Carrello completo più economico tra quelli trovati";card.append(tag)}
   else if(highest.total>g.total){const saving=document.createElement("p");saving.className="basket-saving";saving.textContent="Risparmi "+money(highest.total-g.total)+" rispetto al carrello completo più caro trovato.";card.append(saving)}
   root.append(card);
  });
 }
 if(partial.length){
  const title=document.createElement("h3");title.className="basket-partial-title";title.textContent="Altre alternative (carrello incompleto)";root.append(title);
  partial.forEach(g=>{const card=document.createElement("article");card.className="basket-partial-card";const h=document.createElement("b");h.textContent=g.name;const p=document.createElement("p");p.textContent="Offerte trovate per "+g.rows.length+" prodotti su "+items.length+". Non mostriamo un totale perché mancano alcuni articoli.";card.append(h,p);root.append(card)});
 }
 const estimate=document.createElement("article");estimate.className="basket-store-card basket-user-price-card";
 const estimateTitle=document.createElement("h3");estimateTitle.textContent="Totale con prezzi disponibili";estimate.append(estimateTitle);
 const estimateIntro=document.createElement("p");estimateIntro.className="basket-store-count";estimateIntro.textContent="Usiamo prima le offerte di Prezzi in Vista. Solo dove mancano, utilizziamo un prezzo salvato o inserito da te.";estimate.append(estimateIntro);
 const estimateRows=document.createElement("ul");estimateRows.className="basket-price-rows";
 let estimateTotal=0,pricedCount=0,manualCount=0,openPricesCount=0,unitOnlyCount=0;
 items.forEach(item=>{
  const official=groups.map(g=>({store:g.name,offer:g.byItem?.get(item.id)})).filter(x=>x.offer).sort((a,b)=>a.offer.price-b.offer.price)[0];
  const saved=official?null:getSavedUserPrice(item.name,city);
  const li=document.createElement("li"),left=document.createElement("span"),right=document.createElement("b"),detail=document.createElement("small");
  left.className="basket-user-price-label";
  if(official){
   const row=official.offer;left.textContent=item.name+" × "+(item.quantity||1)+" · "+row.productName+" — "+official.store;
   detail.textContent="Fonte: Prezzi in Vista";estimateTotal+=row.price*(item.quantity||1);pricedCount++;
   right.textContent=money(row.price*(item.quantity||1));left.append(detail);li.append(left,right);
  }else if(normalPrices?.has(item.id)){
   const normal=normalPrices.get(item.id),quantity=item.quantity||1,perUnit=normal.unit_label||"";
   left.textContent=item.name+" × "+quantity+(normal.store?" — "+normal.store:"");
   detail.textContent="Prezzo normale · Fonte: Open Prices (rilevato il "+userPriceDate(normal.date)+")"+(normal.city?" · "+normal.city:"")+(perUnit?" · prezzo al "+perUnit:"");
   const canMultiply=!perUnit||perUnit==="pezzo";
   if(canMultiply){estimateTotal+=normal.price*quantity;pricedCount++}else unitOnlyCount++;
   openPricesCount++;
   right.textContent=canMultiply?money(normal.price*quantity):money(normal.price)+(perUnit?"/"+perUnit:"");
   left.append(detail);li.append(left,right);
  }else if(saved){
   left.textContent=item.name+" × "+(item.quantity||1)+(saved.retailer?" — "+saved.retailer:"");
   detail.textContent=(saved.source==="reported"?"Segnalato da te":"Prezzo inserito da te")+" · "+userPriceDate(saved.createdAt);
   estimateTotal+=saved.price*(item.quantity||1);pricedCount++;manualCount++;
   right.textContent=money(saved.price*(item.quantity||1));left.append(detail);li.append(left,right);
  }else{
   left.textContent=item.name+" × "+(item.quantity||1);detail.textContent="Nessuna offerta o prezzo salvato";
   const controls=document.createElement("span");controls.className="basket-manual-price-controls";
   const price=document.createElement("input");price.type="number";price.min="0.01";price.max="10000";price.step="0.01";price.inputMode="decimal";price.placeholder="Prezzo €";price.setAttribute("aria-label","Prezzo in euro per "+item.name);
   const retailer=document.createElement("input");retailer.type="text";retailer.maxLength=100;retailer.placeholder="Insegna (facoltativa)";retailer.setAttribute("aria-label","Insegna per "+item.name);
   const save=document.createElement("button");save.type="button";save.textContent="Salva prezzo";save.addEventListener("click",()=>{
    if(!saveUserPrice(item.name,city,retailer.value,price.value,"manual")){toast("Inserisci un prezzo valido tra 0,01 € e 10.000 €.");price.focus();return}
    toast("Prezzo salvato su questo dispositivo.");renderBasketComparison(groups,items,city,failed);
   });
   controls.append(price,retailer,save);left.append(detail,controls);li.append(left);
  }
  estimateRows.append(li);
 });
 estimate.append(estimateRows);
 const allHaveValidOfficialMatch=items.every(item=>groups.some(group=>group.byItem?.has(item.id)));
 if(pricedCount>0){
  const total=document.createElement("strong");total.className="basket-multi-total";total.textContent=money(estimateTotal);estimate.insertBefore(total,estimateRows);
 }
 if(pricedCount>0||unitOnlyCount>0){
  const noteText=document.createElement("p");
  if(allHaveValidOfficialMatch){
   noteText.textContent="Totale indicativo completo: tutti i prodotti hanno un'offerta pertinente di Prezzi in Vista.";
  }else{
   const missing=items.filter(item=>!groups.some(group=>group.byItem?.has(item.id))&&!normalPrices?.has(item.id)&&!getSavedUserPrice(item.name,city)).map(item=>item.name);
   noteText.textContent="Totale parziale indicativo: "+pricedCount+" prodotti su "+items.length+" entrano nel totale. "+openPricesCount+" prezzi normali provengono da Open Prices; "+manualCount+" da inserimenti locali.";
   if(unitOnlyCount)noteText.textContent+=" "+unitOnlyCount+" prezzi al kg/litro sono mostrati come riferimento unitario e non sommati senza conoscere il peso/volume acquistato.";
   if(missing.length)noteText.textContent+=" Da verificare / nessuna offerta pertinente trovata per: "+missing.join(", ")+".";
  }
  estimate.append(noteText);
 }else{
  const noteText=document.createElement("p");noteText.textContent="Nessun prezzo pertinente disponibile per il totale. Puoi inserire un prezzo normale manualmente per completare il confronto.";estimate.append(noteText);
 }
 root.append(estimate);
 const note=document.createElement("p");note.className="basket-compare-note";note.textContent="Attenzione: abbiniamo i prodotti usando nome e categoria, non il solo richiamo di una parola. Escludiamo oggetti non alimentari, colori/profumi e bevande quando cerchi il frutto (per esempio tazzine per caffè, aranciata per arance e ciotole color uva per uva). I totali completi includono solo offerte pertinenti trovate per tutti i prodotti; controlla comunque marca, formato e disponibilità.";root.append(note);
 if(failed){const warn=document.createElement("p");warn.className="basket-compare-note";warn.textContent=failed+" ricerche non hanno risposto correttamente.";root.append(warn)}
}
async function compareBasket(){
 const root=$("#basket-comparison"),button=$("#compare-basket"),city=validSearch($("#basket-city")?.value,2,60);
 const items=state.list.filter(x=>!x.checked);
 if(!items.length){toast("Aggiungi almeno un prodotto non spuntato al carrello.");return}if(!city){toast("Inserisci la città in cui vuoi confrontare i prezzi.");$("#basket-city")?.focus();return}
 if(items.length>20){toast("Per un confronto preciso, confronta al massimo 20 prodotti per volta.");return}
 if(state.comparing)return;state.comparing=true;
 if(button){button.disabled=true;button.textContent="Confronto in corso…"}
 if(root)root.replaceChildren();const loading=document.createElement("div");loading.className="loading-state";loading.textContent="Sto cercando le offerte per ogni prodotto e componendo i carrelli dei supermercati…";root.append(loading);
 const groups=new Map(),normalPrices=new Map();let failed=0;
 try{
  for(let start=0;start<items.length;start+=3){
   const batch=items.slice(start,start+3);
   await Promise.all(batch.map(async item=>{
    try{
     let offers=[];
     try{
      const url=new URL(API_BASE,location.origin);url.searchParams.set("query",item.name);url.searchParams.set("city",city);
      const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(12000)});
      if(!response.ok||!response.headers.get("content-type")?.includes("application/json"))throw new Error("source");
      const data=await response.json();offers=getItems(data).filter(offer=>classifyOfferMatch(offer,item.name)==="primary"&&(parsePrice(val(offer,["price_eur","price","offer_price","current_price","amount","bestPrice"]))||0)>0);
     }catch{failed++}
     if(!offers.length){
      const fallback=await fetchOpenPricesFallback(item.name,city);
      if(fallback?.normal_price)normalPrices.set(item.id,fallback.normal_price);
     }
     offers.forEach(offer=>{
      const rawPrice=val(offer,["price_eur","price","offer_price","current_price","amount","bestPrice"]),price=parsePrice(rawPrice);
      const retailer=String(val(offer,["store","supermarket","retailer","chain","brand_store"])||"").trim();
      if(price===null||price<=0||!retailer)return;
      const key=retailer.toLocaleLowerCase("it");
      if(!groups.has(key))groups.set(key,{name:retailer,byItem:new Map(),rows:[],total:0});
      const group=groups.get(key),candidate={query:item.name,quantity:item.quantity||1,price,productName:String(val(offer,["name","product_name","title","product","description"])||item.name),size:String(val(offer,["size","format","formatted_size","weight","volume","quantity_description"])||""),unitInfo:unitPriceInfo(offer),url:String(val(offer,["url","link","source_url"])||"")};
      const current=group.byItem.get(item.id);
      if(isBetterBasketOffer(candidate,current))group.byItem.set(item.id,candidate);
      if(!group.unitCandidates)group.unitCandidates=new Map();const candidates=group.unitCandidates.get(item.id)||[];candidates.push(candidate);group.unitCandidates.set(item.id,candidates);
     });
    }catch{failed++}
   }));
  }
  const normalized=[...groups.values()].map(g=>{g.rows=items.filter(i=>g.byItem.has(i.id)).map(i=>{const row=g.byItem.get(i.id),candidates=(g.unitCandidates?.get(i.id)||[]).filter(x=>x.unitInfo),units=[...new Set(candidates.map(x=>x.unitInfo.unit))],same=candidates.filter(x=>x.unitInfo.unit===row.unitInfo?.unit),best=same.length?same.reduce((a,b)=>a.unitInfo.price<=b.unitInfo.price?a:b):null;return {...row,isBestUnit:!!best&&best===row,bestUnitCandidate:best,unitIncomparable:units.length>1}});g.total=g.rows.reduce((sum,row)=>sum+row.price*row.quantity,0);return g;});
  renderBasketComparison(normalized,items,city,failed,normalPrices);
 }finally{state.comparing=false;if(button){button.disabled=false;button.textContent="Confronta carrello →"}}
}
document.querySelectorAll("#search-form").forEach(form=>{const city=$("#city",form);if(city){try{city.value=localStorage.getItem(cityKey)||""}catch{}city.addEventListener("change",()=>{try{localStorage.setItem(cityKey,city.value.trim())}catch{}})}form.addEventListener("submit",e=>{e.preventDefault();search(form)})});
document.querySelectorAll("[data-query]").forEach(button=>button.addEventListener("click",()=>{const input=$("#query");if(input){input.value=button.dataset.query;input.focus()}const form=$("#search-form");if(form&&document.body.dataset.page!=="home")form.requestSubmit()}));
const addForm=$("#add-form");if(addForm)addForm.addEventListener("submit",e=>{e.preventDefault();const input=$("#manual-item");addItem(input?.value);if(input){input.value="";input.focus()}});
const clear=$("#clear-list");if(clear)clear.addEventListener("click",()=>{state.list=[];saveList();renderList();toast("Carrello svuotato.")});
const copy=$("#copy-list");if(copy)copy.addEventListener("click",async()=>{if(!state.list.length){toast("Il carrello è vuoto.");return}const text="La mia spesa\n"+state.list.map(x=>(x.checked?"☑ ":"☐ ")+x.name+" × "+(x.quantity||1)).join("\n");try{await navigator.clipboard.writeText(text);toast("Lista copiata.")}catch{toast("Copia non disponibile su questo browser.")}});
const compareButton=$("#compare-basket");if(compareButton)compareButton.addEventListener("click",compareBasket);
const categoryFilter=$("#offer-category"),sortFilter=$("#offer-sort"),secondaryFilter=$("#offer-show-secondary");if(categoryFilter)categoryFilter.addEventListener("change",applyOfferFilters);if(sortFilter)sortFilter.addEventListener("change",applyOfferFilters);if(secondaryFilter)secondaryFilter.addEventListener("change",applyOfferFilters);
const basketCity=$("#basket-city");if(basketCity){try{basketCity.value=localStorage.getItem(cityKey)||""}catch{}basketCity.addEventListener("change",()=>{try{localStorage.setItem(cityKey,basketCity.value.trim())}catch{}})}
const menu=$(".menu-toggle"),sidebar=$(".sidebar");if(menu&&sidebar)menu.addEventListener("click",()=>{const open=menu.getAttribute("aria-expanded")!=="true";menu.setAttribute("aria-expanded",String(open));menu.textContent=open?"×":"☰";sidebar.classList.toggle("sidebar-open",open)});

const year=$("#year");if(year)year.textContent=String(new Date().getFullYear());const today=$("#today-label");if(today)today.textContent=new Intl.DateTimeFormat("it-IT",{weekday:"long",day:"numeric",month:"long"}).format(new Date());renderList();
