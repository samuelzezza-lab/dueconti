import { NextRequest, NextResponse } from "next/server";

const OFFERS_ENDPOINT = "https://www.prezzinvista.it/api/v1/offers";
const FRESH_TTL_SECONDS = 60;
const STALE_TTL_SECONDS = 6 * 60 * 60;
const inFlight = new Map<string, Promise<Response>>();

type EdgeCache = {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
};

function getEdgeCache(): EdgeCache | undefined {
  return (globalThis as typeof globalThis & {
    caches?: { default?: EdgeCache };
  }).caches?.default;
}

function cacheRequest(key: string, variant: "fresh" | "stale") {
  return new Request(`https://prezzospesa-cache.invalid/api/prezzi-vista/offers/${variant}?${key}`);
}

async function readCache(cache: EdgeCache | undefined, key: string, variant: "fresh" | "stale") {
  if (!cache) return null;
  try {
    return (await cache.match(cacheRequest(key, variant))) ?? null;
  } catch {
    return null;
  }
}

async function writeCache(cache: EdgeCache | undefined, key: string, body: string) {
  if (!cache) return;
  try {
    await Promise.all([
      cache.put(
        cacheRequest(key, "fresh"),
        new Response(body, { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": `public, max-age=${FRESH_TTL_SECONDS}` } }),
      ),
      cache.put(
        cacheRequest(key, "stale"),
        new Response(body, { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": `public, max-age=${STALE_TTL_SECONDS}` } }),
      ),
    ]);
  } catch {
    // The endpoint remains functional if the edge cache is unavailable.
  }
}

function jsonError(message: string, status: number, retryAfter?: string) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (retryAfter) headers.set("Retry-After", retryAfter);
  return NextResponse.json({ error: message }, { status, headers });
}

function providerErrorMessage(data: unknown, fallback: string) {
  if (!data || typeof data !== "object") return fallback;
  const error = (data as Record<string, unknown>).error;
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && typeof (error as Record<string, unknown>).message === "string") {
    return (error as Record<string, string>).message;
  }
  return fallback;
}

function normalizeOffers(data: unknown): Record<string, unknown> | null {
  if (Array.isArray(data)) return { offers: data };
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  const offers = [record.offers, record.items, record.results, record.data].find(Array.isArray);
  return offers ? { ...record, offers } : null;
}

export async function GET(request: NextRequest) {
  const incoming = request.nextUrl.searchParams;
  const query = (incoming.get("query") ?? "").trim().slice(0, 80);
  const city = (incoming.get("city") ?? "").trim().slice(0, 60);
  const rawLatitude = incoming.get("latitude");
  const rawLongitude = incoming.get("longitude");
  const latitude = rawLatitude === null ? null : Number(rawLatitude);
  const longitude = rawLongitude === null ? null : Number(rawLongitude);
  const hasCoordinates = latitude !== null && longitude !== null;
  const radius = Number(incoming.get("radius_km") ?? "5");
  const requestedLimit = Number(incoming.get("limit") ?? "25");
  const limit = Number.isFinite(requestedLimit) ? Math.min(25, Math.max(1, Math.floor(requestedLimit))) : 25;
  const requestedPage = Number(incoming.get("page") ?? "1");
  const page = Number.isFinite(requestedPage) ? Math.min(50, Math.max(1, Math.floor(requestedPage))) : 1;
  const requestedSort = incoming.get("sort") ?? (query ? "relevance" : "discount");
  const allowedSorts = ["relevance", "price", "unit_price", "discount", "nearest"];
  const sort = allowedSorts.includes(requestedSort) ? requestedSort : (query ? "relevance" : "discount");

  if ((!city || city.toLocaleLowerCase("it-IT") === "italia") && !hasCoordinates) {
    return jsonError("Scegli prima uno dei comuni italiani per cercare le offerte nella tua zona.", 400);
  }
  if ((rawLatitude === null) !== (rawLongitude === null) || (rawLatitude !== null && (!rawLatitude.trim() || !rawLongitude?.trim()))) {
    return jsonError("Per la ricerca tramite posizione servono sia latitudine sia longitudine.", 400);
  }
  if (hasCoordinates && (!Number.isFinite(latitude!) || !Number.isFinite(longitude!) || latitude! < -90 || latitude! > 90 || longitude! < -180 || longitude! > 180)) {
    return jsonError("Le coordinate del comune non sono valide.", 400);
  }
  if (!Number.isFinite(radius) || radius < 1 || radius > 50) {
    return jsonError("Il raggio deve essere compreso tra 1 e 50 km.", 400);
  }

  const target = new URL(OFFERS_ENDPOINT);
  if (hasCoordinates) {
    target.searchParams.set("latitude", String(latitude));
    target.searchParams.set("longitude", String(longitude));
  } else {
    target.searchParams.set("city", city);
  }
  target.searchParams.set("radius_km", String(radius));
  target.searchParams.set("limit", String(limit));
  target.searchParams.set("page", String(page));
  target.searchParams.set("sort", sort);
  if (query) target.searchParams.set("query", query);

  // Identical searches from different visitors share one upstream result.
  const cacheKey = target.searchParams.toString();
  const edgeCache = getEdgeCache();
  const fresh = await readCache(edgeCache, cacheKey, "fresh");
  if (fresh) {
    return new NextResponse(fresh.body, {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, s-maxage=60, stale-while-revalidate=180", "X-Offers-Cache": "HIT" },
    });
  }

  const stale = await readCache(edgeCache, cacheKey, "stale");
  const existing = inFlight.get(cacheKey);
  if (existing) {
    const response = await existing;
    if (response.ok) return new NextResponse(response.body, { status: 200, headers: response.headers });
    if (stale) return new NextResponse(stale.body, { status: 200, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=30", "X-Offers-Cache": "STALE" } });
    return new NextResponse(response.body, { status: response.status, headers: response.headers });
  }

  const fetchPromise = (async () => {
    try {
      const upstream = await fetch(target.toString(), {
        method: "GET",
        headers: { Accept: "application/json" },
        redirect: "follow",
        signal: AbortSignal.timeout(12_000),
      });

      if (!["www.prezzinvista.it", "prezzinvista.it"].includes(new URL(upstream.url).hostname)) {
        return jsonError("Il servizio delle offerte ha restituito un indirizzo non valido.", 502);
      }

      const raw = await upstream.text();
      let data: unknown;
      try {
        data = JSON.parse(raw) as unknown;
      } catch {
        return jsonError("Il servizio delle offerte ha risposto con un contenuto non valido.", 502);
      }

      if (!upstream.ok) {
        const message = providerErrorMessage(data, upstream.status === 429
          ? "Troppe richieste al fornitore. Riprova tra un minuto."
          : "Il servizio delle offerte non è momentaneamente disponibile.");
        return jsonError(message, upstream.status === 429 ? 503 : 502, upstream.headers.get("Retry-After") ?? (upstream.status === 429 ? "60" : undefined));
      }

      const normalized = normalizeOffers(data);
      if (!normalized || !Array.isArray(normalized.offers)) {
        return jsonError("La risposta del servizio offerte non contiene un elenco valido.", 502);
      }

      const body = JSON.stringify(normalized);
      await writeCache(edgeCache, cacheKey, body);
      return new NextResponse(body, {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, s-maxage=60, stale-while-revalidate=180", "X-Offers-Cache": "MISS" },
      });
    } catch {
      return jsonError("Il servizio offerte non risponde in questo momento.", 502);
    }
  })();

  inFlight.set(cacheKey, fetchPromise);
  try {
    const response = await fetchPromise;
    if (response.ok) return response;
    if (stale) {
      return new NextResponse(stale.body, {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=30", "X-Offers-Cache": "STALE" },
      });
    }
    return response;
  } finally {
    inFlight.delete(cacheKey);
  }
}
