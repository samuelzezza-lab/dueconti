(()=> {
"use strict";
const $=s=>document.querySelector(s);
const money=n=>new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(Number.isFinite(n)?n:0);
const clean=s=>String(s??"").replace(/[\u0000-\u001f\u007f<>]/g,"").trim().slice(0,90);
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("it").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
const parseNumber=value=>{if(typeof value==="number")return Number.isFinite(value)?value:null;if(value===null||value===undefined)return null;let s=String(value).trim().replace(/[^\d,.-]/g,"");if(!s)return null;if(s.includes(",")&&s.includes("."))s=s.replace(/\./g,"").replace(",",".");else s=s.replace(",",".");const n=Number(s);return Number.isFinite(n)?n:null};
const parsePrice=value=>{const n=parseNumber(value);return n!==null&&n>0&&n<100000?n:null};
const parseManualPrice=value=>{const n=parseNumber(value);return n!==null&&n>=0&&n<100000?n:null};
const val=(o,keys)=>{for(const k of keys)if(o?.[k]!==undefined&&o[k]!==null&&o[k]!=="")return o[k];return""};
const getItems=data=>{if(Array.isArray(data))return data;if(!data||typeof data!=="object")return[];for(const k of ["offers","prices","results","items","data"])if(Array.isArray(data[k]))return data[k];return[]};
const storageKey="prezzospesa-recipe-v2",cacheKey="prezzospesa-recipe-price-cache-v1";
const fallbackRates=[
{keys:/pasta|spaghetti|penne|fusilli|riso|cereali|farina/,unit:"kg",rate:2.1},
{keys:/passata|pomodoro|pelati|salsa|concentrato/,unit:"kg",rate:2.4},
{keys:/olio|aceto|latte|panna|bevanda|succo/,unit:"l",rate:2.2},
{keys:/formaggio|parmigiano|grana|mozzarella/,unit:"kg",rate:12},
{keys:/uova|uovo/,unit:"pz",rate:.32},
{keys:/carne|pollo|tacchino|manzo|pesce|tonno/,unit:"kg",rate:11},
{keys:/verdura|zucchine|carote|patate|cipolla|pomodori|insalata/,unit:"kg",rate:3},
{keys:/frutta|mele|banana|arance|limone/,unit:"kg",rate:3},
{keys:/burro|margarina/,unit:"kg",rate:10},
{keys:/sale|zucchero|spezie|pepe/,unit:"kg",rate:3}
];
const unitFamily=u=>["g","kg"].includes(u)?"peso":["ml","l","lt"].includes(u)?"volume":["pz","unita","unità"].includes(u)?"pezzi":null;
const unitBase=(n,u)=>{const f=unitFamily(u);if(!f||!Number.isFinite(n)||n<=0)return null;return {family:f,amount:f==="peso"||f==="volume"?(u==="kg"||u==="l"||u==="lt"?n*1000:n):n,unit:f==="peso"?"g":f==="volume"?"ml":"pz"}};
function measure(text){
 const shared=window.PrezzoSpesaProductUtils?.parseMeasure?.(text);
 if(shared){const family=shared.unit==="kg"?"peso":shared.unit==="l"?"volume":"pezzi";return {family,amount:family==="peso"||family==="volume"?shared.amount*1000:shared.amount,unit:family==="peso"?"g":family==="volume"?"ml":"pz"}}
 const s=String(text||"").toLowerCase().replace(/,/g,".").replace(/\s+/g," ").trim();if(/-\s*\d/.test(s))return null;
 const multi=s.match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(kg|g|gr|ml|cl|l|lt)\b/);if(multi){const n=Number(multi[1])*Number(multi[2]),u=multi[3];return unitBase(u==="cl"?n*10:n,u==="gr"?"g":u==="lt"?"l":u)}
 const m=s.match(/(\d+(?:\.\d+)?)\s*(kg|g|gr|ml|cl|l|lt|litro|litri|pz|pezzi|unita|unità)\b/);if(!m)return null;
 let n=Number(m[1]),u=m[2];if(u==="kg")return unitBase(n,"kg");if(["g","gr"].includes(u))return unitBase(n,"g");if(["l","lt","litro","litri"].includes(u))return unitBase(n,"l");if(u==="cl")return unitBase(n*10,"ml");if(u==="ml")return unitBase(n,"ml");return unitBase(n,"pz");
}
function packFor(item,requestedUnit){
 const wanted=unitFamily(requestedUnit);if(!wanted)return null;
 const format=val(item,["size","format","formatted_size","formato","quantita","quantity_description","weight","volume","product_quantity","pack_size"]);
 const parsed=measure(format);if(parsed&&parsed.family===wanted)return parsed;
 let supplied=parsePrice(item.unit_price??item.prezzo_unitario??item.prezzoUnitario),label=String(item.unit_price_label||item.unit_label||item.price_per_unit||item.prezzo_unitario_label||item.unit_price||"").toLowerCase();
 if(!supplied){const conditions=String(val(item,["conditions","condizioni","offer_conditions"])||"");const match=conditions.match(/(\d+(?:[.,]\d+)?)\s*€?\s*(?:al|\/)\s*(kg|l|litro|pz|pezzo)/i)||conditions.match(/(?:al|\/)\s*(kg|l|litro|pz|pezzo)\s*(\d+(?:[.,]\d+)?)/i);if(match){const firstIsUnit=/^(kg|l|litro|pz|pezzo)$/i.test(match[1]);supplied=parsePrice(firstIsUnit?match[2]:match[1]);label=String(firstIsUnit?match[1]:match[2])}}
 if(supplied){const u=label.includes("kg")?"kg":label.includes("/l")||label.includes("litro")?"l":label.includes("/pz")||label.includes("pezzo")||label.includes("pz")?"pz":"";const base=u?unitBase(1,u):null;if(base?.family===wanted)return {...base,unitPrice:supplied/(u==="kg"||u==="l"?1000:1)}}
 return null;
}
function unitCost(item,requested,unit){
 const price=parsePrice(val(item,["price_eur","price","offer_price","current_price","amount","bestPrice","prezzo"]));
 const requestedBase=unitBase(requested,unit);if(price===null||!requestedBase)return null;
 const rawFormat=val(item,["size","format","formatted_size","formato","quantita","quantity_description","weight","volume","product_quantity","pack_size"]),parsedFormat=measure(rawFormat),pack=packFor(item,unit);
 if(!pack&&parsedFormat&&parsedFormat.family!==requestedBase.family)return null;
 if(!pack)return price; // Formato assente: usa il prezzo confezione e lo dichiara nel dettaglio.
 if(pack.family!==requestedBase.family||pack.amount<=0)return null;
 const baseQuantity=requestedBase.amount;
 const cost=pack.unitPrice?baseQuantity*pack.unitPrice:price*baseQuantity/pack.amount;
 return Number.isFinite(cost)&&cost>=0?cost:null;
}
function score(item,query){
 const parsed=window.PrezzoSpesaProductUtils?.parseRequest?.(query)||{query:String(query||"").replace(/\s*(?:\d+(?:[.,]\d+)?\s*x\s*)?\d+(?:[.,]\d+)?\s*(?:kg|g|gr|ml|cl|l|lt|litro|litri|pz|pezzi|unita|unità)\b/ig," ").trim()};
 const name=val(item,["name","nome","product_name","title","titolo","product","description"])+" "+val(item,["brand","marca"]);
 if(window.PrezzoSpesaProductUtils?.matchScore)return window.PrezzoSpesaProductUtils.matchScore(parsed.query,name);
 const q=norm(parsed.query).split(" ").filter(Boolean),n=norm(name).split(" ").filter(Boolean);if(!q.length||!n.length)return 0;
 const hits=q.filter(t=>n.some(x=>x===t||x.startsWith(t)||t.startsWith(x))).length;
 return hits===q.length?5:hits>0?2:0;
}
function isOfferRecord(item){return item.tipo_prezzo==="offerta"||item.is_offer===true||item.discounted===true}
function activeOffer(item){if(!isOfferRecord(item))return false;const expiry=val(item,["scadenza_offerta","valid_until","end_date","expires_at","date_to","validita","scadenza"]);return !expiry||!Number.isFinite(Date.parse(expiry))||Date.parse(expiry)>=Date.now()}
function bestMatch(items,query,unit,kind){
 const candidates=items.map(item=>({item,score:score(item,query),cost:unitCost(item,1,unit)})).filter(x=>x.score>0&&x.cost!==null);
 const filtered=candidates.filter(x=>kind==="offerta"?activeOffer(x.item):kind==="any"?true:!isOfferRecord(x.item));
 filtered.sort((a,b)=>a.cost-b.cost||b.score-a.score);return filtered[0]||null;
}
function equivalents(name){const n=norm(name);const groups=[[/passata|polpa|pelati|salsa di pomodoro/,"passata di pomodoro"],[/pasta|spaghetti|penne|fusilli|rigatoni/,"pasta"],[/riso|risotto/,"riso"],[/olio extravergine|olio evo|olio di oliva/,"olio"],[/parmigiano|grana|formaggio grattugiato/,"formaggio grattugiato"],[/latte intero|latte parzialmente scremato|latte scremato/,"latte"],[/uova|uovo/,"uova"],[/zucchine|carote|patate|cipolla|verdure/,"verdure"]];const g=groups.find(([re])=>re.test(n));return g?[g[1]]:[]}
function estimate(ingredient){
 const name=norm(ingredient.nome||ingredient.name),u=ingredient.unita||ingredient.unit,quantity=parseNumber(ingredient.quantita??ingredient.quantity),base=unitBase(quantity,u);if(!base)return null;
 const match=fallbackRates.find(x=>x.keys.test(name));let rate=match&&unitFamily(match.unit)===(base.family)?match.rate:base.family==="peso"?3.5:base.family==="volume"?2.2:.35;
 const cost=base.family==="pezzi"?base.amount*rate:base.amount/1000*rate;
 return Number.isFinite(cost)&&cost>=0?cost:null;
}
function resultRow(ingredient,candidate,source,detail){
 const q=parseNumber(ingredient.quantita??ingredient.quantity),u=ingredient.unita||ingredient.unit,base=unitBase(q,u);
 const cost=source==="tuo_prezzo"?parseManualPrice(ingredient.prezzoUtente??ingredient.userPrice):(candidate?unitCost(candidate.item,q,u):estimate(ingredient));
 const safe=Number.isFinite(cost)&&cost>=0?cost:(estimate(ingredient)??0);
 const map={offerta:"Offerta",prezzo_standard:"Prezzo standard",equivalente:"Equivalente",stima:"Stima","tuo_prezzo":"Tuo prezzo"};
 return {nome:clean(ingredient.nome||ingredient.name),quantita:q,unita:u,costoEsatto:safe,costoFormattato:money(safe),fonte:source,etichetta:map[source]||"Stima",dettaglioFonte:detail||"",id:ingredient.id};
}
function calcolaCostoIngrediente(ingrediente,catalogo={}){
 const q=parseNumber(ingrediente.quantita??ingrediente.quantity),u=ingrediente.unita||ingrediente.unit;
 if(!clean(ingrediente.nome||ingrediente.name)||!unitBase(q,u))return null;
 const manualRaw=ingrediente.prezzoUtente??ingrediente.userPrice;const manual=String(manualRaw??"").trim()===""?null:parseManualPrice(manualRaw);
 if(manual!==null)return resultRow(ingrediente,{item:{},}, "tuo_prezzo","Prezzo inserito da te");
 const query=(window.PrezzoSpesaProductUtils?.parseRequest?.(ingrediente.nome||ingrediente.name)||{query:ingrediente.nome||ingrediente.name}).query;
 for(const [key,source] of [["offerte","offerta"],["prezzi","prezzo_standard"]]){
  const found=bestMatch(catalogo[key]||[],query,u,source);if(found)return resultRow(ingrediente,found,source,val(found.item,["name","nome","product_name","title","titolo"])+" · "+val(found.item,["chain","store","retailer","insegna","supermarket","source"])+(val(found.item,["size","format","formato","quantita"])?" · "+val(found.item,["size","format","formato","quantita"]):" · formato non indicato")+(val(found.item,["price_without_discount","prezzo_precedente","previous_price","original_price"])? " · prezzo precedente "+money(parsePrice(val(found.item,["price_without_discount","prezzo_precedente","previous_price","original_price"]))):"")+(val(found.item,["conditions","condizioni","offer_conditions"])? " · condizioni: "+val(found.item,["conditions","condizioni","offer_conditions"]):"")+(val(found.item,["valid_until","validita","scadenza"])? " · valido fino al "+val(found.item,["valid_until","validita","scadenza"]):""));
 }
 for(const equivalent of equivalents(query)){const equivalentPool=[...(catalogo.offerte||[]),...(catalogo.prezzi||[])];const found=bestMatch(equivalentPool,equivalent,u,"offerta")||bestMatch(equivalentPool,equivalent,u,"prezzo_standard");if(found)return resultRow(ingrediente,found,"equivalente",val(found.item,["name","product_name","title"])||equivalent)}
 return resultRow(ingrediente,null,"stima","Valore medio indicativo di categoria");
}
function calcolaPiatto({nomePiatto="",budget=null,ingredienti=[]},catalogo={}){
 const righe=(ingredienti||[]).map(x=>calcolaCostoIngrediente(x,catalogo)).filter(Boolean);
 const totaleEsatto=righe.reduce((s,r)=>s+r.costoEsatto,0),b=budget===null||budget===""?null:parseNumber(budget);
 const conteggiFonti={offerta:0,prezzo_standard:0,equivalente:0,stima:0,tuo_prezzo:0};righe.forEach(r=>{if(conteggiFonti[r.fonte]!==undefined)conteggiFonti[r.fonte]++});
 return {nomePiatto:clean(nomePiatto),righe,totaleEsatto,totaleFormattato:money(totaleEsatto),budget:Number.isFinite(b)&&b>=0?b:null,differenza:Number.isFinite(b)&&b>=0?b-totaleEsatto:null,statoBudget:Number.isFinite(b)&&b>=0?(totaleEsatto<=b?"dentro":"fuori"):"non_impostato",conteggiFonti};
}
window.PrezzoSpesaRecipe={calcolaCostoIngrediente,calcolaPiatto,unitBase,measure};
let nextId=1,rows=[],cache=new Map(),busy=false;
function readCache(){try{const saved=JSON.parse(localStorage.getItem(cacheKey)||"{}");for(const [k,v] of Object.entries(saved))if(v&&Date.now()-v.time<30*60*1000)cache.set(k,v.data)}catch{}}
function writeCache(){try{const obj={};for(const [k,data] of cache)obj[k]={time:Date.now(),data};localStorage.setItem(cacheKey,JSON.stringify(obj))}catch{}}
function saveState(){try{const data={version:2,name:$("#recipe-name")?.value||"",budget:$("#recipe-budget")?.value||"",rows,method:$("#recipe-cook-method")?.value||"none",minutes:$("#recipe-cook-minutes")?.value||"15",manualCook:$("#recipe-cook-cost")?.value||""};localStorage.setItem(storageKey,JSON.stringify(data))}catch{}}
function restoreState(){try{const d=JSON.parse(localStorage.getItem(storageKey)||"null");if(!d||d.version!==2||!Array.isArray(d.rows))return false;$("#recipe-name").value=d.name||"";$("#recipe-budget").value=d.budget||"";rows=d.rows.slice(0,40).map(x=>({id:nextId++,name:clean(x.name),quantity:String(x.quantity??""),unit:["g","kg","ml","l","pz"].includes(x.unit)?x.unit:"g",userPrice:String(x.userPrice??"")}));$("#recipe-cook-method").value=d.method||"none";$("#recipe-cook-minutes").value=d.minutes||"15";$("#recipe-cook-cost").value=d.manualCook||"";return rows.length>0}catch{return false}}
function field(label,value,type,attrs,onInput){const wrap=document.createElement("label");wrap.className="recipe-field";const span=document.createElement("span");span.textContent=label;const input=document.createElement("input");input.type=type;input.value=value;Object.entries(attrs||{}).forEach(([k,v])=>input.setAttribute(k,String(v)));input.addEventListener("input",()=>onInput(input.value));wrap.append(span,input);return wrap}
function renderInputs(){
 const root=$("#recipe-ingredients");if(!root)return;root.replaceChildren();
 if(!rows.length){const empty=document.createElement("p");empty.className="recipe-empty";empty.textContent="Aggiungi il primo ingrediente per iniziare.";root.append(empty)}
 rows.forEach(row=>{
  const line=document.createElement("div");line.className="recipe-ingredient-row";
  line.append(field("Ingrediente",row.name,"text",{maxlength:90,placeholder:"Es. pasta, passata, basilico…",list:"recipe-suggestions",required:true},v=>{row.name=clean(v);saveState()}));
  line.append(field("Quantità",row.quantity,"text",{inputmode:"decimal",placeholder:"150",required:true,autocomplete:"off"},v=>{row.quantity=v;saveState()}));
  const unitWrap=document.createElement("label");unitWrap.className="recipe-field recipe-unit-field";const label=document.createElement("span");label.textContent="Unità";const select=document.createElement("select");[["g","g"],["kg","kg"],["ml","ml"],["l","l"],["pz","pz"]].forEach(([v,t])=>{const o=document.createElement("option");o.value=v;o.textContent=t;select.append(o)});select.value=row.unit;select.addEventListener("change",()=>{row.unit=select.value;saveState()});unitWrap.append(label,select);line.append(unitWrap);
  const remove=document.createElement("button");remove.type="button";remove.className="recipe-remove";remove.setAttribute("aria-label","Rimuovi ingrediente "+(row.name||""));remove.textContent="×";remove.addEventListener("click",()=>{rows=rows.filter(x=>x.id!==row.id);renderInputs();saveState()});line.append(remove);
  const manual=document.createElement("label");manual.className="recipe-field recipe-user-price";const mlabel=document.createElement("span");mlabel.textContent="Tuo prezzo per questa quantità (€) · facoltativo";const minput=document.createElement("input");minput.type="text";minput.inputMode="decimal";minput.placeholder="Lascia vuoto per il prezzo automatico";minput.value=row.userPrice||"";minput.addEventListener("input",()=>{row.userPrice=minput.value;saveState()});manual.append(mlabel,minput);line.append(manual);root.append(line);
 });
}
async function fetchJSON(url){
 const key=url;const cached=cache.get(key);if(cached)return cached;
 try{const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(3000)});if(!response.ok)return null;const data=await response.json();cache.set(key,data);writeCache();return data}catch{return null}
}
async function fetchIngredientCatalog(name){
 let city="";try{city=localStorage.getItem("spesameno-city-v1")||""}catch{}const parsed=window.PrezzoSpesaProductUtils?.parseRequest?.(name)||{query:String(name||"").replace(/\\s*(?:\\d+(?:[.,]\\d+)?\\s*x\\s*)?\\d+(?:[.,]\\d+)?\\s*(?:kg|g|gr|ml|cl|l|lt|litro|litri|pz|pezzi|unita|unità)\\b/ig," ").trim()||name};const q=new URLSearchParams({query:parsed.query});if(city)q.set("city",city);const key=norm(name)+"|"+norm(city);const cached=cache.get("catalog:"+key);if(cached)return cached;
 const [offersData,pricesData]=await Promise.all([fetchJSON("/api/offers?"+q),fetchJSON("/api/open-prices?"+q)]);
 const offers=getItems(offersData).map(x=>({...x,tipo_prezzo:"offerta"}));
 const catalog={offerte:offers,prezzi:getItems(pricesData)};cache.set("catalog:"+key,catalog);writeCache();return catalog;
}
async function withLimit(items,limit,fn){const out=new Array(items.length);let next=0;await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{while(next<items.length){const i=next++;try{out[i]=await fn(items[i])}catch{out[i]=null}}}));return out}
function cookingEstimate(method,minutes){
 const m=parseNumber(minutes);if(method==="none"||m===null||m<=0)return 0;
 const electricity=.31,gas=1.05;
 const perMinute={gas:(.12*gas)/60,induction:(1.7*electricity)/60,oven:(2.0*electricity)/60};
 const n=m* (perMinute[method]||0);return Number.isFinite(n)?n:0;
}
function cookInfo(){
 const method=$("#recipe-cook-method")?.value||"none",minutes=Math.max(0,Math.min(1440,parseNumber($("#recipe-cook-minutes")?.value)||0)),manualRaw=$("#recipe-cook-cost")?.value.trim()||"",manual=manualRaw?parseNumber(manualRaw):null;
 if(manual!==null&&manual>=0)return {cost:manual,source:"Tuo costo",label:"Costo di cottura inserito da te",method,minutes};
 if(method==="none"||minutes===0)return {cost:0,source:"Non conteggiata",label:"Cottura non conteggiata",method,minutes};
 const names={gas:"gas",induction:"induzione",oven:"forno elettrico"};return {cost:cookingEstimate(method,minutes),source:"Stima",label:"Cottura a "+names[method]+" ("+minutes+" min)",method,minutes};
}
function renderResults(result,cook,recipeName){
 const root=$("#recipe-results"),summary=$("#recipe-result-summary"),list=$("#recipe-result-rows"),tips=$("#recipe-budget-tips");root.hidden=false;summary.replaceChildren();list.replaceChildren();tips.replaceChildren();
 const total=result.totaleEsatto+cook.cost,top=document.createElement("div");top.className="recipe-total-card";const title=document.createElement("span");title.textContent=recipeName||"Costo della ricetta";const label=document.createElement("small");label.textContent="TOTALE PIATTO · INGREDIENTI + COTTURA";const amount=document.createElement("strong");amount.textContent=money(total);top.append(title,label,amount);
 const budgetCard=document.createElement("div");budgetCard.className="recipe-budget-card "+(result.budget===null?"no-budget":total<=result.budget?"within-budget":"over-budget");const btitle=document.createElement("strong"),btext=document.createElement("span");
 if(result.budget===null){btitle.textContent="Budget non impostato";btext.textContent="Inserisci un budget per confrontare il totale."}else if(total<=result.budget){btitle.textContent="Rientra nel budget";btext.textContent="Ti restano "+money(result.budget-total)+" su "+money(result.budget)+"."}else{btitle.textContent="Fuori budget di "+money(total-result.budget);btext.textContent="Il budget è "+money(result.budget)+", il costo stimato è "+money(total)+"."}
 budgetCard.append(btitle,btext);summary.append(top,budgetCard);
 const counts=result.conteggiFonti;$("#recipe-source-counts").textContent=counts.offerta+" in offerta · "+counts.prezzo_standard+" a prezzo standard · "+counts.equivalente+" equivalenti · "+counts.stima+" stime · "+counts.tuo_prezzo+" tuoi prezzi";
 const allRows=[...result.righe];allRows.forEach(r=>{const card=document.createElement("article");card.className="recipe-result-row";const left=document.createElement("div");left.className="recipe-result-main";const name=document.createElement("strong");name.textContent=r.nome+" — "+r.quantita.toLocaleString("it-IT")+" "+r.unita;const badge=document.createElement("span");badge.className="recipe-origin origin-"+norm(r.etichetta).replace(/ /g,"-");badge.textContent=r.etichetta;const ref=document.createElement("small");ref.textContent=r.dettaglioFonte;left.append(name,badge,ref);const right=document.createElement("strong");right.className="recipe-line-cost";right.textContent=r.costoFormattato;card.append(left,right);if(r.fonte==="stima"){const report=document.createElement("a");let city="";try{city=localStorage.getItem("spesameno-city-v1")||""}catch{}report.href="/contatti?tipo=Segnalazione%20prezzo&prodotto="+encodeURIComponent(r.nome)+"&citta="+encodeURIComponent(city);report.className="recipe-report-link";report.textContent="Segnala prezzo";left.append(report)}list.append(card)});
 const cooking=document.createElement("article");cooking.className="recipe-result-row recipe-cooking-result";const cleft=document.createElement("div");cleft.className="recipe-result-main";const ct=document.createElement("strong");ct.textContent=cook.label;const cb=document.createElement("span");cb.className="recipe-origin "+(cook.source==="Stima"?"origin-stima":"origin-prezzo-standard");cb.textContent=cook.source;cleft.append(ct,cb);const cc=document.createElement("strong");cc.className="recipe-line-cost";cc.textContent=money(cook.cost);cooking.append(cleft,cc);list.append(cooking);
 if(result.budget!==null&&total>result.budget){tips.hidden=false;const h=document.createElement("strong");h.textContent="Come rientrare nel budget";const p=document.createElement("p");p.textContent="Riduci la quantità degli ingredienti più costosi, scegli un formato convenienza o un prodotto in offerta. In alternativa, aumenta il budget di "+money(total-result.budget)+".";tips.append(h,p)}else tips.hidden=true;
}
async function calculate(event){
 event?.preventDefault();if(busy)return;const button=$("#recipe-calculate");if(!rows.length){$("#recipe-results").hidden=true;return}
 const ingredients=rows.map(r=>({id:r.id,nome:clean(r.name),quantita:parseNumber(r.quantity),unita:r.unit,prezzoUtente:r.userPrice}));
 if(ingredients.some(r=>!r.nome||!Number.isFinite(r.quantita)||r.quantita<=0||!unitBase(r.quantita,r.unita))){const status=$("#recipe-status");if(status)status.textContent="Controlla nome, quantità e unità degli ingredienti.";return}
 const budgetRaw=$("#recipe-budget").value.trim(),budget=budgetRaw===""?null:parseNumber(budgetRaw);if(budgetRaw!==""&&(!Number.isFinite(budget)||budget<0||budget>100000)){const status=$("#recipe-status");if(status)status.textContent="Inserisci un budget valido (zero o maggiore).";return}
 saveState();busy=true;button.disabled=true;const original=button.textContent;button.textContent="Calcolo…";const status=$("#recipe-status");if(status)status.textContent=navigator.onLine?"Aggiorno i prezzi disponibili; le stime restano utilizzabili.":"Offline: uso i prezzi salvati e le stime locali.";
 try{
  const catalogByName=new Map();const names=[...new Set(ingredients.map(x=>norm(x.nome)))];
  const loaded=await withLimit(names,8,async name=>({name,catalog:await fetchIngredientCatalog(ingredients.find(x=>norm(x.nome)===name).nome)}));loaded.forEach(x=>{if(x)catalogByName.set(x.name,x.catalog)});
  const enriched=ingredients.map(ingredient=>{const catalog=catalogByName.get(norm(ingredient.nome))||{};return calcolaCostoIngrediente(ingredient,catalog)});
  const result=calcolaPiatto({nomePiatto:$("#recipe-name").value,budget,ingredienti:ingredients.map((x,i)=>({...x,prezzoUtente:x.prezzoUtente}))},{});
  result.righe=enriched;result.totaleEsatto=enriched.reduce((s,x)=>s+x.costoEsatto,0);result.totaleFormattato=money(result.totaleEsatto);result.conteggiFonti={offerta:0,prezzo_standard:0,equivalente:0,stima:0,tuo_prezzo:0};enriched.forEach(x=>result.conteggiFonti[x.fonte]++);
  const cook=cookInfo();renderResults(result,cook,clean($("#recipe-name").value));if(status)status.textContent=navigator.onLine?"Calcolo completato. I prezzi non disponibili sono indicati come stime.":"Calcolo completato offline con cache e stime locali.";
 }catch{const result=calcolaPiatto({nomePiatto:$("#recipe-name").value,budget,ingredienti},{ });const cook=cookInfo();renderResults(result,cook,clean($("#recipe-name").value));if(status)status.textContent="Alcuni dati non sono raggiungibili: il totale usa stime locali dove necessario."}
 finally{busy=false;button.disabled=false;button.textContent=original}
}
const add=$("#recipe-add"),form=$("#recipe-form");if(!form)return;
add.addEventListener("click",()=>{if(rows.length>=40)return;rows.push({id:nextId++,name:"",quantity:"",unit:"g",userPrice:""});renderInputs();saveState();$("#recipe-ingredients input")?.focus()});
form.addEventListener("submit",calculate);
["recipe-name","recipe-budget","recipe-cook-method","recipe-cook-minutes","recipe-cook-cost"].forEach(id=>$("#"+id)?.addEventListener("input",saveState));
$("#recipe-cook-method")?.addEventListener("change",saveState);
const suggestions=document.createElement("datalist");suggestions.id="recipe-suggestions";["Pasta","Spaghetti","Riso","Passata di pomodoro","Pomodori pelati","Olio extravergine","Formaggio grattugiato","Parmigiano","Uova","Latte","Burro","Farina","Patate","Zucchine","Carote","Cipolla","Pollo","Tonno","Sale","Pepe","Basilico"].forEach(x=>{const o=document.createElement("option");o.value=x;suggestions.append(o)});document.body.append(suggestions);
readCache();if(!restoreState()){rows=[{id:nextId++,name:"Pasta",quantity:"150",unit:"g",userPrice:""},{id:nextId++,name:"Passata di pomodoro",quantity:"100",unit:"g",userPrice:""},{id:nextId++,name:"Olio extravergine",quantity:"10",unit:"ml",userPrice:""}]}renderInputs();
window.addEventListener("online",()=>{const s=$("#recipe-status");if(s)s.textContent="Connessione ripristinata. I prezzi si aggiorneranno al prossimo calcolo."});
window.addEventListener("offline",()=>{const s=$("#recipe-status");if(s)s.textContent="Sei offline: puoi continuare a modificare la ricetta, i dati restano salvati."});
})();