(()=> {
"use strict";
if(window.__prezzoSpesaNavigationInstalled)return;
window.__prezzoSpesaNavigationInstalled=true;
let sequence=0,controller=null;\nconst stackKey="prezzospesa-spa-history-v1";\nlet spaStack=[];\ntry{spaStack=JSON.parse(sessionStorage.getItem(stackKey)||"[]")}catch{}\nif(!Array.isArray(spaStack))spaStack=[];\nconst initial=location.pathname+location.search+location.hash;if(!spaStack.length||spaStack[spaStack.length-1]!==initial)spaStack.push(initial);\nconst saveStack=()=>{try{sessionStorage.setItem(stackKey,JSON.stringify(spaStack.slice(-50)))}catch{}};saveStack();
function announce(message){
 let node=document.getElementById("spa-navigation-status");
 if(!node){node=document.createElement("p");node.id="spa-navigation-status";node.setAttribute("role","status");node.setAttribute("aria-live","polite");node.style.cssText="position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;margin:0;padding:10px 14px;border-radius:10px;background:#173d29;color:#fff;font:500 14px/1.4 system-ui;box-shadow:0 4px 18px #0002";document.body.append(node)}
 node.textContent=message;
}
function isInternal(url){
 return url.origin===location.origin&&!url.pathname.startsWith("/api/")&&!url.pathname.includes("/cdn-cgi/");
}
async function loadPage(url,{push=true,restoreScroll=false}={}){
 const target=new URL(url,location.href);
 if(!isInternal(target))return false;
 if(controller)controller.abort();
 controller=new AbortController();
 const current=++sequence;
 try{
  const response=await fetch(target.href,{method:"GET",credentials:"same-origin",headers:{Accept:"text/html"},signal:controller.signal});
  if(!response.ok||!/^text\/html\b/i.test(response.headers.get("content-type")||""))throw new Error("Pagina non disponibile");
  const finalUrl=new URL(response.url||target.href);
  if(!isInternal(finalUrl))throw new Error("Destinazione esterna");
  const markup=await response.text();
  const next=new DOMParser().parseFromString(markup,"text/html");
  if(!next.body||!next.querySelector("main"))throw new Error("Contenuto non valido");
  if(current!==sequence)return false;
  const apply=()=>{
   document.title=next.title||document.title;
   document.documentElement.lang=next.documentElement.lang||"it";
   const description=next.querySelector('meta[name="description"]'),currentDescription=document.querySelector('meta[name="description"]');
   if(description&&currentDescription)currentDescription.content=description.content;
   for(const attr of [...document.body.attributes])document.body.removeAttribute(attr.name);
   for(const attr of [...next.body.attributes])document.body.setAttribute(attr.name,attr.value);
   document.body.innerHTML=next.body.innerHTML;
   if(push)history.pushState({spa:true},"",finalUrl.href);
  };
  if(document.startViewTransition)await document.startViewTransition(apply).finished;else apply();
  if(!restoreScroll)window.scrollTo({top:0,behavior:"instant"});
  const scripts=[...next.querySelectorAll("script[src]")].map(s=>new URL(s.getAttribute("src"),finalUrl).href).filter(src=>new URL(src).origin===location.origin&&!src.includes("/navigation.js")&&!src.includes("/compliance.js"));
  for(const src of [...new Set(scripts)]){
   if(current!==sequence)return false;
   await new Promise(resolve=>{
    const script=document.createElement("script");
    script.type="module";
    script.src=src+(src.includes("?")?"&":"?")+"spa="+current;
    script.onload=()=>resolve();
    script.onerror=()=>{announce("Una funzione della pagina non si è caricata. Puoi continuare a navigare.");resolve()};
    document.head.append(script);
   });
  }
  window.dispatchEvent(new CustomEvent("prezzospesa:navigated",{detail:{url:finalUrl.href}}));
  return true;
 }catch(error){
  if(error?.name==="AbortError")return false;
  announce(navigator.onLine?"Non è stato possibile aprire questa pagina. Riprova tra poco.":"Sei offline: la pagina attuale e i dati salvati sono rimasti disponibili.");
  return false;
 }
}
document.addEventListener("click",event=>{
 if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 const anchor=event.target.closest?.("a[href]");
 if(!anchor||anchor.target&&anchor.target!=="_self"||anchor.hasAttribute("download")||anchor.relList.contains("external"))return;
 const url=new URL(anchor.href,location.href);
 if(!isInternal(url)||url.pathname===location.pathname&&url.search===location.search&&url.hash)return;
 if(url.pathname.endsWith(".pdf")||url.pathname.endsWith(".zip"))return;
 event.preventDefault();
 loadPage(url.href,{push:true});
});
window.addEventListener("popstate",()=>{const current=location.pathname+location.search+location.hash;const index=spaStack.lastIndexOf(current);spaStack=index>=0?spaStack.slice(0,index+1):[...spaStack.slice(-49),current];saveStack();loadPage(location.href,{push:false,restoreScroll:true})});
document.addEventListener("change",event=>{if(event.target?.matches?.("#contact-form [name=subject]")){const fields=document.querySelector("#reported-price-fields");if(fields)fields.hidden=event.target.value!=="Segnalazione prezzo";}});\ndocument.addEventListener("submit",event=>{
 if(event.defaultPrevented)return;
 const form=event.target;
 if(!(form instanceof HTMLFormElement))return;
 const method=(form.method||"get").toLowerCase(),action=new URL(form.action||location.href,location.href);
 if(method!=="get"||!isInternal(action))return;
 event.preventDefault();
 const params=new URLSearchParams(new FormData(form));
 action.search=params.toString();
 loadPage(action.href,{push:true});
});
})();