import { NextRequest, NextResponse } from "next/server";

function distanceKm(a: number, b: number, c: number, d: number) {
  const rad = (v: number) => v * Math.PI / 180;
  const x = rad(c-a), y = rad(d-b);
  const h = Math.sin(x/2)**2 + Math.cos(rad(a))*Math.cos(rad(c))*Math.sin(y/2)**2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1-h));
}

export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const rawLat = p.get("lat"), rawLon = p.get("lon");
  if (rawLat === null || rawLon === null || !rawLat.trim() || !rawLon.trim()) return NextResponse.json({ error: "Coordinate non valide." }, { status: 400 });
  const lat = Number(rawLat), lon = Number(rawLon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat)>90 || Math.abs(lon)>180) return NextResponse.json({ error: "Coordinate non valide." }, { status: 400 });
  const requestedRadius = Number(p.get("radius") || 100000);
  if (!Number.isFinite(requestedRadius) || requestedRadius < 10000 || requestedRadius > 100000) return NextResponse.json({ error: "Il raggio deve essere compreso tra 10 e 100 km." }, { status: 400 });
  const radius = requestedRadius;
  const query = `[out:json][timeout:20];(nwr["amenity"="university"](around:${radius},${lat},${lon}););out center tags;`;
  try {
    const response = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "User-Agent": "Fuorisede/1.0" }, body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(25000), next: { revalidate: 604800 } });
    if (!response.ok) throw new Error("University search unavailable");
    const data = await response.json() as { elements?: Array<{ id: number; lat?: number; lon?: number; center?: {lat:number;lon:number}; tags?: Record<string,string> }> };
    const seen = new Set<string>();
    const universities = (data.elements || []).map(item => {
      const point = item.center || (item.lat !== undefined && item.lon !== undefined ? {lat:item.lat,lon:item.lon} : null);
      const name = item.tags?.name || item.tags?.["name:it"] || item.tags?.operator;
      if (!point || !name) return null;
      const key = name.trim().toLowerCase();
      if (seen.has(key)) return null;
      seen.add(key);
      return { id:item.id, name, distance_km: Number(distanceKm(lat,lon,point.lat,point.lon).toFixed(1)), lat:point.lat, lon:point.lon, website:item.tags?.website || item.tags?.["contact:website"] || null, city:item.tags?.["addr:city"] || null };
    }).filter((x): x is NonNullable<typeof x> => !!x).sort((a,b)=>a.distance_km-b.distance_km).slice(0,20);
    return NextResponse.json({ universities, radius_km: radius/1000, source: "OpenStreetMap", note: "Sedi universitarie mappate su OpenStreetMap; verificare sempre il corso e la sede sul sito ufficiale dell'ateneo." }, { headers: { "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=1209600" } });
  } catch {
    return NextResponse.json({ error: "Elenco sedi universitarie momentaneamente non disponibile." }, { status: 502 });
  }
}
