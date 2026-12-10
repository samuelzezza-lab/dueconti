import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ results: [] });
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.search = new URLSearchParams({ q, country: "Italy", format: "jsonv2", addressdetails: "1", limit: "10", featuretype: "city" }).toString();
    const response = await fetch(url, { headers: { "User-Agent": "Fuorisede/1.0 (student city and campus finder)", Accept: "application/json" }, next: { revalidate: 86400 } });
    if (!response.ok) throw new Error("Geocoding unavailable");
    const rows = await response.json() as Array<{ place_id: number; display_name: string; lat: string; lon: string; type?: string; addresstype?: string; address?: Record<string,string> }>;
    const results = rows.map(row => ({ id: row.place_id, name: row.address?.city || row.address?.town || row.address?.municipality || row.address?.village || row.display_name.split(",")[0], province: row.address?.province || row.address?.county || "", region: row.address?.state || "", lat: Number(row.lat), lon: Number(row.lon), label: row.display_name })).filter(row => Number.isFinite(row.lat) && Number.isFinite(row.lon));
    return NextResponse.json({ results, source: "OpenStreetMap Nominatim" }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return NextResponse.json({ error: "Ricerca comuni temporaneamente non disponibile." }, { status: 502 });
  }
}
