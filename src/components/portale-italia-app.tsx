"use client";

import { useEffect, useMemo, useState } from "react";
import Rimborso24Assistant from "@/components/rimborso24-assistant";

type Section = "home" | "rimborsi" | "appuntamenti" | "monitor" | "spesa";
type Offer = { name: string; brand?: string; price_eur: number; previous_price_eur?: number; discount_percent?: number; size?: string; unit_price_eur?: number; unit_price_per?: string; store: string; conditions?: string; valid_until?: string; distance_km?: number; availability?: string; url: string; official_flyer_url?: string; image_url?: string };
type OfferResponse = { query: string; city?: string; total: number; offers: Offer[]; updated_at?: string; source?: string; note?: string; search_url?: string };
type Watch = { id: string; query: string; city: string; target: number; lastPrice?: number; checkedAt?: string; alerted?: boolean };

const nav: {id:Section; label:string; short:string}[] = [
  {id:"home",label:"Home",short:"Inizio"},
  {id:"rimborsi",label:"Rimborsi",short:"Rimborsi"},
  {id:"appuntamenti",label:"Prenotazioni",short:"Prenotazioni"},
  {id:"monitor",label:"Monitora prezzi",short:"Monitor"},
  {id:"spesa",label:"Offerte spesa",short:"Offerte"}
];
const euro=(n:number)=>new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(n);
const fmtDate=(s?:string)=>s?new Date(s+"T12:00:00").toLocaleDateString("it-IT",{day:"2-digit",month:"short"}):"";

function Brand({onClick}:{onClick?:()=>void}){return <a className="pi-brand" href="#inizio" onClick={event=>{event.preventDefault();onClick?.();}} aria-label="Portale Italia home"><span className="pi-brand-mark"><span>PI</span><i/></span><span><b>portale<span>italia</span></b><small>STRUMENTI GRATUITI, PER TUTTI</small></span></a>}

