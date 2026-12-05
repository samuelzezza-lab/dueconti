const API_BASE="/api/offers";
const OPEN_PRICES_API="/api/open-prices";
const $=(s,r=document)=>r.querySelector(s);
const listKey="spesameno-list-v1";
const cityKey="spesameno-city-v1";
const userPriceKey="spesafacile-user-prices-v1";
const state={list:loadList(),toastTimer:null,comparing:false,lastOffers:[],lastQuery:'',lastCity:'',lastData:{},lastBasketShare:"",lastCompareCity:"",basketRefreshTimer:null,basketRefreshPending:false};
function safeText(value,max=180){return String(value??"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/[<>]/g,"").replace(/\s+/g," ").trim().slice(0,max)}
function validSearch(value,min,max){const raw=String(value??"");const clean=safeText(raw,max);return clean.length>=min&&!/[<>]/.test(raw)?clean:""}
function loadList(){try{const v=JSON.parse(localStorage.getItem(listKey)||"[]");if(!Array.isArray(v))return[];const seen=new Set();return v.filter(x=>x&&typeof x==="object"&&!Array.isArray(x)&&typeof x.name==="string").slice(0,100).map((x,i)=>{const id=safeText(x.id,80)||"legacy-"+i+"-"+Date.now();const unique=seen.has(id)?id+"-"+i:id;seen.add(unique);const raw=Number(x.quantity);return{id:unique,name:safeText(x.name,90),quantity:Number.isFinite(raw)?Math.max(1,Math.min(99,Math.round(raw))):1,checked:x.checked===true}}).filter(x=>x.name)}catch{return[]}}
function saveList(){state.lastBasketShare="";try{localStorage.setItem(listKey,JSON.stringify(state.list))}catch{}if(state.lastCompareCity)scheduleBasketRefresh()}
function scheduleBasketRefresh(){if(state.basketRefreshTimer)clearTimeout(state.basketRefreshTimer);state.basketRefreshTimer=setTimeout(()=>{state.basketRefreshTimer=null;if(state.comparing){state.basketRefreshPending=true;return}compareBasket()},220)}
function toast(message){const el=$("#toast");if(!el)return;el.textContent=message;el.classList.add("show");clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.remove("show"),2400)}
function loadExampleList(){
 const examples=["Latte 1 litro","Pasta 500 g","Uova 6 pezzi","Olio extravergine 1 litro","Caffè 250 g"];
 state.list=[];examples.forEach(name=>state.list.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random(),name,quantity:1,checked:false}));
 saveList();renderList();toast("Lista d’esempio caricata.");
}
function addItem(name){const clean=safeText(name,90);if(!clean)return;if(state.list.some(x=>x.name.toLocaleLowerCase("it")===clean.toLocaleLowerCase("it"))){toast("Questo prodotto è già nel carrello.");return}state.list.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random(),name:clean,quantity:1,checked:false});saveList();renderList();toast("Aggiunto al carrello.")}
function addRecipeIngredients(raw){
 let ingredients=[];try{ingredients=JSON.parse(raw)}catch{toast("Non è stato possibile leggere gli ingredienti.");return}
 if(!Array.isArray(ingredients)||!ingredients.length||ingredients.length>40){toast("Lista ingredienti non valida.");return}
 let added=0;
 for(const entry of ingredients){
  const rawAmount=entry?.quantity;
  const numericAmount=typeof rawAmount==="number"||(typeof rawAmount==="string"&&/^\d+(?:\.\d+)?$/.test(rawAmount.trim()));
  const amountLabel=!numericAmount&&rawAmount?safeText(rawAmount,24):"";
  const name=safeText(String(entry?.name||"")+(amountLabel?" "+amountLabel:""),90);
  if(!name)continue;
  const quantity=numericAmount?Math.max(1,Math.min(99,Number(rawAmount)||1)):1;
  const existing=state.list.find(item=>item.name.toLocaleLowerCase("it")===name.toLocaleLowerCase("it"));
  if(existing){existing.quantity=Math.min(99,(existing.quantity||1)+quantity);existing.checked=false}
  else state.list.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random(),name,quantity,checked:false});
  added++;
  if(state.list.length>=100)break;
 }
 saveList();renderList();toast(added+" ingredienti aggiunti o aggiornati nel carrello.");
}
function renderList(){
 const root=$("#shopping-list"),count=$("#list-count"),side=$("#sidebar-list-count");
 if(side)side.textContent=String(state.list.length);
 if(!root||!count)return;
 count.textContent=state.list.length+(state.list.length===1?" prodotto":" prodotti");
 root.replaceChildren();
 if(!state.list.length){const li=document.createElement("li");li.className="list-empty";const message=document.createElement("p");message.textContent="Il carrello è vuoto. Prova con una lista d’esempio oppure aggiungi i tuoi prodotti.";const example=document.createElement("button");example.type="button";example.className="load-example-list";example.textContent="Carica lista d’esempio";example.addEventListener("click",loadExampleList);li.append(message,example);root.append(li);return}
 state.list.forEach(item=>{
  const li=document.createElement("li"),label=document.createElement("label"),check=document.createElement("input"),name=document.createElement("span"),qty=document.createElement("input"),remove=document.createElement("button"),tools=document.createElement("div");
  li.className="basket-item";check.type="checkbox";check.checked=!!item.checked;check.setAttribute("aria-label","Segna "+item.name+" come già acquistato");
  check.addEventListener("change",()=>{item.checked=check.checked;saveList();renderList()});
  name.textContent=item.name;if(item.checked)label.classList.add("checked");label.append(check,name);
  tools.className="basket-item-tools";qty.type="number";qty.min="1";qty.max="99";qty.value=String(item.quantity||1);qty.setAttribute("aria-label","Quantità per "+item.name);
  qty.addEventListener("change",()=>{const value=Number(qty.value);item.quantity=Number.isFinite(value)?Math.max(1,Math.min(99,Math.round(value))):1;qty.value=String(item.quantity);saveList();renderList()});
  remove.type="button";remove.className="remove-item";remove.textContent="×";remove.setAttribute("aria-label","Rimuovi "+item.name);
  remove.addEventListener("click",()=>{state.list=state.list.filter(x=>x.id!==item.id);saveList();renderList()});
  tools.append(qty,remove);li.append(label,tools);root.append(li);
 });
}
async function fetchOpenPricesFallback(query,city,ean=""){
 try{
  const url=new URL(OPEN_PRICES_API,location.origin);url.searchParams.set("query",query);if(city)url.searchParams.set("city",city);if(ean)url.searchParams.set("ean",ean);
  const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(8500)});
  if(!response.ok||!response.headers.get("content-type")?.includes("application/json"))return null;
  const data=await response.json(),rows=Array.isArray(data?.prices)?data.prices:(data?.normal_price?[data.normal_price]:[]);
  const valid=rows.filter(row=>{
   const date=String(row?.date||"");const parsed=/^\d{4}-\d{2}-\d{2}$/.test(date)?Date.parse(date+"T00:00:00Z"):NaN;
   return row&&Number.isFinite(Number(row.price))&&Number(row.price)>0&&row.currency==="EUR"&&Number.isFinite(parsed)&&parsed<=Date.now()&&parsed>=Date.now()-365*86400000&&row.source==="Open Prices"&&["normale","offerta"].includes(row.tipo_prezzo);
  }).map(row=>({
   name:row.product_name||query,price_eur:Number(row.price),price:Number(row.price),size:row.format||"",format:row.format||"",
   chain:row.store||"Punto vendita non indicato",store_city:row.city||"",ean:row.ean||"",
   tipo_prezzo:row.tipo_prezzo,scadenza_offerta:row.scadenza_offerta||null,
   fonte:"Open Prices",source:"Open Prices",data_rilevazione:row.date,
   price_without_discount:row.price_without_discount,unit_price:row.unit_price,unit_label:row.unit_price_label||row.unit_label||""
  }));
  return {...data,prices:valid,offer_prices:valid.filter(row=>row.tipo_prezzo==="offerta"&&(!row.scadenza_offerta||!Number.isFinite(Date.parse(row.scadenza_offerta))||Date.parse(row.scadenza_offerta+"T23:59:59")>=Date.now())),normal_prices:valid.filter(row=>row.tipo_prezzo==="normale"),normal_price:valid.find(row=>row.tipo_prezzo==="normale")||null};
 }catch{return null}
}
function getItems(data){if(Array.isArray(data))return data.slice(0,100).filter(x=>x&&typeof x==="object"&&!Array.isArray(x));if(!data||typeof data!=="object"||Array.isArray(data))return[];for(const k of ["offers","results","items","data"]){if(Array.isArray(data[k]))return data[k].slice(0,100).filter(x=>x&&typeof x==="object"&&!Array.isArray(x));if(data[k]&&Array.isArray(data[k].offers))return data[k].offers.slice(0,100).filter(x=>x&&typeof x==="object"&&!Array.isArray(x))}return[]}
function val(o,keys){for(const k of keys)if(o?.[k]!==undefined&&o[k]!==null&&o[k]!=="")return o[k];return""}
function parsePrice(v){if(typeof v==="number")return Number.isFinite(v)?v:null;if(typeof v!=="string")return null;let s=v.replace(/[^0-9,.-]/g,"");if(!s)return null;if(s.includes(",")&&s.includes("."))s=s.replace(/\./g,"").replace(",",".");else if(s.includes(","))s=s.replace(",",".");const n=Number(s);return Number.isFinite(n)&&n>=0&&n<=100000?n:null}
function userPriceRecords(){
 try{
  const rows=JSON.parse(localStorage.getItem(userPriceKey)||"[]");if(!Array.isArray(rows))return[];
  const cutoff=Date.now()-30*24*60*60*1000;
  return rows.filter(x=>x&&typeof x==="object"&&Number.isFinite(Number(x.prezzo??x.price))&&Number(x.prezzo??x.price)>0&&Number(x.prezzo??x.price)<=10000&&Number.isFinite(Date.parse(x.data_rilevazione||x.createdAt))&&Date.parse(x.data_rilevazione||x.createdAt)>=cutoff).slice(-200).map(x=>{
   const name=safeText(x.nome_prodotto||x.product,90),area=safeText(x.zona_o_citta||x.city,60),store=safeText(x.insegna||x.retailer,100),format=safeText(x.formato||x.format,80),price=Number(x.prezzo??x.price),createdAt=x.data_rilevazione||x.createdAt;
   return {...x,nome_prodotto:name,product:name,productKey:x.productKey||normalizeProductText(name),zona_o_citta:area,city:area,cityKey:x.cityKey||normalizeProductText(area),insegna:store,retailer:store,retailerKey:x.retailerKey||normalizeProductText(store)||"__senza_insegna__",formato:format,format,prezzo:price,price,tipo_prezzo:x.tipo_prezzo==="offerta"?"offerta":"normale",fonte:x.fonte|| (x.source==="reported"?"Segnalazione utente":"Segnalazione utente"),source:"reported",data_rilevazione:createdAt,createdAt,prezzo_unitario:x.prezzo_unitario??null,scadenza_offerta:x.scadenza_offerta||null};
  });
 }catch{return[]}
}
function saveUserPrice(product,city,retailer,rawPrice,source="manual",rawFormat="",options={}){
 const name=safeText(product,90),area=safeText(city,60)||"Località non indicata",store=safeText(retailer,140)||"Insegna non indicata",format=safeText(rawFormat,80),price=Number(String(rawPrice).replace(",","."));
 const tipo=options.tipo_prezzo==="offerta"?"offerta":"normale",ean=safeText(options.ean||"",32).replace(/[^0-9]/g,""),expiry=tipo==="offerta"&&options.scadenza_offerta?String(options.scadenza_offerta).slice(0,10):null;
 if(name.length<2||area.length<2||store.length<2||/[<>]/.test(String(product)+String(city)+String(retailer)+String(rawFormat))||!Number.isFinite(price)||price<=0||price>10000||!/^\d{1,5}(?:[.,]\d{1,2})?$/.test(String(rawPrice).trim())||(ean&&!/^\d{8,14}$/.test(ean)))return false;
 const measure=parseUnitMeasure(format),unitPrice=measure?Math.round((price/measure.amount)*10000)/10000:null,now=new Date().toISOString();
 const record={insegna:store,zona_o_citta:area,nome_prodotto:name,ean:ean||null,formato:format||null,prezzo:Math.round(price*100)/100,prezzo_unitario:unitPrice,tipo_prezzo:tipo,scadenza_offerta:expiry,fonte:source==="reported"?"Segnalazione utente":"Segnalazione utente",data_rilevazione:now,punto_vendita_indirizzo:store,product:name,productKey:normalizeProductText(name),city:area,cityKey:normalizeProductText(area),retailer:store,retailerKey:normalizeProductText(store)||"__senza_insegna__",format,price:Math.round(price*100)/100,source:"reported",createdAt:now};
 const rows=userPriceRecords().filter(x=>!(x.productKey===record.productKey&&x.cityKey===record.cityKey&&(x.retailerKey||"__senza_insegna__")===record.retailerKey&&x.tipo_prezzo===tipo));
 rows.push(record);
 try{localStorage.setItem(userPriceKey,JSON.stringify(rows.slice(-200)));return true}catch{return false}
}
function getSavedUserPrice(product,city){
 const p=normalizeProductText(product),c=normalizeProductText(city);
 return userPriceRecords().filter(x=>x.productKey===p&&x.cityKey===c).sort((a,b)=>a.price-b.price||Date.parse(b.createdAt)-Date.parse(a.createdAt))[0]||null;
}
function userPriceDate(value){return new Intl.DateTimeFormat("it-IT",{day:"2-digit",month:"2-digit",year:"numeric"}).format(new Date(value))}
function normalizePriceRecord(item,city,defaultSource="Prezzi in Vista"){
 const rawPrice=val(item,["price_eur","price","prezzo","offer_price","current_price","amount","bestPrice"]),price=parsePrice(rawPrice);
 const discounted=parsePrice(val(item,["price_without_discount","prezzo_precedente","prezzoPrecedente","previous_price","original_price","was_price","prezzo_originale"]));
 const tipo=item?.tipo_prezzo==="offerta"||(!item?.tipo_prezzo&&discounted!==null&&price!==null&&discounted>price)?"offerta":(item?.tipo_prezzo==="normale"?"normale":(defaultSource==="Prezzi in Vista"?"offerta":"normale"));
 const format=safeText(val(item,["size","format","formatted_size","formato","quantita","quantity_description"]),100),unit=unitPriceInfo(item)|| (format&&price?(()=>{const m=parseUnitMeasure(format);return m?{price:price/m.amount,unit:m.unit}:null})():null);
 const expiry=tipo==="offerta"?(item?.scadenza_offerta||val(item,["valid_until","end_date","expires_at","validity","date_to","validita","scadenza"])||null):null;
 const sourceText=String(item?.fonte||item?.source||defaultSource);const fonte=sourceText.includes("Open Prices")?"Open Prices":sourceText.includes("Segnalazione")?"Segnalazione utente":"Prezzi in Vista";
 const date=item?.data_rilevazione||item?.date||item?.retrieved_at||new Date().toISOString();
 const insegna=safeText(item?.insegna||item?.chain||item?.retailer||item?.store||item?.store_name||item?.supermarket||item?.supermercato||"",140)||"Insegna non indicata";
 return {...item,insegna,zona_o_citta:safeText(item?.zona_o_citta||item?.store_city||item?.city||city,80)||"Località non indicata",nome_prodotto:safeText(item?.nome_prodotto||item?.nome||item?.name||item?.titolo||item?.title||item?.product_name||"",140),ean:safeText(item?.ean||item?.barcode||item?.product_code||"",32)||null,formato:format||null,prezzo:price,prezzo_unitario:unit?.price??parsePrice(val(item,["unit_price","prezzo_unitario","prezzoUnitario"])),prezzo_precedente:discounted,condizioni:val(item,["conditions","condizioni","offer_conditions"])||null,prezzo_unitario_label:val(item,["unit_price_label","unit_label","prezzo_unitario_label"])||null,tipo_prezzo:tipo,scadenza_offerta:expiry,fonte,data_rilevazione:date,price_eur:price,price,format,size:format,chain:insegna,source:fonte};
}
function reportedPriceOffers(query,city){
 const q=normalizeProductText(query),c=normalizeProductText(city);
 return userPriceRecords().filter(row=>row.cityKey===c&&classifyOfferMatch({name:row.nome_prodotto},query)!=="other").map(row=>({
  name:row.nome_prodotto,price_eur:row.prezzo,price:row.prezzo,size:row.formato||"",format:row.formato||"",
  chain:row.insegna,retailer:row.insegna,store_address:row.punto_vendita_indirizzo||"",
  tipo_prezzo:row.tipo_prezzo,scadenza_offerta:row.scadenza_offerta,
  fonte:"Segnalazione utente",source:"Segnalazione utente",data_rilevazione:row.data_rilevazione,
  ean:row.ean||"",prezzo_unitario:row.prezzo_unitario
 }));
}
function openPriceReportModal(product,city,retailer="",prefillPrice="",prefillFormat=""){
 const searchQuery=state.lastQuery||product;
 const existing=document.querySelector("#price-report-dialog");if(existing)existing.remove();
 const dialog=document.createElement("dialog");dialog.id="price-report-dialog";dialog.className="price-report-modal";
 const form=document.createElement("form");form.method="dialog";form.className="price-report-form";
 const head=document.createElement("div");head.className="price-report-head";
 const heading=document.createElement("h2");heading.textContent="Segnala un prezzo";
 const close=document.createElement("button");close.type="button";close.className="price-report-close";close.setAttribute("aria-label","Chiudi");close.textContent="×";close.addEventListener("click",()=>dialog.close());
 head.append(heading,close);form.append(head);
 const field=(labelText,type,value,required=false,placeholder="")=>{const label=document.createElement("label");label.textContent=labelText;const input=document.createElement("input");input.type=type;input.value=value||"";input.required=required;input.placeholder=placeholder;input.maxLength=type==="date"?10:140;label.append(input);form.append(label);return input};
 const name=field("Prodotto","text",product,true);name.readOnly=true;
 const zone=field("Zona / città","text",city||state.lastCity||"",true,"Es. Torino");
 const retailerInput=field("Insegna","text",retailer,true,"Es. Coop, Lidl, Esselunga");
 const address=field("Punto vendita / indirizzo (facoltativo)","text","");
 const price=field("Prezzo (€)","text",prefillPrice,true,"Es. 1,29");price.inputMode="decimal";price.pattern="\\d{1,5}([.,]\\d{1,2})?";
 const typeLabel=document.createElement("label");typeLabel.textContent="Tipo";
 const type=document.createElement("select");type.required=true;type.add(new Option("Prezzo normale","normale"));type.add(new Option("In offerta","offerta"));typeLabel.append(type);form.append(typeLabel);
 const format=field("Formato (facoltativo)","text",prefillFormat,"","Es. 1 l, 500 g, 6 pezzi");
 const ean=field("EAN / codice a barre (facoltativo)","text","","","Es. 8001234567890");ean.inputMode="numeric";ean.pattern="\\d{8,14}";
 const expiry=field("Scadenza offerta (facoltativa)","date","");
 const expiryWrap=expiry.parentElement;expiryWrap.className="price-report-expiry";
 expiryWrap.hidden=true;type.addEventListener("change",()=>{expiryWrap.hidden=type.value!=="offerta"});
 const preview=document.createElement("p");preview.className="price-report-preview";preview.textContent="Il prezzo al kg/litro verrà calcolato automaticamente quando il formato è riconoscibile.";form.append(preview);
 format.addEventListener("input",()=>{const measure=parseUnitMeasure(format.value),amount=Number(String(price.value).replace(",","."));preview.textContent=measure&&Number.isFinite(amount)&&amount>0?"Prezzo unitario stimato: "+money(amount/measure.amount)+"/"+(measure.unit==="pz"?"pezzo":measure.unit):"Il prezzo al kg/litro verrà calcolato automaticamente quando il formato è riconoscibile."});
 price.addEventListener("input",()=>format.dispatchEvent(new Event("input")));
 const error=document.createElement("p");error.className="price-report-error";error.setAttribute("aria-live","polite");form.append(error);
 const submit=document.createElement("button");submit.type="submit";submit.className="price-report-submit";submit.textContent="Salva e mostra il prezzo";form.append(submit);
 form.addEventListener("submit",event=>{
  event.preventDefault();error.textContent="";
  const amount=String(price.value).trim(),num=Number(amount.replace(",",".")),fmt=safeText(format.value,80),measure=parseUnitMeasure(fmt);
  if(!/^\\d{1,5}(?:[.,]\\d{1,2})?$/.test(amount)||!Number.isFinite(num)||num<=0||num>10000){error.textContent="Inserisci un prezzo maggiore di zero e non superiore a 10.000 €.";price.focus();return}
  if(fmt&&!measure){error.textContent="Formato non riconosciuto: usa, per esempio, 500 g, 1 l o 6 pezzi.";format.focus();return}
  if(ean.value&&!/^\\d{8,14}$/.test(ean.value.trim())){error.textContent="Il codice EAN deve contenere da 8 a 14 cifre.";ean.focus();return}
  if(type.value==="offerta"&&expiry.value&&Number.isFinite(Date.parse(expiry.value))&&Date.parse(expiry.value+"T23:59:59")<Date.now()){error.textContent="La scadenza dell'offerta non può essere nel passato.";expiry.focus();return}
  const store=[safeText(retailerInput.value,100),safeText(address.value,140)].filter(Boolean).join(" · ");
  if(!saveUserPrice(name.value,zone.value,store,num.toFixed(2),"reported",fmt,{tipo_prezzo:type.value,scadenza_offerta:expiry.value||null,ean:ean.value})){error.textContent="Controlla insegna, città e prezzo: non è stato possibile salvare.";return}
  const newRows=reportedPriceOffers(name.value,zone.value);
  const newRow=newRows[newRows.length-1];
  if(newRow){const combined=[...state.lastOffers.filter(row=>!(row.fonte==="Segnalazione utente"&&normalizeProductText(row.name)===normalizeProductText(newRow.name)&&normalizeProductText(row.chain)===normalizeProductText(newRow.chain))),newRow];renderOffers(combined,searchQuery,zone.value,state.lastData||{});}
  dialog.close();dialog.remove();toast("Prezzo segnalato e aggiunto subito ai risultati. Salvato su questo dispositivo.");
 });
 dialog.append(form);document.body.append(dialog);
 if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");
 zone.focus();
}
function money(v){const n=typeof v==="number"?v:parsePrice(v);return n===null?"Prezzo non indicato":new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(n)}
function parseUnitMeasure(size){
 const shared=globalThis.PrezzoSpesaProductUtils?.parseMeasure?.(size);
 if(shared)return {amount:shared.amount,unit:shared.unit};
 const text=String(size??"").toLocaleLowerCase("it").replace(/,/g,".").replace(/\s+/g," ").trim();if(/-\s*\d/.test(text))return null;
 const multi=text.match(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*(kg|g|gr|ml|cl|l|lt|litro|litri|pz|pezz[oi]|unita|unità)\b/i);
 const m=multi||text.match(/(\d+(?:\.\d+)?)\s*(kg|g|gr|ml|cl|l|lt|litro|litri|pz|pezz[oi]|unita|unità)\b/i);if(!m)return null;
 let amount=multi?Number(m[1])*Number(m[2]):Number(m[1]),unit=(multi?m[3]:m[2]).toLowerCase();if(["g","gr"].includes(unit)){amount/=1000;unit="kg"}else if(["ml","cl"].includes(unit)){amount/=unit==="cl"?100:1000;unit="l"}else if(["lt","litro","litri"].includes(unit))unit="l";else if(["pezzo","pezzi","unita","unità"].includes(unit))unit="pz";
 return Number.isFinite(amount)&&amount>0?{amount,unit}:null;
}
function unitPriceInfo(item){
 const supplied=parsePrice(val(item,["unit_price","prezzo_unitario","prezzoUnitario"])),suppliedLabel=String(val(item,["unit_price_label","unit_label","prezzo_unitario_label","price_per_unit"])||item?.unit_price||"").toLocaleLowerCase("it");
 if(Number.isFinite(supplied)&&supplied>0){const unit=suppliedLabel.includes("kg")?"kg":suppliedLabel.includes("/l")||suppliedLabel.includes("€/l")||suppliedLabel.includes("litro")?"l":suppliedLabel.includes("pezzo")||suppliedLabel.includes("/pz")||suppliedLabel.includes("pz")?"pz":"";if(unit)return {amount:1,unit,price:supplied}}
 const size=val(item,["size","format","formatted_size","formato","quantita","quantity_description","weight","volume"]);
 const measure=parseUnitMeasure(size),price=parsePrice(val(item,["price_eur","price","offer_price","current_price","amount","bestPrice"]));
 if(measure&&price!==null&&price>0&&Number.isFinite(price/measure.amount))return {amount:measure.amount,unit:measure.unit,price:price/measure.amount};
 const conditionText=String(val(item,["conditions","condizioni","offer_conditions"])||"");
 const unitMatch=conditionText.match(/(\d+(?:[.,]\d+)?)\s*€?\s*(?:al|\/)\s*(kg|l|litro|pz|pezzo)/i)||conditionText.match(/(?:al|\/)\s*(kg|l|litro|pz|pezzo)\s*(\d+(?:[.,]\d+)?)/i);
 if(unitMatch){const firstIsUnit=/^(kg|l|litro|pz|pezzo)$/i.test(unitMatch[1]),amount=parsePrice(firstIsUnit?unitMatch[2]:unitMatch[1]),unit=String(firstIsUnit?unitMatch[1]:unitMatch[2]).toLowerCase();if(amount&&amount>0)return {amount:1,unit:unit==="litro"?"l":unit==="pezzo"?"pz":unit,price:amount}}
 return null;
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
 const parsed=globalThis.PrezzoSpesaProductUtils?.parseRequest?.(query)||{query:String(query||"").replace(/\s*(?:\d+(?:[.,]\d+)?\s*x\s*)?\d+(?:[.,]\d+)?\s*(?:kg|g|gr|ml|cl|l|lt|litro|litri|pz|pezzi|unita|unità)\b/ig," ").trim()||query,measure:null};
 const q=normalizeProductText(parsed.query),name=normalizeProductText([offerName(item),val(item,["brand","marca"])].filter(Boolean).join(" "));
 if(!q||!name)return "other";
 const candidateText=[offerName(item),val(item,["brand","marca"])].filter(Boolean).join(" ");const score=globalThis.PrezzoSpesaProductUtils?.matchScore?globalThis.PrezzoSpesaProductUtils.matchScore(parsed.query,candidateText):(()=>{const stem=t=>t.length>5?t.replace(/[ieao]$/,""):t;const wanted=q.split(" ").filter(Boolean).map(stem),available=name.split(" ").filter(Boolean).map(stem);return wanted.some(t=>available.some(x=>x===t||x.startsWith(t)||t.startsWith(x)))?2:0})();
 if(score<=0)return "other";
 const category=normalizeProductText(val(item,["category","category_name","department","family","product_category"])||"");
 const foodQuery=/\b(caffe|arance|arancia|uva|mele|pere|banane|fragole|pomodori|patate|carote|insalata|latte|pasta|mozzarella)\b/.test(q);
 if(foodQuery){
  const nonFoodObject=/\b(tazzin[ae]|tazzinette|tazze|bicchier[ei]|ciotol[ae]|scodelle|piatt[io]|stoviglie|posate|vasi|contenitori|arredamento|decorazioni|decorazione|tovagli[ae]|tovaglioli|portacandele|soprammobili|cuscini|tessili|profum[oi]|deodoranti|detergenti|shampoo|saponi|creme|cosmetici|candela|candele|diffusori|accessori)\b/;
  const flavorOrColor=/(?:\bcolor[ei]?\s+|\bcolore\s+|\bprofumo\s+di\s+|\bal\s+profumo\s+di\s+|\bgusto\s+|\baroma\s+)(?:uva|arancia|arance|caffe)\b/;
  if(nonFoodObject.test(name)||flavorOrColor.test(name))return "other";
  if(/\b(arance|arancia)\b/.test(q)&&/\b(aranciata|bibita|gassata|soft drink|soda|succo|nettare)\b/.test(name))return "other";
  if(/\buva\b/.test(q)&&/\b(color|colore|polvere|malva)\b/.test(name))return "other";
  if(category&&/\b(non alimentare|casa|arredo|arredamento|casalinghi|cura persona|profumeria)\b/.test(category))return "other";
 }
 const first=q.split(" ")[0],at=name.indexOf(first),before=name.slice(0,at).trim().split(" ");
 const connectors=["al","allo","alla","alle","agli","ai","all","a","del","dello","della","delle","degli","dei","di","con","gusto","sapore","aroma","aromatizzato","aromatizzata","ripieno","ripiena","ripieni","ripiene","profumo","profumata","profumato"];
 return connectors.includes(before[before.length-1])?"secondary":"primary";
}
function productEquivalentQueries(query){
 const q=normalizeProductText((globalThis.PrezzoSpesaProductUtils?.parseRequest?.(query)||{query}).query);
 const rules=[
  [/\b(passata|polpa|pelati|salsa di pomodoro)\b/,"passata di pomodoro"],
  [/\b(spaghetti|penne|fusilli|rigatoni|maccheroni)\b/,"pasta"],
  [/\b(risotto)\b/,"riso"],
  [/\b(olio extravergine|olio evo|olio di oliva)\b/,"olio"],
  [/\b(parmigiano|grana padano)\b/,"formaggio grattugiato"],
  [/\b(latte intero|latte scremato|latte parzialmente scremato)\b/,"latte"],
  [/\b(pomodori freschi|pomodori)\b/,"passata di pomodoro"],
  [/\b(zucchine|carote|patate|cipolla)\b/,"verdure"]
 ];
 const found=rules.find(([pattern])=>pattern.test(q))?.[1];
 return found&&normalizeProductText(found)!==q?[found]:[];
}
function comparePriceConvenience(a,b){const ua=unitPriceInfo(a),ub=unitPriceInfo(b),pa=parsePrice(val(a,["price_eur","price","offer_price","current_price","amount","bestPrice"])),pb=parsePrice(val(b,["price_eur","price","offer_price","current_price","amount","bestPrice"]));if(ua&&ub&&ua.unit===ub.unit&&Math.abs(ua.price-ub.price)>0.000001)return ua.price-ub.price;return (pa??Infinity)-(pb??Infinity)}
function sortOfferMatches(items,query){const rank={primary:0,secondary:1,other:2};return items.slice().sort((a,b)=>rank[classifyOfferMatch(a,query)]-rank[classifyOfferMatch(b,query)]||comparePriceConvenience(a,b)||offerName(a).localeCompare(offerName(b),"it"))}
function offerCategory(item){
 const text=normalizeProductText([
  val(item,["category","category_name","department","family","product_category"]),
  val(item,["name","product_name","title","product","description"])
 ].filter(Boolean).join(" "));
 const groups=[
  ["Latticini e Uova",/latte|uova|yogurt|burro|panna|mozzarella|ricotta|formagg|mascarpone|kefir/],
  ["Pasta e Riso",/pasta|riso|cous cous|gnocchi|lasagn|spaghetti|penne/],
  ["Olio e Condimenti",/olio|aceto|maionese|ketchup|senape|salsa|pesto|condimento|sughi|spezie/],
  ["Colazione e Caffè",/caffe|cappuccino|the|te |biscott|cereali|marmellata|confettura|fette biscottate|merendine|cornetto|brioche|crema spalmabile/],
  ["Casa e Igiene",/detersiv|detergent|ammorbidente|candeggina|sgrassatore|carta igienica|carta casa|spugne|shampoo|bagnoschiuma|dentifricio|sapone|deodorante|crema|rasoio|assorbenti/],
  ["Dispensa",/farina|passata|pomodoro|legumi|fagioli|ceci|lenticchie|zucchero|sale|conserva|tonno|scatol|riso soffiato|cracker|snack/]
 ];
 return groups.find(([,pattern])=>pattern.test(text))?.[0]||"Altre categorie";
}
function updateOfferCategoryOptions(){
 const select=$("#offer-category");if(!select)return;
 const previous=select.value;
 const categories=["Latticini e Uova","Pasta e Riso","Olio e Condimenti","Colazione e Caffè","Dispensa","Casa e Igiene","Altre categorie"];
 select.replaceChildren(new Option("Tutte le categorie",""));
 categories.forEach(category=>select.add(new Option(category,category)));
 if(categories.includes(previous))select.value=previous;
}
function applyOfferFilters(){
 const category=$("#offer-category")?.value||"",sort=$("#offer-sort")?.value||"price-asc",type=$("#offer-price-type")?.value||"";
 const rank={primary:0,secondary:1,other:2};
 let items=state.lastOffers.filter(item=>(!category||offerCategory(item)===category)&&(!type||item.tipo_prezzo===type));
 items.sort((a,b)=>{
  const relevance=rank[classifyOfferMatch(a,state.lastQuery)]-rank[classifyOfferMatch(b,state.lastQuery)];
  if(relevance)return relevance;
  if(sort==="price-asc")return comparePriceConvenience(a,b);
  if(sort==="price-desc")return comparePriceConvenience(b,a);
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
  meta.textContent="Rilevato il "+date+(normal.store?" · "+normal.store:" · Insegna non indicata")+(normal.city?" · "+normal.city:" · Località non indicata");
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
 const price=document.createElement("input");price.type="text";price.inputMode="decimal";price.autocomplete="off";price.placeholder="Prezzo €";price.value=saved?String(saved.price):"";price.setAttribute("aria-label","Prezzo normale in euro per "+query);
 const retailer=document.createElement("input");retailer.type="text";retailer.maxLength=100;retailer.placeholder="Negozio (facoltativo)";retailer.value=saved?.retailer||"";retailer.setAttribute("aria-label","Negozio per "+query);
 const format=document.createElement("input");format.type="text";format.maxLength=80;format.placeholder="Formato (es. 500 g, 1 l)";format.value=saved?.format||normal?.format||"";format.setAttribute("aria-label","Formato del prodotto "+query);
 const save=document.createElement("button");save.type="button";save.textContent=saved?"Aggiorna prezzo locale":"Salva prezzo locale";
 save.addEventListener("click",()=>{if(!saveUserPrice(query,city,retailer.value,price.value,"manual",format.value)){toast("Inserisci un prezzo valido tra 0,01 € e 10.000 €.");price.focus();return}toast("Prezzo locale salvato su questo dispositivo.");article.remove();appendPriceFallbackCard(target,query,city,normalData)});
 fields.append(price,retailer,format,save);info.append(fields);
 const actions=document.createElement("div");actions.className="offer-actions";
 const badge=document.createElement("span");badge.className="source-badge"+(normal?" source-badge-neutral":"");badge.textContent=normal?"PREZZO NORMALE":(saved?"PREZZO LOCALE":"INSERIMENTO MANUALE");
 const add=document.createElement("button");add.type="button";add.className="add-offer";add.textContent="+ Carrello";add.addEventListener("click",()=>addItem(query));
 const report=document.createElement("button");report.type="button";report.className="offer-report-button";report.textContent="Segnala prezzo";report.addEventListener("click",()=>openPriceReportModal(query,city,saved?.retailer||normal?.store||"",saved?.price||normal?.price||"",saved?.format||normal?.format||""));
 actions.append(badge,add,report);article.append(info,actions);target.append(article);
 if(normal&&saved){const local=document.createElement("p");local.className="results-note";local.textContent="Hai anche un prezzo locale salvato: "+money(saved.price)+(saved.format?" · "+saved.format:"")+(saved.retailer?" · "+saved.retailer:"")+" · "+userPriceDate(saved.createdAt)+". Il dato Open Prices resta prioritario; puoi aggiornare qui sotto il tuo prezzo locale.";article.insertBefore(local,actions)}
}
function renderOffers(items,query,city,data,filtered=false){
 const root=$("#results");if(!root)return;
 if(!filtered){items=sortOfferMatches(items,query);state.lastOffers=items.slice();state.lastQuery=query;state.lastCity=city;state.lastData=data;updateOfferCategoryOptions()}
 root.replaceChildren();
 const head=document.createElement("div");head.className="results-head";
 const hasAnyResults=filtered?state.lastOffers.length>0:items.length>0;const title=document.createElement("b");title.textContent=items.length?"Risultati per “"+query+"”":(hasAnyResults?"Nessun risultato per i filtri selezionati":"Nessuna offerta trovata");
 const total=document.createElement("span");total.textContent=(city||"Ricerca generica")+" · "+(data.total??items.length)+" risultati";head.append(title,total);root.append(head);if(data.fallback){const fallbackNote=document.createElement("p");fallbackNote.className="results-note";fallbackNote.textContent="La fonte non ha risposto: sono mostrati gli ultimi dati disponibili in cache, non un aggiornamento in tempo reale.";root.append(fallbackNote)}if(data.cache_hit){const cacheNote=document.createElement("p");cacheNote.className="results-note";cacheNote.textContent="Risultati riutilizzati dalla cache per questa ricerca e località; aggiornamento automatico entro 45 minuti.";root.append(cacheNote)}
 if(data.typical_price?.price_eur!=null){const b=document.createElement("div");b.className="benchmark-card";const label=document.createElement("span");label.textContent="PREZZO TIPICO NEI VOLANTINI";const amount=document.createElement("strong");amount.textContent=money(data.typical_price.price_eur)+(data.typical_price.per?" / "+data.typical_price.per:"");b.append(label,amount);root.append(b)}
 if(!items.length){const empty=document.createElement("div");empty.className="empty-state";const strong=document.createElement("b");strong.textContent=hasAnyResults?"Nessun risultato corrisponde ai filtri selezionati":"Non abbiamo trovato prezzi per questa ricerca";const p=document.createElement("p");p.textContent=hasAnyResults?"Modifica o rimuovi i filtri per visualizzare i prezzi già trovati.":"Puoi segnalare un prezzo normale o un'offerta per questa zona.";empty.append(strong,p);root.append(empty)}
 if(!hasAnyResults)appendPriceFallbackCard(root,query,city,data.open_prices||null);
 const appendOfferCards=(target,entries)=>{const grid=document.createElement("div");grid.className="offer-grid result-grid";const unitRanking=bestUnitOffers(entries);
 entries.slice(0,40).forEach(item=>{
  const card=document.createElement("article");card.className="offer-card";const icon=document.createElement("div");icon.className="offer-icon";icon.textContent="▧";
  const info=document.createElement("div");info.className="offer-info";const h=document.createElement("h3");h.textContent=val(item,["name","product_name","title","product","description"])||"Prodotto";
  const size=val(item,["size","format","formatted_size"]),brand=val(item,["brand","marca"]);const meta=document.createElement("div");meta.className="offer-meta";meta.textContent=[brand,size].filter(Boolean).join(" · ")||"Formato non specificato";
  const rawPrice=val(item,["price_eur","price","offer_price","current_price","amount","bestPrice"]);const price=document.createElement("div");price.className="offer-price";price.textContent=money(rawPrice);const unitInfo=unitPriceInfo(item);const unitLine=document.createElement("div");unitLine.className="offer-unit-price";if(unitInfo){unitLine.textContent=formatUnitPrice(unitInfo);if(unitRanking.best.has(item)){const bestTag=document.createElement("span");bestTag.className="unit-best-tag";bestTag.textContent="Più conveniente al "+(unitInfo.unit==="pz"?"pezzo":unitInfo.unit);unitLine.append(" ",bestTag)}}else unitLine.textContent="Prezzo al kg/litro non disponibile (peso non indicato)";
  const store=document.createElement("div");store.className="offer-store";const storeName=val(item,["chain","retailer","retailer_name","store","store_name","supermarket","brand_store"])||"Punto vendita non specificato";store.textContent=storeName;
  const storeLocation=document.createElement("div");storeLocation.className="offer-store-location";const locationInfo=findOfferStoreLocation(item,storeName,city);const locationText=document.createElement("span");locationText.textContent=locationInfo.text+(locationInfo.kind==="osm"?" · OpenStreetMap":"");storeLocation.append(locationText);if(locationInfo.kind==="map"){const mapLink=document.createElement("a");mapLink.href="/supermercati?city="+encodeURIComponent(city||"")+(storeName!=="Punto vendita non specificato"?"&brand="+encodeURIComponent(storeName):"");mapLink.textContent=storeName!=="Punto vendita non specificato"?"Cerca questa insegna sulla mappa":"Apri mappa";mapLink.className="offer-map-link";storeLocation.append(" · ",mapLink);}
  const tipo=item.tipo_prezzo==="normale"?"normale":"offerta";
  const rilevato=item.data_rilevazione||item.date||data.updated_at||data.retrieved_at;
  const rilevatoDate=rilevato&&Number.isFinite(new Date(rilevato).getTime())?new Date(rilevato).toLocaleDateString("it-IT"):"data non indicata";
  const expiry=item.scadenza_offerta||val(item,["valid_until","end_date","expires_at","validity","date_to","validita","scadenza"]);
  const endDate=expiry?new Date(expiry):null;
  const validEnd=endDate&&Number.isFinite(endDate.getTime())?endDate.toLocaleDateString("it-IT",{day:"2-digit",month:"2-digit"}):"";
  const validity=document.createElement("div");validity.className="offer-validity";
  validity.textContent=tipo==="offerta"?(validEnd?"OFFERTA · fino al "+validEnd:"OFFERTA · scadenza non indicata")+" · Rilevato il "+rilevatoDate:"Prezzo normale · Rilevato il "+rilevatoDate;
  store.classList.add("offer-store-badge");info.append(store,h,meta,price);if(unitLine.textContent){unitLine.classList.add(unitRanking.best.has(item)?"offer-unit-pill":"offer-unit-pill-neutral");info.append(unitLine)}info.append(storeLocation,validity);
  const actions=document.createElement("div");actions.className="offer-actions";const badge=document.createElement("span");badge.className="source-badge"+(tipo==="normale"?" source-badge-neutral":"");badge.textContent=tipo==="offerta"?"OFFERTA":"PREZZO NORMALE";
  const mapAction=document.createElement("a");mapAction.className="offer-card-map";mapAction.href="/supermercati?city="+encodeURIComponent(city||"")+(storeName!=="Punto vendita non specificato"?"&brand="+encodeURIComponent(storeName):"");mapAction.textContent="📍 Apri mappa";const add=document.createElement("button");add.type="button";add.className="add-offer";add.textContent="+ Carrello";add.addEventListener("click",()=>addItem(h.textContent+(size?" "+size:"")));actions.append(badge,mapAction,add);
  const report=document.createElement("button");report.type="button";report.className="offer-report-button";report.textContent="Segnala prezzo";report.addEventListener("click",()=>openPriceReportModal(h.textContent,city,storeName,rawPrice,size));actions.append(report);
  card.append(icon,info,actions);grid.append(card);
 });
 target.append(grid);if(unitRanking.hasIncomparable){const note=document.createElement("p");note.className="unit-compare-note";note.textContent="Attenzione: alcuni formati si misurano in modo diverso (per esempio kg e pezzi). Non li confrontiamo tra loro.";target.append(note)}};
 const primaryItems=items.filter(item=>classifyOfferMatch(item,query)==="primary");
 const secondaryItems=items.filter(item=>classifyOfferMatch(item,query)==="secondary");
 if(primaryItems.length)appendOfferCards(root,primaryItems);
 if(secondaryItems.length){const secondary=document.createElement("section");secondary.className="secondary-offers";const heading=document.createElement("h3");heading.textContent="Altri risultati che citano “"+query+"”";const explain=document.createElement("p");explain.textContent="Qui trovi prodotti in cui il termine cercato compare come condimento, gusto o ripieno, non come prodotto principale.";secondary.append(heading,explain);if($("#offer-show-secondary")?.checked!==false)appendOfferCards(secondary,secondaryItems);else{const hidden=document.createElement("p");hidden.className="results-note";hidden.textContent=secondaryItems.length+" risultati secondari nascosti dal filtro.";secondary.append(hidden)}root.append(secondary)}
 const otherItems=items.filter(item=>classifyOfferMatch(item,query)==="other");
 if(otherItems.length){const other=document.createElement("section");other.className="secondary-offers";const heading=document.createElement("h3");heading.textContent="Altri risultati della fonte";const explain=document.createElement("p");explain.textContent="Questi risultati sono restituiti dalle fonti, ma il nome non coincide in modo esatto con la ricerca: controlla il prodotto prima di confrontarlo.";other.append(heading,explain);appendOfferCards(other,otherItems);root.append(other)}

 const note=document.createElement("p");note.className="results-note";note.textContent="Prezzi e disponibilità possono variare per punto vendita. Verifica sempre fonte, date e condizioni prima dell'acquisto.";root.append(note);
 if(hasAnyResults){const normalReport=document.createElement("button");normalReport.type="button";normalReport.className="normal-price-report-shortcut";normalReport.textContent="+ Segnala un prezzo";normalReport.addEventListener("click",()=>openPriceReportModal(query,city));root.append(normalReport)}const sourcesLink=document.createElement("a");sourcesLink.className="results-sources-link";sourcesLink.href="/fonti";sourcesLink.textContent="Come raccogliamo i prezzi · Fonti";root.append(sourcesLink);
}
async function search(form){
 const query=validSearch($("#query",form)?.value,2,70),city=validSearch($("#city",form)?.value,2,60),button=$(".search-btn",form),root=$("#results");
 if(!query||!root){toast("Controlla il prodotto: inserisci almeno 2 caratteri e non usare tag o caratteri non validi.");$("#query",form)?.focus();return}if($("#city",form)?.value.trim()&&!city){toast("Controlla la città o località inserita.");$("#city",form)?.focus();return}
 if(button){button.disabled=true;const label=$("span",button);if(label)label.textContent="Cerco…"}
 root.replaceChildren();const loading=document.createElement("div");loading.className="loading-state";loading.textContent="Cerco offerte e prezzi su tutte le fonti in parallelo…";root.append(loading);
 // La query inviata a Prezzi in Vista resta identica a quella digitata.
 const pvPromise=(async()=>{
  try{
   const url=new URL(API_BASE,location.origin);url.searchParams.set("query",query);if(city)url.searchParams.set("city",city);
   const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(12000)});
   if(!response.headers.get("content-type")?.includes("application/json"))throw new Error("invalid_response");
   const payload=await response.json();if(!response.ok)throw new Error("service_unavailable");
   return {data:payload&&typeof payload==="object"&&!Array.isArray(payload)?payload:{offers:[]},failed:false};
  }catch{return {data:{offers:[],total:0,source:"Prezzi in Vista",city:city||"Ricerca generica"},failed:true}}
 })();
 const openPricesPromise=fetchOpenPricesFallback(query,city);
 const reportedRows=reportedPriceOffers(query,city);
 const [pvResult,openData]=await Promise.all([pvPromise,openPricesPromise]);
 const data=pvResult.data,pvFailed=pvResult.failed,items=getItems(data);
 data.open_prices=openData||{normal_price:null,prices:[]};
 const openRows=Array.isArray(openData?.prices)?openData.prices:[];
 const combined=[...items.map(item=>normalizePriceRecord(item,city,"Prezzi in Vista")),...openRows.map(item=>normalizePriceRecord(item,city,"Open Prices")),...reportedRows.map(item=>normalizePriceRecord(item,city,"Segnalazione utente"))];
 data.total=combined.length;
 if(pvFailed)data.pv_unavailable=true;
 renderOffers(combined,query,city,data);
 if(pvFailed&&combined.some(row=>row.fonte==="Open Prices")){const note=document.createElement("p");note.className="results-note";note.textContent="Prezzi in Vista non è momentaneamente disponibile: sono mostrati i prezzi disponibili dalle altre fonti.";root.prepend(note)}
 if(button){button.disabled=false;const label=$("span",button);if(label)label.textContent=form.closest("body")?.dataset.page==="confronta"?"Confronta":"Trova offerte"}
}
function renderBasketComparison(groups,items,city,failed,normalPrices=new Map(),estimates=new Map()){
 const root=$("#basket-comparison");if(!root)return;root.replaceChildren();document.querySelector("#basket-mobile-summary")?.remove();
 const quantity=item=>Math.max(1,Number(item.quantity)||1);
 const localPrice=(item,store="")=>userPriceRecords().filter(x=>x.productKey===normalizeProductText(item.name)&&x.cityKey===normalizeProductText(city)&&(!x.retailer||!store||x.retailerKey===normalizeProductText(store))).sort((a,b)=>a.price-b.price||Date.parse(b.createdAt)-Date.parse(a.createdAt))[0]||null;
 const normalPrice=(item,store="")=>{
   const source=normalPrices?.get(item.id);if(!source)return null;
   const candidates=(Array.isArray(source)?source:[source]).map(entry=>{
    const retailer=String(entry.store||entry.chain||entry.retailer||"").trim();
    if(store&&(!retailer||normalizeProductText(retailer)!==normalizeProductText(store)))return null;
    const row={...entry,store:retailer,date:entry.date||entry.data_rilevazione,city:entry.city||entry.store_city,format:entry.format||entry.size,price:Number(entry.price??entry.price_eur)};
    if(!Number.isFinite(row.price)||row.price<=0)return null;
    const label=String(row.unit_label||row.unit_price_label||"").toLocaleLowerCase("it");
    if(!label||label.includes("confezione"))return row;
    const basis=label.includes("/kg")||label.includes("€/kg")?"kg":label.includes("/l")||label.includes("€/l")?"l":label.includes("/pz")||label.includes("pezzo")?"pz":"";
    if(!basis)return null;
    const format=parseUnitMeasure(row.format||row.size||"");
    if(!format||format.unit!==basis)return null;
    const unitPrice=Number(row.unit_price??row.price);
    if(!Number.isFinite(unitPrice)||unitPrice<=0)return null;
    const packPrice=unitPrice*format.amount;
    return Number.isFinite(packPrice)&&packPrice>0?{...row,price:packPrice,unit_label:"Prezzo confezione"}:null;
   }).filter(Boolean);
   return candidates.sort((a,b)=>a.price-b.price)[0]||null;
  };
 const makeManualControls=(item,store,onSaved)=>{
  const controls=document.createElement("span");controls.className="basket-manual-price-controls";
  const price=document.createElement("input");price.type="text";price.inputMode="decimal";price.autocomplete="off";price.placeholder="Prezzo €";price.setAttribute("aria-label","Prezzo in euro per "+item.name);
  const retailer=document.createElement("input");retailer.type="text";retailer.maxLength=100;retailer.placeholder=store?"Negozio (facoltativo)":"Supermercato (facoltativo)";retailer.setAttribute("aria-label","Negozio per "+item.name);if(store)retailer.value=store;
  const save=document.createElement("button");save.type="button";save.textContent="Aggiungi prezzo";
  save.addEventListener("click",()=>{if(!saveUserPrice(item.name,city,retailer.value,price.value,"manual")){toast("Inserisci un prezzo valido tra 0,01 € e 10.000 €.");price.focus();return}toast("Prezzo salvato su questo dispositivo.");onSaved?.()});
  controls.append(price,retailer,save);return controls;
 };
 const appendOfferRow=(list,item,offer,store)=>{
  const li=document.createElement("li"),left=document.createElement("span"),right=document.createElement("b");
  const packs=Math.max(1,Number(offer.packCount)||quantity(item));left.textContent=item.name+" × "+quantity(item)+(packs!==quantity(item)?" · "+packs+" confezioni":"")+" · "+(offer.productName||item.name)+(offer.size?" ("+offer.size+")":" · prezzo confezione · formato non indicato");
  right.textContent=money(offer.price*Math.max(1,Number(offer.packCount)||quantity(item)));li.append(left,right);
  const meta=document.createElement("small");meta.className="basket-unit-price";meta.textContent=(offer.matchType==="equivalent"?"Equivalente PrezziInVista":"Offerta PrezziInVista")+(offer.date?" · valida fino al "+offer.date:"")+(store?" · "+store:"");li.append(meta);
  if(offer.previousPrice!==null&&offer.previousPrice!==undefined){const prev=document.createElement("small");prev.className="basket-unit-price";prev.textContent="Prezzo precedente: "+money(offer.previousPrice);li.append(prev)}
  if(offer.unitInfo){const unit=document.createElement("small");unit.className="basket-unit-price";unit.textContent="Prezzo unitario: "+formatUnitPrice(offer.unitInfo);li.append(unit)}else if(offer.unitPrice){const unit=document.createElement("small");unit.className="basket-unit-price";unit.textContent="Prezzo unitario: "+money(offer.unitPrice);li.append(unit)}
  if(offer.conditions){const conditions=document.createElement("small");conditions.className="basket-unit-price";conditions.textContent="Condizioni: "+(Array.isArray(offer.conditions)?offer.conditions.join(" · "):offer.conditions);li.append(conditions)}
  list.append(li);
 };
 const appendNormalRow=(list,item,normal)=>{
  const li=document.createElement("li"),left=document.createElement("span"),right=document.createElement("b");
  left.textContent=item.name+" × "+quantity(item)+(normal.format?" · "+normal.format:" · formato non indicato");
  right.textContent=money(Number(normal.price)*quantity(item));
  const meta=document.createElement("small");meta.className="basket-unit-price";meta.textContent="Prezzo normale · Rilevato il "+userPriceDate(normal.date)+(normal.store?" · "+normal.store:" · negozio non indicato")+(normal.city?" · "+normal.city:"");li.append(left,right,meta);list.append(li);
 };
 const appendLocalRow=(list,item,saved)=>{
  const li=document.createElement("li"),left=document.createElement("span"),right=document.createElement("b");
  left.textContent=item.name+" × "+quantity(item)+(saved.retailer?" · "+saved.retailer:"");
  right.textContent=money(saved.price*quantity(item));
  const meta=document.createElement("small");meta.className="basket-unit-price";meta.textContent=(saved.source==="reported"?"Segnalato da te":"Prezzo inserito da te")+" · "+userPriceDate(saved.createdAt)+(saved.format?" · "+saved.format:" · formato non indicato");li.append(left,right,meta);list.append(li);
 };
 const groupTotals=groups.map(g=>{
  let total=0,covered=0,offerCount=0,normalCount=0,equivalentCount=0,localCount=0,estimatedCount=0,rows=[];
  items.forEach(item=>{
   const offer=g.byItem?.get(item.id);
   if(offer){total+=offer.price*Math.max(1,Number(offer.packCount)||quantity(item));covered++;offerCount++;rows.push({item,type:"offer",offer});return}
   const normal=normalPrice(item,g.name);
   if(normal){total+=Number(normal.price)*quantity(item);covered++;normalCount++;rows.push({item,type:"normal",normal});return}
   const equivalent=g.equivalentByItem?.get(item.id);if(equivalent){total+=equivalent.price*Math.max(1,Number(equivalent.packCount)||quantity(item));covered++;equivalentCount++;rows.push({item,type:"equivalent",offer:equivalent});return}
   const saved=localPrice(item,g.name);
   if(saved){total+=saved.price*quantity(item);covered++;localCount++;rows.push({item,type:"local",saved});return}
   const estimate=estimates?.get(item.id);if(estimate&&Number.isFinite(estimate.packPrice)&&estimate.packPrice>0){total+=estimate.packPrice*quantity(item);covered++;estimatedCount++;rows.push({item,type:"estimate",estimate});return}
   rows.push({item,type:"missing"});
  });
  return {...g,total,covered,offerCount,normalCount,equivalentCount,localCount,estimatedCount,displayRows:rows};
 }).sort((a,b)=>b.covered-a.covered||a.total-b.total||a.name.localeCompare(b.name,"it"));
 const complete=groupTotals.filter(g=>g.covered===items.length);
 const bestCompleteTotal=complete.length?Math.min(...complete.map(g=>g.total)):null;
 const partial=groupTotals.filter(g=>g.covered>0&&g.covered<items.length);
 const multi=document.createElement("article");multi.className="basket-store-card basket-multi-store";
 const multiTitle=document.createElement("h3");multiTitle.textContent="Spesa divisa: prezzo più basso per ogni prodotto";multi.append(multiTitle);
 const multiList=document.createElement("ul");multiList.className="basket-price-rows";
 let multiTotal=0,multiCovered=0,multiOffer=0,multiNormal=0,multiEquivalent=0,multiLocal=0,multiEstimated=0;const multiMissing=[];
 items.forEach(item=>{
  const choices=groups.map(group=>({store:group.name,offer:group.byItem?.get(item.id)})).filter(x=>x.offer).sort((a,b)=>a.offer.price*(a.offer.packCount||quantity(item))-b.offer.price*(b.offer.packCount||quantity(item)));
  const li=document.createElement("li");
  if(choices.length){const choice=choices[0];appendOfferRow(multiList,item,choice.offer,choice.store);multiTotal+=choice.offer.price*Math.max(1,Number(choice.offer.packCount)||quantity(item));multiCovered++;multiOffer++;return}
  const normal=normalPrice(item);
  if(normal){appendNormalRow(multiList,item,normal);multiTotal+=Number(normal.price)*quantity(item);multiCovered++;multiNormal++;return}
  const equivalentChoices=groups.map(group=>({store:group.name,offer:group.equivalentByItem?.get(item.id)})).filter(x=>x.offer).sort((a,b)=>a.offer.price*(a.offer.packCount||quantity(item))-b.offer.price*(b.offer.packCount||quantity(item)));
  if(equivalentChoices.length){const choice=equivalentChoices[0];appendOfferRow(multiList,item,choice.offer,choice.store);multiTotal+=choice.offer.price*Math.max(1,Number(choice.offer.packCount)||quantity(item));multiCovered++;multiEquivalent++;return}
  const saved=localPrice(item);
  if(saved){appendLocalRow(multiList,item,saved);multiTotal+=saved.price*quantity(item);multiCovered++;multiLocal++;return}
  const estimate=estimates?.get(item.id);if(estimate&&Number.isFinite(estimate.packPrice)&&estimate.packPrice>0){const left=document.createElement("span"),right=document.createElement("b"),meta=document.createElement("small");left.textContent=item.name+" × "+quantity(item)+" · Stima indicativa";right.textContent=money(estimate.packPrice*quantity(item));meta.className="basket-unit-price";meta.textContent="Stima da prezzo tipico disponibile · non attribuita a uno specifico supermercato";li.append(left,right,meta);multiList.append(li);multiTotal+=estimate.packPrice*quantity(item);multiCovered++;multiEstimated++;return}
  const left=document.createElement("span");left.textContent=item.name+" × "+quantity(item)+" · Prezzo da inserire";li.append(left);
  li.append(makeManualControls(item,"",()=>renderBasketComparison(groups,items,city,failed,normalPrices)));multiList.append(li);multiMissing.push(item.name);
 });
 const multiAmount=document.createElement("strong");multiAmount.className="basket-multi-total";multiAmount.textContent=money(multiTotal);
 const multiCount=document.createElement("p");multiCount.className="basket-store-count";multiCount.textContent=(multiCovered===items.length?"Totale indicativo completo":"Totale parziale · "+multiCovered+" prodotti su "+items.length)+" · "+multiOffer+" offerte"+(multiNormal?" + "+multiNormal+" prezzi normali":"")+(multiEquivalent?" + "+multiEquivalent+" equivalenti":"")+(multiLocal?" + "+multiLocal+" prezzi locali":"")+(multiEstimated?" + "+multiEstimated+" stime":"");
 multi.append(multiAmount,multiCount,multiList);
 if(multiMissing.length){const missing=document.createElement("p");missing.className="basket-missing-products";missing.textContent="Manca prezzo per: "+multiMissing.join(", ");multi.append(missing)}
 const multiNote=document.createElement("p");multiNote.className="basket-compare-note";multiNote.textContent="Combinazione teorica dei prezzi più convenienti per prodotto. Può richiedere più punti vendita e non include spostamenti, parcheggio o tempo.";multi.append(multiNote);
 root.append(multi);
 const intro=document.createElement("div");intro.className="basket-compare-summary";
 const heading=document.createElement("h2");heading.textContent="Ecco dove puoi risparmiare";
 const sub=document.createElement("p");sub.textContent="Confronto delle offerte e dei prezzi normali per "+items.length+" prodotti a "+city+". Le quantità del carrello sono incluse.";intro.append(heading,sub);root.append(intro);
 if(!groupTotals.some(g=>g.covered>0)){const empty=document.createElement("div");empty.className="empty-state";const title=document.createElement("b");title.textContent="Nessun prezzo disponibile per ora";const p=document.createElement("p");p.textContent="Puoi aggiungere un prezzo letto in negozio direttamente qui sotto.";empty.append(title,p);root.append(empty)}
 const renderGroupCard=(g,index,isPartial)=>{
  const card=document.createElement("article");card.className="basket-store-card"+(isPartial?" basket-partial-card":"")+(index===0&&!isPartial?" basket-store-best":"");
  const top=document.createElement("div");top.className="basket-store-top";const name=document.createElement("h3");name.textContent=g.name;const total=document.createElement("strong");total.textContent=money(g.total);top.append(name,total);card.append(top);
  const count=document.createElement("p");count.className="basket-store-count";count.textContent=(g.covered===items.length?"Totale indicativo completo":"Totale parziale · "+g.covered+" prodotti su "+items.length)+" · "+g.offerCount+" offerte PrezziInVista"+(g.normalCount?" + "+g.normalCount+" prezzi normali":"")+(g.equivalentCount?" + "+g.equivalentCount+" equivalenti":"")+(g.localCount?" + "+g.localCount+" prezzi locali":"")+(g.estimatedCount?" + "+g.estimatedCount+" stime":"");card.append(count);
  if(!isPartial&&bestCompleteTotal!==null){const saving=document.createElement("p");saving.className="basket-saving-note";saving.textContent=Math.abs(g.total-bestCompleteTotal)<0.005?"È il carrello completo più conveniente.":"Costa "+money(g.total-bestCompleteTotal)+" in più rispetto al carrello più conveniente.";card.append(saving)}
  const rows=document.createElement("ul");rows.className="basket-price-rows";
  g.displayRows.forEach(entry=>{
   if(entry.type==="offer")appendOfferRow(rows,entry.item,entry.offer,g.name);
   else if(entry.type==="equivalent")appendOfferRow(rows,entry.item,entry.offer,g.name);
   else if(entry.type==="normal")appendNormalRow(rows,entry.item,entry.normal);
   else if(entry.type==="local")appendLocalRow(rows,entry.item,entry.saved);
   else if(entry.type==="estimate"){const li=document.createElement("li"),left=document.createElement("span"),right=document.createElement("b"),meta=document.createElement("small");left.textContent=entry.item.name+" × "+quantity(entry.item);right.textContent=money(entry.estimate.packPrice*quantity(entry.item));meta.className="basket-unit-price";meta.textContent="Stima indicativa · non è un prezzo rilevato presso "+g.name;li.append(left,right,meta);rows.append(li)}
   else{const li=document.createElement("li"),left=document.createElement("span");left.textContent=entry.item.name+" × "+quantity(entry.item);li.append(left,makeManualControls(entry.item,g.name,()=>renderBasketComparison(groups,items,city,failed,normalPrices)));rows.append(li)}
  });
  card.append(rows);
  const missing=g.displayRows.filter(x=>x.type==="missing").map(x=>x.item.name);
  if(missing.length){const note=document.createElement("p");note.className="basket-missing-products";note.textContent="Manca prezzo per: "+missing.join(", ");card.append(note)}
  if(!isPartial&&index===0){const tag=document.createElement("span");tag.className="basket-best-tag";tag.textContent="Miglior prezzo tra i carrelli completi";card.append(tag)}
  return card;
 };
 complete.forEach((g,index)=>root.append(renderGroupCard(g,index,false)));
 if(partial.length){const title=document.createElement("h3");title.className="basket-partial-title";title.textContent="Altre alternative";root.append(title);partial.forEach((g,index)=>root.append(renderGroupCard(g,index,true)))}
 const note=document.createElement("p");note.className="basket-compare-note";note.textContent="I subtotali parziali includono soltanto i prodotti con un prezzo utilizzabile. Le voci mostrano la data di rilevazione quando disponibile, il negozio e il formato; i prezzi al kg/litro senza peso o volume della confezione non vengono sommati come prezzo del prodotto. Controlla marca, quantità e disponibilità prima dell'acquisto.";root.append(note);
 if(failed){const warn=document.createElement("p");warn.className="basket-compare-note";warn.textContent=failed+" ricerche non hanno risposto correttamente.";root.append(warn)}
 state.lastBasketShare=["📍 Confronto a "+city,"Spesa divisa: "+money(multiTotal)+" ("+multiCovered+" di "+items.length+" prodotti coperti)"].concat(groupTotals.filter(g=>g.covered>0).slice(0,5).map(g=>g.name+": "+money(g.total)+" · "+g.covered+"/"+items.length+" prodotti")).join("\n");
 const mobileSummary=document.createElement("div");mobileSummary.id="basket-mobile-summary";mobileSummary.className="basket-mobile-summary";
 const mobileText=document.createElement("span");mobileText.textContent="Spesa divisa · "+money(multiTotal)+" · "+multiCovered+" di "+items.length+" prodotti";
 const mobileAction=document.createElement("button");mobileAction.type="button";mobileAction.textContent="Vedi confronto";mobileAction.addEventListener("click",()=>root.scrollIntoView({behavior:"smooth",block:"start"}));
 mobileSummary.append(mobileText,mobileAction);document.body.append(mobileSummary);
}
async function compareBasket(){
 const root=$("#basket-comparison"),button=$("#compare-basket"),city=validSearch($("#basket-city")?.value,2,60);
 const items=state.list.filter(x=>!x.checked);
 if(!items.length){if(root)root.replaceChildren();state.lastCompareCity="";document.querySelector("#basket-mobile-summary")?.remove();toast("Aggiungi almeno un prodotto non spuntato al carrello.");return}if(!city){toast("Inserisci la città in cui vuoi confrontare i prezzi.");$("#basket-city")?.focus();return}
 if(items.length>20){toast("Per un confronto preciso, confronta al massimo 20 prodotti per volta.");return}
 if(state.comparing)return;state.comparing=true;
 if(button){button.disabled=true;button.textContent="Confronto in corso…"}
 if(root)root.replaceChildren();const loading=document.createElement("div");loading.className="loading-state";loading.textContent="Sto cercando le offerte per ogni prodotto e componendo i carrelli dei supermercati…";root.append(loading);
 const groups=new Map(),normalPrices=new Map(),estimates=new Map();let failed=0;
 try{
  for(let start=0;start<items.length;start+=8){
    const batch=items.slice(start,start+8);
    await Promise.all(batch.map(async item=>{
     try{
      const [offers,fallback]=await Promise.all([
       (async()=>{try{
        const url=new URL(API_BASE,location.origin);const productRequest=globalThis.PrezzoSpesaProductUtils?.parseRequest?.(item.name)||{query:item.name};url.searchParams.set("query",productRequest.query);url.searchParams.set("city",city);
        const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(6500)});
        if(!response.ok||!response.headers.get("content-type")?.includes("application/json"))throw new Error("source");
        const payload=await response.json();const typical=payload?.typical_price,required=parseUnitMeasure(item.name),per=String(typical?.per||"").toLocaleLowerCase("it");if(typical&&required&&((required.unit==="kg"&&per.includes("kg"))||(required.unit==="l"&&per.includes("l"))||(required.unit==="pz"&&(per.includes("pz")||per.includes("pez"))))){const unitAmount=parsePrice(typical.price_eur??typical.price);if(unitAmount!==null&&unitAmount>0)estimates.set(item.id,{packPrice:unitAmount*required.amount,unit:required.unit,source:"Prezzi in Vista"});}const primaryMatches=getItems(payload).filter(offer=>classifyOfferMatch(offer,productRequest.query)!=="other"&&(parsePrice(val(offer,["price_eur","price","offer_price","current_price","amount","bestPrice"]))||0)>0);
        if(primaryMatches.length)return primaryMatches;
        for(const equivalentQuery of productEquivalentQueries(item.name)){
         try{const equivalentUrl=new URL(API_BASE,location.origin);equivalentUrl.searchParams.set("query",equivalentQuery);equivalentUrl.searchParams.set("city",city);const equivalentResponse=await fetch(equivalentUrl,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(5000)});if(!equivalentResponse.ok)continue;const equivalentPayload=await equivalentResponse.json();const matches=getItems(equivalentPayload).filter(offer=>classifyOfferMatch(offer,equivalentQuery)!=="other"&&(parsePrice(val(offer,["price_eur","price","offer_price","current_price","amount","bestPrice"]))||0)>0);if(matches.length)return matches.map(offer=>({...offer,_match_type:"equivalent",_equivalent_query:equivalentQuery}))}catch{}
        }
        return [];
       }catch{failed++;return[]}})(),
       fetchOpenPricesFallback(item.name,city)
      ]);
      if(fallback?.normal_prices?.length||fallback?.normal_price){
       const standardRows=fallback.normal_prices?.length?fallback.normal_prices:[fallback.normal_price];normalPrices.set(item.id,standardRows);
       standardRows.forEach(row=>{const retailer=String(val(row,["store","supermarket","retailer","chain","brand_store"])||"").trim();if(!retailer)return;const key=retailer.toLocaleLowerCase("it");if(!groups.has(key))groups.set(key,{name:retailer,byItem:new Map(),rows:[],total:0})});
      }
      const allOffers=[...offers];
      allOffers.forEach(offer=>{
       const rawPrice=val(offer,["price_eur","price","offer_price","current_price","amount","bestPrice"]),price=parsePrice(rawPrice);
       const retailer=String(val(offer,["store","supermarket","retailer","chain","brand_store"])||"").trim();
       if(price===null||price<=0||!retailer)return;
       const key=retailer.toLocaleLowerCase("it");
       if(!groups.has(key))groups.set(key,{name:retailer,byItem:new Map(),rows:[],total:0});
       const group=groups.get(key),productName=String(val(offer,["name","nome","product_name","title","titolo","product","description"])||item.name),rawSize=String(val(offer,["size","format","formatted_size","formato","quantita","quantity_description","weight","volume"])||""),requested=parseUnitMeasure(item.name),pack=parseUnitMeasure(rawSize)||parseUnitMeasure(productName),unitInfo=unitPriceInfo(offer),size=rawSize||(pack?(productName.match(/\\d+(?:[.,]\\d+)?\\s*(?:kg|g|gr|ml|cl|l|lt|litro|litri|pz|pezzi)/i)||[])[0]||"Formato dal titolo":""),packCount=requested&&pack&&requested.unit===pack.unit?Math.max(1,Math.ceil((requested.amount*quantity(item))/pack.amount)):quantity(item),calculatedPrice=!pack&&requested&&unitInfo?.unit===requested.unit?unitInfo.price*requested.amount:price,candidate={query:item.name,quantity:item.quantity||1,packCount,price:calculatedPrice,productName,size,date:(()=>{const raw=String(val(offer,["valid_until","validita","scadenza","date","valid_from","updated_at","created_at","offer_date"])||"");const parsed=Date.parse(raw);return Number.isFinite(parsed)?new Date(parsed).toLocaleDateString("it-IT"):""})(),unitInfo,previousPrice:parsePrice(val(offer,["price_without_discount","prezzo_precedente","prezzoPrecedente","previous_price","original_price","was_price"])),conditions:val(offer,["conditions","condizioni","offer_conditions","loyalty_card"])||"",unitPrice:parsePrice(val(offer,["unit_price","prezzo_unitario","prezzoUnitario"])),validity:val(offer,["valid_until","validita","scadenza","end_date"])||"",url:String(val(offer,["url","link","source_url"])||""),source:"PrezziInVista",matchType:offer._match_type==="equivalent"?"equivalent":"offer"};
       const targetMap=candidate.matchType==="equivalent"?(group.equivalentByItem||(group.equivalentByItem=new Map())):group.byItem;const current=targetMap.get(item.id);
       if(!current||candidate.price*candidate.packCount<current.price*Math.max(1,Number(current.packCount)||quantity(item)))targetMap.set(item.id,candidate);
       if(!group.unitCandidates)group.unitCandidates=new Map();const candidates=group.unitCandidates.get(item.id)||[];candidates.push(candidate);group.unitCandidates.set(item.id,candidates);
      });
     }catch{failed++}
    }));
   }
   const normalized=[...groups.values()].map(g=>{g.rows=items.filter(i=>g.byItem.has(i.id)).map(i=>{const row=g.byItem.get(i.id),candidates=(g.unitCandidates?.get(i.id)||[]).filter(x=>x.unitInfo),units=[...new Set(candidates.map(x=>x.unitInfo.unit))],same=candidates.filter(x=>x.unitInfo.unit===row.unitInfo?.unit),best=same.length?same.reduce((a,b)=>a.unitInfo.price<=b.unitInfo.price?a:b):null;return {...row,isBestUnit:!!best&&best===row,bestUnitCandidate:best,unitIncomparable:units.length>1}});g.total=g.rows.reduce((sum,row)=>sum+row.price*row.quantity,0);return g;});
  renderBasketComparison(normalized,items,city,failed,normalPrices,estimates);state.lastCompareCity=city;
 }catch(error){if(root){root.replaceChildren();const message=document.createElement("p");message.className="basket-compare-note";message.textContent="Non è stato possibile completare il confronto. La lista è salva: riprova tra poco.";root.append(message)}state.lastCompareCity=city||state.lastCompareCity}finally{state.comparing=false;if(button){button.disabled=false;button.textContent="Confronta carrello →"}if(state.basketRefreshPending){state.basketRefreshPending=false;if(state.lastCompareCity&&state.list.some(x=>!x.checked))scheduleBasketRefresh()}}
}

