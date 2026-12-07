const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Strict-Transport-Security": "max-age=31536000",
  "Content-Security-Policy": "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self' mailto:; script-src 'self' https://unpkg.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://unpkg.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https://unpkg.com https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://*.tile.openstreetmap.org; connect-src 'self'; upgrade-insecure-requests",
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
    nome: 180, titolo: 180, brand: 100, marca: 100,
    size: 100, format: 100, formatted_size: 100, formato: 100, quantita: 80, quantity: 80, quantity_description: 120, unit: 30, unita: 30,
    chain: 100, retailer: 100, retailer_name: 100, store: 100, store_name: 100, supermarket: 100, insegna: 100, supermercato: 100, brand_store: 100,
    address: 240, store_address: 240, retailer_address: 240, branch_address: 240, outlet_address: 240, store_location: 180, store_city: 100, municipality: 100, city: 100,
    valid_until: 60, end_date: 60, expires_at: 60, validity: 60, date_to: 60, validita: 100, scadenza: 60,
    conditions: 240, condition: 240, condizioni: 240, loyalty_card: 120, card_required: 80, offer_conditions: 240, promo_label: 120, offer_type: 60,
    unit_price_label: 50, unit_label: 50, price_per_unit: 50, prezzo_unitario_label: 50,
    category: 80, category_name: 80, department: 80, family: 80, product_category: 80
  };
  for (const [key, max] of Object.entries(textFields)) {
    const value = item[key];
    if (typeof value === "string" || typeof value === "number") out[key] = cleanText(String(value), max);
    else if (Array.isArray(value) && ["conditions", "condizioni", "offer_conditions"].includes(key)) out[key] = value.slice(0, 8).map(x => cleanText(String(x), 80)).filter(Boolean);
  }
  const numericFields = ["price_eur","price","prezzo","offer_price","current_price","amount","bestPrice","price_without_discount","original_price","previous_price","was_price","prezzo_precedente","prezzoPrecedente","prezzo_originale","unit_price","prezzo_unitario","prezzoUnitario"];
  for (const key of numericFields) {
    const value = item[key];
    if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100000) out[key] = value;
    else if (typeof value === "string" && value.length <= 40 && (/^[\s€$0-9.,]+$/.test(value) || (["unit_price","prezzo_unitario","prezzoUnitario"].includes(key) && /(?:\/kg|\/l|\/pz|€\/kg|€\/l|€\/pz|al kg|al litro)/i.test(value)))) out[key] = value.trim();
  }
  for (const key of ["loyalty_card", "card_required"]) if (typeof item[key] === "boolean") out[key] = item[key];
  for (const key of ["max_quantity", "max_pieces", "max_pezzi", "minimum_purchase", "discount_percent"]) { const value = Number(item[key]); if (Number.isFinite(value) && value >= 0 && value <= 100000) out[key] = value; }
  for (const key of ["url", "link", "source_url"]) {
    const url = safeExternalUrl(item[key]);
    if (url) out[key] = url;
  }
  // Canonical aliases keep the upstream PrezziInVista vocabulary available to all clients.
  out.name = out.name || out.product_name || out.title || out.nome || out.titolo || "";
  out.title = out.title || out.titolo || out.name;
  out.brand = out.brand || out.marca || "";
  out.store = out.store || out.supermarket || out.insegna || out.supermercato || out.chain || out.retailer || "";
  out.size = out.size || out.format || out.formato || out.quantity_description || out.quantita || "";
  out.price_eur = out.price_eur ?? out.price ?? out.prezzo ?? out.offer_price ?? out.current_price ?? out.amount ?? out.bestPrice ?? null;
  out.price_without_discount = out.price_without_discount ?? out.prezzo_precedente ?? out.prezzo_originale ?? out.previous_price ?? out.original_price ?? out.was_price ?? null;
  out.unit_price = out.unit_price ?? out.prezzo_unitario ?? out.prezzoUnitario ?? null;
  out.conditions = out.conditions ?? out.condizioni ?? out.offer_conditions ?? ((out.loyalty_card === true || out.card_required === true) ? "Carta fedeltà richiesta" : null);
  out.valid_until = out.valid_until || out.validita || out.scadenza || out.end_date || out.expires_at || null;
  return out;
}

const STORE_CACHE_TTL_SECONDS = 12 * 60 * 60;

function storeCacheKey(lat, lon, radius, city) {
  const locality = normalizeCachePart(city || "");
  const zone = locality ? "city/" + encodeURIComponent(locality) + "/" + lat.toFixed(2) + "/" + lon.toFixed(2) : "coords/" + lat.toFixed(2) + "/" + lon.toFixed(2);
  return new Request("https://spesafacile-cache.invalid/stores/" + zone + "/" + radius);
}

