import { NextRequest, NextResponse } from "next/server";

const TAGS = [
  'node["leisure"~"sports_centre|fitness_centre|swimming_pool|ice_rink|bowling_alley|golf_course|escape_game"](around:RADIUS,LAT,LON);',
  'way["leisure"~"sports_centre|fitness_centre|swimming_pool|ice_rink|bowling_alley|golf_course|park|pitch|track"](around:RADIUS,LAT,LON);',
  'relation["leisure"~"sports_centre|fitness_centre|swimming_pool|park"](around:RADIUS,LAT,LON);',
  'node["amenity"~"cinema|theatre|arts_centre|library|museum|community_centre|music_venue"](around:RADIUS,LAT,LON);',
  'way["amenity"~"cinema|theatre|arts_centre|library|museum|community_centre|music_venue"](around:RADIUS,LAT,LON);',
  'node["tourism"~"museum|gallery|attraction"](around:RADIUS,LAT,LON);'
];

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const rawLat = params.get("lat");
  const rawLon = params.get("lon");
  if (rawLat === null || rawLon === null || !rawLat.trim() || !rawLon.trim()) return NextResponse.json({ error: "Seleziona prima una città valida." }, { status: 400 });
  const lat = Number(rawLat);
  const lon = Number(rawLon);
  const requestedRadius = Number(params.get("radius_km") || 10);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ error: "Seleziona prima una città valida." }, { status: 400 });
  }
  if (!Number.isFinite(requestedRadius) || requestedRadius < 1 || requestedRadius > 20) {
    return NextResponse.json({ error: "Il raggio deve essere compreso tra 1 e 20 km." }, { status: 400 });
  }
  const radiusKm = requestedRadius;
  const radius = Math.round(radiusKm * 1000);
  const query = `[out:json][timeout:25];(${TAGS.map(tag => tag.replaceAll("RADIUS", String(radius)).replaceAll("LAT", String(lat)).replaceAll("LON", String(lon))).join("")});out center tags;`;
  try {
    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "User-Agent": "Fuorisede/1.0" },
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.timeout(28000),
      next: { revalidate: 21600 },
    });
    if (!response.ok) throw new Error("OpenStreetMap unavailable");
    const data = await response.json() as { elements?: Array<{ id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }> };
    const seen = new Set<string>();
    const places = (data.elements || []).map(item => {
      const point = item.center || (item.lat !== undefined && item.lon !== undefined ? { lat: item.lat, lon: item.lon } : null);
      const tags = item.tags || {};
      const name = tags.name || tags["name:it"];
      if (!point || !name) return null;
      const key = name.trim().toLowerCase() + ":" + String(tags.amenity || tags.leisure || tags.tourism || "");
      if (seen.has(key)) return null;
      seen.add(key);
      const type = tags.amenity || tags.leisure || tags.tourism || "place";
      const category = /sport|fitness|pool|pitch|track|golf|ice_rink|bowling/.test(type) ? "Sport" :
        /library/.test(type) ? "Studio" :
        /cinema|theatre|arts|music/.test(type) ? "Cultura" :
        /museum|gallery|attraction/.test(type) ? "Cultura" :
        /park/.test(type) ? "All'aperto" : "Spazi";
      const distance = 6371 * 2 * Math.atan2(
        Math.sqrt(Math.sin((point.lat-lat)*Math.PI/360)**2 + Math.cos(lat*Math.PI/180)*Math.cos(point.lat*Math.PI/180)*Math.sin((point.lon-lon)*Math.PI/360)**2),
        Math.sqrt(1-(Math.sin((point.lat-lat)*Math.PI/360)**2 + Math.cos(lat*Math.PI/180)*Math.cos(point.lat*Math.PI/180)*Math.sin((point.lon-lon)*Math.PI/360)**2))
      );
      return { id: item.id, name, category, type, address: [tags["addr:street"], tags["addr:housenumber"], tags["addr:city"]].filter(Boolean).join(" "), distance_km: Number(distance.toFixed(1)), lat: point.lat, lon: point.lon, website: tags.website || tags["contact:website"] || null };
    }).filter((x): x is NonNullable<typeof x> => !!x).sort((a,b)=>a.distance_km-b.distance_km).slice(0,100);
    return NextResponse.json({ places, radius_km: radiusKm, source: "OpenStreetMap", note: "Luoghi e strutture mappati su OpenStreetMap; verifica orari e disponibilità prima di andare." }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=43200" } });
  } catch {
    return NextResponse.json({ error: "Non riesco a caricare le attività in questa zona. Riprova tra poco." }, { status: 502 });
  }
}
