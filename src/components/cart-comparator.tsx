"use client";

import { useMemo, useState } from "react";
import MunicipalityPicker from "@/components/municipality-picker";

type Offer = Record<string, unknown>;
type CartItem = { id: number; name: string; quantity: string };
type QuantityRequest = { amount: number; unit: "kg" | "l" | "pz" | null; packs: number };
type Pack = { amount: number; unit: "kg" | "l" | "pz" } | null;
type Match = {
  item: string; requested: string; product: string; price: number; lineTotal: number;
  unitPrice: number | null; unitLabel: string; store: string; brand: string;
  size: string; packs: number; effective: string; validUntil: string; url: string;
};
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
function numberValue(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s/g, "").replace(",", ".").replace(/[^0-9.]/g, "");
  if (!cleaned || (cleaned.match(/\./g) || []).length > 1) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
function normalizeUnit(raw: string): "kg" | "l" | "pz" | null {
  const unit = raw.toLowerCase().replace(/\./g, "").trim();
  if (["kg", "kilo", "kili", "kilogrammo", "kilogrammi"].includes(unit)) return "kg";
  if (["g", "gr", "grammo", "grammi"].includes(unit)) return "kg";
  if (["l", "lt", "litro", "litri"].includes(unit)) return "l";
  if (["ml", "millilitro", "millilitri", "cl", "dl"].includes(unit)) return "l";
  if (["pz", "p", "pezzo", "pezzi", "piece", "pieces", "unit", "units", "confezione", "confezioni"].includes(unit)) return "pz";
  return null;
}
function toBase(amount: number, rawUnit: string): { amount: number; unit: "kg" | "l" | "pz" } | null {
  const u = rawUnit.toLowerCase().replace(/\./g, "").trim();
  if (["g", "gr", "grammo", "grammi"].includes(u)) return { amount: amount / 1000, unit: "kg" };
  if (["kg", "kilo", "kili", "kilogrammo", "kilogrammi"].includes(u)) return { amount, unit: "kg" };
  if (["ml", "millilitro", "millilitri"].includes(u)) return { amount: amount / 1000, unit: "l" };
  if (u === "cl") return { amount: amount / 100, unit: "l" };
  if (u === "dl") return { amount: amount / 10, unit: "l" };
  if (["l", "lt", "litro", "litri"].includes(u)) return { amount, unit: "l" };
  if (normalizeUnit(u) === "pz") return { amount, unit: "pz" };
  return null;
}
function parseRequest(raw: string): QuantityRequest {
  const text = raw.trim().toLowerCase().replace(",", ".");
  const match = text.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kili|kilogrammo|kilogrammi|g|gr|grammo|grammi|ml|millilitro|millilitri|cl|dl|l|lt|litro|litri|pz|pezzi?|pieces?|units?)/i);
  if (!match) {
    const generic = numberValue(text.replace(/[×x]/g, "")) ?? 1;
    return { amount: Math.max(1, Math.ceil(generic)), unit: null, packs: Math.max(1, Math.ceil(generic)) };
  }
  const amount = Number(match[1]);
  const base = toBase(amount, match[2]);
  if (!base || !Number.isFinite(base.amount) || base.amount <= 0) return { amount: 1, unit: null, packs: 1 };
  return { amount: base.amount, unit: base.unit, packs: 1 };
}
function requestLabel(request: QuantityRequest): string {
  if (!request.unit) return request.packs + " confezioni";
  const amount = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 3 }).format(request.amount);
  return amount + " " + request.unit;
}
function parsePack(offer: Offer): Pack {
  const rawAmount = value(offer, ["quantity", "pack_quantity", "net_quantity", "size_value"]);
  const rawUnit = value(offer, ["quantity_unit", "pack_unit", "unit_of_measure", "size_unit"]);
  const amount = numberValue(rawAmount);
  if (amount !== null && rawUnit) {
    const base = toBase(amount, rawUnit);
    if (base) return base;
  }
  const format = value(offer, ["size", "pack_size", "format", "product_size", "description"]);
  const multipack = format.match(/(\d+)\s*[x×]\s*(\d+(?:[,.]\d+)?)\s*(kg|g|gr|ml|cl|dl|l|lt|pz|pezzi?|pieces?)/i);
  if (multipack) {
    const base = toBase(Number(multipack[1]) * Number(multipack[2].replace(",", ".")), multipack[3]);
    if (base) return base;
  }
  const match = format.match(/(\d+(?:[,.]\d+)?)\s*(kg|g|gr|ml|cl|dl|l|lt|pz|pezzi?|pieces?)/i);
  if (match) {
    const base = toBase(Number(match[1].replace(",", ".")), match[2]);
    if (base) return base;
  }
  return null;
}
function packLabel(pack: Pack): string {
  if (!pack) return "Formato non indicato";
  const amount = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 3 }).format(pack.amount);
  return amount + " " + pack.unit;
}
function cleanFormat(raw: string, pack: Pack): string {
  if (!raw.trim()) return packLabel(pack);
  return raw.trim()
    .replace(/(\d)\s*[x×]\s*(\d+(?:[,.]\d+)?)\s*(kg|g|gr|ml|cl|dl|l|lt|pz|pezzi?|pieces?)/gi, "$1 × $2 $3")
    .replace(/(\b\d+(?:[,.]\d+)?\s*(?:l|lt|litri?|ml|cl|dl|kg|g|gr|pz|pezzi?|pieces?)\b)(?:\s+\1)+/gi, "$1")
    .replace(/\b(\d+)\s*(?:pieces?|pezzi)\s+\1\s*(?:pieces?|pezzi)\b/gi, "$1 pz")
    .replace(/(\d)(kg|gr|g|ml|cl|dl|lt|l|pz)\b/gi, "$1 $2")
    .replace(/\b(\d+(?:[,.]\d+)?)\s*(?:l|lt|litri?)\b/gi, "$1 L")
    .replace(/\b(\d+)\s*(?:pieces?|pezzi)\b/gi, "$1 pz")
    .replace(/\s+/g, " ").trim();
}
function unitRate(amount: number): string {
  return new Intl.NumberFormat("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 3 }).format(amount);
}
function priceOf(item: Offer): number | null {
  const raw = value(item, ["price_eur", "price", "current_price", "offer_price"]);
  const number = numberValue(raw);
  return number !== null ? number : null;
}
function unitPriceOf(item: Offer, pack: Pack): { price: number; label: string } | null {
  const raw = value(item, ["unit_price_eur", "unit_price", "price_per_unit"]);
  const explicit = numberValue(raw);
  const unitField = value(item, ["unit_price_per", "unit", "unit_of_measure"]);
  const rawUnit = (unitField || raw.replace(/[0-9,\.\s]/g, "")).toLowerCase();
  if (explicit !== null) {
    const unit = rawUnit.replace(/[€\/\s]/g, "");
    const perAmount = unit.match(/^(\d+(?:[,.]\d+)?)(g|ml|cl|dl)$/);
    if (perAmount) {
      const amount = Number(perAmount[1].replace(",", "."));
      const factor = perAmount[2] === "g" || perAmount[2] === "ml" ? 1000 : perAmount[2] === "cl" ? 100 : 10;
      return { price: explicit * factor / amount, label: perAmount[2] === "g" ? "€/kg" : "€/L" };
    }
    if (unit.includes("kg")) return { price: explicit, label: "€/kg" };
    if (unit === "g" || unit === "gr" || unit.includes("gram")) return { price: explicit * 1000, label: "€/kg" };
    if (unit === "ml" || unit.includes("millil")) return { price: explicit * 1000, label: "€/L" };
    if (unit === "cl") return { price: explicit * 100, label: "€/L" };
    if (unit === "dl") return { price: explicit * 10, label: "€/L" };
    if (unit === "l" || unit === "lt" || unit.includes("lit")) return { price: explicit, label: "€/L" };
    if (unit.includes("pz") || unit.includes("piece") || unit.includes("unit")) return { price: explicit, label: "€/pz" };
  }
  const price = priceOf(item);
  if (price === null || !pack || pack.amount <= 0) return null;
  return { price: price / pack.amount, label: pack.unit === "kg" ? "€/kg" : pack.unit === "l" ? "€/L" : "€/pz" };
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
function normalizeText(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
const STOP_WORDS = new Set(["di", "da", "del", "della", "dei", "degli", "delle", "per", "con", "senza", "in", "il", "lo", "la", "le", "i", "gli", "un", "una", "uno", "e"]);
const IRRELEVANT_CONTEXT = new Set(["snack", "merendine", "dolci", "dessert", "caramelle", "cioccolatini", "preparato", "preparati", "preparata", "preparate", "pronto", "pronta", "pronti", "pronte", "omogeneizzato", "omogeneizzati", "pappa", "infanzia", "neonato", "neonati", "baby", "bambino", "bambini"]);
function coherentProduct(query: string, offer: Offer, requested: QuantityRequest): boolean {
  const product = value(offer, ["name", "product_name", "product", "title", "description"]);
  const category = value(offer, ["category", "category_name", "department", "product_category"]);
  if (!product) return false;
  const queryTokens = normalizeText(query).split(" ").filter(t => t.length > 1 && !STOP_WORDS.has(t) && !/^\d/.test(t));
  const offerTokens = new Set(normalizeText(product + " " + category).split(" "));
  if (!queryTokens.length || !queryTokens.every(token => offerTokens.has(token))) return false;
  const unwanted = [...IRRELEVANT_CONTEXT].some(token => offerTokens.has(token) && !queryTokens.includes(token));
  if (unwanted) return false;
  const pack = parsePack(offer);
  if (requested.unit && (!pack || pack.unit !== requested.unit)) return false;
  return true;
}
function euro(amount: number) {
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(amount);
}
function compactDate(raw: string): string {
  if (!raw) return "";
  const date = new Date(raw);
  if (!Number.isNaN(date.getTime())) {
    return "Fino al " + String(date.getDate()).padStart(2, "0") + "/" + String(date.getMonth() + 1).padStart(2, "0");
  }
  const italian = raw.match(/(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?/);
  if (italian) return "Fino al " + italian[1].padStart(2, "0") + "/" + italian[2].padStart(2, "0");
  const iso = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  return iso ? "Fino al " + iso[3] + "/" + iso[2] : raw;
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
      const searches = await Promise.all(items.map(async item => {
        const request = parseRequest(item.quantity);
        const params = new URLSearchParams({ query: item.name, radius_km: "15", sort: "unit_price", limit: "25" });
        params.set("city", city);
        if (cityLatitude !== null && cityLongitude !== null) {
          params.set("latitude", String(cityLatitude)); params.set("longitude", String(cityLongitude));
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
        return { item, request, offers: offers.filter(offer => coherentProduct(item.name, offer, request)) };
      }));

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
          const packs = request.unit && pack ? Math.max(1, Math.ceil((request.amount - 1e-9) / pack.amount)) : request.packs;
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
          <div className="cart-compare-lines">{store.lines.map((line, lineIndex) => <div key={line.item + lineIndex}><span><b>{line.item} · richiesti {line.requested}</b><small>{line.product}{[line.brand, line.size].filter(Boolean).length ? " · " + [line.brand, line.size].filter(Boolean).join(" · ") : ""}</small><small>{line.packs} confezion{line.packs === 1 ? "e" : "i"} · formato {packLabel(parsePack({ quantity: line.size.match(/\d+(?:[,.]\d+)?/)?.[0] ?? "", quantity_unit: line.size.match(/(?:kg|g|ml|cl|dl|l|pz)/i)?.[0] ?? "" }))} · totale effettivo {line.effective}</small>{line.unitPrice !== null && <small className="cart-compare-unit-price">{unitRate(line.unitPrice)} {line.unitLabel}</small>}{line.validUntil && <small>{line.validUntil}</small>}{line.url && <small><a href={line.url} target="_blank" rel="noreferrer">Apri il volantino ↗</a></small>}</span><b>{euro(line.lineTotal)}</b></div>)}</div>
          {index === 0 && complete && <div className="cart-compare-best">Prezzo totale più basso tra i carrelli completi trovati</div>}
        </article>;
      })}</div>
      <p className="cart-compare-disclaimer">Confrontiamo soltanto offerte compatibili con il prodotto e l'unità richiesta. Formati, quantità, tessere fedeltà e validità possono variare: verifica sempre le condizioni del volantino e del punto vendita.</p>
    </section>}
  </section>;
}