function normalizeGoogleStore(place) {
  if (!place || typeof place !== "object") return null;
  const lat = finite(place.location?.latitude, -90, 90);
  const lon = finite(place.location?.longitude, -180, 180);
  if (lat === null || lon === null) return null;
  const name = cleanText(place.displayName?.text || "", 120);
  if (!name) return null;
  const types = Array.isArray(place.types) ? place.types.map(x => cleanText(x, 50)).filter(Boolean) : [];
  const type = cleanText(place.primaryType || types.find(x => /supermarket|grocery|food|convenience_store/i.test(x)) || "supermarket", 50);
  return {
    id: cleanText(place.id || "google-" + lat.toFixed(5) + "-" + lon.toFixed(5), 160),
    name,
    brand: name,
    type,
    lat, lon,
    address: cleanText(place.formattedAddress || "", 250),
    opening_hours: "",
    osm_url: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(lat + "," + lon),
    source: "Google Places"
  };
}

function normalizeCachedStore(s) {
  if (!s || typeof s !== "object") return null;
  const lat = finite(s.lat, -90, 90), lon = finite(s.lon, -180, 180);
  if (lat === null || lon === null) return null;
  return {
    id: cleanText(s.id, 160), name: cleanText(s.name, 120) || "Supermercato",
    brand: cleanText(s.brand, 100), type: cleanText(s.type, 50),
    address: cleanText(s.address, 250), opening_hours: cleanText(s.opening_hours, 180),
    lat, lon, osm_url: safeExternalUrl(s.osm_url), source: cleanText(s.source, 40)
  };
}

async function fetchGoogleStores(env, lat, lon, radius, city) {
  const apiKey = typeof env?.GOOGLE_MAPS_API_KEY === "string" && env.GOOGLE_MAPS_API_KEY.trim() ? env.GOOGLE_MAPS_API_KEY.trim() : (typeof env?.GOOGLE_PLACES_API_KEY === "string" ? env.GOOGLE_PLACES_API_KEY.trim() : "");
  if (!apiKey) return null;

  // Places Text Search limita ogni singola richiesta a 20 risultati.
  // Più ricerche mirate consentono di raccogliere fino a 100 punti vendita distinti.
  const area = city ? " a " + city : "";
  const queries = [
    "supermercati" + area,
    "discount alimentari" + area,
    "ipermercati" + area,
    "minimarket" + area,
    "negozi di alimentari" + area
  ];

  try {
    const results = await Promise.allSettled(queries.map(async textQuery => {
      const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location,places.primaryType,places.types"
        },
        body: JSON.stringify({
          textQuery,
          maxResultCount: 20,
          languageCode: "it",
          regionCode: "IT",
          locationBias: { circle: { center: { latitude: lat, longitude: lon }, radius } }
        }),
        signal: AbortSignal.timeout(9000)
      });
      if (!response.ok) return [];
      const data = await response.json();
      return Array.isArray(data?.places) ? data.places.map(normalizeGoogleStore).filter(Boolean) : [];
    }));

    const unique = new Map();
    for (const result of results) {
      if (result.status !== "fulfilled") continue;
      for (const store of result.value) {
        const key = store.id || (store.lat.toFixed(5) + "," + store.lon.toFixed(5));
        if (!unique.has(key)) unique.set(key, store);
      }
    }
    return [...unique.values()].slice(0, 100);
  } catch { return null; }
}

async function fetchOsmStores(lat, lon, radius) {
  const query = "[out:json][timeout:12];(nwr[\"shop\"~\"supermarket|hypermarket|convenience|discount|grocery\"](around:" + radius + "," + lat + "," + lon + "););out center tags;";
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
      const stores = data.elements.slice(0, 500).map(normalizeStore).filter(Boolean)
        .map(store => ({ ...store, source: "OpenStreetMap" }));
      if (stores.length) return stores;
      if (data.elements.length === 0) return [];
    } catch {}
  }
  return null;
}

async function nearbyStores(request, env) {
  const url = new URL(request.url);
  const lat = finite(url.searchParams.get("lat"), -90, 90);
  const lon = finite(url.searchParams.get("lon"), -180, 180);
  const radius = Math.min(15000, Math.max(500, finite(url.searchParams.get("radius"), 500, 15000) || 5000));
  const city = cleanText(url.searchParams.get("city") || "", 100);
  if (lat === null || lon === null) return json({ error: "invalid_coordinates", message: "Posizione non valida." }, 400, { "Cache-Control": "no-store" });

  const cache = caches.default;
  const cacheKey = storeCacheKey(lat, lon, radius, city);
  let stale = null;
  try { stale = await cache.match(cacheKey); } catch {}
  if (stale) {
    try {
      const previous = await stale.clone().json();
      const age = Date.now() - Number(previous.cached_at || 0);
      if (age >= 0 && age < STORE_CACHE_TTL_SECONDS * 1000 && Array.isArray(previous.stores) && previous.stores.length) {
        return json({ ...previous, cache_hit: true, cache_age_seconds: Math.floor(age / 1000) }, 200, {
          "Cache-Control": "no-store", "X-SpesaFacile-Store-Cache": "HIT"
        });
      }
    } catch {}
  }

  const googleStores = await fetchGoogleStores(env, lat, lon, radius, city);
  if (googleStores?.length) {
    const payload = {
      stores: googleStores.slice(0, 100), count: Math.min(googleStores.length, 100),
      radius_m: radius, source: "Google Places", retrieved_at: new Date().toISOString(), cached_at: Date.now()
    };
    try {
      await cache.put(cacheKey, json(payload, 200, { "Cache-Control": "public, max-age=604800" }).clone());
    } catch {}
    return json(payload, 200, { "Cache-Control": "no-store", "X-SpesaFacile-Store-Source": "Google Places" });
  }

  const osmStores = await fetchOsmStores(lat, lon, radius);
  if (osmStores?.length) {
    const payload = {
      stores: osmStores.slice(0, 500), count: Math.min(osmStores.length, 500),
      radius_m: radius, source: "OpenStreetMap", fallback: true,
      retrieved_at: new Date().toISOString(), cached_at: Date.now()
    };
    try {
      await cache.put(cacheKey, json(payload, 200, { "Cache-Control": "public, max-age=604800" }).clone());
    } catch {}
    return json(payload, 200, { "Cache-Control": "no-store", "X-SpesaFacile-Store-Source": "OpenStreetMap" });
  }

  if (stale) {
    try {
      const previous = await stale.json();
      const stores = Array.isArray(previous.stores) ? previous.stores.map(normalizeCachedStore).filter(Boolean) : [];
      if (stores.length) return json({
        ...previous, stores, count: stores.length, fallback: true,
        cached_at: Number(previous.cached_at) || null,
        fallback_message: "Mostriamo gli ultimi punti vendita disponibili."
      }, 200, { "Cache-Control": "no-store", "X-SpesaFacile-Fallback": "1" });
    } catch {}
  }
  return json({ stores: [], count: 0, radius_m: radius, source: "none", fallback: true }, 200, {
    "Cache-Control": "no-store", "X-SpesaFacile-Fallback": "1"
  });
}


