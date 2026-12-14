"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Rimborso24Assistant from "@/components/rimborso24-assistant";
import { parseEuroAmount } from "@/lib/parse-euro-amount";

type Section = "home" | "rimborsi" | "appuntamenti" | "monitor" | "spesa";
type Offer = { name: string; brand?: string; price_eur: number; previous_price_eur?: number; discount_percent?: number; size?: string; unit_price_eur?: number; unit_price_per?: string; store: string; conditions?: string; valid_until?: string; distance_km?: number; availability?: string; url: string; official_flyer_url?: string; image_url?: string };
type NearbyStore = { id: string; name: string; address?: string; city?: string; distance_km?: number; latitude: number; longitude: number; opening_hours?: string };
type OfferResponse = { query: string; city?: string; total: number; offers: Offer[]; nearest_stores?: NearbyStore[]; distances_from?: "coordinates" | "client_location" | "city_centre"; updated_at?: string; source?: string; note?: string; search_url?: string };

function storeText(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const item = value as Record<string, unknown>;
    const parts = [item.street, item.address_line, item.postcode, item.city].filter((part): part is string => typeof part === "string" && part.trim().length > 0);
    return parts.length ? parts.join(", ") : undefined;
  }
  return undefined;
}

function normalizeNearbyStores(value: unknown): NearbyStore[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
    const item = entry as Record<string, unknown>;
    const nested = item.store && typeof item.store === "object" && !Array.isArray(item.store) ? item.store as Record<string, unknown> : {};
    const latitude = Number(item.latitude ?? item.lat ?? nested.latitude ?? nested.lat);
    const longitude = Number(item.longitude ?? item.lon ?? item.lng ?? nested.longitude ?? nested.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return [];
    const name = [item.chain, item.name, item.store_name, item.store, nested.name, nested.chain].find((part): part is string => typeof part === "string" && part.trim().length > 0)?.trim() ?? "Punto vendita";
    const address = storeText(item.address ?? item.full_address ?? nested.address);
    const city = storeText(item.city ?? nested.city);
    const distance = Number(item.distance_km ?? nested.distance_km);
    const openingHours = storeText(item.opening_hours ?? item.hours ?? nested.opening_hours);
    return [{
      id: name + "-" + latitude.toFixed(5) + "-" + longitude.toFixed(5) + "-" + index,
      name,
      address,
      city,
      distance_km: Number.isFinite(distance) ? distance : undefined,
      latitude,
      longitude,
      opening_hours: openingHours
    }];
  });
}

const nav: {id:Section; label:string; short:string}[] = [
  {id:"home",label:"Home",short:"Inizio"},
  {id:"rimborsi",label:"Rimborsi",short:"Rimborsi"},
  {id:"appuntamenti",label:"Prenotazioni",short:"Prenotazioni"},
  {id:"monitor",label:"Monitora prezzi",short:"Monitor"},
  {id:"spesa",label:"Offerte spesa",short:"Offerte"}
];
const euro=(n:number)=>new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(n);
const fmtDate=(s?:string)=>{if(!s)return "";const date=new Date(/^\d{4}-\d{2}-\d{2}$/.test(s)?s+"T12:00:00":s);return Number.isNaN(date.getTime())?"":date.toLocaleDateString("it-IT",{day:"2-digit",month:"short"});};

function Brand({onClick}:{onClick?:()=>void}){return <a className="pi-brand" href="#inizio" onClick={event=>{event.preventDefault();onClick?.();}} aria-label="Portale Italia home"><span className="pi-brand-mark"><span>PI</span><i/></span><span><b>portale<span>italia</span></b><small>STRUMENTI GRATUITI, PER TUTTI</small></span></a>}

