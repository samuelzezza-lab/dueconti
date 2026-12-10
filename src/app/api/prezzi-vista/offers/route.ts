import { NextRequest, NextResponse } from "next/server";

const OFFERS_ENDPOINT = new URL(
  "/api/v1/offers",
  "https://www.prezzinvista.it",
);

function jsonError(message: string, status: number, details?: Record<string, unknown>) {
  return NextResponse.json(
    { error: message, ...(details ?? {}) },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

export async function GET(request: NextRequest) {
  const incoming = request.nextUrl.searchParams;
  const query = (incoming.get("query") ?? "").trim().slice(0, 60);
  const city = (incoming.get("city") ?? "").trim().slice(0, 80);
  const radius = Number(incoming.get("radius_km") ?? "5");
  const requestedSort = incoming.get("sort") ?? "price";
  const sort = requestedSort === "nearest" && city !== "Italia" ? "nearest" : "price";

  if (!Number.isFinite(radius) || radius < 1 || radius > 50) {
    return jsonError("Il raggio deve essere compreso tra 1 e 50 km.", 400);
  }

  // URLSearchParams codifica automaticamente accenti, spazi e caratteri speciali.
  const target = new URL(OFFERS_ENDPOINT);
  if (query) target.searchParams.set("query", query);
  if (city && city !== "Italia") target.searchParams.set("city", city);
  target.searchParams.set("radius_km", String(radius));
  target.searchParams.set("sort", sort);

  const finalUrl = target.toString();

  try {
    const upstream = await fetch(finalUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });

    const contentType = upstream.headers.get("content-type") ?? "";
    const raw = await upstream.text();

    if (!upstream.ok) {
      console.error("[Samuel offers] Servizio esterno non disponibile", {
        url: finalUrl,
        status: upstream.status,
        contentType,
        responsePreview: raw.slice(0, 300),
      });

      return jsonError(
        upstream.status === 404
          ? "Il servizio delle offerte ha restituito una pagina non trovata. Puoi continuare a usare Samuel e riprovare più tardi."
          : "Le offerte non sono momentaneamente disponibili. Puoi continuare a usare Samuel e riprovare tra poco.",
        502,
        { upstreamStatus: upstream.status },
      );
    }

    if (!contentType.toLowerCase().includes("application/json")) {
      console.error("[Samuel offers] Risposta non JSON dal servizio esterno", {
        url: finalUrl,
        status: upstream.status,
        contentType,
        responsePreview: raw.slice(0, 300),
      });
      return jsonError(
        "Il servizio delle offerte ha restituito una risposta non leggibile. Riprova tra poco.",
        502,
        { upstreamStatus: upstream.status },
      );
    }

    let data: unknown;
    try {
      data = JSON.parse(raw) as unknown;
    } catch {
      console.error("[Samuel offers] JSON non valido dal servizio esterno", {
        url: finalUrl,
        status: upstream.status,
        contentType,
        responsePreview: raw.slice(0, 300),
      });
      return jsonError(
        "Non è stato possibile leggere le offerte ricevute. Riprova tra poco.",
        502,
        { upstreamStatus: upstream.status },
      );
    }

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=180, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error("[Samuel offers] Errore di rete durante la richiesta", {
      url: finalUrl,
      status: null,
      error: error instanceof Error ? error.message : String(error),
    });
    return jsonError(
      "Non riesco a raggiungere il servizio delle offerte in questo momento. Il resto di Samuel continua a funzionare: riprova tra poco.",
      502,
    );
  }
}
