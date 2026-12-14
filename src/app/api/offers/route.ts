import { NextResponse } from "next/server";
import { bestEffortRateLimit } from "../../../lib/rate-limit";
import { filterRelevantOffers, rankOfferResults } from "../../../lib/offer-ranking";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const rate = bestEffortRateLimit(request, "offers", 30, 60_000);
  if (!rate.allowed) return NextResponse.json({ error: "Hai effettuato troppe ricerche. Riprova tra poco." }, { status: 429, headers: { "Retry-After": String(rate.retryAfter), "Cache-Control": "no-store" } });
  const incoming = new URL(request.url);
  const query = (incoming.searchParams.get("query") || "").trim().slice(0, 80);
  const city = (incoming.searchParams.get("city") || "").trim().slice(0, 60);
  const sort = incoming.searchParams.get("sort") || "relevance";
  const latitudeRaw = incoming.searchParams.get("latitude");
  const longitudeRaw = incoming.searchParams.get("longitude");
  const radiusRaw = incoming.searchParams.get("radius_km") || "10";
  const limitRaw = Number(incoming.searchParams.get("limit") || 12);
  const limit = Number.isInteger(limitRaw) ? Math.min(25, Math.max(1, limitRaw)) : 12;
  if (!query) return NextResponse.json({ error: "Inserisci il prodotto da cercare." }, { status: 400 });
  if (!["relevance", "price", "unit_price", "discount", "nearest"].includes(sort)) return NextResponse.json({ error: "Ordinamento non valido." }, { status: 400 });
  const hasLatitude = latitudeRaw !== null;
  const hasLongitude = longitudeRaw !== null;
  if (hasLatitude !== hasLongitude) return NextResponse.json({ error: "Per cercare vicino a te servono entrambe le coordinate." }, { status: 400 });
  if (sort === "nearest" && !hasLatitude) return NextResponse.json({ error: "Per ordinare per distanza devi prima condividere la posizione." }, { status: 400 });
  const latitude = hasLatitude ? Number(latitudeRaw) : null;
  const longitude = hasLongitude ? Number(longitudeRaw) : null;
  const radius = Number(radiusRaw);
  if (hasLatitude && (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude! < -90 || latitude! > 90 || longitude! < -180 || longitude! > 180)) return NextResponse.json({ error: "Coordinate non valide." }, { status: 400 });
  if (![5, 10, 20, 30].includes(radius)) return NextResponse.json({ error: "Scegli un raggio di 5, 10, 20 o 30 km." }, { status: 400 });
  const params = new URLSearchParams({ query, limit: String(limit), sort });
  if (hasLatitude && latitude !== null && longitude !== null) { params.set("latitude", String(latitude)); params.set("longitude", String(longitude)); params.set("radius_km", String(radius)); }
  else if (city) params.set("city", city);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch("https://www.prezzinvista.it/api/v1/offers?" + params.toString(), {
      headers: { Accept: "application/json", "User-Agent": "PortaleItalia/1.0 (+https://prezzospesa.it)" },
      signal: controller.signal,
      cache: "no-store"
    });
    const data = await response.json();
    if (!response.ok) return NextResponse.json({ error: data?.error?.message || "Il servizio offerte non è disponibile in questo momento." }, { status: response.status === 429 ? 503 : response.status });
    const sourceOffers = Array.isArray(data?.offers) ? data.offers : [];
    const offers = sort === "relevance"
      ? rankOfferResults(sourceOffers, query)
      : filterRelevantOffers(sourceOffers, query);
    return NextResponse.json({ ...data, offers, total: offers.length }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Non riesco a raggiungere Prezzi in Vista. Riprova tra poco." }, { status: 503 });
  } finally { clearTimeout(timeout); }
}
