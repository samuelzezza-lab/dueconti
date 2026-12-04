(()=> {
 const addCommercialDisclosure=()=>{
  const footer=document.querySelector(".app-footer");
  if(!footer||footer.querySelector(".commercial-disclosure"))return;
  const note=document.createElement("p");
  note.className="commercial-disclosure";
  note.textContent="Trasparenza: alcuni link presenti su PrezzoSpesa sono link di affiliazione o contenuti sponsorizzati; possiamo ricevere una commissione senza alcun costo aggiuntivo per te.";
  footer.append(note);
 };
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",addCommercialDisclosure,{once:true});else addCommercialDisclosure();


 // Navigazione interna: stack per sessione e ripristino di ricerca, filtri e scroll.
 const navKey="spesafacile-navigation-v1";
 const snapshotKey="spesafacile-navigation-snapshots-v1";
 const currentUrl=()=>location.pathname+location.search+location.hash;
 const readSession=(key,fallback)=>{try{return JSON.parse(sessionStorage.getItem(key)||"null")??fallback}catch{return fallback}};
 const writeSession=(key,value)=>{try{sessionStorage.setItem(key,JSON.stringify(value))}catch{}};
 let navStack=readSession(navKey,[]);
 if(!Array.isArray(navStack))navStack=[];
 const current=currentUrl();
 if(!navStack.length)navStack=[current];
 else if(navStack[navStack.length-1]!==current){
  const existing=navStack.lastIndexOf(current);
  navStack=existing>=0?navStack.slice(0,existing+1):[...navStack.slice(-39),current];
 }
 writeSession(navKey,navStack);
 const captureView=()=>{
  const snapshots=readSession(snapshotKey,{});
  const fields={};
  for(const key of ["query","city","offer-category","offer-sort","offer-show-secondary","store-place","store-brand","store-radius","basket-city"]){
   const el=document.getElementById(key);if(!el)continue;
   fields[key]={value:el.value,checked:el.type==="checkbox"||el.type==="radio"?el.checked:undefined};
  }
  snapshots[current]={scrollX:window.scrollX,scrollY:window.scrollY,fields};
  writeSession(snapshotKey,snapshots);
 };
 const restoreView=()=>{
  const snapshots=readSession(snapshotKey,{});
  const saved=snapshots[current];
  if(!saved)return;
  Object.entries(saved.fields||{}).forEach(([key,data])=>{
   const el=document.getElementById(key)||document.querySelector('[name="'+CSS.escape(key)+'"]');
   if(!el)return;
   if(data.checked!==undefined)el.checked=data.checked;
   if(data.value!==undefined)el.value=data.value;
  });
  requestAnimationFrame(()=>window.scrollTo(saved.scrollX||0,saved.scrollY||0));
  const search=document.querySelector("#search-form");
  const query=document.querySelector("#query");
  if(search&&query&&query.value.trim().length>=2)requestAnimationFrame(()=>search.requestSubmit());
 };
 const saveCurrent=()=>{captureView();writeSession(navKey,navStack)};
 window.addEventListener("pagehide",saveCurrent);
 restoreView();
 const back=document.createElement("button");
 back.type="button";back.className="spesafacile-back";back.textContent="← Indietro";back.setAttribute("aria-label","Torna alla schermata precedente");
 back.addEventListener("click",()=>{
  const dialog=document.querySelector("dialog[open]");
  if(dialog){dialog.close();return}
  const cookieSettings=document.querySelector(".cookie-settings");
  if(cookieSettings){cookieSettings.remove();return}
  if(window.prezzoSpesaBack){window.prezzoSpesaBack();return;}
  if(history.length>1){history.back();return;}
  if(window.prezzoSpesaNavigate)window.prezzoSpesaNavigate("/",{push:true});
 });
 document.body.append(back);
 const navStyle=document.createElement("style");
 navStyle.textContent=".spesafacile-back{position:fixed;top:12px;left:12px;z-index:1001;min-width:40px;min-height:40px;padding:9px 14px;border:1px solid #cbd9ce;border-radius:999px;background:#fff;color:#203d2a;box-shadow:0 3px 14px rgba(20,45,28,.16);font:700 14px/1.2 system-ui,sans-serif;cursor:pointer}.spesafacile-back:focus-visible{outline:3px solid #16834b;outline-offset:3px}body{padding-top:68px!important}@media(max-width:650px){.spesafacile-back{min-width:44px;min-height:44px;padding:10px 14px;font-size:15px}}";
 document.head.append(navStyle);

 const key="spesameno-consent-v1";
 const read=()=>{try{return JSON.parse(localStorage.getItem(key)||"null")}catch{return null}};
 const save=value=>{try{localStorage.setItem(key,JSON.stringify({...value,updatedAt:new Date().toISOString(),version:1}))}catch{}};
 const style=document.createElement("style");
 style.textContent=`
 .cookie-banner{position:fixed;z-index:9998;left:20px;right:20px;bottom:18px;max-width:980px;margin:auto;padding:20px;border:1px solid #dce7dc;border-radius:16px;background:#fff;box-shadow:0 12px 45px rgba(20,45,28,.2);color:#263d2d;font:14px/1.55 system-ui,sans-serif}
 .cookie-banner h2{margin:0 0 7px;font-size:19px}.cookie-banner p{margin:0 0 12px;color:#596b5e}.cookie-actions{display:flex;gap:9px;flex-wrap:wrap}.cookie-actions button,.cookie-settings button{min-height:42px;padding:9px 16px;border:1px solid #cbd9ce;border-radius:8px;background:#fff;color:#254331;font-weight:700;cursor:pointer}.cookie-actions .cookie-primary,.cookie-settings .cookie-primary{background:#187b46;color:#fff;border-color:#187b46}.cookie-banner a{color:#176b3e;font-weight:700}
 .cookie-settings{position:fixed;z-index:9999;inset:0;display:grid;place-items:center;padding:18px;background:rgba(13,28,18,.48)}.cookie-settings-card{width:min(100%,520px);padding:22px;border-radius:16px;background:#fff;color:#263d2d;font:14px/1.55 system-ui,sans-serif;box-shadow:0 12px 45px rgba(0,0,0,.2)}.cookie-settings-card h2{margin-top:0}.cookie-setting-row{display:flex;justify-content:space-between;align-items:center;gap:15px;padding:12px 0;border-top:1px solid #edf1ed}.cookie-setting-row small{display:block;color:#6b7b70}.cookie-setting-row input{width:20px;height:20px}.cookie-locked{color:#187b46;font-weight:700}.cookie-preferences-trigger{border:0;background:transparent;color:inherit;text-decoration:underline;font:inherit;cursor:pointer;padding:5px}
 .form-honeypot{position:absolute!important;left:-10000px!important;top:auto!important;width:1px!important;height:1px!important;overflow:hidden!important}.contact-form{display:grid;gap:15px;max-width:680px}.contact-form label{display:grid;gap:7px;font-weight:700;color:#354b3a}.contact-form input,.contact-form select,.contact-form textarea{width:100%;padding:12px;border:1px solid #d8e3d8;border-radius:8px;background:#fff;font:inherit}.contact-form textarea{resize:vertical}.contact-form .privacy-check{display:flex;align-items:flex-start;font-weight:500;line-height:1.5}.contact-form .privacy-check input{width:18px;height:18px;margin-top:3px}.contact-form .search-btn{justify-self:start;padding:12px 20px;border:0;border-radius:9px;background:#16834b;color:white;font-weight:800;cursor:pointer}.editorial-content{max-width:900px;margin:0 auto;padding:10px 0 35px;color:#354b3a;font-size:16px;line-height:1.75}.editorial-content h1{font-size:clamp(32px,5vw,46px);line-height:1.15;color:#203b2a}.editorial-content h2{margin:34px 0 10px;color:#234b32;font-size:24px}.editorial-content h3{margin:22px 0 8px;color:#315b3d;font-size:18px}.editorial-content p,.editorial-content li{color:#526458}.editorial-intro{font-size:18px;color:#637468}.editorial-content a{color:#167747}.data-list{display:grid;grid-template-columns:230px 1fr;gap:7px 15px;padding:18px;border:1px solid #e1e9e1;border-radius:12px;background:#fff}.data-list dt{font-weight:800}.data-list dd{margin:0;overflow-wrap:anywhere}.guide-index{display:grid;gap:12px;margin:25px 0}.guide-index a{display:grid;gap:5px;padding:18px;border:1px solid #e1e9e1;border-radius:12px;background:#fff;text-decoration:none}.guide-index b{font-size:18px;color:#234b32}.guide-index span{color:#65776a}.contact-email{font-size:20px;font-weight:800}.footer-links{display:flex;flex-wrap:wrap;gap:12px 18px;align-items:center}.footer-links a{color:inherit;text-decoration:none}.footer-links a:hover{text-decoration:underline}
 @media(max-width:600px){.cookie-banner{left:10px;right:10px;bottom:10px;padding:16px}.cookie-actions>*{flex:1 1 100%}.data-list{grid-template-columns:1fr;gap:3px}.data-list dd{margin-bottom:12px}.editorial-content{font-size:15px}}
 `;
 document.head.append(style);
 const year=document.querySelector("#year");if(year)year.textContent=String(new Date().getFullYear());
 const footer=document.querySelector(".app-footer");
 if(footer&&!footer.querySelector(".cookie-preferences-trigger")){const links=footer.querySelector("div")||footer;const wrap=document.createElement("span");wrap.className="footer-links";wrap.innerHTML='<a href="/chi-siamo">Chi siamo</a><a href="/come-funziona">Come funziona</a><a href="/guide">Guide al risparmio</a><a href="/contatti">Contatti</a><a href="/privacy-policy">Privacy</a><a href="/cookie-policy">Cookie</a><a href="/termini-e-condizioni">Termini</a><button type="button" class="cookie-preferences-trigger">Gestisci preferenze cookie</button>';links.replaceChildren(wrap)}
 const openSettings=()=>{document.querySelector(".cookie-settings")?.remove();const old=read()||{};const modal=document.createElement("div");modal.className="cookie-settings";modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-label","Preferenze cookie");modal.innerHTML='<div class="cookie-settings-card"><h2>Preferenze cookie</h2><p>Scegli le preferenze da registrare. I cookie tecnici necessari restano sempre attivi. Questo pannello non sostituisce una CMP certificata e non gestisce tecnicamente script di terze parti.</p><div class="cookie-setting-row"><span><b>Necessari</b><small>Funzionamento e sicurezza del sito</small></span><span class="cookie-locked">Sempre attivi</span></div><div class="cookie-setting-row"><label for="consent-analytics"><b>Analitici</b><small>Misurazione e miglioramento del servizio</small></label><input id="consent-analytics" type="checkbox" ${old.analytics?"checked":""}></div><div class="cookie-setting-row"><label for="consent-ads"><b>Pubblicitari</b><small>Annunci e personalizzazione pubblicitaria</small></label><input id="consent-ads" type="checkbox" ${old.ads?"checked":""}></div><div class="cookie-actions"><button type="button" data-save>Salva preferenze</button><button type="button" class="cookie-primary" data-all>Accetta tutti</button><button type="button" data-close>Chiudi</button></div><p><a href="/cookie-policy">Leggi la Cookie policy</a></p></div>';
 modal.addEventListener("click",e=>{if(e.target===modal)modal.remove()});
 modal.querySelector("[data-close]").onclick=()=>modal.remove();
 modal.querySelector("[data-save]").onclick=()=>{save({necessary:true,analytics:modal.querySelector("#consent-analytics").checked,ads:modal.querySelector("#consent-ads").checked});modal.remove()};
 modal.querySelector("[data-all]").onclick=()=>{save({necessary:true,analytics:true,ads:true});modal.remove()};
 document.body.append(modal);modal.querySelector("button")?.focus();
 };
 document.addEventListener("click",e=>{if(e.target.closest(".cookie-preferences-trigger"))openSettings()});
 if(!read()){const banner=document.createElement("section");banner.className="cookie-banner";banner.setAttribute("role","dialog");banner.setAttribute("aria-label","Scelte cookie");banner.innerHTML='<h2>La tua privacy conta</h2><p>Usiamo strumenti tecnici necessari. Le preferenze facoltative vengono registrate su questo dispositivo; al momento questo pannello non è una CMP certificata e non attiva né blocca da solo tag analitici o pubblicitari. Puoi modificare la scelta in qualsiasi momento. <a href="/cookie-policy">Cookie policy</a> · <a href="/privacy-policy">Privacy</a></p><div class="cookie-actions"><button type="button" data-reject>Rifiuta facoltativi</button><button type="button" data-settings>Personalizza</button><button type="button" class="cookie-primary" data-accept>Accetta tutti</button></div>';banner.querySelector("[data-reject]").onclick=()=>{save({necessary:true,analytics:false,ads:false});banner.remove()};banner.querySelector("[data-accept]").onclick=()=>{save({necessary:true,analytics:true,ads:true});banner.remove()};banner.querySelector("[data-settings]").onclick=()=>{banner.remove();openSettings()};document.body.append(banner)}
 const menu=document.querySelector(".menu-toggle"),sidebar=document.querySelector(".sidebar");
 if(menu&&sidebar){
  const hasApp=[...document.scripts].some(s=>s.getAttribute("src")==="/app.js");
  const scrim=document.createElement("button");scrim.type="button";scrim.className="nav-scrim";scrim.setAttribute("aria-label","Chiudi il menu");document.body.append(scrim);
  const closeMenu=()=>{sidebar.classList.remove("sidebar-open");menu.setAttribute("aria-expanded","false");menu.textContent="☰";scrim.classList.remove("show")};
  if(!hasApp)menu.addEventListener("click",()=>{const open=!sidebar.classList.contains("sidebar-open");sidebar.classList.toggle("sidebar-open",open);menu.setAttribute("aria-expanded",String(open));menu.textContent=open?"×":"☰";scrim.classList.toggle("show",open)});
  else menu.addEventListener("click",()=>{const open=sidebar.classList.contains("sidebar-open");scrim.classList.toggle("show",open)});
  scrim.addEventListener("click",closeMenu);
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMenu()});
  sidebar.addEventListener("click",e=>{if(e.target.closest("a"))closeMenu()});
 }
 const form=document.querySelector("#contact-form");
 if(form){
  const formStartedAt=Date.now();
  const cleanField=(value,max)=>String(value??"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/[<>]/g,"").replace(/\s+/g," ").trim().slice(0,max);
  const subject=form.querySelector('[name="subject"]'),message=form.querySelector('[name="message"]');
  const reportFields=form.querySelector("#reported-price-fields");
  const reportProduct=form.querySelector('[name="reported_product"]'),reportCity=form.querySelector('[name="reported_city"]'),reportRetailer=form.querySelector('[name="reported_retailer"]'),reportPrice=form.querySelector('[name="reported_price"]');
  const toggleReportFields=()=>{const active=subject?.value==="Segnalazione prezzo";if(reportFields)reportFields.hidden=!active;[reportProduct,reportCity,reportPrice].forEach(field=>{if(field)field.required=active})};
  subject?.addEventListener("change",toggleReportFields);
  const params=new URLSearchParams(location.search);
  if(params.get("tipo")==="Segnalazione prezzo"&&subject){
   subject.value="Segnalazione prezzo";
   if(reportProduct)reportProduct.value=cleanField(params.get("prodotto"),90);
   if(reportCity)reportCity.value=cleanField(params.get("citta"),60);
   if(reportRetailer)reportRetailer.value=cleanField(params.get("negozio"),100);
   if(reportPrice){const numeric=Number(cleanField(params.get("prezzo"),50).replace(/[^0-9,.-]/g,"").replace(/\./g,"").replace(",", "."));if(Number.isFinite(numeric)&&numeric>0&&numeric<=10000)reportPrice.value=String(numeric)}
   const rawPrice=cleanField(params.get("prezzo"),50);const priceNumber=Number(rawPrice.replace(/[^0-9,.-]/g,"").replace(/\./g,"").replace(",", "."));const safePrice=rawPrice&&Number.isFinite(priceNumber)&&priceNumber>=0&&priceNumber<=10000&&/^[€\s0-9,.-]+$/.test(rawPrice)?rawPrice:"";
   const details=[["Prodotto",cleanField(params.get("prodotto"),140)],["Negozio",cleanField(params.get("negozio"),100)],["Prezzo mostrato",safePrice]].filter(([,v])=>v).map(([k,v])=>k+": "+v).join("\n");
   if(message&&!message.value)message.value=("Vorrei segnalare un possibile errore in un'offerta.\n"+details+"\n\nLa mia correzione o nota: ").slice(0,2000);
  }
  toggleReportFields();
  const trap=document.createElement("div");
  trap.className="form-honeypot";
  trap.setAttribute("aria-hidden","true");
  trap.innerHTML='<label>Lascia vuoto questo campo<input name="website" type="text" tabindex="-1" autocomplete="off"></label>';
  form.append(trap);
  form.addEventListener("submit",event=>{
   event.preventDefault();
   const status=document.querySelector("#contact-status");
   const fail=message=>{if(status)status.textContent=message};
   if(!form.reportValidity())return;
   const data=new FormData(form);
   if(cleanField(data.get("website"),200)){fail("Invio non riuscito. Ricarica la pagina e riprova.");return}
   if(Date.now()-formStartedAt<1000){fail("Attendi un momento e controlla i campi prima di inviare.");return}
   const name=cleanField(data.get("name"),100),email=String(data.get("email")||"").trim().slice(0,160);
   const request=cleanField(data.get("subject"),60),bodyText=String(data.get("message")||"").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,"").trim().slice(0,2000);
   if(name.length<2||! /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(email)||bodyText.length<5||!["Segnalazione prezzo","Supporto tecnico","Richiesta commerciale","Richiesta stampa","Altro"].includes(request)){
    fail("Controlla nome, email, argomento e messaggio: alcuni dati non sono validi.");return;
   }
   let localPriceSaved=false,reportDetails="";
   if(request==="Segnalazione prezzo"){
    const product=cleanField(reportProduct?.value,90),city=cleanField(reportCity?.value,60),retailer=cleanField(reportRetailer?.value,100),rawPrice=String(reportPrice?.value||"").trim(),price=Number(rawPrice.replace(",","."));
    if(product.length<2||city.length<2||/[<>]/.test(String(reportProduct?.value||"")+String(reportCity?.value||"")+String(reportRetailer?.value||""))||!Number.isFinite(price)||price<=0||price>10000||!/^\d{1,5}(?:[.,]\d{1,2})?$/.test(rawPrice)){
     fail("Per segnalare un prezzo inserisci prodotto, città e un importo valido tra 0,01 € e 10.000 €.");return;
    }
    const normalize=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("it").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
    const record={product,productKey:normalize(product),city,cityKey:normalize(city),retailer,retailerKey:normalize(retailer)||"__senza_insegna__",price:Math.round(price*100)/100,source:"reported",createdAt:new Date().toISOString()};
    try{
     const existing=JSON.parse(localStorage.getItem("spesafacile-user-prices-v1")||"[]");
     const cutoff=Date.now()-30*24*60*60*1000;const rows=(Array.isArray(existing)?existing:[]).filter(x=>x&&Number.isFinite(Date.parse(x.createdAt))&&Date.parse(x.createdAt)>=cutoff&&!(x.productKey===record.productKey&&x.cityKey===record.cityKey&&(x.retailerKey||"__senza_insegna__")===record.retailerKey));
     rows.push(record);localStorage.setItem("spesafacile-user-prices-v1",JSON.stringify(rows.slice(-200)));localPriceSaved=true;
    }catch{localPriceSaved=false}
    reportDetails="\n\nPrezzo segnalato: "+product+" | "+city+(retailer?" | "+retailer:"")+" | "+new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(record.price);
   }
   const body="Nome: "+name+"\nEmail: "+email+"\n\n"+bodyText+reportDetails;
   const href="mailto:contatti@spesameno.it?subject="+encodeURIComponent("[SpesaFacile] "+request)+"&body="+encodeURIComponent(body);
   fail("Modulo verificato: si aprirà il tuo programma email. "+(request==="Segnalazione prezzo"?(localPriceSaved?"Il prezzo è stato salvato solo su questo dispositivo. ":"La bozza email resta disponibile, ma non è stato possibile salvare il prezzo localmente. "):"")+"Per inviare la richiesta, premi Invia nel programma di posta. Il sito non riceve direttamente il modulo.");
   location.href=href;
  });
 }
})();