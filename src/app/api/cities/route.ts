import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ results: [] });
  try {
    const url = new URL("https://photon.komoot.io/api/");
    const params = new URLSearchParams({ q, lang: "it", limit: "15", countrycode: "IT" });
    params.append("layer", "city");
    params.append("layer", "locality");
    url.search = params.toString();
    const response = await fetch(url, { headers: { "User-Agent": "Fuorisede/1.0 (Italian student city finder)", Accept: "application/json" }, next: { revalidate: 86400 }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Place search unavailable");
    const data = await response.json() as { features?: Array<{ properties?: Record<string, unknown>; geometry?: { coordinates?: number[] } }> };
    const results = (data.features || []).map((feature, index) => {
      const p = feature.properties || {};
      const coordinates = feature.geometry?.coordinates || [];
      return {
        id: Number(p.osm_id) || index,
        name: String(p.name || p.city || p.town || p.village || ""),
        province: String(p.county || p.district || ""),
        region: String(p.state || ""),
        lat: Number(coordinates[1]),
        lon: Number(coordinates[0]),
        label: [p.name, p.county, p.state].filter(Boolean).join(", "),
        countrycode: String(p.countrycode || ""),
      };
    }).filter(row => row.countrycode.toUpperCase() === "IT" && row.name && Number.isFinite(row.lat) && Number.isFinite(row.lon));
    return NextResponse.json({ results, source: "OpenStreetMap via Photon" }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return NextResponse.json({ error: "Ricerca comuni temporaneamente non disponibile." }, { status: 502 });
  }
}
