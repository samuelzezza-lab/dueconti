const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Strict-Transport-Security": "max-age=31536000",
  "Content-Security-Policy": "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self' mailto:; script-src 'self' https://unpkg.com; style-src 'self' 'unsafe-inline' https://unpkg.com https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https://unpkg.com https://*.tile.openstreetmap.org; connect-src 'self'; upgrade-insecure-requests",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(self)"
};

function secure(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

const json = (body, status = 200, headers = {}) => secure(new Response(JSON.stringify(body), {
  status,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=600, s-maxage=900",
    ...headers
  }
}));

const cleanText = (value, max = 180) => typeof value === "string"
  ? value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max)
  : "";

const safeExternalUrl = value => {
  if (typeof value !== "string" || value.length > 1500) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : "";
  } catch { return ""; }
};

const finite = (value, min, max) => {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) && number >= min && number <= max ? number : null;
};

function normalizeStore(item) {
  if (!item || typeof item !== "object" || !["node", "way", "relation"].includes(item.type)) return null;
  const point = item.type === "node" ? item : item.center;
  const lat = finite(point?.lat, -90, 90), lon = finite(point?.lon, -180, 180);
  if (lat === null || lon === null || !Number.isSafeInteger(Number(item.id))) return null;
  const tags = item.tags && typeof item.tags === "object" && !Array.isArray(item.tags) ? item.tags : {};
  return {
    id: item.type + "-" + Number(item.id),
    name: cleanText(tags.name || tags.brand || tags.operator || "Supermercato", 120),
    brand: cleanText(tags.brand || tags.operator || "", 100),
    type: cleanText(tags.shop || "supermarket", 40),
    lat, lon,
    address: [tags["addr:street"], tags["addr:housenumber"], tags["addr:city"]].map(v => cleanText(v, 100)).filter(Boolean).join(", ").slice(0, 250),
    opening_hours: cleanText(tags.opening_hours || "", 180),
    website: safeExternalUrl(tags.website || ""),
    osm_url: "https://www.openstreetmap.org/" + item.type + "/" + Number(item.id)
  };
}

function extractOffers(data) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return [];
  for (const key of ["offers", "results", "items", "data"]) {
    if (Array.isArray(data[key])) return data[key];
    if (data[key] && Array.isArray(data[key].offers)) return data[key].offers;
  }
  return [];
}

function normalizeOffer(item) {
  if (!item || typeof item !== "object" || Array.isArray(item)) return null;
  const out = {};
  const textFields = {
    name: 180, product_name: 180, title: 180, product: 180, description: 240,
    size: 80, format: 80, formatted_size: 80, brand: 100, marca: 100,
    chain: 100, retailer: 100, retailer_name: 100, store: 100, store_name: 100, supermarket: 100, brand_store: 100,
    address: 240, store_address: 240, retailer_address: 240, branch_address: 240, outlet_address: 240, store_location: 180, store_city: 100, municipality: 100, city: 100,
    valid_until: 60, end_date: 60, expires_at: 60, validity: 60, date_to: 60,
    category: 80, category_name: 80, department: 80, family: 80, product_category: 80
  };
  for (const [key, max] of Object.entries(textFields)) {
    if (typeof item[key] === "string") out[key] = cleanText(item[key], max);
  }
  for (const key of ["price_eur", "price", "offer_price", "current_price", "amount", "bestPrice"]) {
    const value = item[key];
    if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100000) out[key] = value;
    else if (typeof value === "string" && value.length <= 40 && /^[\s€$0-9.,]+$/.test(value)) out[key] = value.trim();
  }
  for (const key of ["url", "link", "source_url"]) {
    const url = safeExternalUrl(item[key]);
    if (url) out[key] = url;
  }
  return out;
}

