import { NextRequest, NextResponse } from "next/server";

const OFFERS_ENDPOINT = "https://www.prezzinvista.it/api/v1/offers";

function jsonError(message: string, status: number, details?: Record<string, unknown>) {
  return NextResponse.json(
    { error: message, ...(details ?? {}) },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(request: NextRequest) {
  const incoming = request.nextUrl.searchParams;
  const query = (incoming.get("query") ?? "").trim().slice(0, 60);
  const city = (incoming.get("city") ?? "").trim().slice(0, 100);
  const rawLatitude = incoming.get("latitude");
  const rawLongitude = incoming.get("longitude");
  const latitude = rawLatitude === null ? null : Number(rawLatitude);
  const longitude = rawLongitude === null ? null : Number(rawLongitude);
  const hasCoordinates = latitude !== null && longitude !== null;
  const radius = Number(incoming.get("radius_km") ?? "5");
  const requestedLimit = Number(incoming.get("limit") ?? "25");
  const limit = Number.isFinite(requestedLimit) ? Math.min(100, Math.max(1, Math.floor(requestedLimit))) : 25;
  const requestedSort = incoming.get("sort") ?? "price";
  const sort = ["nearest", "unit_price", "discount", "relevance"].includes(requestedSort) ? requestedSort : "price";

  if ((!city || city.toLocaleLowerCase("it-IT") === "italia") && !hasCoordinates) {
    return jsonError("Scegli prima uno dei comuni italiani per cercare le offerte nella tua zona.", 400);
  }
  if ((rawLatitude === null) !== (rawLongitude === null)) {
    return jsonError("Per la ricerca tramite posizione servono sia latitudine sia longitudine.", 400);
  }
  if (hasCoordinates && (!Number.isFinite(latitude!) || !Number.isFinite(longitude!) || latitude! < -90 || latitude! > 90 || longitude! < -180 || longitude! > 180)) {
    return jsonError("Le coordinate del comune non sono valide.", 400);
  }
  if (!Number.isFinite(radius) || radius < 1 || radius > 50) {
    return jsonError("Il raggio deve essere compreso tra 1 e 50 km.", 400);
  }

  const target = new URL(OFFERS_ENDPOINT);
  if (city && city.toLocaleLowerCase("it-IT") !== "italia") target.searchParams.set("city", city);
  if (hasCoordinates) {
    target.searchParams.set("latitude", String(latitude!));
    target.searchParams.set("longitude", String(longitude!));
  }
  target.searchParams.set("radius_km", String(radius));
  target.searchParams.set("limit", String(limit));
  target.searchParams.set("sort", sort);
  if (query) target.searchParams.set("query", query);

  try {
    const upstream = await fetch(target.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(20_000),
    });

    const raw = await upstream.text();
    if (upstream.status >= 300 && upstream.status < 400) {
      console.error("[Samuel offers] Redirect inatteso dall'API esterna", {
        status: upstream.status,
        location: upstream.headers.get("location"),
        url: target.toString(),
      });
      return jsonError("Il servizio delle offerte ha reindirizzato la richiesta. Riprova tra poco.", 502, {
        upstreamStatus: upstream.status,
      });
    }

    let data: unknown;
    try {
      data = JSON.parse(raw) as unknown;
    } catch {
      console.error("[Samuel offers] Corpo upstream non JSON", {
        status: upstream.status,
        contentType: upstream.headers.get("content-type"),
        preview: raw.slice(0, 500),
        url: target.toString(),
      });
      return jsonError("Il servizio delle offerte ha risposto con un contenuto non valido. Riprova tra poco.", 502, {
        upstreamStatus: upstream.status,
      });
    }

    if (!upstream.ok) {
      const body = data && typeof data === "object" ? data as Record<string, unknown> : {};
      const nested = body.error && typeof body.error === "object" ? body.error as Record<string, unknown> : {};
      const message = typeof nested.message === "string"
        ? nested.message
        : typeof body.error === "string"
          ? body.error
          : "Le offerte non sono momentaneamente disponibili.";
      return jsonError(message, upstream.status === 429 ? 503 : 502, { upstreamStatus: upstream.status });
    }

    // L'API può rispondere con JSON anche quando il server non dichiara
    // application/json: conta il contenuto effettivo, non l'header MIME.
    if (!data || typeof data !== "object" || !Array.isArray((data as Record<string, unknown>).offers)) {
      console.error("[Samuel offers] Schema JSON inatteso", {
        url: target.toString(),
        contentType: upstream.headers.get("content-type"),
        preview: raw.slice(0, 500),
      });
      return jsonError("La risposta delle offerte non contiene un elenco valido. Riprova tra poco.", 502, {
        upstreamStatus: upstream.status,
      });
    }

    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" },
    });
  } catch (error) {
    console.error("[Samuel offers] Errore di rete", {
      url: target.toString(),
      error: error instanceof Error ? error.message : String(error),
    });
    return jsonError("Non riesco a raggiungere il servizio delle offerte in questo momento. Riprova tra poco.", 502);
  }
}
