export type NearbyStore = {
  id: string;
  name: string;
  address?: string;
  city?: string;
  distance_km?: number;
  latitude: number;
  longitude: number;
  opening_hours?: string;
};

function storeText(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const item = value as Record<string, unknown>;
    const parts = [item.street, item.address_line, item.postcode, item.city].filter(
      (part): part is string => typeof part === "string" && part.trim().length > 0
    );
    return parts.length ? parts.join(", ") : undefined;
  }
  return undefined;
}

export function normalizeNearbyStores(value: unknown): NearbyStore[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry, index) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
    const item = entry as Record<string, unknown>;
    const nested = item.store && typeof item.store === "object" && !Array.isArray(item.store)
      ? item.store as Record<string, unknown>
      : {};
    const latitude = Number(item.latitude ?? item.lat ?? nested.latitude ?? nested.lat);
    const longitude = Number(item.longitude ?? item.lon ?? item.lng ?? nested.longitude ?? nested.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return [];

    const name = [item.chain, item.name, item.store_name, item.store, nested.name, nested.chain]
      .find((part): part is string => typeof part === "string" && part.trim().length > 0)?.trim() ?? "Punto vendita";
    const address = storeText(item.address ?? item.full_address ?? nested.address);
    const city = storeText(item.city ?? nested.city);
    const distanceValue = item.distance_km ?? nested.distance_km;
    const hasDistance = (typeof distanceValue === "number" && Number.isFinite(distanceValue)) || (typeof distanceValue === "string" && distanceValue.trim().length > 0);
    const distance = hasDistance ? Number(distanceValue) : Number.NaN;
    const openingHours = storeText(item.opening_hours ?? item.hours ?? nested.opening_hours);

    return [{
      id: name + "-" + latitude.toFixed(5) + "-" + longitude.toFixed(5) + "-" + index,
      name,
      address,
      city,
      distance_km: Number.isFinite(distance) && distance >= 0 ? distance : undefined,
      latitude,
      longitude,
      opening_hours: openingHours
    }];
  });
}