async function nearbyStores(request) {
  const url = new URL(request.url);
  const rawLat = url.searchParams.get("lat"), rawLon = url.searchParams.get("lon");
  const lat = finite(rawLat, -90, 90), lon = finite(rawLon, -180, 180);
  const radius = Math.min(15000, Math.max(500, finite(url.searchParams.get("radius"), 500, 15000) || 5000));
  if (lat === null || lon === null) return json({ error: "invalid_coordinates", message: "Posizione non valida." }, 400, { "Cache-Control": "no-store" });

  const query = `[out:json][timeout:12];(nwr["shop"~"supermarket|hypermarket|convenience|discount|grocery"](around:${radius},${lat},${lon}););out center tags;`;
  const cache = caches.default;
  const cacheKey = new Request("https://spesafacile-cache.invalid/stores/" + lat.toFixed(3) + "/" + lon.toFixed(3) + "/" + radius);
  let stale = null;
  try { stale = await cache.match(cacheKey); } catch {}
  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.private.coffee/api/interpreter"
  ];
  for (const endpoint of [...endpoints, endpoints[0]]) {
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "Accept": "application/json" },
          body: "data=" + encodeURIComponent(query),
          signal: AbortSignal.timeout(8000)
        });
        if (!response.ok) continue;
        const data = await response.json();
        if (!data || !Array.isArray(data.elements)) continue;
        const stores = data.elements.slice(0, 500).map(normalizeStore).filter(Boolean);
        if (!stores.length && data.elements.length) continue;
        const retrievedAt = new Date().toISOString();
        const payload = { stores, count: stores.length, radius_m: radius, source: "OpenStreetMap", retrieved_at: retrievedAt, cached_at: Date.now() };
        if (stores.length) {\n          const result = json(payload, 200, { "Cache-Control": "public, max-age=86400, s-maxage=604800" });\n          try { await cache.put(cacheKey, result.clone()); } catch {}\n        }
        return json(payload, 200, { "Cache-Control": "no-store", "X-SpesaFacile-Store-Source": "live" });
      } catch {}\n  }\n  if (stale) {
    try {
      const previous = await stale.json();
      const stores = Array.isArray(previous.stores) ? previous.stores.map(s => {
        if (!s || typeof s !== "object") return null;
        const store = {
          id: cleanText(s.id, 80),
          name: cleanText(s.name, 120) || "Supermercato",
          brand: cleanText(s.brand, 100),
          type: cleanText(s.type, 40),
          address: cleanText(s.address, 250),
          opening_hours: cleanText(s.opening_hours, 180),
          lat: finite(s.lat, -90, 90),
          lon: finite(s.lon, -180, 180),
          osm_url: safeExternalUrl(s.osm_url)
        };
        return store.lat !== null && store.lon !== null ? store : null;
      }).filter(Boolean) : [];
      if (stores.length) return json({
        stores, count: stores.length, radius_m: radius, source: "OpenStreetMap",
        fallback: true, cached_at: Number(previous.cached_at) || null,
        retrieved_at: previous.retrieved_at || null,
        fallback_message: "Il servizio di ricerca non risponde: mostriamo gli ultimi punti vendita salvati, che potrebbero non essere aggiornati."
      }, 200, { "Cache-Control": "no-store", "X-SpesaFacile-Fallback": "1" });
    } catch {}
  }
  return json({ error: "stores_unavailable", message: "Il servizio dei punti vendita non risponde in questo momento. Riprova tra poco." }, 502, { "Cache-Control": "no-store" });
}