function PriceMonitor(){
  const [query,setQuery]=useState("");
  const [city,setCity]=useState("");
  const [target,setTarget]=useState("");
  const [watches,setWatches]=useState<Watch[]>([]);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [refreshing,setRefreshing]=useState(false);
  const [refreshMessage,setRefreshMessage]=useState("");
  const [permission,setPermission]=useState<NotificationPermission|"unsupported">("unsupported");
  const [hydrated,setHydrated]=useState(false);

  useEffect(()=>{
    try {
      const saved=localStorage.getItem("portale-italia-watches");
      if(saved){const parsed=JSON.parse(saved);if(Array.isArray(parsed))setWatches(parsed.filter((w):w is Watch=>!!w&&typeof w.id==="string"&&typeof w.query==="string"&&typeof w.target==="number"));}
    } catch {}
    if("Notification" in window) setPermission(Notification.permission);
    setHydrated(true);
  },[]);
  useEffect(()=>{if(!hydrated)return;try{localStorage.setItem("portale-italia-watches",JSON.stringify(watches));}catch{}},[watches,hydrated]);

  async function checkWatch(w:Watch, notify:boolean):Promise<number|null>{
    const params=new URLSearchParams({query:w.query,limit:"25",sort:"price"});
    if(w.city) params.set("city",w.city);
    const res=await fetch("/api/offers?"+params.toString(),{cache:"no-store"});
    const data=await res.json() as OfferResponse;
    if(!res.ok) throw new Error("Controllo temporaneamente non disponibile.");
    const cheapest=(data.offers||[]).reduce((min,o)=>Math.min(min,o.price_eur),Infinity);
    if(!Number.isFinite(cheapest)) return null;
    const crossed=cheapest<=w.target;
    const didNotify=notify && crossed && !w.alerted && "Notification" in window && Notification.permission==="granted";
    if(didNotify){new Notification("Portale Italia: prezzo raggiunto",{body:w.query+" è disponibile a "+euro(cheapest)+(w.city?" vicino a "+w.city:"")});}
    setWatches(old=>old.map(x=>x.id===w.id?{...x,lastPrice:cheapest,checkedAt:new Date().toISOString(),alerted:x.alerted||didNotify}:x));
    return cheapest;
  }
  async function addWatch(e:React.FormEvent){
    e.preventDefault();
    const t=Number(target.trim().replace(",", "."));
    if(query.trim().length<2||!Number.isFinite(t)||t<=0){setMessage("Inserisci un prodotto e un prezzo obiettivo valido.");return;}
    setBusy(true);setMessage("");
    const w:Watch={id:crypto.randomUUID(),query:query.trim(),city:city.trim(),target:t};
    try {
      const firstPrice=await checkWatch(w,false);
      setWatches(old=>[{...w,lastPrice:firstPrice??undefined,checkedAt:firstPrice!==null?new Date().toISOString():undefined},...old]);
      setQuery("");setTarget("");
      setMessage("Monitoraggio aggiunto. Il primo controllo è stato eseguito.");
    } catch {setMessage("Non trovo offerte verificabili per questo prodotto in questo momento. Riprova con un nome più preciso.");}
    finally{setBusy(false);}
  }
  useEffect(()=>{
    if(!watches.length)return;
    const id=window.setInterval(()=>{watches.forEach(w=>{void checkWatch(w,true).catch(()=>{});});},10*60*1000);
    return ()=>window.clearInterval(id);
  },[watches]);
  async function refreshAll(){
    if(refreshing||!watches.length)return;
    setRefreshing(true);setRefreshMessage("");
    try{
      const prices=await Promise.all(watches.map(w=>checkWatch(w,true).catch(()=>null)));
      const found=prices.filter(price=>price!==null).length;
      setRefreshMessage(found?"Controllati "+found+" monitoraggi: trovate offerte verificabili.":"Controllo completato: nessuna offerta verificabile trovata.");
    }finally{setRefreshing(false);}
  }
  async function enableNotifications(){
    if(!("Notification" in window)){setMessage("Questo browser non supporta le notifiche.");return;}
    const p=await Notification.requestPermission();setPermission(p);
    setMessage(p==="granted"?"Notifiche attivate su questo dispositivo.":"Permesso notifiche non concesso.");
  }
  return <div className="pi-monitor-layout">
    <div className="pi-panel pi-monitor-form">
      <div className="pi-panel-eyebrow">IL TUO PREZZO, SOTTO CONTROLLO</div>
      <h2>Che cosa vuoi tenere d’occhio?</h2>
      <p>Scrivi il prodotto, scegli la città e indica quanto vorresti spendere. Cerchiamo le offerte presenti nei volantini disponibili.</p>
      <form onSubmit={addWatch}>
        <label>Prodotto o modello<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Es. TV Samsung 55 pollici, olio EVO…" maxLength={80}/></label>
        <label>Città (facoltativa)<input value={city} onChange={e=>setCity(e.target.value)} placeholder="Es. Bologna"/></label>
        <label>Avvisami quando scende a<input type="number" min="0.01" step="0.01" value={target} onChange={e=>setTarget(e.target.value)} placeholder="Es. 299,00"/></label>
        <button className="pi-button pi-button-primary" disabled={busy}>{busy?"Controllo in corso…":"Attiva monitoraggio →"}</button>
      </form>
      {message&&<div className="pi-inline-message">{message}</div>}
      <button className="pi-notify-toggle" onClick={enableNotifications}><span>◉</span> {permission==="granted"?"Notifiche attive su questo dispositivo":"Attiva le notifiche"}</button>
    </div>
    <div className="pi-panel pi-watch-list">
      <div className="pi-panel-top"><div><div className="pi-panel-eyebrow">I TUOI MONITORAGGI</div><h2>Prezzi che stai seguendo</h2></div><div className="pi-watch-tools"><button className="pi-refresh-button" onClick={refreshAll} disabled={refreshing||watches.length===0}>{refreshing?"Controllo…":"Controlla ora"}</button><span className="pi-count">{watches.length}</span></div></div>{refreshMessage&&<div className="pi-inline-message">{refreshMessage}</div>}
      {watches.length===0?<div className="pi-empty"><span>⌁</span><b>Ancora nessun prodotto</b><p>Il tuo primo monitoraggio comparirà qui.</p></div>:<div className="pi-watch-items">{watches.map(w=><article className="pi-watch-item" key={w.id}><div><b>{w.query}</b><small>{w.city||"Tutta Italia"} · Obiettivo {euro(w.target)}</small>{w.lastPrice!==undefined&&<span className={w.lastPrice<=w.target?"pi-price-hit":""}>Ultimo prezzo trovato: {euro(w.lastPrice)}</span>}{w.checkedAt&&<small>Controllato {new Date(w.checkedAt).toLocaleString("it-IT")}</small>}</div><button aria-label={"Elimina "+w.query} onClick={()=>setWatches(old=>old.filter(x=>x.id!==w.id))}>×</button></article>)}</div>}
      <div className="pi-monitor-disclaimer">Nota importante: in questa prima versione i controlli si ripetono ogni 10 minuti mentre la pagina resta aperta. I monitoraggi sono salvati in questo browser. Le notifiche non arrivano se il browser viene chiuso. I volantini non coprono ogni modello o negozio online: non è un monitor universale di hotel, voli o abbonamenti.</div>
    </div>
  </div>
}

