import { NextRequest, NextResponse } from "next/server";

const API_BASE = "https://www.prezzinvista.it/api/v1";

export async function GET(request: NextRequest) {
  const incoming = request.nextUrl.searchParams;
  const query = (incoming.get("query") ?? "").trim().slice(0, 60);
  const city = (incoming.get("city") ?? "").trim().slice(0, 80);
  const radius = Number(incoming.get("radius_km") ?? "5");
  const sort = incoming.get("sort") === "nearest" && city !== "Italia" ? "nearest" : "price";

  if (!Number.isFinite(radius) || radius < 1 || radius > 50) {
    return NextResponse.json({ error: "Il raggio deve essere compreso tra 1 e 50 km." }, { status: 400 });
  }

  const params = new URLSearchParams();
  if (query) params.set("query", query);
  if (city && city !== "Italia") params.set("city", city);
  params.set("radius_km", String(radius));
  params.set("sort", sort);
  params.set("limit", "25");

  try {
    const response = await fetch(`${API_BASE}/offers?${params.toString()}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 180 },
    });
    if (!response.ok) {
      return NextResponse.json(
        { error: "Il servizio Prezzi in Vista non è momentaneamente disponibile.", source: "Prezzi in Vista" },
        { status: response.status >= 400 && response.status < 500 ? response.status : 502 },
      );
    }
    const data: unknown = await response.json();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, s-maxage=180, stale-while-revalidate=300" },
    });
  } catch {
    return NextResponse.json(
      { error: "Non riesco a raggiungere Prezzi in Vista. Riprova tra poco.", source: "Prezzi in Vista" },
      { status: 502 },
    );
  }
}
