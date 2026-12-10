"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import MunicipalityPicker from "@/components/municipality-picker";

type Offer = Record<string, unknown>;
const CART_KEY = "samuel-spesa-list-v1";
type CartLine = { id: string; name: string; store: string; price: number | null; quantity: number };
function firstValue(item: Offer, keys: string[]): unknown {
  for (const key of keys) { const value=item[key]; if(value!==undefined&&value!==null&&value!=="") return value; }
  return undefined;
}
function textValue(value: unknown): string { return typeof value==="string"||typeof value==="number" ? String(value) : ""; }
function numericPrice(value: unknown): number | null {
  if(typeof value==="number"&&Number.isFinite(value)&&value>=0) return value;
  const raw=textValue(value).replace(",",".").replace(/[^0-9.]/g,"");
  if(!raw) return null; const parsed=Number(raw); return Number.isFinite(parsed)&&parsed>=0 ? parsed : null;
}
function euro(value: number | null): string { return value===null ? "Prezzo non disponibile" : new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(value); }
function getOffers(payload: unknown): Offer[] {
  if(Array.isArray(payload)) return payload.filter((x):x is Offer=>!!x&&typeof x==="object");
  if(!payload||typeof payload!=="object") return [];
  const data=payload as Record<string,unknown>;
  for(const key of ["offers","items","results","data"]) if(Array.isArray(data[key])) return (data[key] as unknown[]).filter((x):x is Offer=>!!x&&typeof x==="object");
  return [];
}
export default function SpesaOffers({city,cityLatitude,cityLongitude,onCityChange}:{city:string;cityLatitude:number|null;cityLongitude:number|null;onCityChange:(value:string,coordinates:{latitude:number;longitude:number}|null)=>void}) {
  const [query,setQuery]=useState(""); const [submittedQuery,setSubmittedQuery]=useState("");
  const [sort,setSort]=useState("price"); const [radius,setRadius]=useState("5");
  const [offers,setOffers]=useState<Offer[]>([]); const [loading,setLoading]=useState(false);
  const [error,setError]=useState(""); const [updatedAt,setUpdatedAt]=useState("");
  const [cart,setCart]=useState<CartLine[]>([]); const [cartReady,setCartReady]=useState(false); const [showCart,setShowCart]=useState(false);
  const search=useCallback(async()=>{
    if(!city){setOffers([]);setError("");setLoading(false);return;}
    setLoading(true);setError("");
    try{
      const params=new URLSearchParams({radius_km:radius,sort,limit:"25"});
      params.set("city",city);
      if(cityLatitude!==null&&cityLongitude!==null){params.set("latitude",String(cityLatitude));params.set("longitude",String(cityLongitude));}
      if(submittedQuery.trim())params.set("query",submittedQuery.trim());
      const requestUrl=`/api/prezzi-vista/offers?${params.toString()}`;
      const response=await fetch(requestUrl,{headers:{Accept:"application/json"}});
      const raw=await response.text();let payload:unknown;
      try{payload=raw?JSON.parse(raw) as unknown:{};}catch{
        console.error("[Samuel offers] Risposta non JSON dalla route interna",{url:response.url||requestUrl,status:response.status,contentType:response.headers.get("content-type"),responsePreview:raw.slice(0,300)});
        throw new Error(`Il servizio delle offerte ha restituito una risposta non leggibile (HTTP ${response.status}). Puoi continuare a usare Samuel e riprovare tra poco.`);
      }
      if(!response.ok){
        const body=payload&&typeof payload==="object"?payload as Record<string,unknown>:{};
        console.error("[Samuel offers] Richiesta offerte non riuscita",{url:response.url||requestUrl,status:response.status,upstreamStatus:body.upstreamStatus});
        throw new Error(textValue(body.error)||`Le offerte non sono momentaneamente disponibili (HTTP ${response.status}). Riprova tra poco.`);
      }
      if(!response.headers.get("content-type")?.toLowerCase().includes("application/json")){
        console.error("[Samuel offers] Content-Type inatteso",{url:response.url||requestUrl,status:response.status,contentType:response.headers.get("content-type")});
        throw new Error("Il servizio delle offerte ha restituito un formato non leggibile. Riprova tra poco.");
      }
      setOffers(getOffers(payload));setUpdatedAt(textValue((payload as Record<string,unknown>)?.updated_at));
    }catch(err){
      console.error("[Samuel offers] Caricamento non riuscito",err);
      setError(err instanceof Error?err.message:"Non è stato possibile caricare le offerte. Puoi continuare a usare Samuel.");
      setOffers([]);
    }
    finally{setLoading(false);}
  },[city,cityLatitude,cityLongitude,radius,sort,submittedQuery]);
  useEffect(()=>{void search();},[search]);
  useEffect(()=>{window.scrollTo({top:0,behavior:"instant"});},[]);
  const add=(offer:Offer,index:number)=>{
    const id=textValue(firstValue(offer,["id","offer_id"]))||`offer-${index}-${textValue(firstValue(offer,["name","product_name","title"]))}`;
    const name=textValue(firstValue(offer,["name","product_name","product","title","description"]))||"Prodotto";
    const store=textValue(firstValue(offer,["store","chain_name","chain","retailer","store_name","supermarket"]))||"Negozio";
    const price=numericPrice(firstValue(offer,["price_eur","price","current_price","offer_price"]));
    setCart(old=>old.some(x=>x.id===id)?old.map(x=>x.id===id?{...x,quantity:x.quantity+1}:x):[...old,{id,name,store,price,quantity:1}]);
    setShowCart(true);
  };
  const total=useMemo(()=>cart.reduce((sum,line)=>sum+(line.price===null?0:line.price*line.quantity),0),[cart]);
  const priced=cart.filter(x=>x.price!==null).length;
  return <section className="main-feed pv-page spesa-pro">
    <div className="spesa-pro-hero"><div><span className="pro-eyebrow">SAMUEL · SPESA INTELLIGENTE</span><h1>Fai una spesa<br/><em>che conviene davvero.</em></h1><p>Cerca tra le offerte disponibili, confronta i prezzi e prepara la tua lista senza perdere il filo.</p><div className="spesa-hero-meta"><span>● Offerte e volantini aggiornabili</span><span>Ricerca per zona e prodotto</span></div></div><div className="spesa-hero-art"><div className="spesa-art-circle">€</div><div className="spesa-art-tag">La tua spesa,<br/>più consapevole.</div></div></div>
    <div className="spesa-toolbar"><div><span className="pro-eyebrow">ESPLORA LE PROMOZIONI</span><h2>Trova quello che ti serve</h2></div><button className="spesa-cart-toggle" onClick={()=>setShowCart(v=>!v)} aria-expanded={showCart}>Lista spesa <b>{cart.reduce((n,x)=>n+x.quantity,0)}</b></button></div>
    <MunicipalityPicker value={city} onChange={(value,coordinates)=>{onCityChange(value,coordinates);setSubmittedQuery(query.trim());}} />
    <form className="pv-search spesa-search-pro" onSubmit={e=>{e.preventDefault();setSubmittedQuery(query.trim());}}>
      <label className="pv-query"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cerca pasta, latte, caffè, detersivo…" aria-label="Cerca un prodotto"/></label>
      <label className="pv-filter"><small>DISTANZA</small><select value={radius} onChange={e=>setRadius(e.target.value)}><option value="3">3 km</option><option value="5">5 km</option><option value="10">10 km</option><option value="15">15 km</option></select></label>
      <label className="pv-filter"><small>ORDINA PER</small><select value={sort} onChange={e=>setSort(e.target.value)}><option value="price">Prezzo più basso</option><option value="nearest" disabled={city==="Italia"}>Distanza</option></select></label>
      <button type="submit" disabled={loading}>{loading?"Cerco…":"Cerca offerte"}</button>
    </form>
    <div className="spesa-context"><span>⌖ {city?"Offerte nella zona di "+city:"Prima scegli il tuo comune"}</span><span>{updatedAt?"Aggiornato: "+updatedAt:"I prezzi possono variare in negozio"}</span></div>
    {showCart&&<aside className="spesa-cart-panel"><div className="spesa-cart-head"><div><span className="pro-eyebrow">LA TUA LISTA</span><h2>Spesa da fare</h2></div><button onClick={()=>setShowCart(false)} aria-label="Chiudi lista">×</button></div>
      {!cart.length?<p className="spesa-cart-empty">Aggiungi i prodotti dalle offerte per costruire la tua lista.</p>:<><div className="spesa-cart-lines">{cart.map(line=><div className="spesa-cart-line" key={line.id}><div><b>{line.name}</b><small>{line.store} · {line.price===null?"prezzo non disponibile":euro(line.price)}</small></div><div className="spesa-quantity"><button onClick={()=>setCart(old=>old.map(x=>x.id===line.id?{...x,quantity:Math.max(1,x.quantity-1)}:x))}>−</button><b>{line.quantity}</b><button onClick={()=>setCart(old=>old.map(x=>x.id===line.id?{...x,quantity:x.quantity+1}:x))}>+</button><button className="spesa-remove" onClick={()=>setCart(old=>old.filter(x=>x.id!==line.id))} aria-label={"Rimuovi "+line.name}>×</button></div></div>)}</div><div className="spesa-cart-total"><span>Totale dei prodotti con prezzo noto</span><b>{euro(total)}</b></div><p className="spesa-cart-note">{priced} di {cart.length} prodotti hanno un prezzo leggibile. Gli altri non sono inclusi nel totale.</p><button className="spesa-clear" onClick={()=>setCart([])}>Svuota la lista</button></>}</aside>}
    <div className="pv-results-head"><div><b>{!city?"Seleziona un comune":loading?"Sto cercando…":offers.length===1?"1 offerta trovata":`${offers.length} offerte trovate`}</b><small>Risultati indicativi · verifica sempre condizioni e validità</small></div><a href="https://www.prezzinvista.it/offerte/" target="_blank" rel="noreferrer">Apri tutte le offerte ↗</a></div>
    {!city&&<div className="pv-empty"><span>⌖</span><b>In quale comune fai la spesa?</b><p>Scegli il tuo comune per vedere le offerte disponibili nella tua zona, non quelle di tutta Italia.</p></div>}
    {error&&<div className="pv-message pv-error">{error}<button onClick={()=>void search()}>Riprova</button></div>}
    {!!city&&!error&&loading&&<div className="pv-loading"><span/> Sto consultando le offerte disponibili…</div>}
    {!!city&&!error&&!loading&&!offers.length&&<div className="pv-empty"><span>⌕</span><b>Nessuna offerta trovata</b><p>Prova con un prodotto diverso oppure amplia la distanza di ricerca.</p></div>}
    {!!city&&<div className="pv-offer-grid spesa-offer-grid">{offers.map((offer,index)=>{
      const name=textValue(firstValue(offer,["name","product_name","product","title","description"]))||"Prodotto in offerta";
      const brand=textValue(firstValue(offer,["brand","marca"]));const store=textValue(firstValue(offer,["store","chain_name","chain","retailer","store_name","supermarket"]))||"Volantino";
      const price=numericPrice(firstValue(offer,["price_eur","price","current_price","offer_price"]));const old=numericPrice(firstValue(offer,["previous_price_eur","previous_price","old_price","was_price","original_price"]));
      const unit=textValue(firstValue(offer,["unit_price_text","unit_price","price_per_unit"]));const size=textValue(firstValue(offer,["size","pack_size","format","quantity"]));const expiry=textValue(firstValue(offer,["valid_until","end_date","expires_at","validity_end"]));const href=textValue(firstValue(offer,["url","offer_url","page_url","link"]));const image=textValue(firstValue(offer,["image_url"]));const conditions=textValue(firstValue(offer,["conditions"]));
      return <article className="pv-offer-card spesa-offer-card" key={textValue(firstValue(offer,["id","offer_id"]))||index}><div className="pv-card-top"><span>▣ {store}</span><small>OFFERTA</small></div>{image&&<img className="pv-product-image" src={image} alt={name} loading="lazy" />}<h3>{name}</h3>{(brand||size)&&<p className="pv-brand">{[brand,size].filter(Boolean).join(" · ")}</p>}<div className="pv-price-line"><b>{euro(price)}</b>{old!==null&&<del>{euro(old)}</del>}</div>{unit&&<div className="pv-unit">Prezzo unitario: {unit}</div>}{conditions&&<div className="pv-condition">{conditions}</div>}{offer.requires_loyalty_card===true&&<div className="pv-condition">Richiede carta fedeltà</div>}<div className="pv-card-meta">{expiry&&<span>Valida fino al {expiry}</span>}</div><div className="spesa-card-actions"><button onClick={()=>add(offer,index)}>+ Aggiungi alla lista</button>{href&&<a href={href} target="_blank" rel="noreferrer">Dettagli offerta ↗</a>}</div></article>;
    })}</div>}
    <footer className="pv-source">Le offerte possono cambiare in base alla zona, al periodo e al punto vendita. Verifica sempre le condizioni sul volantino ufficiale.</footer>
  </section>;
}
