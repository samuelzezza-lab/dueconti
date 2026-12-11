import { NextRequest, NextResponse } from "next/server";

type OsmElement = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("it-IT").replace(/[^a-z0-9]+/g, " ").trim();
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const chain = (params.get("chain") ?? "").trim().slice(0, 80);
  const city = (params.get("city") ?? "").trim().slice(0, 100);
  const rawLatitude = params.get("latitude");
  const rawLongitude = params.get("longitude");
  if (rawLatitude === null || rawLongitude === null) return jsonError("Seleziona un comune con posizione valida.", 400);
  const latitude = Number(rawLatitude);
  const longitude = Number(rawLongitude);
  const radiusKm = Number(params.get("radius_km") ?? "5");

  if (!chain || !city) return jsonError("Seleziona un'insegna e un comune.", 400);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return jsonError("Le coordinate del comune non sono disponibili. Selezionalo di nuovo dall'elenco.", 400);
  }
  if (!Number.isFinite(radiusKm) || radiusKm < 1 || radiusKm > 30) return jsonError("Il raggio della mappa deve essere tra 1 e 30 km.", 400);

  const radiusMeters = Math.round(radiusKm * 1000);
  const query = `[out:json][timeout:25];(nwr["shop"="supermarket"](around:${radiusMeters},${latitude},${longitude}););out center tags;`;

  try {
    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "User-Agent": "SamuelPrezzospesa/1.0 (https://prezzospesa.it)",
        "Accept": "application/json",
      },
      body: new URLSearchParams({ data: query }).toString(),
      signal: AbortSignal.timeout(28000),
      next: { revalidate: 900 },
    });
    if (!response.ok) {
      console.error("[Samuel OSM] Overpass non disponibile", { status: response.status, city });
      return jsonError("Il servizio cartografico OpenStreetMap è momentaneamente occupato. Riprova tra poco.", 503);
    }
    const payload = await response.json() as { elements?: OsmElement[] };
    const wanted = normalize(chain);
    const elements = payload.elements ?? [];
    const stores = elements.flatMap(element => {
      const tags = element.tags ?? {};
      const name = tags.name?.trim() || tags.brand?.trim() || tags.operator?.trim();
      if (!name) return [];
      const identity = normalize([tags.brand, tags.operator, name].filter(Boolean).join(" "));
      if (!identity.includes(wanted) && !wanted.includes(identity)) return [];
      const lat = element.lat ?? element.center?.lat;
      const lon = element.lon ?? element.center?.lon;
      if (typeof lat !== "number" || typeof lon !== "number") return [];
      const street = [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(" ");
      const locality = tags["addr:city"] || tags["addr:town"] || tags["addr:suburb"] || city;
      const address = [street, tags["addr:postcode"], locality].filter(Boolean).join(", ") || locality;
      const osmUrl = `https://www.openstreetmap.org/${element.type}/${element.id}`;
      return [{ name, address, latitude: lat, longitude: lon, osmUrl }];
    });
    const unique = new Map<string, (typeof stores)[number]>();
    for (const store of stores) unique.set(`${store.latitude.toFixed(5)}|${store.longitude.toFixed(5)}|${normalize(store.name)}`, store);
    return NextResponse.json({ stores: [...unique.values()] }, {
      headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" },
    });
  } catch (cause) {
    console.error("[Samuel OSM] Errore richiesta Overpass", cause);
    return jsonError("Non riesco a raggiungere OpenStreetMap in questo momento. Riprova tra poco.", 503);
  }
}
