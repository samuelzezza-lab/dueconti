"use client";

import { useMemo, useState } from "react";
import MunicipalityPicker from "@/components/municipality-picker";
import {
  cleanFormat, compactDate, coherentProduct, euro, listOf, packLabel, packagesNeeded,
  parsePack, parseRequest, priceOf, requestLabel, unitPriceOf, unitRate, value,
  type Offer, type Pack, type QuantityRequest,
} from "@/lib/cart-quantity";

type CartItem = { id: number; name: string; quantity: string };
type Match = {
  item: string; requested: string; product: string; price: number; lineTotal: number;
  unitPrice: number | null; unitLabel: string; store: string; brand: string;
  size: string; packs: number; effective: string; validUntil: string; url: string;
};
type StoreTotal = { store: string; total: number; matched: number; lines: Match[] };

export default function CartComparator({ city, cityLatitude, cityLongitude, onCityChange }: { city: string; cityLatitude: number | null; cityLongitude: number | null; onCityChange: (value: string, coordinates: { latitude: number; longitude: number } | null) => void }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [draft, setDraft] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [results, setResults] = useState<StoreTotal[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [compared, setCompared] = useState(false);
  const [notFoundItems, setNotFoundItems] = useState<string[]>([]);
  const itemCount = useMemo(() => items.length, [items]);
  const resetResults = () => { setResults([]); setCompared(false); setNotFoundItems([]); setMessage(""); };
  const addItem = () => {
    const name = draft.trim();
    if (!name) return;
      setItems(old => [...old, { id: Date.now() + Math.random(), name, quantity: quantity.trim() || "1" }]);
    setDraft(""); setQuantity("1"); resetResults();
  };
  const removeItem = (id: number) => { setItems(old => old.filter(item => item.id !== id)); resetResults(); };

  const compare = async () => {
    if (!city) { setMessage("Scegli prima il tuo comune per confrontare i supermercati della tua zona."); return; }
    if (!items.length || loading) return;
    setLoading(true); setMessage(""); setResults([]); setCompared(false); setNotFoundItems([]);
    try {
      // Limita le richieste simultanee: il provider applica un rate limit per IP.
      // Quattro ricerche alla volta evitano picchi quando il carrello contiene molti prodotti.
      const searches: Array<{ item: CartItem; request: QuantityRequest; offers: Offer[] }> = [];
      const normalizedCity = city.replace(/\s*\([A-Z]{2}\)\s*$/, "").trim();
      for (let offset = 0; offset < items.length; offset += 4) {
        const batch = items.slice(offset, offset + 4);
        const batchResults = await Promise.all(batch.map(async item => {
        const request = parseRequest(item.quantity);
        const params = new URLSearchParams({ query: item.name, radius_km: "15", sort: "unit_price", limit: "25" });
        params.set("city", normalizedCity);
        if (cityLatitude !== null && cityLongitude !== null) {
          params.set("latitude", String(cityLatitude)); params.set("longitude", String(cityLongitude));
        }
        const fetchOffers = async (sort: "unit_price" | "price") => {
          params.set("sort", sort);
          const response = await fetch(`/api/prezzi-vista/offers?${params.toString()}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000) });
          const raw = await response.text();
          let payload: unknown;
          try { payload = raw ? JSON.parse(raw) as unknown : {}; }
          catch { throw new Error(`Risposta non leggibile cercando "${item.name}" (HTTP ${response.status}).`); }
          if (!response.ok) {
            const body = payload && typeof payload === "object" ? payload as Record<string, unknown> : {};
            throw new Error(typeof body.error === "string" ? body.error : `Ricerca non riuscita per "${item.name}" (HTTP ${response.status}).`);
          }
          return listOf(payload);
        };
        // Il proxy normalizza gli ordinamenti non supportati a "price":
        // una seconda chiamata identica quando il primo risultato è vuoto
        // consumava inutilmente il rate limit del provider.
        const offers = await fetchOffers("price");
        return { item, request, offers: offers.filter(offer => coherentProduct(item.name, offer, request)) };
        }));
        searches.push(...batchResults);
      }

      const stores = new Map<string, StoreTotal>();
      const foundItems = new Set<string>();
      for (const search of searches) {
        const bestByStore = new Map<string, Offer>();
        for (const offer of search.offers) {
          const store = value(offer, ["store", "chain_name", "chain", "retailer", "store_name", "supermarket"]);
          const price = priceOf(offer);
          if (!store || price === null) continue;
          const pack = parsePack(offer);
          const previous = bestByStore.get(store);
          const candidateUnit = unitPriceOf(offer, pack);
          const previousPack = previous ? parsePack(previous) : null;
          const previousUnit = previous ? unitPriceOf(previous, previousPack) : null;
          const candidateScore = candidateUnit?.price ?? price;
          const previousScore = previous ? (previousUnit?.price ?? priceOf(previous) ?? Infinity) : Infinity;
          const sameUnitBasis = !previousUnit || !candidateUnit || previousUnit.label === candidateUnit.label;
          if (!previous || (sameUnitBasis && candidateScore < previousScore) || (!sameUnitBasis && price < (priceOf(previous) ?? Infinity))) bestByStore.set(store, offer);
        }
        if (bestByStore.size) foundItems.add(search.item.name);
        for (const [store, offer] of bestByStore) {
          const price = priceOf(offer) ?? 0;
          const pack = parsePack(offer);
          const request = search.request;
          if (request.unit && (!pack || pack.unit !== request.unit)) continue;
          const packs = packagesNeeded(request, pack);
          const actual = pack ? pack.amount * packs : null;
          const unitPrice = unitPriceOf(offer, pack);
          const product = value(offer, ["name", "product_name", "product", "title", "description"]) || search.item.name;
          const size = cleanFormat(value(offer, ["size", "pack_size", "format"]), pack);
          const lineTotal = price * packs;
          const match: Match = {
            item: search.item.name, requested: requestLabel(request), product, price, lineTotal,
            unitPrice: unitPrice?.price ?? null, unitLabel: unitPrice?.label ?? "",
            store, brand: value(offer, ["brand", "marca"]), size,
            packs, effective: actual !== null ? packLabel({ amount: actual, unit: pack!.unit }) : packs + " confezioni",
            validUntil: compactDate(value(offer, ["valid_until", "valid_to", "end_date"])),
            url: value(offer, ["url", "flyer_url", "leaflet_url"]),
          };
          const current = stores.get(store) ?? { store, total: 0, matched: 0, lines: [] };
          current.total += lineTotal; current.matched += 1; current.lines.push(match); stores.set(store, current);
        }
      }
      const ranked = [...stores.values()].sort((a, b) => {
        const aComplete = a.matched === items.length, bComplete = b.matched === items.length;
        if (aComplete !== bComplete) return aComplete ? -1 : 1;
        return a.total - b.total;
      });
      setResults(ranked);
      setNotFoundItems(items.filter(item => !foundItems.has(item.name)).map(item => item.name));
      setCompared(true);
      if (!ranked.length) setMessage("Non abbiamo trovato offerte compatibili nei volantini della zona per i prodotti inseriti.");
      else if (!ranked.some(store => store.matched === items.length)) setMessage("Alcuni supermercati hanno offerte soltanto per una parte del carrello. Le coperture sono indicate su ogni scheda.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Non è stato possibile confrontare il carrello. Riprova.");
    } finally { setLoading(false); }
  };

  const completeResults = results.filter(store => store.matched === items.length);
  const cheapest = completeResults[0];
  return <section className="cart-compare-page">
    <div className="cart-compare-hero">
      <span className="pro-eyebrow">SAMUEL · CONFRONTO SPESA</span>
      <h1>La tua lista.<br/><em>Il supermercato giusto.</em></h1>
      <p>Inserisci prodotti e quantità: Samuel calcola quante confezioni servono e confronta le offerte compatibili nella tua zona.</p>
    </div>
    <div className="cart-compare-builder">
      <MunicipalityPicker value={city} onChange={onCityChange} />
      <div className="cart-compare-heading"><div><span className="pro-eyebrow">01 / CREA LA LISTA</span><h2>Cosa devi comprare?</h2></div><span>{itemCount} prodotti</span></div>
      <form className="cart-compare-form" onSubmit={event => { event.preventDefault(); addItem(); }}>
        <input value={draft} onChange={event => setDraft(event.target.value)} placeholder="Es. Pasta, latte, detersivo, mele…" aria-label="Nome prodotto"/>
        <label className="cart-compare-qty-field"><span>Quantità</span><input className="cart-compare-qty" value={quantity} onChange={event => setQuantity(event.target.value)} type="text" inputMode="text" aria-label="Quantità richiesta" placeholder="Es. 1 kg, 2 L, 6 pz, × 4"/></label>
        <button type="submit" disabled={!draft.trim()}>Aggiungi</button>
      </form>
      {items.length > 0 ? <div className="cart-compare-items">{items.map(item => <div className="cart-compare-item" key={item.id}><span><b>{item.name}</b><small>Quantità richiesta: {requestLabel(parseRequest(item.quantity))}</small></span><button onClick={() => removeItem(item.id)} aria-label={`Rimuovi ${item.name}`}>×</button></div>)}</div> : <div className="cart-compare-empty">La lista è vuota. Aggiungi i prodotti che vuoi confrontare.</div>}
      <button className="cart-compare-submit" onClick={() => void compare()} disabled={!city || !items.length || loading}>{loading ? "Confronto in corso…" : "Confronta i supermercati"}</button>
      <div className="cart-compare-location">⌖ {city ? `Confronto nella zona di ${city}` : "Scegli un comune per iniziare"} · Cerca offerte attive nei volantini dei supermercati vicini</div>
      <div className="cart-compare-explainer"><b>Come funziona</b><p>Puoi indicare kg, g, L, ml o pezzi: le unità vengono convertite e Samuel arrotonda le confezioni per eccesso. Se inserisci solo un numero, viene considerato come numero di confezioni.</p></div>
    </div>
    {message && <div className="cart-compare-message">{message}</div>}
    {compared && results.length > 0 && <section className="cart-compare-results">
      <div className="cart-compare-heading"><div><span className="pro-eyebrow">02 / RISULTATI</span><h2>Dove conviene fare la spesa</h2></div><span>{results.length} supermercati</span></div>
      <div className="cart-compare-coverage"><b>{items.length - notFoundItems.length} prodotti con offerte compatibili su {items.length} cercati.</b>{notFoundItems.length > 0 && <p>Non abbiamo trovato offerte compatibili per: <strong>{notFoundItems.join(", ")}</strong>.</p>}</div>
      {!cheapest && <p className="cart-compare-warning">Nessun supermercato copre tutto il carrello. I totali sono parziali e non rappresentano il costo completo della spesa.</p>}
      <div className="cart-compare-store-list">{results.map((store, index) => {
        const complete = store.matched === items.length;
        return <article className={index === 0 && complete ? "cart-compare-store is-cheapest" : "cart-compare-store"} key={store.store}>
          <div className="cart-compare-store-top"><div><span className="cart-compare-rank">{complete ? `#${index + 1}` : "Parziale"}</span><h3>{store.store}</h3></div><strong>{euro(store.total)}</strong></div>
          <p>{complete ? "✅ Completo" : `⚠️ Parziale: ${store.matched}/${items.length}`} · totale delle offerte trovate</p>
          <div className="cart-compare-lines">{store.lines.map((line, lineIndex) => <div key={line.item + lineIndex}><span><b>{line.item} · richiesti {line.requested}</b><small>{line.product}{[line.brand, line.size].filter(Boolean).length ? " · " + [line.brand, line.size].filter(Boolean).join(" · ") : ""}</small><small>{line.packs} confezion{line.packs === 1 ? "e" : "i"} · formato {packLabel(parsePack({ quantity: line.size.match(/\d+(?:[,.]\d+)?/)?.[0] ?? "", quantity_unit: line.size.match(/(?:kg|g|ml|cl|dl|l|pz)/i)?.[0] ?? "" }))} · totale effettivo {line.effective}</small><small className="cart-compare-unit-price">{line.unitPrice !== null ? unitRate(line.unitPrice) + " " + line.unitLabel : "Prezzo unitario non disponibile"}</small><small>{line.validUntil || "Scadenza non indicata"}</small>{line.url ? <small><a href={line.url} target="_blank" rel="noreferrer">Apri il volantino ↗</a></small> : <small>Volantino non disponibile</small>}</span><b><small>Totale riga</small>{euro(line.lineTotal)}</b></div>)}</div>
          {index === 0 && complete && <div className="cart-compare-best">Prezzo totale più basso tra i carrelli completi trovati</div>}
        </article>;
      })}</div>
      <p className="cart-compare-disclaimer">Confrontiamo soltanto offerte compatibili con il prodotto e l'unità richiesta. Formati, quantità, tessere fedeltà e validità possono variare: verifica sempre le condizioni del volantino e del punto vendita.</p>
    </section>}
  </section>;
}