const nearbyDealsState={radius:5000,busy:false};
const nearbyDealsCacheKey="spesafacile-nearby-deals-v1";
function nearbyDistanceKm(a,b){const rad=n=>n*Math.PI/180,lat=rad(b.lat-a.lat),lon=rad(b.lon-a.lon),h=Math.sin(lat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(lon/2)**2;return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h))}
function nearbyBrandKey(value){return normalizeProductText(String(value||"").replace(/\\b(s\\.?r\\.?l\\.?|s\\.?p\\.?a\\.?)\\b/g," "))}
function nearbyStoreForOffer(offer,stores){const chain=nearbyBrandKey(val(offer,["store","supermarket","retailer","chain","brand_store","store_name","retailer_name"]));if(!chain)return null;const matches=stores.filter(store=>{const brand=nearbyBrandKey(store.brand||store.name);return brand&&(brand===chain||brand.startsWith(chain+" ")||chain.startsWith(brand+" ")||brand.includes(" "+chain+" ")||chain.includes(" "+brand+" "))});return matches.sort((a,b)=>a.distanceKm-b.distanceKm)[0]||null}
function nearbyCacheRead(key){try{const saved=JSON.parse(localStorage.getItem(nearbyDealsCacheKey)||"null");return saved&&saved.key===key&&Date.now()-saved.savedAt<15*60*1000?saved.data:null}catch{return null}}
function nearbyCacheWrite(key,data){try{localStorage.setItem(nearbyDealsCacheKey,JSON.stringify({key,savedAt:Date.now(),data}))}catch{}}
function nearbySetStatus(message,link=true){const status=$("#nearby-deals-status");if(!status)return;status.replaceChildren(document.createTextNode(message+" "));if(link){const a=document.createElement("a");a.href="/supermercati";a.textContent="Scegli una località manualmente";status.append(a)}}
function nearbyRenderResults(data){const root=$("#nearby-deals-results");if(!root)return;root.hidden=false;root.replaceChildren();const summary=document.createElement("div");summary.className="nearby-deals-summary";summary.textContent=data.stores.length+" punti vendita entro "+(data.radius/1000)+" km · "+data.city;root.append(summary);if(!data.rows.length){const empty=document.createElement("p");empty.className="nearby-deals-empty";empty.textContent="Non abbiamo trovato offerte associate ai punti vendita rilevati in questa zona. Puoi consultare tutti i negozi vicini o cercare un prodotto.";root.append(empty);const link=document.createElement("a");link.href="/supermercati";link.textContent="Vedi supermercati vicini →";root.append(link);return}
data.rows.slice(0,12).forEach(row=>{const card=document.createElement("article");card.className="nearby-deal-card";const title=document.createElement("h3");title.textContent=row.name||"Prodotto";const price=document.createElement("strong");price.textContent=money(row.price);const meta=document.createElement("p");meta.textContent=row.store.name+" · "+row.store.distanceKm.toFixed(1).replace(".",",")+" km · "+(row.size||"Formato non indicato");card.append(title,price,meta);if(row.unitInfo){const unit=document.createElement("small");unit.textContent=formatUnitPrice(row.unitInfo);card.append(unit)}const kind=document.createElement("span");kind.className="nearby-deal-kind";kind.textContent=row.kind==="offerta"?"Offerta":"Prezzo rilevato";card.append(kind);root.append(card)})}
async function nearbyFetchLocation(){
 try{const response=await fetch("/api/location",{headers:{Accept:"application/json"},signal:AbortSignal.timeout(3500)});if(response.ok){const data=await response.json();if(data.city)return safeText(data.city,60)}}catch{}
 try{return safeText(localStorage.getItem(cityKey)||$("#basket-city")?.value||"",60)}catch{return ""}
}
async function nearbyPositionFromCity(city){
 if(!city)return null;
 try{const url=new URL("/api/geocode",location.origin);url.searchParams.set("q",city);const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(6500)});if(!response.ok)return null;const data=await response.json();const lat=Number(data.lat),lon=Number(data.lon);return Number.isFinite(lat)&&Number.isFinite(lon)?{coords:{latitude:lat,longitude:lon},cityHint:city}:null}catch{return null}
}
async function nearbyRenderCatalogFallback(){
 const root=$("#nearby-deals-results");if(!root)return;root.hidden=false;root.replaceChildren();
 const heading=document.createElement("p");heading.className="nearby-deals-summary";heading.textContent="Non abbiamo ancora una zona precisa: ecco alcune offerte disponibili nel catalogo, non filtrate per distanza.";root.append(heading);
 const terms=["latte","pasta","olio"];const payloads=await Promise.all(terms.map(async query=>{try{const url=new URL(API_BASE,location.origin);url.searchParams.set("query",query);const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(5000)});return response.ok?getItems(await response.json()):[]}catch{return[]}}));
 const seen=new Set();payloads.flat().slice(0,12).forEach(item=>{const key=normalizeProductText(offerName(item));if(!key||seen.has(key))return;seen.add(key);const price=parsePrice(val(item,["price_eur","price","offer_price","current_price","amount","bestPrice"]));if(price===null)return;const card=document.createElement("article");card.className="nearby-deal-card";const title=document.createElement("h3");title.textContent=offerName(item)||"Prodotto";const amount=document.createElement("strong");amount.textContent=money(price);const meta=document.createElement("p");meta.textContent=String(val(item,["store","supermarket","retailer","chain"])||"Catalogo disponibile");card.append(title,amount,meta);root.append(card)});
 if(!seen.size){const empty=document.createElement("p");empty.textContent="Il catalogo locale non è raggiungibile in questo momento. Puoi scegliere una città e riprovare.";root.append(empty)}
 const link=document.createElement("a");link.href="/supermercati";link.textContent="Cambia città o CAP →";root.append(link);
}
async function runNearbyDeals(position,cityHint=""){
 const root=$("#nearby-deals-results"),button=$("#nearby-deals-start");if(nearbyDealsState.busy)return;nearbyDealsState.busy=true;if(button){button.disabled=true;button.textContent="Cerco prezzi vicini…"}nearbySetStatus("Sto individuando i negozi e confrontando le offerte nella tua zona.",false);if(root){root.hidden=false;root.replaceChildren();const loading=document.createElement("p");loading.className="nearby-deals-loading";loading.textContent="Ricerca in corso…";root.append(loading)}
 try{
  const lat=Number(position?.coords?.latitude),lon=Number(position?.coords?.longitude);if(!Number.isFinite(lat)||!Number.isFinite(lon))throw new Error("coordinates");
  const radius=nearbyDealsState.radius,key=[lat.toFixed(2),lon.toFixed(2)].join(":");let cached=nearbyCacheRead(key);if(cached&&!cached.city&&cityHint)cached.city=cityHint;
  if(!cached){
   const reverseUrl=new URL("/api/reverse-geocode",location.origin);reverseUrl.searchParams.set("lat",lat);reverseUrl.searchParams.set("lon",lon);
   const storesUrl=new URL("/api/stores",location.origin);storesUrl.searchParams.set("lat",lat);storesUrl.searchParams.set("lon",lon);storesUrl.searchParams.set("radius",5000);
   const [reverseResult,storesResult]=await Promise.allSettled([fetch(reverseUrl,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(6500)}),fetch(storesUrl,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(9000)})]);
   let reverse={};if(reverseResult.status==="fulfilled"&&reverseResult.value.ok){try{reverse=await reverseResult.value.json()}catch{}}
   let storesPayload={};if(storesResult.status==="fulfilled"&&storesResult.value.ok){try{storesPayload=await storesResult.value.json()}catch{}}
   const city=safeText(reverse.city||reverse.label||cityHint,60)||safeText(cityHint,60);
   const stores=(Array.isArray(storesPayload.stores)?storesPayload.stores:[]).map(store=>({...store,distanceKm:nearbyDistanceKm({lat,lon},{lat:Number(store.lat),lon:Number(store.lon)})})).filter(store=>Number.isFinite(store.distanceKm)&&store.distanceKm<=5).sort((a,b)=>a.distanceKm-b.distanceKm);
   const terms=["latte","pasta","olio","caffè","uova","detersivo"],offers=[];
   for(let start=0;start<terms.length;start+=3){const batch=await Promise.all(terms.slice(start,start+3).map(async query=>{try{const url=new URL(API_BASE,location.origin);url.searchParams.set("query",query);if(city)url.searchParams.set("city",city);const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(7000)});if(!response.ok)return[];return getItems(await response.json()).map(item=>({...item,_query:query}))}catch{return[]}}));batch.flat().forEach(item=>offers.push(item))}
   cached={city,stores,offers,center:{lat,lon}};nearbyCacheWrite(key,cached);
  }
  const storesInRadius=(cached.stores||[]).filter(store=>store.distanceKm<=radius/1000),rows=[];
  for(const item of cached.offers||[]){const store=nearbyStoreForOffer(item,storesInRadius),price=parsePrice(val(item,["price_eur","price","offer_price","current_price","amount","bestPrice"]));if(!store||price===null)continue;rows.push({name:offerName(item)||item._query,price,store,size:String(val(item,["size","format","formatted_size"])||""),unitInfo:unitPriceInfo(item),kind:item.tipo_prezzo==="offerta"?"offerta":"normale"})}
  const unique=new Map();for(const row of rows){const rowKey=normalizeProductText(row.name)+"|"+(row.store.id||row.store.name)+"|"+row.price;if(!unique.has(rowKey))unique.set(rowKey,row)}
  const sorted=[...unique.values()].sort((a,b)=>{if(a.unitInfo&&b.unitInfo&&a.unitInfo.unit===b.unitInfo.unit)return a.unitInfo.price-b.unitInfo.price;return a.price-b.price});
  if(!cached.city&&!storesInRadius.length){await nearbyRenderCatalogFallback();nearbySetStatus("Mostriamo il catalogo generale. Scegli una città o un CAP per filtrare i risultati vicino a te.");return}
  nearbyRenderResults({city:cached.city||"Zona vicina · città non identificata",stores:storesInRadius,radius,rows:sorted});
  nearbySetStatus(cached.city?"Offerte entro "+(radius/1000)+" km · zona: "+cached.city+".":"Offerte disponibili nella zona rilevata. Puoi specificare la città per affinare la ricerca.",!cached.city);
 }catch{
  await nearbyRenderCatalogFallback();nearbySetStatus("La posizione precisa non è disponibile. Mostriamo il catalogo generale: puoi scegliere una città o un CAP.");
 }finally{nearbyDealsState.busy=false;if(button){button.disabled=false;button.textContent="⌖ Cosa conviene oggi vicino a me →"}}
}
function initNearbyDeals(){
 const button=$("#nearby-deals-start");if(!button)return;
 document.querySelectorAll("[data-nearby-radius]").forEach(option=>option.addEventListener("click",()=>{nearbyDealsState.radius=Number(option.dataset.nearbyRadius)===3000?3000:5000;document.querySelectorAll("[data-nearby-radius]").forEach(item=>item.setAttribute("aria-pressed",String(item===option)));const results=$("#nearby-deals-results");if(results)results.hidden=true;nearbySetStatus("Raggio impostato a "+(nearbyDealsState.radius/1000)+" km. Premi il pulsante per aggiornare i risultati.")}));
 button.addEventListener("click",()=>{button.disabled=true;nearbySetStatus("Rilevo la posizione…",false);if(navigator.geolocation){navigator.geolocation.getCurrentPosition(position=>runNearbyDeals(position),async()=>{const city=await nearbyFetchLocation(),fallback=await nearbyPositionFromCity(city);if(fallback)runNearbyDeals(fallback,city);else{button.disabled=false;await nearbyRenderCatalogFallback();nearbySetStatus("Posizione non disponibile. Mostriamo il catalogo generale: scegli una città o un CAP.")}},{enableHighAccuracy:false,timeout:4500,maximumAge:10*60*1000})}else{nearbyFetchLocation().then(async city=>{const fallback=await nearbyPositionFromCity(city);if(fallback)runNearbyDeals(fallback,city);else{button.disabled=false;nearbyRenderCatalogFallback();nearbySetStatus("Geolocalizzazione non supportata. Mostriamo il catalogo generale: scegli una città o un CAP.")}})}});
}
initNearbyDeals();

