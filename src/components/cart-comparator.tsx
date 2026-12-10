"use client";

import { useMemo, useState } from "react";
import MunicipalityPicker from "@/components/municipality-picker";

type Offer = Record<string, unknown>;
type CartItem = { id: number; name: string; quantity: number };
type Match = { item: string; quantity: number; product: string; price: number; unitPrice: number | null; unitLabel: string; store: string; brand: string; size: string; validUntil: string; url: string };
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
function unitPriceOf(item: Offer): { price: number; label: string } | null {
  const raw = value(item, ["unit_price_eur", "unit_price", "price_per_unit"]).replace(",", ".").replace(/[^0-9.]/g, "");
  const rawUnit = value(item, ["unit_price_per", "unit", "unit_of_measure"]).toLowerCase();
  const explicitPrice = Number(raw);
  if (raw && Number.isFinite(explicitPrice) && explicitPrice > 0) {
    const label = rawUnit.includes("kg") ? "€/kg" : rawUnit === "l" || rawUnit.includes("lit") ? "€/l" : rawUnit === "pz" || rawUnit.includes("piece") || rawUnit.includes("unit") ? "€/pz" : rawUnit ? "€/" + rawUnit : "€/unità";
    return { price: explicitPrice, label };
  }

  // Se il volantino non pubblica il prezzo unitario, ricavalo dal formato
  // della confezione quando quantità e unità sono entrambe disponibili.
  const packAmount = Number(value(item, ["quantity"]));
  const packUnit = value(item, ["quantity_unit"]).toLowerCase();
  const packPrice = priceOf(item);
  if (!Number.isFinite(packAmount) || packAmount <= 0 || packPrice === null) return null;
  if (packUnit.includes("piece") || packUnit === "pz" || packUnit === "unit") return { price: packPrice / packAmount, label: "€/pz" };
  if (packUnit === "kg") return { price: packPrice / packAmount, label: "€/kg" };
  if (packUnit === "g") return { price: packPrice / (packAmount / 1000), label: "€/kg" };
  if (packUnit === "l" || packUnit.includes("lit")) return { price: packPrice / packAmount, label: "€/l" };
  if (packUnit === "ml") return { price: packPrice / (packAmount / 1000), label: "€/l" };
  return null;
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
  const [notFoundItems, setNotFoundItems] = useState<string[]>([]);

  const itemCount = useMemo(() => items.length, [items]);
  const addItem = () => {
    const name = draft.trim();
    const qty = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));
    if (!name) return;
    setItems(old => [...old, { id: Date.now() + Math.random(), name, quantity: qty }]);
    setDraft("");
    setQuantity("1");
    setResults([]);
    setCompared(false);
    setNotFoundItems([]);
    setMessage("");
  };
  const removeItem = (id: number) => {
    setItems(old => old.filter(item => item.id !== id));
    setResults([]);
    setCompared(false);
    setNotFoundItems([]);
  };

  const compare = async () => {
    if (!city) { setMessage("Scegli prima il tuo comune per confrontare i supermercati della tua zona."); return; }
    if (!items.length || loading) return;
    setLoading(true);
    setMessage("");
    setResults([]);
    setCompared(false);
    setNotFoundItems([]);
    try {
      const searches = await Promise.all(items.map(async item => {
        const params = new URLSearchParams({ query: item.name, radius_km: "15", sort: "unit_price", limit: "25" });
        params.set("city", city);
        if (cityLatitude !== null && cityLongitude !== null) {
          params.set("latitude", String(cityLatitude));
          params.set("longitude", String(cityLongitude));
        }
        const fetchOffers = async (sort: "unit_price" | "price") => {
          params.set("sort", sort);
          const response = await fetch(`/api/prezzi-vista/offers?${params.toString()}`, { headers: { Accept: "application/json" } });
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
        let offers = await fetchOffers("unit_price");
        if (!offers.length) offers = await fetchOffers("price");
        return { item, offers };
      }));

      const stores = new Map<string, StoreTotal>();
      const foundItems = new Set<string>();
      for (const search of searches) {
        let foundValidOffer = false;
        const bestByStore = new Map<string, Offer>();
        for (const offer of search.offers) {
          const store = value(offer, ["store", "chain_name", "chain", "retailer", "store_name", "supermarket"]);
          const price = priceOf(offer);
          const product = value(offer, ["name", "product_name", "product", "title", "description"]);
          if (!store || price === null || !product) continue;
          foundValidOffer = true;
          const previous = bestByStore.get(store);
          const candidateUnit = unitPriceOf(offer);
          const previousUnit = previous ? unitPriceOf(previous) : null;
          const candidateScore = candidateUnit?.price ?? price;
          const previousScore = previous ? (previousUnit?.price ?? priceOf(previous) ?? Infinity) : Infinity;
          const sameUnitBasis = !previousUnit || !candidateUnit || previousUnit.label === candidateUnit.label;
          if (!previous || (sameUnitBasis && candidateScore < previousScore) || (!sameUnitBasis && price < (priceOf(previous) ?? Infinity))) bestByStore.set(store, offer);
        }
        if (foundValidOffer) foundItems.add(search.item.name);
        for (const [store, offer] of bestByStore) {
          const product = value(offer, ["name", "product_name", "product", "title", "description"]) || search.item.name;
          const match: Match = {
            item: search.item.name,
            quantity: search.item.quantity,
            product,
            price: priceOf(offer) ?? 0,
            unitPrice: unitPriceOf(offer)?.price ?? null,
            unitLabel: unitPriceOf(offer)?.label ?? "",
            store,
            brand: value(offer, ["brand", "marca"]),
            size: [value(offer, ["quantity"]), value(offer, ["quantity_unit"]), value(offer, ["size", "pack_size", "format"])].filter(Boolean).join(" "),
            validUntil: value(offer, ["valid_until"]),
            url: value(offer, ["url"]),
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
      setNotFoundItems(items.filter(item => !foundItems.has(item.name)).map(item => item.name));
      setCompared(true);
      if (!ranked.length) setMessage("Non abbiamo trovato offerte attive nei volantini della zona per: " + items.map(item => item.name).join(", ") + ". Non sono disponibili prezzi di listino da mostrare per questi prodotti.");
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
        <label className="cart-compare-qty-field"><span>Confezioni</span><input className="cart-compare-qty" value={quantity} onChange={event => setQuantity(event.target.value)} type="number" min="1" max="99" aria-label="Numero di confezioni"/></label>
        <button type="submit" disabled={!draft.trim()}>Aggiungi</button>
      </form>
      {items.length > 0 ? <div className="cart-compare-items">{items.map(item => <div className="cart-compare-item" key={item.id}><span><b>{item.name}</b><small>Confezioni: {item.quantity}</small></span><button onClick={() => removeItem(item.id)} aria-label={`Rimuovi ${item.name}`}>×</button></div>)}</div> : <div className="cart-compare-empty">La lista è vuota. Aggiungi i prodotti che vuoi confrontare.</div>}
      <button className="cart-compare-submit" onClick={() => void compare()} disabled={!city || !items.length || loading}>{loading ? "Confronto in corso…" : "Confronta i supermercati"}</button>
      <div className="cart-compare-location">⌖ {city ? `Confronto nella zona di ${city}` : "Scegli un comune per iniziare"} · Cerca offerte attive nei volantini dei supermercati vicini</div>
      <div className="cart-compare-explainer"><b>Come funziona</b><p>Confrontiamo le offerte dei volantini, non i prezzi di listino. Per prodotti come uova, pasta e latte consideriamo anche il prezzo per pezzo, kg o litro: una confezione può costare di più ma convenire di più in proporzione.</p><p>Il numero accanto al prodotto indica quante confezioni vuoi acquistare.</p></div>
    </div>
    {message && <div className="cart-compare-message">{message}</div>}
    {compared && results.length > 0 && <section className="cart-compare-results">
      <div className="cart-compare-heading"><div><span className="pro-eyebrow">02 / RISULTATI</span><h2>Dove conviene fare la spesa</h2></div><span>{results.length} supermercati</span></div>
      <div className="cart-compare-coverage"><b>{items.length - notFoundItems.length} prodotti con offerte attive su {items.length} cercati.</b>{notFoundItems.length > 0 && <p>Per questi prodotti non abbiamo trovato offerte attive nei volantini della zona: <strong>{notFoundItems.join(", ")}</strong>. Non li conteggiamo nei totali e non inventiamo un prezzo di listino.</p>}</div>
      {!cheapest && <p className="cart-compare-warning">Nessun supermercato ha offerte trovate per tutti i prodotti. I valori qui sotto sono soltanto la somma delle offerte individuate, non il costo completo del carrello.</p>}
      <div className="cart-compare-store-list">{results.map((store, index) => {
        const complete = store.matched === items.length;
        return <article className={index === 0 && complete ? "cart-compare-store is-cheapest" : "cart-compare-store"} key={store.store}>
          <div className="cart-compare-store-top"><div><span className="cart-compare-rank">{complete ? `#${index + 1}` : "Parziale"}</span><h3>{store.store}</h3></div><strong>{euro(store.total)}</strong></div>
          <p>{store.matched} prodotti su {items.length} con offerta attiva{complete ? " · tutte le voci coperte da offerte" : " · mancano alcune offerte"} · totale delle sole offerte trovate</p>
          <div className="cart-compare-lines">{store.lines.map((line, lineIndex) => <div key={line.item + lineIndex}><span>{line.item} × {line.quantity}<small>{line.product}{[line.brand, line.size].filter(Boolean).length ? " · " + [line.brand, line.size].filter(Boolean).join(" · ") : ""}</small>{line.unitPrice !== null && <small className="cart-compare-unit-price">{euro(line.unitPrice)} {line.unitLabel} · prezzo per unità di misura</small>}{line.validUntil && <small>Offerta valida fino al {line.validUntil}</small>}{line.url && <small><a href={line.url} target="_blank" rel="noreferrer">Vedi il volantino e le condizioni ↗</a></small>}</span><b>{euro(line.price * line.quantity)}</b></div>)}</div>
          {index === 0 && complete && <div className="cart-compare-best">Prezzo totale più basso tra i carrelli completi trovati</div>}
        </article>;
      })}</div>
      <p className="cart-compare-disclaimer">I totali riportano esclusivamente le offerte attive trovate nei volantini: non sono prezzi di listino e non rappresentano il costo completo della spesa quando mancano prodotti. Il confronto per kg, litro o pezzo è mostrato quando il volantino fornisce il prezzo unitario. Verifica marca, formato, quantità, tessere fedeltà, punto vendita e validità prima dell’acquisto.</p>
    </section>}
  </section>;
}
