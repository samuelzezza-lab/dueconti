import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "../src/app/api/offers/route";

afterEach(() => vi.restoreAllMocks());

const request = (query: string) => new Request("https://prezzospesa.it/api/offers" + query);

describe("Portale Italia offers API", () => {
  it("requires a product query", async () => {
    const response = await GET(request(""));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: "Inserisci il prodotto da cercare." });
  });

  it("rejects incomplete coordinates without calling the upstream API", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const response = await GET(request("?query=caffe&latitude=45.4"));
    expect(response.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects coordinates outside valid geographic ranges", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const response = await GET(request("?query=caffe&latitude=120&longitude=9"));
    expect(response.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("accepts nearby search coordinates in a POST body without a query string", async () => {
    const payload = { query: "caffè", total: 0, offers: [], nearest_stores: [{ chain: "Conad", address: "Via Roma 1, Torino", latitude: 45.07, longitude: 7.68, distance_km: 2.4 }] };
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } })
    );
    const request = new Request("https://prezzospesa.it/api/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": "192.0.2.96" },
      body: JSON.stringify({ query: "caffè", latitude: 45.4, longitude: 9.1, radius_km: 5, sort: "nearest", limit: 25 })
    });
    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(payload);
    expect(request.url).toBe("https://prezzospesa.it/api/offers");
    const upstream = new URL(String(fetchSpy.mock.calls[0][0]));
    expect(upstream.searchParams.get("latitude")).toBe("45.4");
    expect(upstream.searchParams.get("longitude")).toBe("9.1");
    expect(upstream.searchParams.get("radius_km")).toBe("5");
  });

  it("requires coordinates when sorting by nearest", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const response = await GET(request("?query=caffe&sort=nearest"));
    expect(response.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects radius values that are not offered by the interface", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const response = await GET(request("?query=caffe&latitude=45.4&longitude=9.1&radius_km=15"));
    expect(response.status).toBe(400);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("forwards a valid nearby search and its radius to Prezzi in Vista", async () => {
    const payload = { query: "caffè", total: 0, offers: [] };
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } })
    );
    const response = await GET(request("?query=caff%C3%A8&latitude=45.4&longitude=9.1&radius_km=5&sort=nearest"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(payload);
    const upstream = new URL(String(fetchSpy.mock.calls[0][0]));
    expect(upstream.hostname).toBe("www.prezzinvista.it");
    expect(upstream.searchParams.get("latitude")).toBe("45.4");
    expect(upstream.searchParams.get("longitude")).toBe("9.1");
    expect(upstream.searchParams.get("radius_km")).toBe("5");
    expect(upstream.searchParams.get("sort")).toBe("nearest");
  });
});