document.querySelectorAll("#search-form").forEach(form=>{const city=$("#city",form);if(city){try{city.value=localStorage.getItem(cityKey)||""}catch{}city.addEventListener("change",()=>{try{localStorage.setItem(cityKey,city.value.trim())}catch{}})}form.addEventListener("submit",e=>{e.preventDefault();if(document.body.dataset.page==="home"){const query=validSearch($("#query",form)?.value,2,70),locality=validSearch($("#city",form)?.value,0,60);if(!query){toast("Inserisci un prodotto da cercare.");$("#query",form)?.focus();return}const params=new URLSearchParams({query});if(locality)params.set("city",locality);if(window.prezzoSpesaNavigate)window.prezzoSpesaNavigate("/offerte.html?"+params.toString(),{push:true});else toast("Navigazione temporaneamente non disponibile. Riprova.");return}search(form)})});
document.querySelectorAll("[data-query]").forEach(button=>button.addEventListener("click",()=>{const input=$("#query");if(input){input.value=button.dataset.query}const form=$("#search-form");if(document.body.dataset.page==="home"){const params=new URLSearchParams({query:button.dataset.query}),city=validSearch($("#city",form)?.value,0,60);if(city)params.set("city",city);if(window.prezzoSpesaNavigate)window.prezzoSpesaNavigate("/offerte.html?"+params.toString(),{push:true});else toast("Navigazione temporaneamente non disponibile. Riprova.")}else if(form)form.requestSubmit()}));
const offerParams=new URLSearchParams(location.search);
if(document.body.dataset.page==="offerte"){
 updateOfferCategoryOptions();
 const queryParam=validSearch(offerParams.get("query"),2,70),cityParam=validSearch(offerParams.get("city"),0,60),categoryParam=offerParams.get("category")||"";
 if($("#query")&&queryParam)$("#query").value=queryParam;
 if($("#city")&&cityParam)$("#city").value=cityParam;
 if($("#offer-category"))$("#offer-category").value=categoryParam;
 if(queryParam)requestAnimationFrame(()=>$("#search-form")?.requestSubmit());
}
document.querySelectorAll("[data-add-ingredients]").forEach(button=>button.addEventListener("click",()=>addRecipeIngredients(button.dataset.addIngredients)));
const addForm=$("#add-form");if(addForm)addForm.addEventListener("submit",e=>{e.preventDefault();const input=$("#manual-item");addItem(input?.value);if(input){input.value="";input.focus()}});
const clear=$("#clear-list");if(clear)clear.addEventListener("click",()=>{state.list=[];saveList();renderList();toast("Carrello svuotato.")});
const copy=$("#copy-list");if(copy)copy.addEventListener("click",async()=>{if(!state.list.length){toast("Il carrello è vuoto.");return}const lines=["🛒 LA MIA SPESA",""];state.list.forEach(x=>lines.push((x.checked?"☑ ":"☐ ")+x.name+" × "+(x.quantity||1)));if(state.lastBasketShare)lines.push("",state.lastBasketShare);else lines.push("","Prezzi da confrontare su PrezzoSpesa.");const text=lines.join("\n");try{await navigator.clipboard.writeText(text);toast("Lista pronta da incollare su WhatsApp.")}catch{const area=document.createElement("textarea");area.value=text;area.setAttribute("readonly","");area.style.position="fixed";area.style.opacity="0";document.body.append(area);area.select();const ok=document.execCommand("copy");area.remove();toast(ok?"Lista copiata.":"Copia non disponibile su questo browser.")}});
const compareButton=$("#compare-basket");if(compareButton)compareButton.addEventListener("click",compareBasket);
const categoryFilter=$("#offer-category"),sortFilter=$("#offer-sort"),secondaryFilter=$("#offer-show-secondary"),priceTypeFilter=$("#offer-price-type");if(categoryFilter)categoryFilter.addEventListener("change",applyOfferFilters);if(sortFilter)sortFilter.addEventListener("change",applyOfferFilters);if(secondaryFilter)secondaryFilter.addEventListener("change",applyOfferFilters);if(priceTypeFilter)priceTypeFilter.addEventListener("change",applyOfferFilters);
const basketCity=$("#basket-city");if(basketCity){try{basketCity.value=localStorage.getItem(cityKey)||""}catch{}basketCity.addEventListener("change",()=>{try{localStorage.setItem(cityKey,basketCity.value.trim())}catch{}})}
const menu=$(".menu-toggle"),sidebar=$(".sidebar");if(menu&&sidebar)menu.addEventListener("click",()=>{const open=menu.getAttribute("aria-expanded")!=="true";menu.setAttribute("aria-expanded",String(open));menu.textContent=open?"×":"☰";sidebar.classList.toggle("sidebar-open",open)});

const year=$("#year");if(year)year.textContent=String(new Date().getFullYear());const today=$("#today-label");if(today)today.textContent=new Intl.DateTimeFormat("it-IT",{weekday:"long",day:"numeric",month:"long"}).format(new Date());renderList();
