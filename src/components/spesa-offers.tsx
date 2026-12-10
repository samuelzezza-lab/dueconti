"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Offer = Record<string, unknown>;

function firstValue(item: Offer, keys: string[]): unknown {
  for (const key of keys) {
    const value = item[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

function textValue(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  return "";
}

function euro(value: unknown): string {
  if (typeof value === "number") return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(value);
  const raw = textValue(value);
  if (!raw) return "Prezzo non disponibile";
  return raw.includes("€") ? raw : raw + " €";
}

function getOffers(payload: unknown): Offer[] {
  if (Array.isArray(payload)) return payload.filter((x): x is Offer => !!x && typeof x === "object");
  if (!payload || typeof payload !== "object") return [];
  const data = payload as Record<string, unknown>;
  for (const key of ["offers", "items", "results", "data"]) {
    const value = data[key];
    if (Array.isArray(value)) return value.filter((x): x is Offer => !!x && typeof x === "object");
  }
  return [];
}

export default function SpesaOffers({ city }: { city: string }) {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [sort, setSort] = useState("price");
  const [radius, setRadius] = useState("5");
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");

  const search = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ radius_km: radius, sort });
      if (city !== "Italia") params.set("city", city);
      if (submittedQuery.trim()) params.set("query", submittedQuery.trim());
      params.set("limit", "25");
      const response = await fetch(`/api/prezzi-vista/offers?${params.toString()}`);
      const raw = await response.text();
      let payload: unknown;
      try { payload = raw ? JSON.parse(raw) as unknown : {}; }
      catch { throw new Error(response.status === 404 ? "Collegamento alle offerte non pubblicato. Aggiorna la pagina tra poco." : `Il servizio offerte ha risposto in modo non valido (HTTP ${response.status}). Riprova.`); }
      if (!response.ok) {
        const body = payload && typeof payload === "object" ? payload as Record<string, unknown> : {};
        const nested = body.error && typeof body.error === "object" ? textValue((body.error as Record<string, unknown>).message) : textValue(body.error);
        throw new Error(nested || `Non è stato possibile caricare le offerte (HTTP ${response.status}).`);
      }
      setOffers(getOffers(payload));
      if (payload && typeof payload === "object") {
        const timestamp = (payload as Record<string, unknown>).updated_at;
        setUpdatedAt(textValue(timestamp));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore durante il caricamento.");
      setOffers([]);
    } finally {
      setLoading(false);
    }
  }, [city, radius, sort, submittedQuery]);

  useEffect(() => { void search(); }, [search]);

  const countLabel = useMemo(() => offers.length === 1 ? "1 offerta trovata" : `${offers.length} offerte mostrate`, [offers.length]);

  return <section className="main-feed pv-page">
    <div className="pv-heading">
      <div><div className="eyebrow-social">RISPARMIO QUOTIDIANO · DATI REALI</div><h1>La spesa, <em>senza spendere troppo.</em></h1><p>{city === "Italia" ? "Offerte attive nei volantini di tutta Italia." : `Offerte dei volantini attivi nella zona di ${city}.`}</p></div>
      <div className="pv-heading-tools"><span className="pv-city-label">📍 {city === "Italia" ? "Tutta Italia" : city}</span><span className="pv-live"><i/> Prezzi aggiornati</span></div>
    </div>
    <form className="pv-search" onSubmit={event => { event.preventDefault(); setSubmittedQuery(query); }}>
      <label className="pv-query"><span>⌕</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Cerca pasta, latte, caffè, detersivo..." aria-label="Cerca un prodotto"/></label>
      <label className="pv-filter"><small>RAGGIO</small><select value={radius} onChange={event => setRadius(event.target.value)}><option value="3">3 km</option><option value="5">5 km</option><option value="10">10 km</option><option value="15">15 km</option></select></label>
      <label className="pv-filter"><small>ORDINA</small><select value={sort} onChange={event => setSort(event.target.value)}><option value="price">Prezzo più basso</option><option value="nearest" disabled={city === "Italia"}>Più vicino</option></select></label>
      <button type="submit" disabled={loading}>{loading ? "Cerco..." : "Cerca offerte"}</button>
    </form>
    <div className="pv-results-head"><div><b>{loading ? "Sto cercando le offerte..." : countLabel}</b><small>Zona: {city === "Italia" ? "tutta Italia" : `${city} · entro ${radius} km` }</small></div><a href="https://www.prezzinvista.it/offerte/" target="_blank" rel="noreferrer">Tutte le offerte ↗</a></div>
    {error && <div className="pv-message pv-error">{error}<button onClick={() => void search()}>Riprova</button></div>}
    {!error && loading && <div className="pv-loading"><span/> Sto consultando i volantini di Prezzi in Vista…</div>}
    {!error && !loading && offers.length === 0 && <div className="pv-empty"><span>🛒</span><b>Nessuna offerta trovata</b><p>Prova un altro prodotto o amplia il raggio di ricerca. Non mostriamo prezzi inventati.</p></div>}
    <div className="pv-offer-grid">
      {offers.map((offer, index) => {
        const name = textValue(firstValue(offer, ["name", "product_name", "product", "title", "description"])) || "Prodotto in offerta";
        const brand = textValue(firstValue(offer, ["brand", "marca"]));
        const store = textValue(firstValue(offer, ["store", "chain_name", "chain", "retailer", "store_name", "supermarket"]));
        const price = firstValue(offer, ["price_eur", "price", "current_price", "offer_price"]);
        const oldPrice = firstValue(offer, ["previous_price_eur", "previous_price", "old_price", "was_price", "original_price"]);
        const unitValue = firstValue(offer, ["unit_price_eur", "unit_price", "price_per_unit", "unit_price_text"]);
        const unit = typeof unitValue === "number" ? `${euro(unitValue)}/${textValue(firstValue(offer, ["unit_price_per"])) || "unità"}` : textValue(unitValue);
        const size = textValue(firstValue(offer, ["size", "pack_size", "format", "quantity"]));
        const expiry = textValue(firstValue(offer, ["valid_until", "end_date", "expires_at", "validity_end"]));
        const distance = textValue(firstValue(offer, ["distance_km", "distance"]));
        const href = textValue(firstValue(offer, ["url", "offer_url", "page_url", "link"]));
        const image = textValue(firstValue(offer, ["image_url"]));
        const conditions = textValue(firstValue(offer, ["conditions"]));
        const doubt = textValue(firstValue(offer, ["price_doubt"]));
        return <article className="pv-offer-card" key={textValue(firstValue(offer, ["id", "offer_id"])) || index}>
          <div className="pv-card-top"><span>🛍️ {store || "Volantino"}</span><small>OFFERTA ATTIVA</small></div>
          {image && <img className="pv-product-image" src={image} alt="" loading="lazy" />}
          <h3>{name}</h3>
          {(brand || size) && <p className="pv-brand">{[brand, size].filter(Boolean).join(" · ")}</p>}
          <div className="pv-price-line"><b>{euro(price)}</b>{oldPrice !== undefined && <del>{euro(oldPrice)}</del>}</div>
          {unit && <div className="pv-unit">Prezzo unitario: {unit}</div>}
          {conditions && <div className="pv-condition">{conditions}</div>}
          {doubt && <div className="pv-condition pv-warning">Da verificare: {doubt}</div>}
          {offer.requires_loyalty_card === true && <div className="pv-condition">Richiede carta fedeltà</div>}
          <div className="pv-card-meta">{expiry && <span>Valida fino al {expiry}</span>}{distance && <span>{distance} km</span>}</div>
          {href ? <a href={href} target="_blank" rel="noreferrer">Vedi offerta su Prezzi in Vista ↗</a> : <a href="https://www.prezzinvista.it/offerte/" target="_blank" rel="noreferrer">Fonte: Prezzi in Vista ↗</a>}
        </article>;
      })}
    </div>
    <footer className="pv-source">Prezzi e offerte: <a href="https://www.prezzinvista.it/" target="_blank" rel="noreferrer">Prezzi in Vista</a>. Dati indicativi ricavati dai volantini ufficiali; verifica sempre le condizioni nel punto vendita.{updatedAt ? ` Ultimo aggiornamento: ${updatedAt}.` : ""}</footer>
  </section>;
}
