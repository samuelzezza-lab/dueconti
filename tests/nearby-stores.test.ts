import { describe, expect, it } from "vitest";
import { normalizeNearbyStores } from "../src/lib/nearby-stores";

describe("normalizeNearbyStores", () => {
  it("normalizes store names, addresses, coordinates and distances", () => {
    expect(normalizeNearbyStores([{
      chain: "Conad",
      address: "Via Roma 1",
      city: "Torino",
      latitude: 45.07,
      longitude: 7.68,
      distance_km: 2.4
    }])).toEqual([{
      id: "Conad-45.07000-7.68000-0",
      name: "Conad",
      address: "Via Roma 1",
      city: "Torino",
      distance_km: 2.4,
      latitude: 45.07,
      longitude: 7.68,
      opening_hours: undefined
    }]);
  });

  it("supports nested store objects and structured addresses", () => {
    const [store] = normalizeNearbyStores([{
      store: { name: "Coop", latitude: 44.5, longitude: 11.3, address: { street: "Via Verdi 2", postcode: "40100", city: "Bologna" } },
      distance_km: "1.2"
    }]);
    expect(store.name).toBe("Coop");
    expect(store.address).toBe("Via Verdi 2, 40100, Bologna");
    expect(store.distance_km).toBe(1.2);
  });

  it("rejects malformed or out-of-range coordinates", () => {
    expect(normalizeNearbyStores([{ name: "Bad", latitude: 100, longitude: 12 }, null, "invalid"])).toEqual([]);
  });

  it("does not turn missing or blank distances into zero kilometres", () => {
    const [missing, blank] = normalizeNearbyStores([
      { name: "MD", latitude: 45, longitude: 9, distance_km: null },
      { name: "Coop", latitude: 44, longitude: 10, distance_km: " " }
    ]);
    expect(missing.distance_km).toBeUndefined();
    expect(blank.distance_km).toBeUndefined();
  });
});
