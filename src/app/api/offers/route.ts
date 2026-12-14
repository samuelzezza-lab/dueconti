import { NextResponse } from "next/server";
import { bestEffortRateLimit } from "../../../lib/rate-limit";
import { filterRelevantOffers, rankOfferResults } from "../../../lib/offer-ranking";

export const dynamic = "force-dynamic";

type SearchInput = {
  query?: unknown;
  city?: unknown;
  sort?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  radius_km?: unknown;
  limit?: unknown;
};

async function searchOffers(request: Request, input: SearchInput) {
  const rate = bestEffortRateLimit(request, "offers", 30, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Hai effettuato troppe ricerche. Riprova tra poco." }, { status: 429, headers: { "Retry-After": String(rate.retryAfter), "Cache-Control": "no-store" } });

  const query = typeof input.query === "string" ? input.query.trim().slice(0, 80) : "";
  const city = typeof input.city === "string" ? input.city.trim().slice(0, 60) : "";
  const sort = typeof input.sort === "string" ? input.sort : "relevance";
  const latitudeRaw = input.latitude === undefined || input.latitude === null ? null : String(input.latitude);
  const longitudeRaw = input.longitude === undefined || input.longitude === null ? null : String(input.longitude);
  const radius = Number(input.radius_km ?? 10);
  const limitRaw = Number(input.limit ?? 12);
  const limit = Number.isInteger(limitRaw) ? Math.min(25, Math.max(1, limitRaw)) : 12;

  if (!query) return NextResponse.json({ error: "Inserisci il prodotto da cercare." }, { status: 400 });
  if (!["relevance", "price", "unit_price", "discount", "nearest"].includes(sort)) return NextResponse.json({ error: "Ordinamento non valido." }, { status: 400 });

  const hasLatitude = latitudeRaw !== null;
  const hasLongitude = longitudeRaw !== null;
  if (hasLatitude !== hasLongitude) return NextResponse.json({ error: "Per cercare vicino a te servono entrambe le coordinate." }, { status: 400 });
  if (sort === "nearest" && !hasLatitude) return NextResponse.json({ error: "Per ordinare per distanza devi prima condividere la posizione." }, { status: 400 });

  const latitude = hasLatitude ? Number(latitudeRaw) : null;
  const longitude = hasLongitude ? Number(longitudeRaw) : null;
  if (hasLatitude && (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude! < -90 || latitude! > 90 || longitude! < -180 || longitude! > 180)) return NextResponse.json({ error: "Coordinate non valide." }, { status: 400 });
  if (![5, 10, 20, 30].includes(radius)) return NextResponse.json({ error: "Scegli un raggio di 5, 10, 20 o 30 km." }, { status: 400 });

  const params = new URLSearchParams({ query, limit: String(limit), sort });
  if (hasLatitude && latitude !== null && longitude !== null) {
    params.set("latitude", String(latitude));
    params.set("longitude", String(longitude));
    params.set("radius_km", String(radius));
  } else if (city) params.set("city", city);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch("https://www.prezzinvista.it/api/v1/offers?" + params.toString(), {
      headers: { Accept: "application/json", "User-Agent": "PortaleItalia/1.0 (+https://prezzospesa.it)" },
      signal: controller.signal,
      cache: "no-store"
    });
    const raw = await response.text();
    let data: any;
    try { data = JSON.parse(raw); }
    catch {
      const upstreamStatus = response.status === 405 ? 503 : response.status >= 500 ? 503 : 502;
      return NextResponse.json({ error: response.status === 405
        ? "Il servizio delle offerte ha rifiutato il metodo HTTP richiesto. Riprova tra poco."
        : "Il servizio delle offerte ha restituito una risposta non valida. Riprova tra poco." }, { status: upstreamStatus, headers: { "Cache-Control": "no-store" } });
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) return NextResponse.json({ error: "Risposta non valida dal servizio delle offerte." }, { status: 502 });
    if (!response.ok) return NextResponse.json({ error: data?.error?.message || data?.message || "Il servizio offerte non è disponibile in questo momento." }, { status: response.status === 429 || response.status === 405 ? 503 : response.status >= 500 ? 503 : 502, headers: { "Cache-Control": "no-store" } });
    const sourceOffers = Array.isArray(data?.offers) ? data.offers : [];
    const offers = sort === "relevance"
      ? rankOfferResults(sourceOffers, query)
      : filterRelevantOffers(sourceOffers, query);
    return NextResponse.json({ ...data, offers, total: offers.length }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Non riesco a raggiungere Prezzi in Vista. Riprova tra poco." }, { status: 503 });
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  return searchOffers(request, {
    query: params.get("query"),
    city: params.get("city"),
    sort: params.get("sort"),
    latitude: params.get("latitude"),
    longitude: params.get("longitude"),
    radius_km: params.get("radius_km"),
    limit: params.get("limit")
  });
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 4096) return NextResponse.json({ error: "La richiesta è troppo lunga." }, { status: 413, headers: { "Cache-Control": "no-store" } });

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return NextResponse.json({ error: "Formato della richiesta non valido." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  if (new TextEncoder().encode(raw).byteLength > 4096) return NextResponse.json({ error: "La richiesta è troppo lunga." }, { status: 413, headers: { "Cache-Control": "no-store" } });

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Formato della richiesta non valido." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Formato della richiesta non valido." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  return searchOffers(request, body as SearchInput);
}
