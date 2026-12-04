/* Partner commercial layer. Kept separate from prices, ranking and recipe calculations. */
(()=> {
 "use strict";
 const DEFAULT_CONFIG={
  AFFILIATE_SLOTS:{
   "online-shopping":{enabled:false,title:"Acquista online",description:"Confronta disponibilità e condizioni sul sito del partner.",partners:[
    {id:"carrefour",name:"Carrefour",enabled:false,badge:"Affiliazione",url:"",cta:"Vai al negozio",matchTerms:[]},
    {id:"everli",name:"Everli",enabled:false,badge:"Affiliazione",url:"",cta:"Vai al servizio",matchTerms:[]},
    {id:"glovo",name:"Glovo",enabled:false,badge:"Affiliazione",url:"",cta:"Vai al servizio",matchTerms:[]},
    {id:"deliveroo",name:"Deliveroo",enabled:false,badge:"Affiliazione",url:"",cta:"Vai al servizio",matchTerms:[]},
    {id:"amazon-fresh",name:"Amazon Fresh",enabled:false,badge:"Affiliazione",url:"",cta:"Vai al negozio",matchTerms:[]},
    {id:"amazon-dispensa",name:"Amazon · Dispensa",enabled:false,badge:"Affiliazione",url:"",cta:"Scopri la dispensa",matchTerms:[]}
   ]},
   "basket":{enabled:false,title:"Un'altra soluzione per la spesa",description:"Servizi di spesa online e consegna a domicilio.",partners:[
    {id:"carrefour-basket",name:"Carrefour",enabled:false,badge:"Affiliazione",url:"",cta:"Vai al negozio",matchTerms:[]},
    {id:"everli-basket",name:"Everli",enabled:false,badge:"Affiliazione",url:"",cta:"Vai al servizio",matchTerms:[]},
    {id:"glovo-basket",name:"Glovo",enabled:false,badge:"Affiliazione",url:"",cta:"Vai al servizio",matchTerms:[]}
   ]},
   "recipe-box":{enabled:false,title:"Ingredienti già dosati a casa",description:"Una possibile alternativa per organizzare la preparazione del piatto.",showWhenWithinBudget:false,partners:[
    {id:"hellofresh",name:"HelloFresh",enabled:false,badge:"Partner",url:"",cta:"Scopri il servizio",matchTerms:[]}
   ]},
   "cooking":{enabled:false,title:"Riduci i consumi in cucina",description:"Soluzioni per cucinare e gestire meglio i consumi domestici.",allowedMethods:["gas","induction","oven"],partners:[
    {id:"efficient-cookware",name:"Pentole ed elettrodomestici efficienti",enabled:false,badge:"Affiliazione",url:"",cta:"Scopri i prodotti",matchTerms:[]},
    {id:"energy-saving",name:"Risparmio luce e gas",enabled:false,badge:"Partner",url:"",cta:"Scopri l'offerta",matchTerms:[]}
   ]},
   "cashback":{enabled:false,title:"Altri modi per risparmiare",description:"Scopri eventuali servizi di cashback, buoni pasto o app per la spesa.",partners:[
    {id:"cashback-app",name:"App cashback supermercato",enabled:false,badge:"Partner",url:"",cta:"Scopri l'app",matchTerms:[]},
    {id:"meal-vouchers",name:"Buoni pasto digitali",enabled:false,badge:"Partner",url:"",cta:"Scopri il servizio",matchTerms:[]},
    {id:"savings-app",name:"App risparmio spesa",enabled:false,badge:"Partner",url:"",cta:"Scopri l'app",matchTerms:[]}
   ]}
  },
  SPONSORED_OFFERS:[],
  LOCAL_PARTNERS:[],
  DISPLAY_ADS:{enabled:false,slots:{
   "editorial-top":{enabled:false,minHeight:280},
   "editorial-bottom":{enabled:false,minHeight:280}
  }}
 };
 const config=window.PREZZOSPESA_PARTNER_CONFIG||DEFAULT_CONFIG;
 window.PREZZOSPESA_PARTNER_CONFIG=config;
 const normalize=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("it").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
 const safeUrl=value=>{
  if(typeof value!=="string"||value.length>1500)return "";
  try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password?u.href:""}catch{return ""}
 };
 const make=(tag,className,text)=>{
  const node=document.createElement(tag);
  if(className)node.className=className;
  if(text!==undefined)node.textContent=String(text);
  return node;
 };
 const activePartner=(slot,context={})=>{
  if(!slot||slot.enabled!==true||!Array.isArray(slot.partners))return null;
  const terms=normalize(context.productName||"");
  return slot.partners.find(p=>{
   if(!p||p.enabled!==true||!safeUrl(p.url))return false;
   if(Array.isArray(p.matchTerms)&&p.matchTerms.length){
    const matches=p.matchTerms.some(term=>terms.includes(normalize(term)));
    if(!matches)return false;
   }
   return true;
  })||null;
 };
 function appendAffiliate(container,key,context={}){
  if(!container)return false;
  const slot=config.AFFILIATE_SLOTS?.[key],partner=activePartner(slot,context);
  if(!partner)return false;
  if(key==="recipe-box"&&context.budgetExceeded!==true&&slot.showWhenWithinBudget!==true)return false;
  if(key==="cooking"&&!slot.allowedMethods?.includes(context.cookingMethod))return false;
  const card=make("aside","partner-slot partner-slot-"+key);
  card.setAttribute("aria-label","Contenuto commerciale");
  card.append(make("span","partner-badge",partner.badge||"Partner"));
  card.append(make("strong","partner-slot-title",slot.title||partner.name));
  if(slot.description)card.append(make("p","partner-slot-copy",slot.description));
  const link=make("a","partner-link",partner.cta||"Scopri il partner");
  link.href=safeUrl(partner.url);link.target="_blank";link.rel="sponsored noopener noreferrer";
  card.append(link);container.append(card);return true;
 }
 function appendOfferLink(container,item){
  const name=String(item?.name||item?.product_name||item?.title||item?.product||"");
  const slot=config.AFFILIATE_SLOTS?.["online-shopping"],partner=activePartner(slot,{productName:name});
  if(!partner||!container)return false;
  const link=make("a","partner-offer-link",partner.cta||"Vai all'offerta");
  link.href=safeUrl(partner.url);link.target="_blank";link.rel="sponsored noopener noreferrer";
  container.append(link);return true;
 }
 function appendSponsoredOffers(root){
  if(!root||!Array.isArray(config.SPONSORED_OFFERS))return 0;
  const entries=config.SPONSORED_OFFERS.filter(x=>x&&x.enabled===true&&safeUrl(x.url)&&x.title);
  if(!entries.length)return 0;
  const section=make("section","partner-sponsored-feed");
  section.append(make("h3","partner-section-title","Offerte dei partner"));
  entries.slice(0,4).forEach(item=>{
   const card=make("article","offer-card partner-sponsored-card");
   const info=make("div","offer-info");
   info.append(make("span","partner-badge",item.badge||"Sponsorizzato"));
   info.append(make("h3","",item.title));
   if(item.description)info.append(make("p","partner-slot-copy",item.description));
   if(item.priceLabel)info.append(make("small","partner-price-label",item.priceLabel));
   const action=make("div","offer-actions");
   const link=make("a","partner-link",item.cta||"Scopri l'offerta");
   link.href=safeUrl(item.url);link.target="_blank";link.rel="sponsored noopener noreferrer";
   action.append(link);card.append(info,action);section.append(card);
  });
  root.append(section);return entries.length;
 }
 function appendLocalPartner(root,city){
  if(!root||!city||!Array.isArray(config.LOCAL_PARTNERS))return false;
  const cityKey=normalize(city);
  const partner=config.LOCAL_PARTNERS.find(p=>{
   if(!p||p.enabled!==true||!safeUrl(p.url))return false;
   const cities=Array.isArray(p.cities)?p.cities:[p.city].filter(Boolean);
   const postcodes=Array.isArray(p.postalCodes)?p.postalCodes:[];
   return cities.some(value=>normalize(value)===cityKey)||postcodes.includes(String(city).trim());
  });
  if(!partner)return false;
  const card=make("aside","partner-local-card");
  card.append(make("span","partner-badge",partner.badge||"Partner locale"));
  card.append(make("strong","partner-slot-title",partner.name));
  if(partner.type)card.append(make("span","partner-local-type",partner.type));
  if(partner.description)card.append(make("p","partner-slot-copy",partner.description));
  const link=make("a","partner-link",partner.cta||"Scopri il negozio");
  link.href=safeUrl(partner.url);link.target="_blank";link.rel="sponsored noopener noreferrer";
  card.append(link);root.append(card);return true;
 }
 function appendRecipeSlots(summary,context={}){
  if(!summary)return;
  const holder=make("div","partner-recipe-slots");
  const before=holder.childElementCount;
  appendAffiliate(holder,"recipe-box",context);
  appendAffiliate(holder,"cooking",context);
  appendAffiliate(holder,"cashback",context);
  if(holder.childElementCount>before)summary.append(holder);
 }
 function appendBasketSlots(root,city){
  if(!root)return;
  const holder=make("div","partner-basket-slots");
  appendAffiliate(holder,"basket",{city});
  appendAffiliate(holder,"cashback",{city});
  if(holder.childElementCount)root.append(holder);
 }
 function scheduleDisplayAds(){
  const ads=config.DISPLAY_ADS;
  if(!ads?.enabled||!navigator.onLine||typeof window.PREZZOSPESA_AD_ADAPTER!=="function")return;
  const slots=[...document.querySelectorAll("[data-ad-slot]")].filter(el=>ads.slots?.[el.dataset.adSlot]?.enabled===true);
  if(!slots.length)return;
  /* Reserve the exact space before requesting any creative: no late height insertion. */
  slots.forEach(el=>{
   const slot=ads.slots[el.dataset.adSlot];
   el.classList.add("ad-slot-reserved");
   el.style.minHeight=Math.max(200,Math.min(600,Number(slot.minHeight)||280))+"px";
  });
  const load=()=>{
   if(!navigator.onLine||document.visibilityState==="hidden")return;
   slots.forEach(el=>{
    try{window.PREZZOSPESA_AD_ADAPTER({element:el,slot:el.dataset.adSlot})}catch{}
   });
  };
  window.addEventListener("load",()=>{
   if("requestIdleCallback" in window)window.requestIdleCallback(load,{timeout:2500});
   else window.setTimeout(load,1200);
  },{once:true});
 }
 function init(){
  const footer=document.querySelector(".app-footer");
  if(footer&&!footer.querySelector(".commercial-disclosure")){
   const note=make("p","commercial-disclosure","Trasparenza: alcuni link presenti su PrezzoSpesa sono link di affiliazione o contenuti sponsorizzati; possiamo ricevere una commissione senza alcun costo aggiuntivo per te.");
   footer.append(note);
  }
  scheduleDisplayAds();
 }
 window.PrezzoSpesaPartners={
  config,
  appendAffiliate,
  appendOfferLink,
  appendSponsoredOffers,
  appendLocalPartner,
  appendRecipeSlots,
  appendBasketSlots
 };
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();