function GroceryOffers(){
  const [query,setQuery]=useState("");
  const [city,setCity]=useState("");
  const [sort,setSort]=useState("relevance");
  const [geo,setGeo]=useState<{latitude:number;longitude:number}|null>(null);
  const [locating,setLocating]=useState(false);
  const [data,setData]=useState<OfferResponse|null>(null);
  const [searchScope,setSearchScope]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  function useMyLocation(){
    if(!("geolocation" in navigator)){setError("La posizione non è supportata da questo browser.");return;}
    setLocating(true);setError("");
    navigator.geolocation.getCurrentPosition(position=>{setGeo({latitude:position.coords.latitude,longitude:position.coords.longitude});setCity("");setSort("nearest");setLocating(false);},()=>{setError("Non riesco ad accedere alla posizione. Puoi inserire il comune manualmente.");setLocating(false);},{enableHighAccuracy:false,timeout:10000,maximumAge:300000});
  }
  async function search(e?:React.FormEvent){
    e?.preventDefault();
    if(query.trim().length<2){setError("Scrivi il prodotto che vuoi cercare.");return;}
    setBusy(true);setError("");setData(null);
    setSearchScope(geo?"entro 15 km dalla tua posizione":city.trim()?"a "+city.trim():"in Italia");
    try{
      const p=new URLSearchParams({query:query.trim(),limit:"25",sort});
      if(geo){p.set("latitude",String(geo.latitude));p.set("longitude",String(geo.longitude));p.set("radius_km","15");}
      else if(city.trim())p.set("city",city.trim());
      const r=await fetch("/api/offers?"+p.toString(),{cache:"no-store"});
      const d=await r.json();
      if(!r.ok)throw new Error(d.error||"Ricerca non disponibile.");
      const offers=Array.isArray(d.offers)?d.offers.filter((o:unknown)=>!!o&&typeof o==="object"&&typeof (o as Offer).name==="string"&&Number.isFinite((o as Offer).price_eur)&&typeof (o as Offer).url==="string"&&((o as Offer).url.startsWith("https://")||(o as Offer).url.startsWith("http://"))):[];
      setData({query:typeof d.query==="string"?d.query:query.trim(),city:typeof d.city==="string"?d.city:undefined,total:Number.isFinite(d.total)?d.total:offers.length,offers,updated_at:typeof d.updated_at==="string"?d.updated_at:undefined,note:typeof d.note==="string"?d.note:undefined,search_url:typeof d.search_url==="string"?d.search_url:undefined} as OfferResponse);
    }catch(e){setError(e instanceof Error?e.message:"Errore durante la ricerca.");}
    finally{setBusy(false);}
  }
  return <div className="pi-grocery">
    <div className="pi-panel pi-search-panel"><div className="pi-panel-eyebrow">PREZZI IN VISTA · DATI AGGIORNATI DAI VOLANTINI</div><h2>Trova il prezzo migliore vicino a te.</h2><p>Cerca un prodotto e confronta le offerte dei volantini italiani, con negozio, prezzo e scadenza.</p>
      <form className="pi-offer-form" onSubmit={search}><label className="pi-search-field"><span>Che cosa cerchi?</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Es. caffè, detersivo, pasta, TV…" /></label><label><span>La tua città</span><input value={city} onChange={e=>{setCity(e.target.value);if(e.target.value.trim())setGeo(null);}} placeholder="Es. Roma"/></label><label><span>Ordina per</span><select value={sort} onChange={e=>setSort(e.target.value)}><option value="relevance">Più pertinenti</option><option value="price">Prezzo più basso</option><option value="unit_price">Prezzo al kg/litro</option><option value="discount">Sconto maggiore</option>{geo&&<option value="nearest">Più vicino</option>}</select></label><button className="pi-button pi-button-primary" disabled={busy}>{busy?"Cerco…":"Cerca offerte →"}</button></form>
      <div className="pi-location-row"><button type="button" className="pi-location-button" onClick={useMyLocation} disabled={locating}>{locating?"Rilevo la posizione…":"◎ Usa la mia posizione"}</button>{geo&&<span>Raggio di ricerca: 15 km · <button type="button" onClick={()=>{setGeo(null);setSort("relevance");}}>Rimuovi posizione</button></span>}</div><div className="pi-source-note">Fonte: <a href="https://www.prezzinvista.it/" target="_blank" rel="noreferrer">Prezzi in Vista</a>. Dati pubblici dei volantini, API gratuita senza chiave. Se scegli la posizione, le coordinate sono usate per filtrare i negozi entro 15 km e inviate a Prezzi in Vista per la ricerca; non vengono salvate da Portale Italia. Il prezzo esposto in negozio prevale.</div>
    </div>
    {error&&<div className="pi-error">{error}</div>}
    {data&&<div className="pi-results-head"><div><div className="pi-panel-eyebrow">RISULTATI PER {data.query.toUpperCase()}</div><h3>{data.total} offerte trovate {searchScope||"in Italia"}</h3></div>{data.updated_at&&<small>Aggiornato {new Date(data.updated_at).toLocaleString("it-IT")}</small>}</div>}
    {data&&data.offers.length===0&&<div className="pi-empty"><b>Nessuna offerta trovata</b><p>Prova con un nome più semplice o un’altra città.</p></div>}
    {data&&data.offers.length>0&&<div className="pi-offer-grid">{data.offers.map((o,i)=><article className="pi-offer-card" key={o.url+i}>{o.image_url?<img src={o.image_url} alt={o.name} loading="lazy" referrerPolicy="no-referrer"/>:<div className="pi-offer-placeholder">€</div>}<div className="pi-offer-body"><small>{o.store}{o.distance_km!==undefined?" · "+o.distance_km.toFixed(1)+" km":""}</small><h4>{o.name}</h4>{o.size&&<span className="pi-offer-size">{o.size}</span>}<div className="pi-offer-price">{euro(o.price_eur)}{o.previous_price_eur&&<del>{euro(o.previous_price_eur)}</del>}</div>{o.unit_price_eur!==undefined&&<small>{euro(o.unit_price_eur)} / {o.unit_price_per}</small>}{o.conditions&&<small className="pi-condition">{o.conditions}</small>}{o.valid_until&&<small>Valida fino al {fmtDate(o.valid_until)}</small>}<a href={o.url} target="_blank" rel="noreferrer">Vedi offerta e volantino ↗</a></div></article>)}</div>}
    {data&&<p className="pi-source-note">Fonte: <a href="https://www.prezzinvista.it/" target="_blank" rel="noreferrer">Prezzi in Vista</a>. {data.note||"Prezzi indicativi da volantini ufficiali."} <a href={data.search_url||"https://www.prezzinvista.it/"} target="_blank" rel="noreferrer">Apri tutti i risultati ↗</a></p>}
  </div>
}