const BRAND_STORE_CACHE_TTL_SECONDS = 45 * 60;

function normalizeBrandMatch(value) {
  return normalizeCachePart(value).replace(/\b(s\.?r\.?l\.?|s\.?p\.?a\.?|italia|italy)\b/g, " ").replace(/\s+/g, " ").trim();
}

function brandStoreMatches(store, requestedBrand) {
  const wanted = normalizeBrandMatch(requestedBrand);
  if (!wanted) return false;
  const candidates = [store.brand, store.name].map(normalizeBrandMatch).filter(Boolean);
  return candidates.some(candidate => candidate.includes(wanted));
}

function brandStoreCacheKey(brand, city) {
  return new Request("https://spesafacile-cache.invalid/stores-by-brand-v6/" +
    encodeURIComponent(normalizeCachePart(city)) + "/" +
    encodeURIComponent(normalizeBrandMatch(brand)));
}

async function fetchOsmBrandStores(lat, lon, radius, brand) {
  const escaped = brand.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
  const query = '[out:json][timeout:20];(nwr["shop"~"supermarket|hypermarket|convenience|discount|grocery",i]["name"~"' + escaped + '",i](around:' + radius + ',' + lat + ',' + lon + ');nwr["shop"~"supermarket|hypermarket|convenience|discount|grocery",i]["brand"~"' + escaped + '",i](around:' + radius + ',' + lat + ',' + lon + ');nwr["shop"~"supermarket|hypermarket|convenience|discount|grocery",i]["operator"~"' + escaped + '",i](around:' + radius + ',' + lat + ',' + lon + '););out center tags;';
  const endpoints = ["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter","https://overpass.private.coffee/api/interpreter"];
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8","Accept":"application/json"},body:"data="+encodeURIComponent(query),signal:AbortSignal.timeout(12000)});
      if(!response.ok)continue;
      const data=await response.json();
      if(!Array.isArray(data?.elements))continue;
      const stores=data.elements.map(normalizeStore).filter(Boolean).filter(store=>brandStoreMatches(store,brand)).map(store=>({...store,source:"OpenStreetMap"}));
      const unique=new Map();
      for(const store of stores){const identity=store.id||[store.lat.toFixed(5),store.lon.toFixed(5),normalizeCachePart(store.address)].join("|");if(!unique.has(identity))unique.set(identity,store);}
      return [...unique.values()];
    }catch{}
  }
  return null;
}

