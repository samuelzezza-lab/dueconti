"use client";

import { useMemo, useState } from "react";
import MunicipalityPicker from "@/components/municipality-picker";

type Offer = Record<string, unknown>;
type CartItem = { id: number; name: string; quantity: number };
type Match = { item: string; quantity: number; product: string; price: number; store: string; brand: string; size: string };
type StoreTotal = { store: string; total: number; matched: number; lines: Match[] };

function value(item: Offer, keys: string[]): string {
  for (const key of keys) {
    const found = item[key];
    if (typeof found === "string" || typeof found === "number") {
      const result = String(found).trim();
      if (result) return result;
    }
  }
  return "";
}
function priceOf(item: Offer): number | null {
  const raw = value(item, ["price_eur", "price", "current_price", "offer_price"]).replace(",", ".").replace(/[^0-9.]/g, "");
  if (!raw) return null;
  const number = Number(raw);
  return Number.isFinite(number) && number >= 0 ? number : null;
}
function listOf(payload: unknown): Offer[] {
  if (Array.isArray(payload)) return payload.filter((x): x is Offer => !!x && typeof x === "object");
  if (!payload || typeof payload !== "object") return [];
  const data = payload as Record<string, unknown>;
  for (const key of ["offers", "items", "results", "data"]) {
    if (Array.isArray(data[key])) return (data[key] as unknown[]).filter((x): x is Offer => !!x && typeof x === "object");
  }
  return [];
}
function euro(amount: number) {
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(amount);
}
export default function CartComparator({ city, cityLatitude, cityLongitude, onCityChange }: { city: string; cityLatitude: number | null; cityLongitude: number | null; onCityChange: (value: string, coordinates: { latitude: number; longitude: number } | null) => void }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [draft, setDraft] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [results, setResults] = useState<StoreTotal[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [compared, setCompared] = useState(false);

  const itemCount = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const addItem = () => {
    const name = draft.trim();
    const qty = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));
    if (!name) return;
    setItems(old => [...old, { id: Date.now() + Math.random(), name, quantity: qty }]);
    setDraft("");
    setQuantity("1");
    setResults([]);
    setCompared(false);
    setMessage("");
  };
  const removeItem = (id: number) => {
    setItems(old => old.filter(item => item.id !== id));
    setResults([]);
    setCompared(false);
  };

  const compare = async () => {
    if (!city) { setMessage("Scegli prima il tuo comune per confrontare i supermercati della tua zona."); return; }
    if (!items.length || loading) return;
    setLoading(true);
    setMessage("");
    setResults([]);
    setCompared(false);
    try {
      const searches = await Promise.all(items.map(async item => {
        const params = new URLSearchParams({ query: item.name, radius_km: "15", sort: "price" });
        params.set("city", city);
        if (cityLatitude !== null && cityLongitude !== null) {
          params.set("latitude", String(cityLatitude));
          params.set("longitude", String(cityLongitude));
        }
        const response = await fetch(`/api/prezzi-vista/offers?${params.toString()}`, { headers: { Accept: "application/json" } });
        const raw = await response.text();
        let payload: unknown;
        try { payload = raw ? JSON.parse(raw) as unknown : {}; }
        catch { throw new Error(`Risposta non leggibile cercando "${item.name}" (HTTP ${response.status}).`); }
        if (!response.ok) {
          const body = payload && typeof payload === "object" ? payload as Record<string, unknown> : {};
          throw new Error(typeof body.error === "string" ? body.error : `Ricerca non riuscita per "${item.name}" (HTTP ${response.status}).`);
        }
        return { item, offers: listOf(payload) };
      }));

      const stores = new Map<string, StoreTotal>();
      for (const search of searches) {
        const bestByStore = new Map<string, Offer>();
        for (const offer of search.offers) {
          const store = value(offer, ["store", "chain_name", "chain", "retailer", "store_name", "supermarket"]);
          const price = priceOf(offer);
          const product = value(offer, ["name", "product_name", "product", "title", "description"]);
          if (!store || price === null || !product) continue;
          const previous = bestByStore.get(store);
          if (!previous || price < (priceOf(previous) ?? Infinity)) bestByStore.set(store, offer);
        }
        for (const [store, offer] of bestByStore) {
          const product = value(offer, ["name", "product_name", "product", "title", "description"]) || search.item.name;
          const match: Match = {
            item: search.item.name,
            quantity: search.item.quantity,
            product,
            price: priceOf(offer) ?? 0,
            store,
            brand: value(offer, ["brand", "marca"]),
            size: value(offer, ["size", "pack_size", "format", "quantity"]),
          };
          const current = stores.get(store) ?? { store, total: 0, matched: 0, lines: [] };
          current.total += match.price * match.quantity;
          current.matched += 1;
          current.lines.push(match);
          stores.set(store, current);
        }
      }
      const ranked = [...stores.values()].sort((a, b) => {
        const aComplete = a.matched === items.length;
        const bComplete = b.matched === items.length;
        if (aComplete !== bComplete) return aComplete ? -1 : 1;
        return a.total - b.total;
      });
      setResults(ranked);
      setCompared(true);
      if (!ranked.length) setMessage("Non abbiamo trovato prezzi confrontabili per questa lista. Prova a modificare i nomi dei prodotti.");
      else if (!ranked.some(store => store.matched === items.length)) setMessage("Non tutti i supermercati hanno risultati per ogni prodotto. I totali parziali sono indicati chiaramente.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Non è stato possibile confrontare il carrello. Riprova.");
    } finally {
      setLoading(false);
    }
  };

  const completeResults = results.filter(store => store.matched === items.length);
  const cheapest = completeResults[0];
  return <section className="cart-compare-page">
    <div className="cart-compare-hero">
      <span className="pro-eyebrow">SAMUEL · CONFRONTO SPESA</span>
      <h1>La tua lista.<br/><em>Il supermercato giusto.</em></h1>
      <p>Inserisci quello che devi comprare: Samuel confronta i prezzi disponibili e stima quanto spenderesti nei diversi supermercati della tua zona.</p>
    </div>
    <div className="cart-compare-builder">
      <MunicipalityPicker value={city} onChange={onCityChange} />
      <div className="cart-compare-heading"><div><span className="pro-eyebrow">01 / CREA LA LISTA</span><h2>Cosa devi comprare?</h2></div><span>{itemCount} prodotti</span></div>
      <form className="cart-compare-form" onSubmit={event => { event.preventDefault(); addItem(); }}>
        <input value={draft} onChange={event => setDraft(event.target.value)} placeholder="Es. Pasta 1 kg, latte, uova…" aria-label="Nome prodotto"/>
        <input className="cart-compare-qty" value={quantity} onChange={event => setQuantity(event.target.value)} type="number" min="1" max="99" aria-label="Quantità"/>
        <button type="submit" disabled={!draft.trim()}>Aggiungi</button>
      </form>
      {items.length > 0 ? <div className="cart-compare-items">{items.map(item => <div className="cart-compare-item" key={item.id}><span><b>{item.name}</b><small>Quantità: {item.quantity}</small></span><button onClick={() => removeItem(item.id)} aria-label={`Rimuovi ${item.name}`}>×</button></div>)}</div> : <div className="cart-compare-empty">La lista è vuota. Aggiungi i prodotti che vuoi confrontare.</div>}
      <button className="cart-compare-submit" onClick={() => void compare()} disabled={!city || !items.length || loading}>{loading ? "Confronto in corso…" : "Confronta i supermercati"}</button>
      <div className="cart-compare-location">⌖ {city ? `Confronto nella zona di ${city}` : "Scegli un comune per iniziare"} · Prezzi e offerte disponibili al momento della ricerca</div>
    </div>
    {message && <div className="cart-compare-message">{message}</div>}
    {compared && results.length > 0 && <section className="cart-compare-results">
      <div className="cart-compare-heading"><div><span className="pro-eyebrow">02 / RISULTATI</span><h2>Dove conviene fare la spesa</h2></div><span>{results.length} supermercati</span></div>
      {!cheapest && <p className="cart-compare-warning">Nessun supermercato ha prezzi disponibili per tutti i prodotti: mostriamo i confronti parziali senza presentarli come totali completi.</p>}
      <div className="cart-compare-store-list">{results.map((store, index) => {
        const complete = store.matched === items.length;
        return <article className={index === 0 && complete ? "cart-compare-store is-cheapest" : "cart-compare-store"} key={store.store}>
          <div className="cart-compare-store-top"><div><span className="cart-compare-rank">{complete ? `#${index + 1}` : "Parziale"}</span><h3>{store.store}</h3></div><strong>{euro(store.total)}</strong></div>
          <p>{store.matched} prodotti su {items.length} con prezzo trovato{complete ? " · carrello completo" : " · totale parziale"}</p>
          <div className="cart-compare-lines">{store.lines.map((line, lineIndex) => <div key={line.item + lineIndex}><span>{line.item} × {line.quantity}<small>{line.product}{[line.brand, line.size].filter(Boolean).length ? " · " + [line.brand, line.size].filter(Boolean).join(" · ") : ""}</small></span><b>{euro(line.price * line.quantity)}</b></div>)}</div>
          {index === 0 && complete && <div className="cart-compare-best">Prezzo totale più basso tra i carrelli completi trovati</div>}
        </article>;
      })}</div>
      <p className="cart-compare-disclaimer">Confronto indicativo basato sui risultati restituiti dal catalogo al momento della ricerca. Verifica marca, formato, quantità, disponibilità, tessere fedeltà e validità delle offerte prima dell'acquisto. I prodotti non trovati non vengono conteggiati nei totali parziali.</p>
    </section>}
  </section>;
}