export default function PortaleItaliaApp(){
  const [section,setSection]=useState<Section>("home");
  const [apptQuery,setApptQuery]=useState("");
  const [apptCity,setApptCity]=useState("");
  const [apptSearch,setApptSearch]=useState(false);
  const [apptBusy,setApptBusy]=useState(false);
  const [apptResults,setApptResults]=useState<{title:string;url:string;snippet:string}[]>([]);
  const [apptAnswer,setApptAnswer]=useState("");
  const [apptError,setApptError]=useState("");
  async function findAppointment(e:React.FormEvent){
    e.preventDefault();if(apptQuery.trim().length<3)return;
    setApptBusy(true);setApptError("");setApptAnswer("");setApptResults([]);setApptSearch(true);
    try{
      const r=await fetch("/api/assist",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:"Come prenotare "+apptQuery+" a "+apptCity+" sito ufficiale appuntamento"})});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"Ricerca non disponibile.");
      setApptAnswer(typeof d.answer==="string"?d.answer:"");setApptResults(d.results||[]);if(!(d.results||[]).length)setApptError(d.searchNote||"Non ho trovato risultati pubblici leggibili.");
    }catch(e){setApptError(e instanceof Error?e.message:"Errore temporaneo.");}
    finally{setApptBusy(false);}
  }
  const active=useMemo(()=>nav.find(n=>n.id===section),[section]);
  useEffect(()=>{
    const syncFromUrl=()=>{const id=window.location.hash.slice(1) as Section;setSection(nav.some(n=>n.id===id)?id:"home");window.scrollTo({top:0,behavior:"auto"});};
    const initial=window.location.hash.slice(1) as Section;
    if(nav.some(n=>n.id===initial))setSection(initial);
    window.addEventListener("popstate",syncFromUrl);
    return ()=>window.removeEventListener("popstate",syncFromUrl);
  },[]);
  function go(id:Section){setSection(id);window.history.pushState({}, "", id==="home"?"/":"/#"+id);window.scrollTo({top:0,behavior:"smooth"});}
  return <div className="pi-app">
    <header className="pi-header"><div className="pi-header-inner"><Brand onClick={()=>go("home")}/><nav className="pi-nav" aria-label="Sezioni principali">{nav.slice(1).map(n=><button key={n.id} className={section===n.id?"active":""} aria-current={section===n.id?"page":undefined} onClick={()=>go(n.id)}>{n.label}</button>)}</nav><button className="pi-header-cta" onClick={()=>go("spesa")}>Cerca offerte <span>↗</span></button><button className="pi-mobile-menu" onClick={()=>go(section==="home"?"rimborsi":"home")} aria-label="Vai alla home">☰</button></div></header>
    <main id="inizio">
      {section==="home"&&<><section className="pi-hero"><div className="pi-hero-copy"><div className="pi-eyebrow"><span/> UN PORTALE GRATUITO, DAVVERO</div><h1>I tuoi diritti contano.<br/><em>Risparmia tempo e denaro.</em></h1><p>Strumenti gratuiti per orientarti nei rimborsi, trovare i canali per prenotare, controllare le offerte e seguire i prezzi dei prodotti nei volantini. Tutto in un unico portale, con informazioni chiare e senza abbonamenti.</p><div className="pi-hero-actions"><button className="pi-button pi-button-primary" onClick={()=>go("rimborsi")}>Scopri cosa puoi fare <span>→</span></button><button className="pi-button pi-button-ghost" onClick={()=>go("spesa")}>Cerca offerte spesa</button></div><div className="pi-trust-line"><span>✓</span> Gratis per tutti <span>·</span> Nessun abbonamento <span>·</span> Nessuna carta</div></div><div className="pi-hero-visual"><div className="pi-visual-orbit orbit-one"/><div className="pi-visual-orbit orbit-two"/><div className="pi-visual-card"><div className="pi-visual-top"><span>PORTALE ITALIA</span><i>4 STRUMENTI GRATUITI</i></div><div className="pi-visual-big">Più semplice.<br/><b>Più conveniente.</b></div><div className="pi-visual-mini"><span>Diritti</span><span>Appuntamenti</span><span>Risparmio</span></div><div className="pi-visual-bars"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div><div className="pi-visual-foot"><span>Un aiuto concreto, ogni giorno</span><b>PI / 01</b></div></div><div className="pi-float-card float-a"><b>€</b><span>Risparmia<br/>sulla spesa</span></div><div className="pi-float-card float-b"><b>✓</b><span>Conosci i<br/>tuoi diritti</span></div></div></section>
      <section className="pi-intro-strip"><div><b>Perché esiste Portale Italia?</b><p>Per rendere più accessibili informazioni e strumenti utili che spesso sono sparsi, complicati o difficili da trovare. Vogliamo aiutare le persone in Italia, senza far pagare questo aiuto.</p></div><div className="pi-free-stamp"><b>0 €</b><span>OGGI E SEMPRE</span></div></section>
      <section className="pi-home-sections"><div className="pi-section-heading"><div className="pi-eyebrow">TUTTO IN UN UNICO POSTO</div><h2>Da dove vuoi iniziare?</h2><p>Scegli quello che ti serve. Ti accompagniamo un passaggio alla volta.</p></div><div className="pi-feature-grid">
        <button className="pi-feature feature-blue" onClick={()=>go("rimborsi")}><span className="pi-feature-icon">↗</span><small>01 · TUTELE</small><h3>Rimborsi e reclami</h3><p>Capisci cosa ti spetta e trova la procedura ufficiale per chiedere il rimborso.</p><b>Vai ai rimborsi →</b></button>
        <button className="pi-feature feature-purple" onClick={()=>go("appuntamenti")}><span className="pi-feature-icon">▦</span><small>02 · PRENOTAZIONI</small><h3>Trova un appuntamento</h3><p>Cerca strutture, servizi e canali ufficiali per prenotare senza perdere tempo.</p><b>Cerca un appuntamento →</b></button>
        <button className="pi-feature feature-orange" onClick={()=>go("monitor")}><span className="pi-feature-icon">⌁</span><small>03 · RISPARMIO</small><h3>Monitora prezzi</h3><p>Segui un prodotto presente nei volantini e imposta il prezzo a cui vuoi essere avvisato.</p><b>Monitora un prodotto →</b></button>
        <button className="pi-feature feature-green" onClick={()=>go("spesa")}><span className="pi-feature-icon">€</span><small>04 · SPESA INTELLIGENTE</small><h3>Offerte e prezzi spesa</h3><p>Confronta le offerte dei volantini e trova quelle più convenienti vicino a te.</p><b>Trova offerte →</b></button>
      </div></section>
      <section className="pi-promise"><div className="pi-promise-icon">♡</div><div><div className="pi-eyebrow">IL NOSTRO IMPEGNO</div><h2>Un servizio utile non dovrebbe essere un lusso.</h2><p>Abbiamo creato Portale Italia con un’idea semplice: mettere strumenti pratici alla portata di tutti. Nessun costo per usare le funzioni, nessun abbonamento nascosto. Le informazioni sono presentate con trasparenza, così puoi decidere in autonomia.</p></div></section></>}
      {section==="rimborsi"&&<section className="pi-page"><div className="pi-page-intro"><div className="pi-eyebrow">01 / TUTELE E DIRITTI</div><h1>Hai avuto un problema?<br/><em>Vediamo cosa puoi fare.</em></h1><p>Racconta cosa è successo. Ti aiutiamo a individuare la procedura e a trovare i canali ufficiali.</p></div><div className="pi-two-col"><div className="pi-panel"><h2>Parti dalla tua situazione</h2><p>Scrivi il problema con parole semplici: ad esempio «treno in ritardo di 90 minuti» oppure «pacco mai arrivato».</p><Rimborso24Assistant/></div><div className="pi-panel pi-help-panel"><div className="pi-panel-eyebrow">COME FUNZIONA</div><h2>Un passo alla volta</h2><ol><li><b>Racconta</b><span>Descrivi il disservizio e l’azienda coinvolta.</span></li><li><b>Verifica</b><span>Controlla regole, importi e condizioni del tuo caso.</span></li><li><b>Prepara</b><span>Raccogli i passaggi e i riferimenti per inviare la richiesta al canale ufficiale.</span></li></ol><div className="pi-small-note">Le stime sono informative: il diritto al rimborso dipende dai dettagli e dalle condizioni applicabili.</div></div></div></section>}
      {section==="appuntamenti"&&<section className="pi-page"><div className="pi-page-intro"><div className="pi-eyebrow">02 / PRENOTAZIONI</div><h1>Il prossimo appuntamento,<br/><em>più facile da trovare.</em></h1><p>Indica che cosa ti serve e in quale città. Cerchiamo pagine pubbliche, contatti e sistemi ufficiali di prenotazione.</p></div><div className="pi-panel pi-appointment-panel"><form onSubmit={findAppointment}><label>Che appuntamento cerchi?<input value={apptQuery} onChange={e=>setApptQuery(e.target.value)} placeholder="Es. visita dermatologica, rinnovo carta d’identità…" required/></label><label>In quale città?<input value={apptCity} onChange={e=>setApptCity(e.target.value)} placeholder="Es. Firenze" required/></label><button className="pi-button pi-button-primary" disabled={apptBusy}>{apptBusy?"Cerco strutture e canali…":"Cerca appuntamento →"}</button></form><p className="pi-source-note">La ricerca individua canali pubblici. La disponibilità in agenda e la prenotazione devono essere confermate dalla struttura.</p></div>{apptSearch&&apptAnswer&&<div className="pi-panel"><div className="pi-panel-eyebrow">INDICAZIONI PER LA RICHIESTA</div><p>{apptAnswer}</p></div>}{apptBusy&&<div className="pi-panel">Sto cercando pagine ufficiali e canali di prenotazione…</div>}{apptError&&<div className="pi-error">{apptError}</div>}{apptSearch&&apptResults.length>0&&<div className="pi-search-results">{apptResults.map((r,i)=><a key={r.url+i} href={r.url} target="_blank" rel="noreferrer"><b>{r.title}</b><span>{r.snippet}</span><small>{new URL(r.url).hostname} ↗</small></a>)}</div>}</section>}
      {section==="monitor"&&<section className="pi-page"><div className="pi-page-intro"><div className="pi-eyebrow">03 / ACQUISTA AL MOMENTO GIUSTO</div><h1>Non pagare più del necessario.<br/><em>Monitora il prezzo.</em></h1><p>Televisori, elettrodomestici, tecnologia e prodotti di uso quotidiano: scegli il tuo obiettivo e segui le offerte che troviamo.</p></div><PriceMonitor/></section>}
      {section==="spesa"&&<section className="pi-page"><div className="pi-page-intro"><div className="pi-eyebrow">04 / SPESA INTELLIGENTE</div><h1>La spesa di ogni giorno,<br/><em>al prezzo giusto.</em></h1><p>Confronta le offerte dei volantini italiani. Cerca un prodotto e scopri dove costa meno, con scadenze e negozi.</p></div><GroceryOffers/></section>}
    </main>
    <footer className="pi-footer"><div className="pi-footer-main"><Brand onClick={()=>go("home")}/><p>Un aiuto pratico, gratuito e trasparente per la vita di tutti i giorni.</p></div><div className="pi-footer-links">{nav.slice(1).map(n=><button key={n.id} onClick={()=>go(n.id)}>{n.label}</button>)}</div><div className="pi-footer-info-links"><a href="/chi-siamo">Chi siamo</a><a href="/fonti">Fonti e metodo</a><a href="/privacy">Privacy</a><a href="/termini">Termini di utilizzo</a></div><div className="pi-footer-bottom"><span>© {new Date().getFullYear()} Portale Italia</span><span>Gratuito per tutti · Fonti e condizioni sempre verificabili</span><a href="https://www.prezzinvista.it/condizioni-uso/" target="_blank" rel="noreferrer">Fonte offerte: Prezzi in Vista</a></div></footer>
  </div>
}