async function storesByBrand(request, env) {
  const url = new URL(request.url);
  const brand = cleanText(url.searchParams.get("brand") || "", 80);
  const city = cleanText(url.searchParams.get("city") || "", 100);
  const lat = finite(url.searchParams.get("lat"), -90, 90);
  const lon = finite(url.searchParams.get("lon"), -180, 180);
  const radius = Math.min(50000, Math.max(2000, finite(url.searchParams.get("radius"), 2000, 50000) || 50000));
  const coordinateMatch = city.match(/^(-?\d{1,2}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)$/);
  const centerLat = lat ?? (coordinateMatch ? finite(coordinateMatch[1], -90, 90) : null);
  const centerLon = lon ?? (coordinateMatch ? finite(coordinateMatch[2], -180, 180) : null);
  const coordinateSearch = centerLat !== null && centerLon !== null;
  const locality = coordinateMatch ? "" : city;
  const fallbackUrl = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent((brand + " " + city).trim());
  if (brand.length < 2 || city.length < 2 || !/^[\p{L}\p{N}\s&.'’-]{2,80}$/u.test(brand) || /[<>]/.test(city)) {
    return json({ error: "invalid_search", message: "Inserisci un'insegna e una città valide." }, 400, { "Cache-Control": "no-store" });
  }
  const key = brandStoreCacheKey(brand, city + "|" + radius);
  const cache = caches.default;
  try {
    const cached = await cache.match(key);
    if (cached) {
      const payload = await cached.json();
      const age = Date.now() - Number(payload.cached_at || 0);
      if (age >= 0 && age < BRAND_STORE_CACHE_TTL_SECONDS * 1000 && Array.isArray(payload.stores)) {
        return json({ ...payload, cache_hit: true, cache_age_seconds: Math.floor(age / 1000) }, 200, { "Cache-Control": "no-store", "X-SpesaPrezzo-Store-Cache": "HIT" });
      }
    }
  } catch {}
  const apiKey = typeof env?.GOOGLE_MAPS_API_KEY === "string" && env.GOOGLE_MAPS_API_KEY.trim()
    ? env.GOOGLE_MAPS_API_KEY.trim()
    : (typeof env?.GOOGLE_PLACES_API_KEY === "string" ? env.GOOGLE_PLACES_API_KEY.trim() : "");
  const unique = new Map();
  const googleIssues = [];
  let googlePages = 0;
  let googleResults = 0;
  if (apiKey) {
    const area = locality ? " " + locality : "";
    const queries = [...new Set([
      (brand + area).trim(),
      (brand + " supermercati" + area).trim(),
      (brand + " discount" + area).trim(),
      (brand + " punti vendita" + area).trim()
    ])];
    const pages = await Promise.allSettled(queries.map(async textQuery => {
      const found = [];
      let pageToken = "";
      for (let page = 0; page < 3; page++) {
        const body = { textQuery, languageCode: "it", regionCode: "IT", pageSize: 20, rankPreference: "DISTANCE" };
        if (coordinateSearch) body.locationBias = { circle: { center: { latitude: centerLat, longitude: centerLon }, radius: Math.min(50000, radius) } };
        if (pageToken) body.pageToken = pageToken;
        let response;
        let data = {};
        try {
          response = await fetch("https://places.googleapis.com/v1/places:searchText", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Goog-Api-Key": apiKey,
              "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location,places.primaryType,places.types,places.googleMapsUri,nextPageToken"
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(10000)
          });
          data = await response.json().catch(() => ({}));
        } catch {
          googleIssues.push({ status: "NETWORK_ERROR", http_status: 0, message: "Connessione a Google Places non riuscita." });
          break;
        }
        googlePages++;
        if (!response.ok || data?.error) {
          const rawStatus = cleanText(data?.error?.status || data?.status || "", 60).toUpperCase();
          const status = rawStatus === "RESOURCE_EXHAUSTED" || response.status === 429
            ? "OVER_QUERY_LIMIT"
            : rawStatus === "PERMISSION_DENIED" || rawStatus === "REQUEST_DENIED" || response.status === 401 || response.status === 403
              ? "REQUEST_DENIED"
              : rawStatus || (response.status >= 500 ? "GOOGLE_UNAVAILABLE" : "HTTP_ERROR");
          googleIssues.push({ status, http_status: response.status, message: cleanText(data?.error?.message || "", 180) });
          break;
        }
        const places = Array.isArray(data?.places) ? data.places : [];
        found.push(...places);
        pageToken = cleanText(data?.nextPageToken || "", 500);
        if (!pageToken) break;
      }
      return found;
    }));
    for (const result of pages) {
      if (result.status !== "fulfilled") {
        googleIssues.push({ status: "NETWORK_ERROR", http_status: 0, message: "Connessione a Google Places non riuscita." });
        continue;
      }
      for (const place of result.value) {
        const latValue = finite(place?.location?.latitude, -90, 90);
        const lonValue = finite(place?.location?.longitude, -180, 180);
        const name = cleanText(place?.displayName?.text || "", 120);
        const placeTypes = [place?.primaryType, ...(Array.isArray(place?.types) ? place.types : [])]
          .filter(Boolean).join(" ").toLocaleLowerCase("it");
        if (latValue === null || lonValue === null || !name ||
            /electric_vehicle|charging_station|gas_station|parking/i.test(placeTypes) ||
            !brandStoreMatches({ name, brand: place?.brand?.text || "" }, brand)) continue;
        const address = cleanText(place?.formattedAddress || "", 250);
        const store = {
          id: cleanText(place?.id || "", 160), name, brand,
          type: cleanText(place?.primaryType || "supermarket", 50),
          address, lat: latValue, lon: lonValue,
          googleMapsUri: safeExternalUrl(place?.googleMapsUri) || fallbackUrl,
          source: "Google Places"
        };
        const identity = store.id
          ? "place:" + store.id
          : [store.lat.toFixed(5), store.lon.toFixed(5), normalizeCachePart(address)].join("|");
        if (!unique.has(identity)) unique.set(identity, store);
      }
    }
    googleResults = [...unique.values()].filter(store => store.source === "Google Places").length;
  }
  const googleStatus = !apiKey ? "API_KEY_MISSING"
    : googleResults ? (googleIssues.length ? "PARTIAL_RESULTS" : "OK")
      : googleIssues[0]?.status || "ZERO_RESULTS";
  let source = googleResults ? "Google Places" : "OpenStreetMap";
  if (coordinateSearch) {
    const osmStores = await fetchOsmBrandStores(centerLat, centerLon, radius, brand);
    if (osmStores?.length) {
      for (const store of osmStores) {
        const locationIdentity = [store.lat.toFixed(5), store.lon.toFixed(5), normalizeCachePart(store.address)].join("|");
        const alreadyFromGoogle = [...unique.values()].some(existing =>
          existing.source === "Google Places" &&
          [existing.lat.toFixed(5), existing.lon.toFixed(5), normalizeCachePart(existing.address)].join("|") === locationIdentity
        );
        if (alreadyFromGoogle) continue;
        if (!unique.has(locationIdentity)) unique.set(locationIdentity, store);
      }
      if ([...unique.values()].some(store => store.source === "OpenStreetMap")) {
        source = googleResults ? "Google Places + OpenStreetMap" : "OpenStreetMap";
      }
    }
  }
  let stores = [...unique.values()];
  if (!stores.length) {
    return json({
      stores: [], count: 0, brand, city, source: apiKey ? "Google Places / OpenStreetMap" : "OpenStreetMap",
      fallback: true, fallback_url: fallbackUrl, google_status: googleStatus,
      google_http_status: googleIssues[0]?.http_status || null, google_error_status: googleIssues[0]?.status || null, google_error_message: googleIssues[0]?.message || "", google_pages: googlePages
    }, 200, { "Cache-Control": "no-store", "X-SpesaPrezzo-Fallback": "1" });
  }
  if (coordinateSearch) stores = stores.filter(store => {
    const dLat = (store.lat - centerLat) * Math.PI / 180, dLon = (store.lon - centerLon) * Math.PI / 180;
    const a = Math.sin(dLat/2)**2 + Math.cos(centerLat*Math.PI/180)*Math.cos(store.lat*Math.PI/180)*Math.sin(dLon/2)**2;
    return 6371 * 2 * Math.asin(Math.sqrt(a)) <= radius / 1000;
  });
  stores.sort((a,b)=>{
    if(!coordinateSearch)return a.name.localeCompare(b.name,"it");
    const dist=s=>{const p=Math.PI/180,d1=(s.lat-centerLat)*p,d2=(s.lon-centerLon)*p,x=Math.sin(d1/2)**2+Math.cos(centerLat*p)*Math.cos(s.lat*p)*Math.sin(d2/2)**2;return 12742*Math.asin(Math.sqrt(x));};
    return dist(a)-dist(b);
  });
  const payload = {
    stores, count: stores.length, brand, city, source, google_status: googleStatus,
    google_http_status: googleIssues[0]?.http_status || null, google_error_status: googleIssues[0]?.status || null, google_error_message: googleIssues[0]?.message || "", google_pages: googlePages,
    retrieved_at: new Date().toISOString(), cached_at: Date.now(), radius_m: radius
  };
  try { await cache.put(key, json(payload, 200, { "Cache-Control": "public, max-age=2700" }).clone()); } catch {}
  return json(payload, 200, { "Cache-Control": "no-store", "X-SpesaPrezzo-Store-Source": source });
}
function requestLocation(request) {
  const cf = request.cf || {};
  const city = cleanText(cf.city || "", 60);
  return json({ city, region: cleanText(cf.region || "", 60), country: cleanText(cf.country || "", 2), postalCode: cleanText(cf.postalCode || "", 12), source: city ? "cloudflare-ip" : "unavailable" }, 200, { "Cache-Control": "private, no-store" });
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


async function reverseGeocode(request){const url=new URL(request.url);const lat=finite(url.searchParams.get("lat"),-90,90),lon=finite(url.searchParams.get("lon"),-180,180);if(lat===null||lon===null)return json({error:"invalid_coordinates"},400,{"Cache-Control":"no-store"});try{const target=new URL("https://nominatim.openstreetmap.org/reverse");target.searchParams.set("lat",String(lat));target.searchParams.set("lon",String(lon));target.searchParams.set("format","jsonv2");target.searchParams.set("zoom","10");const response=await fetch(target,{headers:{"Accept":"application/json","User-Agent":"SpesaFacile/1.0 (nearby grocery discovery)"},signal:AbortSignal.timeout(7000)});if(!response.ok)throw new Error("upstream");const data=await response.json(),address=data?.address||{};const city=cleanText(address.city||address.town||address.village||address.municipality||address.county||"",60);if(!city)throw new Error("no_city");return json({city,label:cleanText(data.display_name||city,240)},200,{"Cache-Control":"public, max-age=3600, s-maxage=86400"})}catch{return json({error:"reverse_geocode_unavailable"},502,{"Cache-Control":"no-store"})}}

async function geocodeSuggest(request) {
  const q = cleanText(new URL(request.url).searchParams.get("q") || "", 100);
  if (q.length < 3 || /[<>]/.test(q)) return json({ suggestions: [] }, 200, { "Cache-Control": "no-store" });
  try {
    const target = new URL("https://photon.komoot.io/api/");
    target.searchParams.set("q", q); target.searchParams.set("limit", "6"); target.searchParams.set("lang", "it");
    const response = await fetch(target, { headers: { "Accept": "application/json", "User-Agent": "SpesaFacile/1.0 (location suggestions)" }, signal: AbortSignal.timeout(7000) });
    if (!response.ok) throw new Error("upstream");
    const data = await response.json();
    const suggestions = (Array.isArray(data?.features) ? data.features : []).map(feature => {
      const coords = feature?.geometry?.coordinates || [];
      const lon = finite(coords[0], -180, 180), lat = finite(coords[1], -90, 90);
      const p = feature?.properties || {};
      const label = cleanText([p.name,p.street,p.housenumber,p.postcode,p.city||p.locality||p.town||p.village,p.state].filter(Boolean).join(", "),240);
      return lat === null || lon === null || !label ? null : { lat, lon, label };
    }).filter(Boolean);
    return json({ suggestions }, 200, { "Cache-Control": "public, max-age=300, s-maxage=900" });
  } catch {
    return json({ suggestions: [] }, 200, { "Cache-Control": "no-store" });
  }
}

const OFFER_CACHE_TTL_SECONDS = 45 * 60;

function normalizeCachePart(value) {
  return cleanText(value, 80).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("it").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}


const OPEN_PRICES_CACHE_TTL_SECONDS = 12 * 60 * 60;
const OPEN_PRICES_MAX_AGE_DAYS = 365;

const OPEN_PRICES_CATEGORY_TAGS = {
  latte: "en:milks", pasta: "en:pastas", olio: "en:olive-oils",
  riso: "en:rices", uova: "en:eggs", pane: "en:breads",
  mele: "en:apples", mela: "en:apples", banana: "en:bananas",
  banane: "en:bananas", acqua: "en:waters", yogurt: "en:yogurts",
  burro: "en:butters", pomodori: "en:tomatoes", patate: "en:potatoes",
  caffe: "en:coffees", formaggio: "en:cheeses", arance: "en:oranges",
  uva: "en:grapes", pere: "en:pears", fragole: "en:strawberries",
  carote: "en:carrots", insalata: "en:lettuces"
};

function openPriceFormat(item, product) {
  const quantityText = cleanText(item.product_quantity || product.product_quantity || "", 80);
  if (quantityText) return quantityText;
  const amount = finite(item.product_product_quantity ?? product.product_quantity, 0.001, 1000000);
  const unit = cleanText(item.product_product_quantity_unit || product.product_quantity_unit || "", 20);
  if (amount !== null && unit) return String(amount).replace(/\.0+$/, "") + " " + unit;
  return "";
}

function openPriceUnitInfo(price, pricePer, format) {
  const basis = String(pricePer || "").toUpperCase();
  if (basis === "KILOGRAM") return { amount: price, label: "€/kg" };
  if (basis === "LITER") return { amount: price, label: "€/l" };
  if (basis === "GRAM") return { amount: price * 1000, label: "€/kg" };
  if (basis === "MILLILITER") return { amount: price * 1000, label: "€/l" };
  if (basis !== "UNIT" || !format) return null;
  const normalized = String(format).toLowerCase().replace(",", ".").replace(/×/g, "x");
  const pieces = normalized.match(/(\\d+(?:\\.\\d+)?)\\s*(?:pezzi?|pz|unit[aà])\\b/i);
  if (pieces && Number(pieces[1]) > 0) return { amount: price / Number(pieces[1]), label: "€/pz" };
  let match = normalized.match(/(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\.\d+)?)\s*(kg|g|l|lt|ml)\b/i);
  let quantity, unit;
  if (match) { quantity = Number(match[1]) * Number(match[2]); unit = match[3].toLowerCase(); }
  else {
    match = normalized.match(/(\d+(?:\.\d+)?)\s*(kg|g|l|lt|ml)\b/i);
    if (!match) return null;
    quantity = Number(match[1]); unit = match[2].toLowerCase();
  }
  if (!Number.isFinite(quantity) || quantity <= 0) return null;
  if (unit === "g") { quantity /= 1000; unit = "kg"; }
  if (unit === "ml") { quantity /= 1000; unit = "l"; }
  if (unit === "lt") unit = "l";
  if (unit !== "kg" && unit !== "l") return null;
  return { amount: price / quantity, label: unit === "kg" ? "€/kg" : "€/l" };
}

