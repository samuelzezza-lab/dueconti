const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=600, s-maxage=900",
    "X-Content-Type-Options": "nosniff",
    ...headers
  }
});

async function nearbyStores(request) {
  const url = new URL(request.url);
  const rawLat = url.searchParams.get("lat");
  const rawLon = url.searchParams.get("lon");
  const lat = Number(rawLat);
  const lon = Number(rawLon);
  const radius = Math.min(15000, Math.max(500, Number(url.searchParams.get("radius")) || 5000));
  if (rawLat === null || rawLon === null || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return json({ error: "invalid_coordinates", message: "Posizione non valida." }, 400, { "Cache-Control": "no-store" });
  }
  const query = `[out:json][timeout:20];(nwr["shop"~"supermarket|hypermarket|convenience|discount|grocery"](around:${radius},${lat},${lon}););out center tags;`;
  const cache = caches.default;\n  const cacheKey = new Request("https://spesameno-cache.invalid/stores/" + lat.toFixed(4) + "/" + lon.toFixed(4) + "/" + radius);\n  let stale = null;\n  try { stale = await cache.match(cacheKey); } catch {}\n  const endpoints = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "Accept": "application/json" },
        body: "data=" + encodeURIComponent(query),
        cf: { cacheTtl: 900, cacheEverything: true }
      });
      if (!response.ok) continue;
      const data = await response.json();
      const stores = (data.elements || []).map(item => {
        const tags = item.tags || {};
        const point = item.type === "node" ? item : (item.center || {});
        if (!Number.isFinite(point.lat) || !Number.isFinite(point.lon)) return null;
        return {
          id: String(item.type) + "-" + item.id,
          name: tags.name || tags.brand || tags.operator || "Supermercato",
          brand: tags.brand || tags.operator || "",
          type: tags.shop || "supermarket",
          lat: point.lat,
          lon: point.lon,
          address: [tags["addr:street"], tags["addr:housenumber"], tags["addr:city"]].filter(Boolean).join(", "),
          opening_hours: tags.opening_hours || "",
          website: tags.website || "",
          osm_url: "https://www.openstreetmap.org/" + item.type + "/" + item.id
        };
      }).filter(Boolean);
      const result = json({ stores, count: stores.length, radius_m: radius, source: "OpenStreetMap", retrieved_at: new Date().toISOString() }, 200, { "Cache-Control": "public, max-age=300, s-maxage=900" });\n      try { await cache.put(cacheKey, result.clone()); } catch {}\n      return result;
    } catch {}
  }
  if (stale) {\n    try { const previous = await stale.json(); return json({ ...previous, fallback: true, fallback_message: "Il servizio di ricerca non risponde: mostriamo gli ultimi punti vendita salvati, che potrebbero non essere aggiornati." }, 200, { "Cache-Control": "no-store", "X-SpesaMeno-Fallback": "1" }); } catch {}\n  }\n  return json({ error: "stores_unavailable", message: "Il servizio dei punti vendita non risponde in questo momento. Riprova tra poco." }, 502, { "Cache-Control": "no-store" });
}

async function geocode(request) {
  const q = (new URL(request.url).searchParams.get("q") || "").trim();
  if (q.length < 2 || q.length > 100) return json({ error: "invalid_query", message: "Inserisci una città o un indirizzo valido." }, 400, { "Cache-Control": "no-store" });
  try {
    const target = new URL("https://nominatim.openstreetmap.org/search");
    target.searchParams.set("q", q);
    target.searchParams.set("format", "jsonv2");
    target.searchParams.set("limit", "1");
    const response = await fetch(target, { headers: { "Accept": "application/json", "User-Agent": "SpesaMeno/1.0 (location search)" }, cf: { cacheTtl: 86400, cacheEverything: true } });
    if (!response.ok) throw new Error("geocoding_failed");
    const results = await response.json();
    if (!results.length) return json({ error: "not_found", message: "Non abbiamo trovato questa località." }, 404, { "Cache-Control": "no-store" });
    return json({ lat: Number(results[0].lat), lon: Number(results[0].lon), label: results[0].display_name, source: "OpenStreetMap" }, 200, { "Cache-Control": "public, max-age=3600, s-maxage=86400" });
  } catch {
    return json({ error: "geocode_unavailable", message: "Ricerca della località non disponibile. Riprova." }, 502, { "Cache-Control": "no-store" });
  }
}

async function offers(request) {
  const incoming = new URL(request.url);
  const query = (incoming.searchParams.get("query") || "").trim();
  const city = (incoming.searchParams.get("city") || "").trim();

  if (query.length < 2 || query.length > 70 || !city || city.length > 60) {
    return json(
      { error: "invalid_parameters", message: "Inserisci un prodotto e una città validi." },
      400,
      { "Cache-Control": "no-store" }
    );
  }

  const upstream = new URL("https://www.prezzinvista.it/api/v1/offers");
  upstream.searchParams.set("query", query);
  upstream.searchParams.set("city", city);
  upstream.searchParams.set("sort", "price");
  upstream.searchParams.set("limit", "25");
  const cache = caches.default;
  const cacheKey = new Request(upstream.toString(), { method: "GET" });
  let staleResponse = null;
  try { staleResponse = await cache.match(cacheKey); } catch {}
  const staleFallback = async () => {
    if (!staleResponse) return null;
    try {
      const previous = await staleResponse.clone().json();
      return json({ ...previous, fallback: true, fallback_message: "Fonte non disponibile: ultimi dati in cache." }, 200, {
        "Cache-Control": "no-store",
        "X-SpesaMeno-Fallback": "1"
      });
    } catch {
      return null;
    }
  };

  try {
    const response = await fetch(upstream.toString(), {
      headers: {
        "Accept": "application/json",
        "User-Agent": "SpesaMeno/0.1 (Italian grocery price comparison)"
      },
      cf: { cacheTtl: 900, cacheEverything: true }
    });

    if (!response.ok) {
      const fallback = await staleFallback();
      if (fallback) return fallback;
      return json(
        {
          error: "source_unavailable",
          message: response.status === 429
            ? "Troppe ricerche in poco tempo. Riprova tra un minuto."
            : "La fonte delle offerte non è momentaneamente disponibile. Riprova più tardi."
        },
        response.status === 429 ? 429 : 502,
        { "Cache-Control": "no-store" }
      );
    }

    const data = await response.json();
    const result = json({ ...data, source: "Prezzi in Vista", retrieved_at: new Date().toISOString() });
    try { await cache.put(cacheKey, result.clone()); } catch {}
    return result;
  } catch {
    const fallback = await staleFallback();
    if (fallback) return fallback;
    return json(
      { error: "source_unavailable", message: "Non è stato possibile contattare la fonte delle offerte e non sono disponibili dati recenti in cache." },
      502,
      { "Cache-Control": "no-store" }
    );
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/stores" && request.method === "GET") return nearbyStores(request);
    if (url.pathname === "/api/geocode" && request.method === "GET") return geocode(request);
    if (url.pathname === "/api/offers") {
      if (request.method !== "GET") {
        return json(
          { error: "method_not_allowed" },
          405,
          { "Allow": "GET", "Cache-Control": "no-store" }
        );
      }
      return offers(request);
    }

    if (url.pathname.startsWith("/api/")) {
      return json({ error: "not_found" }, 404, { "Cache-Control": "no-store" });
    }

    return env.ASSETS.fetch(request);
  }
};
