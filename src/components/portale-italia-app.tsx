"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Rimborso24Assistant from "@/components/rimborso24-assistant";
import { parseEuroAmount } from "@/lib/parse-euro-amount";
import { isTrustedOfferUrl, safeOfferImageUrl } from "@/lib/safe-offer-urls";
import { readJsonResponse } from "@/lib/read-json-response";

type Section = "home" | "rimborsi" | "appuntamenti" | "spesa";
type Offer = { name: string; brand?: string; price_eur: number; previous_price_eur?: number; discount_percent?: number; size?: string; unit_price_eur?: number; unit_price_per?: string; store: string; conditions?: string; valid_until?: string; distance_km?: number; availability?: string; url: string; official_flyer_url?: string; image_url?: string };
type OfferResponse = { query: string; city?: string; total: number; offers: Offer[]; updated_at?: string; source?: string; note?: string; search_url?: string };
const nav: {id:Section; label:string; short:string}[] = [
  {id:"home",label:"Home",short:"Inizio"},
  {id:"rimborsi",label:"Rimborsi",short:"Rimborsi"},
  {id:"appuntamenti",label:"Prenotazioni",short:"Prenotazioni"},
  {id:"spesa",label:"Offerte spesa",short:"Offerte"}
];
const euro=(n:number)=>new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(n);
const fmtDate=(s?:string)=>{if(!s)return "";const date=new Date(/^\d{4}-\d{2}-\d{2}$/.test(s)?s+"T12:00:00":s);return Number.isNaN(date.getTime())?"":date.toLocaleDateString("it-IT",{day:"2-digit",month:"short"});};

function Brand({onClick}:{onClick?:()=>void}){return <a className="pi-brand" href="#inizio" onClick={event=>{event.preventDefault();onClick?.();}} aria-label="Portale Italia home"><span className="pi-brand-mark"><span>PI</span><i/></span><span><b>portale<span>italia</span></b><small>STRUMENTI GRATUITI, PER TUTTI</small></span></a>}