async function geocode(request) {
  const q = cleanText(new URL(request.url).searchParams.get("q") || "", 100);
  if (q.length < 2 || /[<>]/.test(q)) return json({ error: "invalid_query", message: "Inserisci una città o un indirizzo valido." }, 400, { "Cache-Control": "no-store" });
  try {
    const target = new URL("https://nominatim.openstreetmap.org/search");
    target.searchParams.set("q", q); target.searchParams.set("format", "jsonv2"); target.searchParams.set("limit", "1");
    const response = await fetch(target, { headers: { "Accept": "application/json", "User-Agent": "SpesaFacile/1.0 (location search)" }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error("upstream");
    const results = await response.json();
    if (!Array.isArray(results) || !results.length) return json({ error: "not_found", message: "Non abbiamo trovato questa località." }, 404, { "Cache-Control": "no-store" });
    const lat = finite(results[0]?.lat, -90, 90), lon = finite(results[0]?.lon, -180, 180);
    if (lat === null || lon === null) throw new Error("schema");
    return json({ lat, lon, label: cleanText(results[0].display_name, 240), source: "OpenStreetMap" }, 200, { "Cache-Control": "public, max-age=3600, s-maxage=86400" });
  } catch {
    return json({ error: "geocode_unavailable", message: "Ricerca della località non disponibile. Riprova." }, 502, { "Cache-Control": "no-store" });
  }
}

const OFFER_CACHE_TTL_SECONDS = 45 * 60;

function normalizeCachePart(value) {
  return cleanText(value, 80).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("it").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

async function offers(request) {
  const incoming = new URL(request.url);
  const query = cleanText(incoming.searchParams.get("query") || "", 70);
  const city = cleanText(incoming.searchParams.get("city") || "", 60);
  if (query.length < 2 || /[<>]/.test(query + city)) return json({ error: "invalid_parameters", message: "Inserisci un prodotto e, se vuoi, una città valida." }, 400, { "Cache-Control": "no-store" });

  const normalizedQuery = normalizeCachePart(query);
  const normalizedCity = normalizeCachePart(city) || "__generico__";
  const cacheKey = new Request("https://spesafacile-cache.invalid/offers/" +
    encodeURIComponent(normalizedQuery) + "/" + encodeURIComponent(normalizedCity));
  const cache = caches.default;
  let cachedResponse = null;
  try {
    cachedResponse = await cache.match(cacheKey);
    if (cachedResponse) {
      const storedAt = Number(cachedResponse.headers.get("X-SpesaFacile-Cached-At"));
      const ageSeconds = Number.isFinite(storedAt) && storedAt > 0 ? (Date.now() - storedAt) / 1000 : Infinity;
      if (ageSeconds >= 0 && ageSeconds < OFFER_CACHE_TTL_SECONDS) {
        const payload = await cachedResponse.clone().json();
        return json({ ...payload, cache_hit: true, cache_age_seconds: Math.floor(ageSeconds) }, 200, {
          "Cache-Control": "no-store", "X-SpesaFacile-Cache": "HIT"
        });
      }
      await cache.delete(cacheKey);
      cachedResponse = null;
    }
  } catch {
    cachedResponse = null;
  }

  const upstream = new URL("https://www.prezzinvista.it/api/v1/offers");
  upstream.searchParams.set("query", query);
  if (city) upstream.searchParams.set("city", city);
  upstream.searchParams.set("sort", "price");
  upstream.searchParams.set("limit", "25");

  try {
    const response = await fetch(upstream.toString(), {
      headers: { "Accept": "application/json", "User-Agent": "SpesaFacile/1.0 (Italian grocery price comparison)" },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) {
      return json({ error: "source_unavailable", message: response.status === 429
        ? "Troppe ricerche in poco tempo. Riprova tra un minuto."
        : "La fonte delle offerte non è momentaneamente disponibile. Riprova più tardi." },
        response.status === 429 ? 429 : 502, { "Cache-Control": "no-store" });
    }
    const data = await response.json();
    if (!data || (typeof data !== "object")) throw new Error("schema");
    const rawOffers = extractOffers(data);
    const normalized = rawOffers.slice(0, 100).map(normalizeOffer).filter(Boolean);
    const typical = data?.typical_price && typeof data.typical_price === "object"
      ? { price_eur: finite(data.typical_price.price_eur, 0, 100000), per: cleanText(data.typical_price.per, 30) } : null;
    const payload = {
      offers: normalized, total: normalized.length, source: "Prezzi in Vista",
      city: city || "Ricerca generica",
      ...(typical?.price_eur !== null && typical?.price_eur !== undefined ? { typical_price: typical } : {}),
      retrieved_at: new Date().toISOString()
    };
    const storedAt = Date.now();
    const cacheResponse = json(payload, 200, {
      "Cache-Control": "public, max-age=" + OFFER_CACHE_TTL_SECONDS,
      "X-SpesaFacile-Cached-At": String(storedAt)
    });
    try { await cache.put(cacheKey, cacheResponse.clone()); } catch {}
    return json(payload, 200, { "Cache-Control": "no-store", "X-SpesaFacile-Cache": "MISS" });
  } catch {
    return json({ error: "source_unavailable", message: "Non è stato possibile recuperare le offerte. Riprova più tardi." }, 502, { "Cache-Control": "no-store" });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    let response;
    if (url.pathname === "/api/stores" && request.method === "GET") response = await nearbyStores(request);
    else if (url.pathname === "/api/geocode" && request.method === "GET") response = await geocode(request);
    else if (url.pathname === "/api/offers") {
      if (request.method !== "GET") response = json({ error: "method_not_allowed" }, 405, { "Allow": "GET", "Cache-Control": "no-store" });
      else response = await offers(request);
    } else if (url.pathname.startsWith("/api/")) response = json({ error: "not_found" }, 404, { "Cache-Control": "no-store" });
    else response = await env.ASSETS.fetch(request);
    return secure(response);
  }
};