function PriceMonitor(){
  type EngineEvent={id:string;title:string;message:string;payload:Record<string,unknown>;created_at:string;read_at:string|null};
  type PersistentWatch={id:string;token:string;query:string;city:string;target:number;status:string;events:EngineEvent[];lastCheckedAt?:string;pushEnabled?:boolean};
  const ENGINE_URL="https://eivmktaoxyynjhhwmeri.supabase.co";
  const ENGINE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVpdm1rdGFveHl5bmpoaHdtZXJpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg4NTY5MzAsImV4cCI6MjA5NDQzMjkzMH0.XHBMsPMBJgtKU14kbS0tYqWUCTULZrVy69NG0T_MWMw";
  const STORAGE_KEY="portale-italia-engine-watches-v1";
  const [query,setQuery]=useState("");
  const [city,setCity]=useState("");
  const [target,setTarget]=useState("");
  const [watches,setWatches]=useState<PersistentWatch[]>([]);
  const watchesRef=useRef<PersistentWatch[]>([]);
  const [busy,setBusy]=useState(false);
  const [refreshing,setRefreshing]=useState(false);
  const [message,setMessage]=useState("");
  const [restoreCode,setRestoreCode]=useState("");
  const [recoveryCode,setRecoveryCode]=useState("");
  const [permission,setPermission]=useState<NotificationPermission|"unsupported">("unsupported");
  const [ready,setReady]=useState(false);
  const [knownEvents,setKnownEvents]=useState<string[]>([]);

  async function callEngine(payload:Record<string,unknown>){
    const response=await fetch(ENGINE_URL+"/functions/v1/portale-engine-api",{method:"POST",headers:{"Content-Type":"application/json",apikey:ENGINE_KEY,Authorization:"Bearer "+ENGINE_KEY},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000),cache:"no-store"});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(typeof data.error==="string"?data.error:"Servizio di monitoraggio non disponibile.");
    return data;
  }
  function save(next:PersistentWatch[]){watchesRef.current=next;setWatches(next);try{localStorage.setItem(STORAGE_KEY,JSON.stringify(next.map(w=>({id:w.id,token:w.token,query:w.query,city:w.city,target:w.target,status:w.status,lastCheckedAt:w.lastCheckedAt,pushEnabled:!!w.pushEnabled}))));}catch{}}
  async function refreshOne(w:PersistentWatch,notify=false){
    const [data,pushStatus]=await Promise.all([
      callEngine({action:"events",access_token:w.token}),
      callEngine({action:"push_status",access_token:w.token}).catch(()=>({enabled:false}))
    ]);
    const incoming=(Array.isArray(data.events)?data.events:[]) as EngineEvent[];
    if(notify&&!w.pushEnabled&&"Notification" in window&&Notification.permission==="granted"){
      const known=new Set(knownEvents);
      for(const event of incoming){if(!known.has(event.id))new Notification("Portale Italia · "+event.title,{body:event.message});}
      setKnownEvents(old=>[...new Set([...old,...incoming.map(e=>e.id)])].slice(-300));
    }else setKnownEvents(old=>[...new Set([...old,...incoming.map(e=>e.id)])].slice(-300));
    const monitor=data.monitor??{};
    return {...w,status:String(monitor.status??w.status),events:incoming,lastCheckedAt:new Date().toISOString(),pushEnabled:!!pushStatus.enabled};
  }
  useEffect(()=>{
    try{
      const raw=localStorage.getItem(STORAGE_KEY);
      const saved=raw?JSON.parse(raw):[];
      if(Array.isArray(saved)){
        const valid=saved.filter((w:any)=>w&&typeof w.token==="string"&&w.token.length===64&&typeof w.query==="string").slice(0,20) as PersistentWatch[];
        save(valid);
        void Promise.all(valid.map(w=>refreshOne({...w,events:w.events??[]}).catch(()=>w))).then(next=>{
          const refreshed=new Map(next.map(w=>[w.id,w]));
          // Merge only into monitors that still exist: never overwrite a monitor added or
          // deleted while the initial server refresh was in flight.
          save(watchesRef.current.map(w=>refreshed.get(w.id)??w));
        });
      }
    }catch{}
    if("Notification" in window)setPermission(Notification.permission);
    setReady(true);
  },[]);
  useEffect(()=>{if(!ready)return;const id=window.setInterval(()=>{if(document.visibilityState==="visible")void refreshAll(true);},60000);return()=>window.clearInterval(id);},[ready,watches,knownEvents,refreshing]);
  async function refreshAll(notify=false){
    if(refreshing||!watches.length)return;
    setRefreshing(true);
    try{
      const results=await Promise.all(watches.map(async w=>{
        try{return {watch:await refreshOne(w,notify),ok:true};}
        catch{return {watch:w,ok:false};}
      }));
      const refreshed=new Map(results.map(result=>[result.watch.id,result.watch]));
      save(watchesRef.current.map(w=>refreshed.get(w.id)??w));
      const succeeded=results.filter(result=>result.ok).length;
      if(succeeded===results.length){
        setMessage("Stato aggiornato. Il controllo automatico continua sul server anche quando chiudi questa pagina.");
      }else if(succeeded>0){
        setMessage("Aggiornamento parziale: "+succeeded+" monitoraggi su "+results.length+" aggiornati. Gli altri mostrano l'ultimo stato disponibile.");
      }else{
        setMessage("Aggiornamento non riuscito. I dati salvati restano disponibili; riprova tra poco.");
      }
    }finally{setRefreshing(false);}
  }
  async function addWatch(e:React.FormEvent){
    e.preventDefault();
    const amount=parseEuroAmount(target);
    if(query.trim().length<2||!Number.isFinite(amount)||amount<=0){setMessage("Inserisci un prodotto e un prezzo obiettivo valido.");return;}
    setBusy(true);setMessage("");
    try{
      const data=await callEngine({action:"create",monitor_type:"price",query:{product:query.trim(),city:city.trim(),target_price:amount},interval_minutes:60});
      const w:PersistentWatch={id:data.monitor.id,token:data.access_token,query:query.trim(),city:city.trim(),target:amount,status:"active",events:[],pushEnabled:false};
      save([w,...watchesRef.current]);setQuery("");setTarget("");
      setMessage("Monitoraggio salvato sul server. Il primo controllo automatico partirà entro 5 minuti.");
    }catch(err){setMessage(err instanceof Error?err.message:"Non è stato possibile creare il monitoraggio.");}
    finally{setBusy(false);}
  }
  async function restore(){
    const candidate=restoreCode.trim();
    if(candidate.length!==64){setMessage("Il codice deve contenere 64 caratteri.");return;}
    setBusy(true);
    try{
      const data=await callEngine({action:"events",access_token:candidate}),m=data.monitor,q=m.query??{};
      const pushStatus=await callEngine({action:"push_status",access_token:candidate}).catch(()=>({enabled:false}));
      const w:PersistentWatch={id:m.id,token:candidate,query:String(q.product??"Monitoraggio"),city:String(q.city??""),target:Number(q.target_price)||0,status:String(m.status??"active"),events:data.events??[],pushEnabled:!!pushStatus.enabled};
      save([w,...watchesRef.current.filter(x=>x.id!==w.id)]);setRestoreCode("");setMessage("Monitoraggio recuperato correttamente.");
    }catch(err){setMessage(err instanceof Error?err.message:"Codice non valido.");}
    finally{setBusy(false);}
  }
  async function remove(w:PersistentWatch){
    setBusy(true);
    try{await callEngine({action:"delete",access_token:w.token});save(watchesRef.current.filter(x=>x.id!==w.id));setMessage("Monitoraggio eliminato.");}
    catch(err){setMessage(err instanceof Error?err.message:"Non è stato possibile eliminare il monitoraggio.");}
    finally{setBusy(false);}
  }
  async function toggle(w:PersistentWatch){
    setBusy(true);
    try{await callEngine({action:w.status==="active"?"pause":"resume",access_token:w.token});save(watchesRef.current.map(x=>x.id===w.id?{...x,status:w.status==="active"?"paused":"active"}:x));}
    catch(err){setMessage(err instanceof Error?err.message:"Operazione non riuscita.");}
    finally{setBusy(false);}
  }
  async function copyCode(w:PersistentWatch){
    try{await navigator.clipboard.writeText(w.token);setMessage("Codice di recupero copiato. Conservalo per riaprire il monitoraggio su un altro dispositivo.");}
    catch{setRecoveryCode(w.token);setMessage("Copia automatica non disponibile: copia il codice qui sotto.");}
  }
  function decodeVapidKey(value:string):Uint8Array{
    const padded=value+"=".repeat((4-value.length%4)%4);
    const raw=atob(padded.replace(/-/g,"+").replace(/_/g,"/"));
    return Uint8Array.from(raw,c=>c.charCodeAt(0));
  }
  async function enablePush(w:PersistentWatch){
    setBusy(true);setMessage("");
    try{
      if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window))throw new Error("Questo browser non supporta le notifiche push.");
      let permission=Notification.permission;
      if(permission!=="granted")permission=await Notification.requestPermission();
      setPermission(permission);
      if(permission!=="granted")throw new Error("Permesso notifiche non concesso.");
      const config=await callEngine({action:"push_config"});
      if(!config.enabled||typeof config.public_key!=="string")throw new Error("Servizio notifiche non configurato.");
      const registration=await navigator.serviceWorker.register("/sw.js",{scope:"/"});
      let subscription=await registration.pushManager.getSubscription();
      if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeVapidKey(config.public_key) as BufferSource});
      await callEngine({action:"push_subscribe",access_token:w.token,subscription:subscription.toJSON()});
      save(watchesRef.current.map(x=>x.id===w.id?{...x,pushEnabled:true}:x));
      setMessage("Notifiche push configurate per questo monitoraggio. Il server proverà a inviare gli avvisi anche a sito chiuso; la consegna dipende dal browser, dal dispositivo e dalle autorizzazioni.");
    }catch(error){setMessage(error instanceof Error?error.message:"Non è stato possibile attivare le notifiche push.");}
    finally{setBusy(false);}
  }
  async function disablePush(w:PersistentWatch){
    setBusy(true);
    try{
      const registration=await navigator.serviceWorker.getRegistration("/");
      const subscription=await registration?.pushManager.getSubscription();
      if(subscription){
        const result=await callEngine({action:"push_unsubscribe",access_token:w.token,endpoint:subscription.endpoint});
        if(!result.still_used)await subscription.unsubscribe();
      }
      save(watchesRef.current.map(x=>x.id===w.id?{...x,pushEnabled:false}:x));
      setMessage("Notifiche push disattivate per questo monitoraggio.");
    }catch(error){setMessage(error instanceof Error?error.message:"Non è stato possibile disattivare le notifiche push.");}
    finally{setBusy(false);}
  }
  async function enableNotifications(){
    if(!("Notification" in window)){setPermission("unsupported");setMessage("Questo browser non supporta le notifiche.");return;}
    const p=await Notification.requestPermission();setPermission(p);setMessage(p==="granted"?"Avvisi locali attivi solo quando il sito è aperto. Per riceverli anche a pagina chiusa, attiva le notifiche push sul singolo monitoraggio.":"Permesso notifiche non concesso.");
  }
  return <div className="pi-monitor-layout">
    <div className="pi-panel pi-monitor-form">
      <div className="pi-panel-eyebrow">IL TUO PREZZO, SOTTO CONTROLLO</div>
      <h2>Che cosa vuoi tenere d’occhio?</h2>
      <p>Il monitoraggio viene salvato sul server: il motore ricontrolla le offerte dei volantini anche quando non sei sul sito.</p>
      <form onSubmit={addWatch}>
        <label>Prodotto o modello<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Es. caffè, TV Samsung 55 pollici…" maxLength={80}/></label>
        <label>Città (facoltativa)<input value={city} onChange={e=>setCity(e.target.value)} placeholder="Es. Torino"/></label>
        <label>Avvisami quando scende a<input inputMode="decimal" value={target} onChange={e=>setTarget(e.target.value)} placeholder="Es. 299,00"/></label>
        <button className="pi-button pi-button-primary" disabled={busy}>{busy?"Salvataggio…":"Attiva monitoraggio →"}</button>
      </form>
      {message&&<div className="pi-inline-message" role="status">{message}</div>}
      <button className="pi-notify-toggle" onClick={enableNotifications}><span>◉</span> {permission==="granted"?"Avvisi browser attivi":"Attiva avvisi browser"}</button>
      {recoveryCode&&<div className="pi-restore-box"><b>Codice di recupero</b><input readOnly value={recoveryCode} onFocus={e=>e.currentTarget.select()}/><button type="button" onClick={()=>setRecoveryCode("")}>Nascondi codice</button></div>}
      <div className="pi-restore-box"><b>Hai già un codice di recupero?</b><input value={restoreCode} onChange={e=>setRestoreCode(e.target.value)} placeholder="Incolla il codice di 64 caratteri" maxLength={64}/><button type="button" onClick={restore} disabled={busy||restoreCode.trim().length!==64}>Recupera monitoraggio</button></div>
    </div>
    <div className="pi-panel pi-watch-list">
      <div className="pi-panel-top"><div><div className="pi-panel-eyebrow">I TUOI MONITORAGGI</div><h2>Prezzi che stai seguendo</h2></div><div className="pi-watch-tools"><button className="pi-refresh-button" onClick={()=>void refreshAll(false)} disabled={refreshing||watches.length===0}>{refreshing?"Aggiornamento…":"Aggiorna"}</button><span className="pi-count">{watches.length}</span></div></div>
      {!ready?<div className="pi-empty" role="status"><b>Caricamento dei monitoraggi…</b></div>:!watches.length?<div className="pi-empty"><span>⌁</span><b>Ancora nessun prodotto</b><p>Il primo monitoraggio comparirà qui e continuerà anche a pagina chiusa.</p></div>:<div className="pi-watch-items">{watches.map(w=><article className="pi-watch-item" key={w.id}><div><b>{w.query}</b><small>{w.city||"Tutta Italia"} · Obiettivo {euro(w.target)}</small><small>{w.status==="active"?"Monitoraggio attivo sul server":w.status==="paused"?"In pausa":"Non attivo"}</small>{w.lastCheckedAt&&<small>Ultimo aggiornamento {new Date(w.lastCheckedAt).toLocaleString("it-IT")}</small>}<div className="pi-watch-tools"><button onClick={()=>void toggle(w)} disabled={busy}>{w.status==="active"?"Metti in pausa":"Riattiva"}</button><button onClick={()=>void (w.pushEnabled?disablePush(w):enablePush(w))} disabled={busy}>{w.pushEnabled?"Disattiva push":"Attiva push"}</button><button onClick={()=>void copyCode(w)}>Copia codice</button><button onClick={()=>void remove(w)} disabled={busy}>Elimina</button></div>{w.events.slice(0,5).map(event=><div className="pi-inline-message" key={event.id}><b>{event.title}</b><p>{event.message}</p>{typeof event.payload?.url==="string"&&<a href={event.payload.url} target="_blank" rel="noreferrer">Apri offerta e fonte ↗</a>}<small>{new Date(event.created_at).toLocaleString("it-IT")}</small></div>)}</div></article>)}</div>}
      <div className="pi-monitor-disclaimer">Il motore controlla le offerte disponibili nei volantini di Prezzi in Vista con cadenza oraria. Non copre tutti gli e-commerce o i prezzi di hotel, voli e abbonamenti. Gli eventi sono salvati sul server. Attiva le notifiche push su ciascun monitoraggio per consentire al server di inviare avvisi anche a sito chiuso; la consegna dipende dal browser, dal dispositivo e dalle autorizzazioni. Gli avvisi locali richiedono invece il browser aperto. Su iPhone e iPad, il sito deve essere aggiunto alla schermata Home e aperto da lì per usare le notifiche push. Ogni offerta rimanda alla fonte originale.</div>
    </div>
  </div>
}