function isOpenPriceNameMatch(productName, query) {
  const name = normalizeCachePart(productName), wanted = normalizeCachePart(query);
  if (!name || !wanted || !name.includes(wanted)) return false;
  const nonFood = /\b(tazzin[ae]|tazze|bicchier[ei]|ciotol[ae]|scodelle|piatt[io]|stoviglie|posate|vasi|contenitori|decorazioni|tovagli[ae]|profum[oi]|detergenti|shampoo|saponi|creme|cosmetici|candela|candele|diffusori|accessori|macchina da caffe|moka)\b/;
  if (nonFood.test(name)) return false;
  if (/\b(aranciata|bibita|gassata|soft drink|soda|succo|nettare)\b/.test(name) && /\b(arance|arancia)\b/.test(wanted)) return false;
  if (/\b(color[ei]?|colore|polvere|malva)\b/.test(name) && /\buva\b/.test(wanted)) return false;
  if (/\b(gusto|aroma|profumo)\s+(di\s+)?(uva|arancia|arance|caffe)\b/.test(name)) return false;
  return true;
}

function normalizeOpenPrice(item, expectedType, query) {
  if (!item || typeof item !== "object" || Array.isArray(item)) return null;
  const price = finite(item.price, 0.01, 100000);
  const originalPrice = finite(item.price_without_discount, 0, 100000);
  const currency = cleanText(item.currency, 8).toUpperCase();
  const date = cleanText(item.date, 10);
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(date + "T00:00:00Z") : NaN;
  const now = Date.now();
  if (price === null || currency !== "EUR" ||
      !Number.isFinite(parsedDate) || parsedDate > now ||
      parsedDate < now - OPEN_PRICES_MAX_AGE_DAYS * 86400000 ||
      (item.type && item.type !== expectedType) ||
      (item.duplicate_of !== null && item.duplicate_of !== undefined)) return null;

  const product = item.product && typeof item.product === "object" ? item.product : {};
  const productName = cleanText(item.product_name || item.product_product_name || product.product_name || "", 140);
  const category = cleanText(item.category_tag || "", 100);
  if (expectedType === "PRODUCT" && !isOpenPriceNameMatch(productName, query)) return null;
  if (expectedType === "CATEGORY" && category !== OPEN_PRICES_CATEGORY_TAGS[normalizeCachePart(query)]) return null;
  const country = cleanText(item.location_osm_address_country_code ||
    item.location?.osm_address_country_code || item.location?.country_code || "", 8).toLowerCase();
  if (country !== "it") return null;
  const store = cleanText(item.location_osm_name || item.location_osm_brand ||
    item.location_osm_display_name || item.location?.osm_name || item.location?.osm_display_name || "", 120);
  const city = cleanText(item.location_osm_address_city || item.location?.osm_address_city || "", 80);
  const format = openPriceFormat(item, product);
  const pricePer = cleanText(item.price_per || "", 30).toUpperCase();
  const unitLabels = { KILOGRAM: "€/kg", LITER: "€/l", UNIT: "€/confezione", GRAM: "€/kg", MILLILITER: "€/l" };
  const unitInfo = openPriceUnitInfo(price, pricePer, format);
  const discounted = originalPrice !== null && originalPrice > price;
  return {
    price, price_without_discount: originalPrice, currency, date,
    product_name: productName, category_tag: category,
    price_per: pricePer, unit_label: unitLabels[pricePer] || "",
    format, unit_price: unitInfo?.amount ?? null, unit_price_label: unitInfo?.label || "",
    store, city, ean: cleanText(item.product_code || item.code || product.code || "", 32),
    insegna: store || "Insegna non indicata", zona_o_citta: city || "Località non indicata",
    nome_prodotto: productName, formato: format || null, prezzo: price,
    prezzo_unitario: unitInfo?.amount ?? null,
    tipo_prezzo: discounted ? "offerta" : "normale",
    scadenza_offerta: null, fonte: "Open Prices", data_rilevazione: date,
    type: expectedType, source: "Open Prices"
  };
}

