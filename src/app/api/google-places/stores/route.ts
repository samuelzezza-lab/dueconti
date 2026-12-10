import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge";

type Place = {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  googleMapsUri?: string;
};

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: NextRequest) {
  const chain = (request.nextUrl.searchParams.get("chain") ?? "").trim().slice(0, 80);
  const city = (request.nextUrl.searchParams.get("city") ?? "").trim().slice(0, 100);
  const apiKey = process.env.GOOGLE_MAPS_API_KEY ?? process.env.GOOGLE_PLACES_API_KEY;

  if (!chain || !city) return error("Seleziona un'insegna e un comune per vedere i punti vendita.", 400);
  if (!apiKey) {
    console.error("[Samuel stores] Chiave Google Places non configurata sul Worker.");
    return error("La ricerca dei punti vendita su Google Maps non è ancora configurata sul server.", 503);
  }

  try {
    const all: Place[] = [];
    let pageToken: string | undefined;
    // Google Places Text Search restituisce fino a 20 risultati per pagina.
    // Seguiamo i token disponibili per mostrare il maggior numero di sedi della città.
    for (let page = 0; page < 3; page++) {
      const body: Record<string, unknown> = {
        textQuery: `${chain} supermercati in ${city}, Italia`,
        languageCode: "it",
        regionCode: "IT",
        pageSize: 20,
      };
      if (pageToken) body.pageToken = pageToken;
      const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.googleMapsUri,nextPageToken",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(12000),
      });
      const payload = await response.json() as { places?: Place[]; nextPageToken?: string; error?: { message?: string } };
      if (!response.ok) {
        console.error("[Samuel stores] Google Places API error", { status: response.status, message: payload.error?.message });
        return error("Google Maps non è riuscito a trovare i punti vendita. Riprova tra poco.", 502);
      }
      all.push(...(payload.places ?? []));
      pageToken = payload.nextPageToken;
      if (!pageToken) break;
    }

    const unique = new Map<string, Place>();
    for (const place of all) {
      const name = place.displayName?.text?.trim();
      const address = place.formattedAddress?.trim();
      if (!name || !address) continue;
      const id = place.id || `${name}|${address}`;
      unique.set(id, place);
    }

    const stores = [...unique.values()].map(place => ({
      name: place.displayName?.text ?? chain,
      address: place.formattedAddress ?? "",
      mapsUrl: place.googleMapsUri || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((place.displayName?.text ?? chain) + " " + (place.formattedAddress ?? city))}`,
    }));

    return NextResponse.json({ stores }, {
      headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" },
    });
  } catch (cause) {
    console.error("[Samuel stores] Errore ricerca Google Places", cause);
    return error("Non riesco a raggiungere Google Maps in questo momento. Riprova tra poco.", 502);
  }
}