function GroceryOffers(){
  const [query,setQuery]=useState("");
  const [city,setCity]=useState("");
  const [sort,setSort]=useState("relevance");
  const [radius,setRadius]=useState("10");
  const [geo,setGeo]=useState<{latitude:number;longitude:number}|null>(null);
  const [locating,setLocating]=useState(false);
  const [data,setData]=useState<OfferResponse|null>(null);
  const [selectedStoreId,setSelectedStoreId]=useState<string|null>(null);
  const [showStoreMap,setShowStoreMap]=useState(false);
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
      const d=await r.json();
      if(!r.ok)throw new Error(d.error||"Ricerca non disponibile.");
      const offers:Offer[]=Array.isArray(d.offers)?d.offers.filter((o:unknown)=>!!o&&typeof o==="object"&&typeof (o as Offer).name==="string"&&Number.isFinite((o as Offer).price_eur)&&typeof (o as Offer).url==="string"&&(o as Offer).url.startsWith("https://")).map((offer:Offer)=>({...offer,distance_km:typeof offer.distance_km==="number"&&Number.isFinite(offer.distance_km)?offer.distance_km:undefined})):[];
      const nearestStores=normalizeNearbyStores(d.nearest_stores);
      setSelectedStoreId(nearestStores[0]?.id??null);
      setShowStoreMap(false);
      setData({query:typeof d.query==="string"?d.query:query.trim(),city:typeof d.city==="string"?d.city:undefined,total:Number.isFinite(d.total)?d.total:offers.length,offers,nearest_stores:nearestStores,distances_from:["coordinates","client_location","city_centre"].includes(d.distances_from)?d.distances_from:undefined,updated_at:typeof d.updated_at==="string"?d.updated_at:undefined,note:typeof d.note==="string"?d.note:undefined,search_url:typeof d.search_url==="string"?d.search_url:undefined} as OfferResponse);
    }catch(e){setError(e instanceof Error&&e.name==="TimeoutError"?"La ricerca sta impiegando troppo tempo. Riprova tra poco.":e instanceof Error?e.message:"Errore durante la ricerca.");}
    finally{setBusy(false);}
  }
  const selectedStore=data?.nearest_stores?.find(store=>store.id===selectedStoreId)??data?.nearest_stores?.[0]??null;
  const storeMapUrl=selectedStore?(()=>{const lat=selectedStore.latitude,lon=selectedStore.longitude;const bbox=[lon-0.012,lat-0.009,lon+0.012,lat+0.009].map(value=>value.toFixed(5)).join("%2C");return "https://www.openstreetmap.org/export/embed.html?bbox="+bbox+"&layer=mapnik&marker="+lat.toFixed(5)+"%2C"+lon.toFixed(5);})():"";
  const selectedStoreLink=selectedStore?"https://www.openstreetmap.org/?mlat="+selectedStore.latitude+"&mlon="+selectedStore.longitude+"#map=16/"+selectedStore.latitude+"/"+selectedStore.longitude:"#";
  const storeDistanceNote=data?.distances_from==="city_centre"?"Le distanze sono misurate dal centro di "+(data.city||city||"la città selezionata")+".":data?.distances_from==="coordinates"||data?.distances_from==="client_location"?"Le distanze sono misurate dalla posizione condivisa per questa ricerca.":"Indirizzi e distanze sono quelli comunicati dalla fonte.";
  return <div className="pi-grocery">
    <div className="pi-panel pi-search-panel"><div className="pi-panel-eyebrow">PREZZI IN VISTA · DATI AGGIORNATI DAI VOLANTINI</div><h2>Confronta le offerte vicino a te.</h2><p>Cerca un prodotto e confronta le offerte dei volantini italiani, con negozio, prezzo e scadenza.</p>
      <form className="pi-offer-form" onSubmit={search}><label className="pi-search-field"><span>Che cosa cerchi?</span><input value={query} onChange={e=>{setQuery(e.target.value);setData(null);setSearchScope("");setError("");}} placeholder="Es. caffè, detersivo, pasta, TV…" /></label><label><span>La tua città</span><input value={city} onChange={e=>{setCity(e.target.value);setData(null);setSearchScope("");setError("");if(e.target.value.trim()){setGeo(null);setSort("relevance");}}} placeholder="Es. Roma"/></label><label><span>Ordina per</span><select value={sort} onChange={e=>{setSort(e.target.value);setData(null);setSearchScope("");setError("");}}><option value="relevance">Più pertinenti</option><option value="price">Prezzo più basso</option><option value="unit_price">Prezzo al kg/litro</option><option value="discount">Sconto maggiore</option>{geo&&<option value="nearest">Più vicino</option>}</select></label><button className="pi-button pi-button-primary" disabled={busy}>{busy?"Cerco…":"Cerca offerte →"}</button></form>
      <div className="pi-location-row"><button type="button" className="pi-location-button" onClick={useMyLocation} disabled={locating}>{locating?"Rilevo la posizione…":"◎ Usa la mia posizione"}</button>{geo&&<span>Raggio di ricerca: <select aria-label="Raggio di ricerca" value={radius} onChange={e=>{setRadius(e.target.value);setData(null);setSearchScope("");setError("");}}><option value="5">5 km</option><option value="10">10 km</option><option value="20">20 km</option><option value="30">30 km</option></select> · <button type="button" onClick={()=>{setGeo(null);setSort("relevance");setData(null);setSearchScope("");setError("");}}>Rimuovi posizione</button></span>}</div><div className="pi-source-note">Fonte: <a href="https://www.prezzinvista.it/" target="_blank" rel="noreferrer">Prezzi in Vista</a>. Dati pubblici dei volantini, API gratuita senza chiave. Mostriamo fino a 25 risultati pertinenti per ricerca. Se scegli la posizione, le coordinate sono usate per filtrare i negozi entro il raggio scelto e inviate a Prezzi in Vista per la ricerca; non vengono salvate da Portale Italia. Il prezzo esposto in negozio prevale.</div>
    </div>
    {error&&<div className="pi-error" role="alert">{error}</div>}
    {data&&<div className="pi-results-head"><div><div className="pi-panel-eyebrow">RISULTATI PER {data.query.toUpperCase()}</div><h3>{data.total} offerte trovate {searchScope||"in Italia"}</h3></div>{data.updated_at&&<small>Aggiornato {new Date(data.updated_at).toLocaleString("it-IT")}</small>}</div>}
    {data&&data.nearest_stores?.length>0&&selectedStore&&<section className="pi-store-map"><div className="pi-store-map-heading"><div><div className="pi-panel-eyebrow">PUNTI VENDITA VICINI</div><h3>Negozi delle insegne trovate</h3><p>Seleziona un negozio per visualizzarlo sulla mappa. {storeDistanceNote}</p></div><a href={selectedStoreLink} target="_blank" rel="noopener noreferrer">Apri su OpenStreetMap ↗</a></div><div className="pi-store-map-layout"><div className="pi-store-list">{data.nearest_stores.slice(0,10).map(store=><button type="button" key={store.id} className={selectedStore.id===store.id?"active":""} onClick={()=>setSelectedStoreId(store.id)}><b>{store.name}</b>{store.address&&<span>{store.address}</span>}{store.city&&<span>{store.city}</span>}<small>{store.distance_km!==undefined?store.distance_km.toFixed(1)+" km": "Punto vendita vicino"}</small></button>)}</div><div className="pi-store-map-frame">{showStoreMap?<iframe src={storeMapUrl} title={"Mappa del punto vendita "+selectedStore.name} loading="lazy" referrerPolicy="no-referrer" allowFullScreen/>:<div className="pi-map-placeholder"><b>Mappa del punto vendita</b><p>La mappa esterna viene caricata soltanto quando scegli di visualizzarla.</p><button type="button" onClick={()=>setShowStoreMap(true)}>Mostra mappa</button></div>}<a className="pi-map-attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a></div></div></section>}
    {data&&data.offers.length===0&&<div className="pi-empty"><b>Nessuna offerta trovata</b><p>Prova con un nome più semplice o un’altra città.</p></div>}
    {data&&data.offers.length>0&&<div className="pi-offer-grid">{data.offers.map((o,i)=><article className="pi-offer-card" key={o.url+i}>{o.image_url?<img src={o.image_url} alt={o.name} loading="lazy" referrerPolicy="no-referrer"/>:<div className="pi-offer-placeholder">€</div>}<div className="pi-offer-body"><small>{o.store}{o.distance_km!==undefined?" · "+o.distance_km.toFixed(1)+" km":""}</small><h4>{o.name}</h4>{o.size&&<span className="pi-offer-size">{o.size}</span>}<div className="pi-offer-price">{euro(o.price_eur)}{o.previous_price_eur&&<del>{euro(o.previous_price_eur)}</del>}</div>{o.unit_price_eur!==undefined&&<small>{euro(o.unit_price_eur)} / {o.unit_price_per}</small>}{o.conditions&&<small className="pi-condition">{o.conditions}</small>}{o.valid_until&&<small>Valida fino al {fmtDate(o.valid_until)}</small>}<a href={o.url} target="_blank" rel="noreferrer">Vedi offerta e volantino ↗</a></div></article>)}</div>}
    {data&&<p className="pi-source-note">Fonte: <a href="https://www.prezzinvista.it/" target="_blank" rel="noreferrer">Prezzi in Vista</a>. {data.note||"Prezzi indicativi da volantini ufficiali."}</p>}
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
  async function findAppointment(e:React.FormEvent){
    e.preventDefault();if(apptQuery.trim().length<3){setApptError("Inserisci almeno 3 caratteri per descrivere l’appuntamento.");setApptResults([]);setApptAnswer("");setApptSearch(true);return;}
    setApptBusy(true);setApptError("");setApptAnswer("");setApptResults([]);setApptSearch(true);
    try{
      const r=await fetch("/api/assist",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:"Come prenotare "+apptQuery+" a "+apptCity+" sito ufficiale appuntamento"}),signal:AbortSignal.timeout(25000)});
      const d=await r.json();if(!r.ok)throw new Error(d.error||"Ricerca non disponibile.");
      setApptAnswer(typeof d.answer==="string"?d.answer:"");setApptResults(d.results||[]);if(!(d.results||[]).length)setApptError(d.searchNote||"Non ho trovato risultati pubblici leggibili.");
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
        <button className="pi-feature feature-orange" onClick={()=>go("monitor")}><span className="pi-feature-icon">⌁</span><small>03 · RISPARMIO</small><h3>Monitora prezzi</h3><p>Segui un prodotto presente nei volantini e imposta il prezzo a cui vuoi essere avvisato.</p><b>Monitora un prodotto →</b></button>
        <button className="pi-feature feature-green" onClick={()=>go("spesa")}><span className="pi-feature-icon">€</span><small>04 · SPESA INTELLIGENTE</small><h3>Offerte e prezzi spesa</h3><p>Confronta le offerte dei volantini e trova quelle più convenienti vicino a te.</p><b>Trova offerte →</b></button>
      </div></section>
      <section className="pi-promise"><div className="pi-promise-icon">♡</div><div><div className="pi-eyebrow">IL NOSTRO IMPEGNO</div><h2>Un servizio utile non dovrebbe essere un lusso.</h2><p>Abbiamo creato Portale Italia con un’idea semplice: mettere strumenti pratici alla portata di tutti. Nessun costo per usare le funzioni, nessun abbonamento nascosto. Le informazioni sono presentate con trasparenza, così puoi decidere in autonomia.</p></div></section></>}
      {section==="rimborsi"&&<section className="pi-page"><div className="pi-page-intro"><div className="pi-eyebrow">01 / TUTELE E DIRITTI</div><h1>Hai avuto un problema?<br/><em>Vediamo cosa puoi fare.</em></h1><p>Racconta cosa è successo. Ti aiutiamo a individuare la procedura e a trovare i canali ufficiali.</p></div><div className="pi-two-col"><div className="pi-panel"><h2>Parti dalla tua situazione</h2><p>Scrivi il problema con parole semplici: ad esempio «treno in ritardo di 90 minuti» oppure «pacco mai arrivato».</p><Rimborso24Assistant/></div><div className="pi-panel pi-help-panel"><div className="pi-panel-eyebrow">COME FUNZIONA</div><h2>Un passo alla volta</h2><ol><li><b>Racconta</b><span>Descrivi il disservizio e l’azienda coinvolta.</span></li><li><b>Verifica</b><span>Controlla regole, importi e condizioni del tuo caso.</span></li><li><b>Prepara</b><span>Raccogli i passaggi e i riferimenti per inviare la richiesta al canale ufficiale.</span></li></ol><div className="pi-small-note">Le stime sono informative: il diritto al rimborso dipende dai dettagli e dalle condizioni applicabili.</div></div></div></section>}
      {section==="appuntamenti"&&<section className="pi-page"><div className="pi-page-intro"><div className="pi-eyebrow">02 / PRENOTAZIONI</div><h1>Il prossimo appuntamento,<br/><em>più facile da trovare.</em></h1><p>Indica che cosa ti serve e in quale città. Cerchiamo pagine pubbliche, contatti e sistemi ufficiali di prenotazione.</p></div><div className="pi-panel pi-appointment-panel"><form onSubmit={findAppointment}><label>Che appuntamento cerchi?<input value={apptQuery} onChange={e=>{setApptQuery(e.target.value);setApptError("");}} placeholder="Es. visita dermatologica, rinnovo carta d’identità…" required/></label><label>In quale città?<input value={apptCity} onChange={e=>{setApptCity(e.target.value);setApptError("");}} placeholder="Es. Firenze" required/></label><button className="pi-button pi-button-primary" disabled={apptBusy}>{apptBusy?"Cerco strutture e canali…":"Cerca appuntamento →"}</button></form><p className="pi-source-note">La ricerca individua canali pubblici. La disponibilità in agenda e la prenotazione devono essere confermate dalla struttura.</p></div>{apptSearch&&apptAnswer&&<div className="pi-panel"><div className="pi-panel-eyebrow">INDICAZIONI PER LA RICHIESTA</div><p>{apptAnswer}</p></div>}{apptBusy&&<div className="pi-panel">Sto cercando pagine ufficiali e canali di prenotazione…</div>}{apptError&&<div className="pi-error" role="alert">{apptError}</div>}{apptSearch&&apptResults.length>0&&<div className="pi-search-results">{apptResults.map((r,i)=><a key={r.url+i} href={r.url} target="_blank" rel="noreferrer"><b>{r.title}</b><span>{r.snippet}</span>{r.accessLabel&&<small className="r24-access-label">{r.accessLabel}</small>}<small>{r.official?"Fonte istituzionale":new URL(r.url).hostname} ↗</small></a>)}</div>}</section>}
      {section==="monitor"&&<section className="pi-page"><div className="pi-page-intro"><div className="pi-eyebrow">03 / ACQUISTA AL MOMENTO GIUSTO</div><h1>Non pagare più del necessario.<br/><em>Monitora il prezzo.</em></h1><p>Televisori, elettrodomestici, tecnologia e prodotti di uso quotidiano: scegli il tuo obiettivo e segui le offerte che troviamo.</p></div><PriceMonitor/></section>}
      {section==="spesa"&&<section className="pi-page"><div className="pi-page-intro"><div className="pi-eyebrow">04 / SPESA INTELLIGENTE</div><h1>La spesa di ogni giorno,<br/><em>al prezzo giusto.</em></h1><p>Confronta le offerte dei volantini italiani. Cerca un prodotto e scopri dove costa meno, con scadenze e negozi.</p></div><GroceryOffers/></section>}
    </main>
    <footer className="pi-footer"><div className="pi-footer-main"><Brand onClick={()=>go("home")}/><p>Un aiuto pratico, gratuito e trasparente per la vita di tutti i giorni.</p></div><div className="pi-footer-links">{nav.slice(1).map(n=><button key={n.id} onClick={()=>go(n.id)}>{n.label}</button>)}</div><div className="pi-footer-info-links"><a href="/chi-siamo">Chi siamo</a><a href="/guide">Guide pratiche</a><a href="/fonti">Fonti e metodo</a><a href="/privacy">Privacy</a><a href="/termini">Termini di utilizzo</a></div><div className="pi-footer-bottom"><span>© {new Date().getFullYear()} Portale Italia</span><span>Gratuito per tutti · Fonti e condizioni sempre verificabili</span><a href="https://www.prezzinvista.it/condizioni-uso/" target="_blank" rel="noreferrer">Fonte offerte: Prezzi in Vista</a></div></footer>
  </div>
}