async function requestOpenPrices(query, type, categoryTag = "", ean = "") {
  const upstream = new URL("https://prices.openfoodfacts.org/api/v1/prices");
  upstream.searchParams.set("type", type);
  upstream.searchParams.set("currency", "EUR");
  // Recupera sia prezzi normali sia rilevazioni scontate: la tipologia viene determinata da price_without_discount.
  upstream.searchParams.set("location__osm_address_country_code", "it");
  upstream.searchParams.set("duplicate_of__isnull", "true");
  upstream.searchParams.set("ordering", "-date");
  upstream.searchParams.set("size", "100");
  if (type === "PRODUCT") { upstream.searchParams.set("product_name", query); if (ean) upstream.searchParams.set("product_code", ean); }
  else if (categoryTag) upstream.searchParams.set("category_tag", categoryTag);
  else return [];

  const response = await fetch(upstream.toString(), {
    headers: { "Accept": "application/json", "User-Agent": "SpesaFacile/1.0 (Open Prices public price lookup)" },
    signal: AbortSignal.timeout(3500)
  });
  if (!response.ok) return [];
  const data = await response.json();
  return extractOffers(data).map(item => normalizeOpenPrice(item, type, query)).filter(Boolean);
}

async function openPrices(request) {
  const incoming = new URL(request.url);
  const query = cleanText(incoming.searchParams.get("query") || "", 70);
  const city = cleanText(incoming.searchParams.get("city") || "", 60);
  const ean = cleanText(incoming.searchParams.get("ean") || "", 32).replace(/[^0-9]/g, "");
  if (query.length < 2 || /[<>]/.test(query + city) || (ean && !/^\d{8,14}$/.test(ean))) {
    return json({ prices: [], normal_price: null, offer_prices: [], source: "Open Prices", unavailable: true }, 200, { "Cache-Control": "no-store" });
  }
  const queryKey = normalizeCachePart(query);
  const cityKey = normalizeCachePart(city) || "__generico__";
  const cacheKey = new Request("https://spesafacile-cache.invalid/open-prices-v2/" +
    encodeURIComponent(queryKey) + "/" + encodeURIComponent(cityKey) + "/" + encodeURIComponent(ean || "no-ean"));
  const cache = caches.default;
  try {
    const cached = await cache.match(cacheKey);
    if (cached) {
      const storedAt = Number(cached.headers.get("X-SpesaFacile-Open-Prices-Cached-At"));
      const age = (Date.now() - storedAt) / 1000;
      if (Number.isFinite(storedAt) && age >= 0 && age < OPEN_PRICES_CACHE_TTL_SECONDS) {
        const payload = await cached.json();
        return json({ ...payload, cache_hit: true, cache_age_seconds: Math.floor(age) }, 200, {
          "Cache-Control": "no-store", "X-SpesaFacile-Open-Prices-Cache": "HIT"
        });
      }
      await cache.delete(cacheKey);
    }
  } catch {}
  let rows = [];
  let matchType = "product";
  try {
    const productNames = [...new Set([query, query.charAt(0).toLocaleUpperCase("it") + query.slice(1).toLocaleLowerCase("it")])];
    const productResults = await Promise.allSettled(productNames.map(name => requestOpenPrices(name, "PRODUCT", "", ean)));
    rows = productResults.flatMap(result => result.status === "fulfilled" ? result.value : []);
    if (!rows.length) {
      const categoryTag = OPEN_PRICES_CATEGORY_TAGS[queryKey];
      if (categoryTag) {
        rows = await requestOpenPrices(query, "CATEGORY", categoryTag);
        if (rows.length) matchType = "category";
      }
    }
  } catch { rows = []; }
  if (ean) rows = rows.filter(row => row.ean === ean);
  const cityNorm = normalizeCachePart(city);
  const cityRows = cityNorm ? rows.filter(row => normalizeCachePart(row.city) === cityNorm) : [];
  const candidates = cityRows.length ? cityRows : rows;
  candidates.sort((a, b) => b.date.localeCompare(a.date) || a.price - b.price);
  const limited = candidates.slice(0, 12);
  const normalPrice = limited.find(row => row.tipo_prezzo === "normale") || null;
  const offerPrices = limited.filter(row => row.tipo_prezzo === "offerta");
  const payload = {
    prices: limited, normal_price: normalPrice, offer_prices: offerPrices,
    source: "Open Prices", match_type: normalPrice ? matchType : null,
    locality_match: cityRows.length ? "city" : (limited.length ? "Italy" : null),
    retrieved_at: new Date().toISOString()
  };
  const storedAt = Date.now();
  const cacheResponse = json(payload, 200, {
    "Cache-Control": "public, max-age=" + OPEN_PRICES_CACHE_TTL_SECONDS,
    "X-SpesaFacile-Open-Prices-Cached-At": String(storedAt)
  });
  try { await cache.put(cacheKey, cacheResponse.clone()); } catch {}
  return json(payload, 200, { "Cache-Control": "no-store", "X-SpesaFacile-Open-Prices-Cache": "MISS" });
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
    // PrezzoSpesa is intentionally offline while the domain is prepared for a new site.
    // Return a completely empty white HTML document for every path and method.
    return new Response("", {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow"
      }
    });
    const url = new URL(request.url);
    let response;
    if (url.pathname === "/api/stores" && request.method === "GET") response = await nearbyStores(request, env);
    else if (url.pathname === "/api/stores-by-brand" && request.method === "GET") response = await storesByBrand(request, env);
    else if (url.pathname === "/api/geocode" && request.method === "GET") response = await geocode(request);
    else if (url.pathname === "/api/location" && request.method === "GET") response = requestLocation(request);
    else if (url.pathname === "/api/geocode-suggest" && request.method === "GET") response = await geocodeSuggest(request);
    else if (url.pathname === "/api/reverse-geocode" && request.method === "GET") response = await reverseGeocode(request);
    else if (url.pathname === "/api/open-prices" && request.method === "GET") response = await openPrices(request);
    else if (url.pathname === "/api/offers") {
      if (request.method !== "GET") response = json({ error: "method_not_allowed" }, 405, { "Allow": "GET", "Cache-Control": "no-store" });
      else response = await offers(request);
    } else if (url.pathname.startsWith("/api/")) response = json({ error: "not_found" }, 404, { "Cache-Control": "no-store" });
    else {
      // Normalize legacy page URLs before requesting static assets. This avoids
      // relying on edge-level .html redirects for the app's primary sections.
      const assetUrl = new URL(request.url);
      const pageAliases = {
        "/lista.html": "/lista",
        "/supermercati.html": "/supermercati",
        "/offerte.html": "/offerte",
        "/prezzi": "/offerte",
        "/prezzi.html": "/offerte"
      };
      const canonicalPath = pageAliases[assetUrl.pathname];
      if (canonicalPath) {
        assetUrl.pathname = canonicalPath;
        response = await env.ASSETS.fetch(new Request(assetUrl.toString(), request));
      } else {
        response = await env.ASSETS.fetch(request);
      }
    }
    return secure(response);
  }
};