function GroceryOffers(){
  const [query,setQuery]=useState("");
  const [city,setCity]=useState("");
  const [sort,setSort]=useState("relevance");
  const [radius,setRadius]=useState("10");
  const [geo,setGeo]=useState<{latitude:number;longitude:number}|null>(null);
  const [locating,setLocating]=useState(false);
  const [data,setData]=useState<OfferResponse|null>(null);
  const [searchScope,setSearchScope]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  function useMyLocation(){
    if(!("geolocation" in navigator)){setError("La posizione non è supportata da questo browser.");return;}
    setLocating(true);setError("");setData(null);setSearchScope("");
    navigator.geolocation.getCurrentPosition(position=>{setGeo({latitude:position.coords.latitude,longitude:position.coords.longitude});setCity("");setSort("nearest");setLocating(false);},()=>{setError("Non riesco ad accedere alla posizione. Puoi inserire il comune manualmente.");setLocating(false);},{enableHighAccuracy:false,timeout:10000,maximumAge:300000});
  }
  async function search(e?:React.FormEvent){
    e?.preventDefault();
    if(query.trim().length<2){setData(null);setSearchScope("");setError("Scrivi almeno 2 caratteri per cercare un prodotto.");return;}
    setBusy(true);setError("");setData(null);
    setSearchScope(geo?"entro "+radius+" km dalla tua posizione":city.trim()?"a "+city.trim():"in Italia");
    try{
      const payload={query:query.trim(),limit:25,sort,...(geo?{latitude:geo.latitude,longitude:geo.longitude,radius_km:Number(radius)}:city.trim()?{city:city.trim()}:{})};
      const r=await fetch("/api/offers",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),cache:"no-store",signal:AbortSignal.timeout(15000)});
      const d=await readJsonResponse(r);
      if(!r.ok)throw new Error(d.error||"Ricerca non disponibile.");
      const offers:Offer[]=Array.isArray(d.offers)?d.offers.filter((o:unknown)=>!!o&&typeof o==="object"&&typeof (o as Offer).name==="string"&&Number.isFinite((o as Offer).price_eur)&&isTrustedOfferUrl((o as Offer).url)&&(o as Offer).price_eur>=0&&typeof (o as Offer).store==="string"&&(o as Offer).store.trim().length>0).map((offer:Offer)=>({...offer,image_url:safeOfferImageUrl(offer.image_url),previous_price_eur:typeof offer.previous_price_eur==="number"&&Number.isFinite(offer.previous_price_eur)&&offer.previous_price_eur>=0?offer.previous_price_eur:undefined,unit_price_eur:typeof offer.unit_price_eur==="number"&&Number.isFinite(offer.unit_price_eur)&&offer.unit_price_eur>=0?offer.unit_price_eur:undefined,distance_km:typeof offer.distance_km==="number"&&Number.isFinite(offer.distance_km)&&offer.distance_km>=0?offer.distance_km:undefined})):[];
      setData({query:typeof d.query==="string"?d.query:query.trim(),city:typeof d.city==="string"?d.city:undefined,total:Number.isFinite(d.total)?d.total:offers.length,offers,updated_at:typeof d.updated_at==="string"?d.updated_at:undefined,note:typeof d.note==="string"?d.note:undefined,search_url:typeof d.search_url==="string"?d.search_url:undefined} as OfferResponse);
    }catch(e){setError(e instanceof Error&&e.name==="TimeoutError"?"La ricerca sta impiegando troppo tempo. Riprova tra poco.":e instanceof Error?e.message:"Errore durante la ricerca.");}
    finally{setBusy(false);}
  }
  return <div className="pi-grocery">
    <div className="pi-panel pi-search-panel"><div className="pi-panel-eyebrow">OFFERTE DA VOLANTINI</div><h2>Confronta le offerte vicino a te.</h2><p>Cerca un prodotto e confronta le offerte dei volantini italiani, con negozio, prezzo e scadenza.</p>
      <form className="pi-offer-form" onSubmit={search}><label className="pi-search-field"><span>Che cosa cerchi?</span><input value={query} onChange={e=>{setQuery(e.target.value);setData(null);setSearchScope("");setError("");}} placeholder="Es. caffè, detersivo, pasta, TV…" /></label><label><span>La tua città</span><input value={city} onChange={e=>{setCity(e.target.value);setData(null);setSearchScope("");setError("");if(e.target.value.trim()){setGeo(null);setSort("relevance");}}} placeholder="Es. Roma"/></label><label><span>Ordina per</span><select value={sort} onChange={e=>{setSort(e.target.value);setData(null);setSearchScope("");setError("");}}><option value="relevance">Più pertinenti</option><option value="price">Prezzo più basso</option><option value="unit_price">Prezzo al kg/litro</option><option value="discount">Sconto maggiore</option>{geo&&<option value="nearest">Più vicino</option>}</select></label><button className="pi-button pi-button-primary" disabled={busy}>{busy?"Cerco…":"Cerca offerte →"}</button></form>
      <div className="pi-location-row"><button type="button" className="pi-location-button" onClick={useMyLocation} disabled={locating}>{locating?"Rilevo la posizione…":"◎ Usa la mia posizione"}</button>{geo&&<span>Raggio di ricerca: <select aria-label="Raggio di ricerca" value={radius} onChange={e=>{setRadius(e.target.value);setData(null);setSearchScope("");setError("");}}><option value="5">5 km</option><option value="10">10 km</option><option value="20">20 km</option><option value="30">30 km</option></select> · <button type="button" onClick={()=>{setGeo(null);setSort("relevance");setData(null);setSearchScope("");setError("");}}>Rimuovi posizione</button></span>}</div>
    </div>
    {error&&<div className="pi-error" role="alert">{error}</div>}
    {data&&<div className="pi-results-head"><div><div className="pi-panel-eyebrow">RISULTATI PER {data.query.toUpperCase()}</div><h3>{data.total} offerte trovate {searchScope||"in Italia"}</h3></div>{data.updated_at&&<small>Aggiornato {new Date(data.updated_at).toLocaleString("it-IT")}</small>}</div>}
    {data&&data.offers.length===0&&<div className="pi-empty"><b>Nessuna offerta trovata</b><p>Prova con un nome più semplice o un’altra città.</p></div>}
    {data&&data.offers.length>0&&<p className="pi-source-note">Le offerte appartengono al volantino dell’insegna indicata. I punti vendita vicini non confermano la disponibilità del prodotto nella singola filiale: verifica prezzo e disponibilità nel volantino ufficiale o direttamente in negozio.</p>}{data&&data.offers.length>0&&<div className="pi-offer-grid">{data.offers.map((o,i)=><article className="pi-offer-card" key={o.url+i}>{o.image_url?<img src={o.image_url} alt={o.name} loading="lazy" referrerPolicy="no-referrer"/>:<div className="pi-offer-placeholder">€</div>}<div className="pi-offer-body"><small>{o.store}{o.distance_km!==undefined?" · "+o.distance_km.toFixed(1)+" km":""}</small><h4>{o.name}</h4>{o.size&&<span className="pi-offer-size">{o.size}</span>}<div className="pi-offer-price">{euro(o.price_eur)}{o.previous_price_eur&&<del>{euro(o.previous_price_eur)}</del>}</div>{o.unit_price_eur!==undefined&&<small>{euro(o.unit_price_eur)} / {o.unit_price_per}</small>}{o.conditions&&<small className="pi-condition">{o.conditions}</small>}{o.valid_until&&<small>Valida fino al {fmtDate(o.valid_until)}</small>}<a href={o.url} target="_blank" rel="noreferrer">Vedi offerta e volantino ↗</a></div></article>)}</div>}
    
  </div>
}

export default function PortaleItaliaApp(){
  const [section,setSection]=useState<Section>("home");
  const [mobileMenuOpen,setMobileMenuOpen]=useState(false);
  const [apptQuery,setApptQuery]=useState("");
  const [apptCity,setApptCity]=useState("");
  const [apptSearch,setApptSearch]=useState(false);
  const [apptBusy,setApptBusy]=useState(false);
  const [apptResults,setApptResults]=useState<{title:string;url:string;snippet:string;official?:boolean;accessLabel?:string}[]>([]);
  const [apptAnswer,setApptAnswer]=useState("");
  const [apptError,setApptError]=useState("");
  const [apptPreparation,setApptPreparation]=useState<{title:string;items:string[];before:string[];caution:string}|null>(null);
  const [apptBooked,setApptBooked]=useState(false);
  async function findAppointment(e:React.FormEvent){
    e.preventDefault();if(apptQuery.trim().length<3){setApptError("Inserisci almeno 3 caratteri per descrivere l’appuntamento.");setApptResults([]);setApptAnswer("");setApptSearch(true);return;}
    setApptBusy(true);setApptError("");setApptAnswer("");setApptResults([]);setApptPreparation(null);setApptBooked(false);setApptSearch(true);
    try{
      const r=await fetch("/api/assist",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:"Come prenotare "+apptQuery+" a "+apptCity+" sito ufficiale appuntamento"}),signal:AbortSignal.timeout(25000)});
      const d=await readJsonResponse(r);if(!r.ok)throw new Error(typeof d.error==="string"?d.error:"Ricerca non disponibile.");
      setApptAnswer(typeof d.answer==="string"?d.answer:"");setApptResults(d.results||[]);setApptPreparation(d.preparation&&Array.isArray(d.preparation.items)?d.preparation:null);if(!(d.results||[]).length)setApptError(d.searchNote||"Non ho trovato risultati pubblici leggibili.");
    }catch(e){setApptError(e instanceof Error&&e.name==="TimeoutError"?"La ricerca sta impiegando troppo tempo. Riprova tra poco.":e instanceof Error?e.message:"Errore temporaneo.");}
    finally{setApptBusy(false);}
  }
  const active=useMemo(()=>nav.find(n=>n.id===section),[section]);
  useEffect(()=>{
    const syncFromUrl=()=>{const id=window.location.hash.slice(1) as Section;setSection(nav.some(n=>n.id===id)?id:"home");setMobileMenuOpen(false);window.scrollTo({top:0,behavior:"auto"});};
    const initial=window.location.hash.slice(1) as Section;
    if(nav.some(n=>n.id===initial))setSection(initial);
    window.addEventListener("popstate",syncFromUrl);
    return ()=>window.removeEventListener("popstate",syncFromUrl);
  },[]);
  useEffect(()=>{
    if(!mobileMenuOpen)return;
    const closeOnEscape=(event:KeyboardEvent)=>{if(event.key==="Escape")setMobileMenuOpen(false);};
    window.addEventListener("keydown",closeOnEscape);
    return ()=>window.removeEventListener("keydown",closeOnEscape);
  },[mobileMenuOpen]);
  function go(id:Section){setMobileMenuOpen(false);const target=id==="home"?"/":"/#"+id;const current=window.location.pathname+window.location.hash;if(section!==id)window.history.pushState({}, "", target);else if(current!==target)window.history.replaceState({}, "", target);setSection(id);window.scrollTo({top:0,behavior:"smooth"});}
  return <div className="pi-app">
    <header className="pi-header"><div className="pi-header-inner"><Brand onClick={()=>go("home")}/><nav id="pi-primary-navigation" className={`pi-nav${mobileMenuOpen?" is-open":""}`} aria-label="Sezioni principali">{nav.slice(1).map(n=><button key={n.id} className={section===n.id?"active":""} aria-current={section===n.id?"page":undefined} onClick={()=>go(n.id)}>{n.label}</button>)}</nav><button className="pi-header-cta" onClick={()=>go("spesa")}>Cerca offerte <span>↗</span></button><button type="button" className="pi-mobile-menu" onClick={()=>setMobileMenuOpen(open=>!open)} aria-label={mobileMenuOpen?"Chiudi il menu":"Apri il menu"} aria-expanded={mobileMenuOpen} aria-controls="pi-primary-navigation">{mobileMenuOpen?"✕":"☰"}</button></div></header>
    <main id="inizio">
      {section==="home"&&<><section className="pi-hero"><div className="pi-hero-copy"><div className="pi-eyebrow"><span/> UN PORTALE GRATUITO, DAVVERO</div><h1>Dai problemi alle soluzioni.<br/><em>Con strumenti concreti.</em></h1><p>L’intelligenza artificiale può suggerirti una risposta, ma non basta per ottenere un rimborso, trovare dove prenotare o scoprire un’offerta reale. Portale Italia mette a tua disposizione strumenti gratuiti, collegamenti alle fonti e informazioni pratiche per aiutarti ad agire, non soltanto a chiedere.<br/><strong>TUTTO IN UN UNICO POSTO.</strong></p><div className="pi-hero-actions"><button className="pi-button pi-button-primary" onClick={()=>go("rimborsi")}>Scopri cosa puoi fare <span>→</span></button><button className="pi-button pi-button-ghost" onClick={()=>go("spesa")}>Cerca offerte spesa</button></div><div className="pi-trust-line"><span>✓</span> Gratis per tutti <span>·</span> Nessun abbonamento <span>·</span> Nessuna carta</div></div><div className="pi-hero-visual"><div className="pi-visual-orbit orbit-one"/><div className="pi-visual-orbit orbit-two"/><div className="pi-visual-card"><div className="pi-visual-top"><span>PORTALE ITALIA</span><i>4 STRUMENTI GRATUITI</i></div><div className="pi-visual-big">Più semplice.<br/><b>Più conveniente.</b></div><div className="pi-visual-mini"><span>Diritti</span><span>Appuntamenti</span><span>Risparmio</span></div><div className="pi-visual-bars"><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/><i/></div><div className="pi-visual-foot"><span>Un aiuto concreto, ogni giorno</span><b>PI / 01</b></div></div><div className="pi-float-card float-a"><b>€</b><span>Risparmia<br/>sulla spesa</span></div><div className="pi-float-card float-b"><b>✓</b><span>Conosci i<br/>tuoi diritti</span></div></div></section>
      <section className="pi-intro-strip"><div><b>Perché esiste Portale Italia?</b><p>Per rendere più accessibili informazioni e strumenti utili che spesso sono sparsi, complicati o difficili da trovare. Vogliamo aiutare le persone in Italia, senza far pagare questo aiuto.</p></div><div className="pi-free-stamp"><b>0 €</b><span>NESSUN ABBONAMENTO</span></div></section>
      <section className="pi-home-sections"><div className="pi-section-heading"><div className="pi-eyebrow">I QUATTRO STRUMENTI DEL PORTALE</div><h2>Da dove vuoi iniziare?</h2><p>Scegli quello che ti serve. Ti accompagniamo un passaggio alla volta.</p></div><div className="pi-feature-grid">
        <button className="pi-feature feature-blue" onClick={()=>go("rimborsi")}><span className="pi-feature-icon">↗</span><small>01 · TUTELE</small><h3>Rimborsi e reclami</h3><p>Capisci cosa ti spetta e trova la procedura ufficiale per chiedere il rimborso.</p><b>Vai ai rimborsi →</b></button>
        <button className="pi-feature feature-purple" onClick={()=>go("appuntamenti")}><span className="pi-feature-icon">▦</span><small>02 · PRENOTAZIONI</small><h3>Trova un appuntamento</h3><p>Cerca strutture, servizi e canali ufficiali per prenotare senza perdere tempo.</p><b>Cerca un appuntamento →</b></button>
        <button className="pi-feature feature-green" onClick={()=>go("spesa")}><span className="pi-feature-icon">€</span><small>04 · SPESA INTELLIGENTE</small><h3>Offerte e prezzi spesa</h3><p>Confronta le offerte dei volantini e trova quelle più convenienti vicino a te.</p><b>Trova offerte →</b></button>
      </div></section>
      <section className="pi-promise"><div className="pi-promise-icon">♡</div><div><div className="pi-eyebrow">IL NOSTRO IMPEGNO</div><h2>Un servizio utile non dovrebbe essere un lusso.</h2><p>Abbiamo creato Portale Italia con un’idea semplice: mettere strumenti pratici alla portata di tutti. Nessun costo per usare le funzioni, nessun abbonamento nascosto. Le informazioni sono presentate con trasparenza, così puoi decidere in autonomia.</p></div></section></>}
      {section==="rimborsi"&&<section className="pi-page"><div className="pi-page-intro"><div className="pi-eyebrow">01 / TUTELE E DIRITTI</div><h1>Hai avuto un problema?<br/><em>Vediamo cosa puoi fare.</em></h1><p>Racconta cosa è successo. Ti aiutiamo a individuare la procedura e a trovare i canali ufficiali.</p></div><div className="pi-two-col"><div className="pi-panel"><h2>Parti dalla tua situazione</h2><p>Scrivi il problema con parole semplici: ad esempio «treno in ritardo di 90 minuti» oppure «pacco mai arrivato».</p><Rimborso24Assistant/></div><div className="pi-panel pi-help-panel"><div className="pi-panel-eyebrow">COME FUNZIONA</div><h2>Un passo alla volta</h2><ol><li><b>Racconta</b><span>Descrivi il disservizio e l’azienda coinvolta.</span></li><li><b>Verifica</b><span>Controlla regole, importi e condizioni del tuo caso.</span></li><li><b>Prepara</b><span>Raccogli i passaggi e i riferimenti per inviare la richiesta al canale ufficiale.</span></li></ol><div className="pi-small-note">Le stime sono informative: il diritto al rimborso dipende dai dettagli e dalle condizioni applicabili.</div></div></div></section>}
      {section==="appuntamenti"&&<section className="pi-page"><div className="pi-page-intro"><div className="pi-eyebrow">02 / PRENOTAZIONI</div><h1>Troviamo insieme<br/><em>dove prenotare.</em></h1><p>Scrivi la visita o il servizio che ti serve e la città. Portale Italia individua il percorso ufficiale più adatto, senza costringerti a conoscere sigle o uffici.</p></div><div className="pi-appointment-chat"><div className="pi-appointment-chat-head"><span className="pi-appointment-avatar">PI</span><div><b>Assistente prenotazioni</b><small>Portale Italia · servizio gratuito</small></div><span className="pi-appointment-online">Ricerca su richiesta</span></div><div className="pi-appointment-messages" aria-live="polite"><div className="pi-appointment-bubble pi-appointment-bot"><b>Ciao! Ti aiuto a trovare dove prenotare.</b><p>Dimmi quale visita o servizio ti serve e in quale città. Cercherò i canali ufficiali e ti guiderò al passaggio successivo.</p></div>{apptSearch&&<div className="pi-appointment-bubble pi-appointment-user"><b>{apptQuery}</b><span>{apptCity}</span></div>}{apptBusy&&<div className="pi-appointment-bubble pi-appointment-bot pi-appointment-loading"><span/> Sto cercando il servizio ufficiale per te…</div>}{apptSearch&&apptAnswer&&!apptBusy&&<div className="pi-appointment-bubble pi-appointment-bot"><b>Quello che ho trovato</b><p>{apptAnswer}</p></div>}</div><form className="pi-appointment-form" onSubmit={findAppointment}><label>Che cosa ti serve?<input value={apptQuery} onChange={e=>{setApptQuery(e.target.value);setApptError("");setApptSearch(false);setApptResults([]);setApptAnswer("");setApptPreparation(null);setApptBooked(false);}} placeholder="Es. visita dermatologica, rinnovo carta d’identità…" required maxLength={180}/></label><label>In quale città?<input value={apptCity} onChange={e=>{setApptCity(e.target.value);setApptError("");setApptSearch(false);setApptResults([]);setApptAnswer("");}} placeholder="Es. Torino" required maxLength={80}/></label><button className="pi-button pi-button-primary" disabled={apptBusy}>{apptBusy?"Sto cercando…":"Trova dove prenotare →"}</button><p className="pi-appointment-privacy">Non inserire password, codici SPID/CIE, codice fiscale o dati sanitari personali. L’accesso, se necessario, avviene soltanto sul sito ufficiale.</p></form></div>{apptError&&<div className="pi-error" role="alert">{apptError}</div>}{apptSearch&&apptResults.length>0&&<div className="pi-appointment-found"><div className="pi-panel-eyebrow">PERCORSO UFFICIALE INDIVIDUATO</div><h2>Da qui puoi proseguire in sicurezza</h2><p>Ho trovato queste pagine e servizi pertinenti alla tua richiesta. Apri il risultato più adatto: l’eventuale accesso personale avviene direttamente sul sito dell’ente.</p><div className="pi-search-results">{apptResults.map((r,i)=><a key={r.url+i} href={r.url} target="_blank" rel="noreferrer"><b>{r.title}</b><span>{r.snippet}</span>{r.accessLabel&&<small className="r24-access-label">{r.accessLabel}</small>}<small>{r.official?"Fonte istituzionale":new URL(r.url).hostname} ↗</small></a>)}</div><div className="pi-appointment-limit"><b>Una cosa importante sulla disponibilità</b><p>Questi risultati individuano il servizio corretto, ma non leggono ancora le agende personali: non mostrerò date o orari finché non saranno verificati direttamente nel sistema ufficiale. La prenotazione resta sempre sotto il tuo controllo.</p></div></div>}{apptSearch&&apptPreparation&&!apptBooked&&<button type="button" className="pi-button pi-button-primary" onClick={()=>setApptBooked(true)}>Ho completato la prenotazione: cosa devo portare?</button>}{apptSearch&&apptPreparation&&apptBooked&&<section className="pi-appointment-found pi-appointment-preparation"><div className="pi-panel-eyebrow">PREPARATI ALL’APPUNTAMENTO</div><h2>{apptPreparation.title}</h2><p>Lista preliminare personalizzata in base al servizio. Non sostituisce le istruzioni della struttura o dell’ente.</p><ul>{apptPreparation.items.map((item,i)=><li key={i}>{item}</li>)}</ul><h3>Prima di uscire</h3><ul>{apptPreparation.before.map((item,i)=><li key={i}>{item}</li>)}</ul><div className="pi-appointment-limit"><b>Attenzione</b><p>{apptPreparation.caution}</p></div></section>}{apptBusy&&<div className="pi-panel" role="status">Sto consultando le fonti pubbliche. Non sto effettuando prenotazioni.</div>}</section>}
      {section==="spesa"&&<section className="pi-page"><div className="pi-page-intro"><div className="pi-eyebrow">04 / SPESA INTELLIGENTE</div><h1>La spesa di ogni giorno,<br/><em>al prezzo giusto.</em></h1><p>Confronta le offerte dei volantini italiani. Cerca un prodotto e scopri dove costa meno, con scadenze e negozi.</p></div><GroceryOffers/></section>}
    </main>
    <footer className="pi-footer"><div className="pi-footer-main"><Brand onClick={()=>go("home")}/><p>Un aiuto pratico, gratuito e trasparente per la vita di tutti i giorni.</p></div><div className="pi-footer-links">{nav.slice(1).map(n=><button key={n.id} onClick={()=>go(n.id)}>{n.label}</button>)}</div><div className="pi-footer-info-links"><a href="/chi-siamo">Chi siamo</a><a href="/guide">Guide pratiche</a><a href="/fonti">Fonti e metodo</a><a href="/privacy">Privacy</a><a href="/termini">Termini di utilizzo</a><a href="mailto:smlquiz@virgilio.it">Contatti</a></div><div className="pi-footer-bottom"><span>© {new Date().getFullYear()} Portale Italia</span><span>Gratuito per tutti · Fonti e condizioni sempre verificabili</span></div></footer>
  </div>
}
