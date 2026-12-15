import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "../src/app/api/assist/route";

describe("Portale Italia assistant API input validation", () => {
  it("returns 400 for malformed JSON instead of an internal error", async () => {
    const request = new Request("https://prezzospesa.it/api/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": "192.0.2.88" },
      body: "{"
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it("rejects oversized bodies even when Content-Length is missing", async () => {
    const request = new Request("https://prezzospesa.it/api/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": "192.0.2.95" },
      body: JSON.stringify({ message: "x".repeat(5000) })
    });
    const response = await POST(request);
    expect(response.status).toBe(413);
  });

  it("rejects JSON values that are not request objects", async () => {
    const request = new Request("https://prezzospesa.it/api/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": "192.0.2.89" },
      body: "null"
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it("rejects oversized request bodies before searching", async () => {
    const request = new Request("https://prezzospesa.it/api/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Content-Length": "5000", "cf-connecting-ip": "192.0.2.90" },
      body: JSON.stringify({ message: "test" })
    });
    const response = await POST(request);
    expect(response.status).toBe(413);
  });
});


describe("Portale Italia official appointment channels", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("returns the official CUP Piemonte portal for Turin even if public search is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("search unavailable")));
    const request = new Request("https://prezzospesa.it/api/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": "192.0.2.91" },
      body: JSON.stringify({ message: "visita dermatologica a Torino" })
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.kind).toBe("appointment");
    expect(data.bookingCategory).toBe("HEALTH");
    expect(data.bookingAvailable).toBe(false);
    expect(data.results).toEqual(expect.arrayContaining([
      expect.objectContaining({
        url: "https://cup.sistemapiemonte.it/web/guest/consultazione-offerta",
        official: true
      })
    ]));
    expect(data.answer).toContain("CUP regionale");
    expect(data.answer).toContain("SPID/CIE");
  });

  it("routes Poste appointment requests to Poste Italiane without inserting a health CUP", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("search unavailable")));
    const request = new Request("https://prezzospesa.it/api/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": "192.0.2.96" },
      body: JSON.stringify({ message: "visita alle poste a Torino" })
    });
    const response = await POST(request);
    const data = await response.json();
    expect(data.kind).toBe("appointment");
    expect(data.recognizedTopic.id).toBe("post-office");
    expect(data.results).toEqual(expect.arrayContaining([
      expect.objectContaining({ url: "https://www.poste.it/uffici-postali/", official: true })
    ]));
    expect(data.results).not.toEqual(expect.arrayContaining([
      expect.objectContaining({ url: "https://cup.sistemapiemonte.it/web/guest/consultazione-offerta" })
    ]));
  });

  it.each(["appuntamento in banca Intesa a Torino", "prenotare una visita dal veterinario a Torino"])(
    "does not send non-health appointment requests to the CUP: %s", async message => {
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("search unavailable")));
      const request = new Request("https://prezzospesa.it/api/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json", "cf-connecting-ip": message.includes("banca") ? "192.0.2.97" : "192.0.2.98" },
        body: JSON.stringify({ message })
      });
      const response = await POST(request);
      const data = await response.json();
      expect(data.kind).toBe("appointment");
      expect(data.results).not.toEqual(expect.arrayContaining([
        expect.objectContaining({ url: "https://cup.sistemapiemonte.it/web/guest/consultazione-offerta" })
      ]));
    }
  );

  it("classifies plural complaints as refund requests", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("search unavailable")));
    const request = new Request("https://prezzospesa.it/api/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": "192.0.2.93" },
      body: JSON.stringify({ message: "Trova il canale reclami ufficiale di Enel Energia" })
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.kind).toBe("refund");
    expect(data.answer).toContain("reclamo energia");
  });

  it("prioritizes refund intent when a hotel is mentioned", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("search unavailable")));
    const request = new Request("https://prezzospesa.it/api/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": "192.0.2.94" },
      body: JSON.stringify({ message: "Come ottenere il rimborso per un hotel cancellato" })
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.kind).toBe("refund");
  });


  it("does not forward free-text health details to external search or Workers AI", async () => {
    const requested: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      requested.push(String(input));
      return new Response("<html></html>", { status: 200, headers: { "Content-Type": "text/html" } });
    }));
    const request = new Request("https://prezzospesa.it/api/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": "192.0.2.111" },
      body: JSON.stringify({ message: "vorrei una visita al piede a Torino, ho dolore al tallone" })
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.kind).toBe("appointment");
    const queries = requested.map(value => {
      const url = new URL(value);
      return url.searchParams.get("q") || "";
    }).join(" ").toLowerCase();
    expect(queries).not.toContain("dolore");
    expect(queries).not.toContain("tallone");
    expect(queries).not.toContain("piede");
  });

  it("sends only service category and region for non-health appointments", async () => {
    const requested: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      requested.push(String(input));
      return new Response("<html></html>", { status: 200, headers: { "Content-Type": "text/html" } });
    }));
    const request = new Request("https://prezzospesa.it/api/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": "192.0.2.112" },
      body: JSON.stringify({ message: "prenotare il veterinario a Torino per Marco Rossi, telefono 3331234567, il cane ha una patologia" })
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.kind).toBe("appointment");
    const queries = requested.map(value => new URL(value).searchParams.get("q") || "").join(" ").toLowerCase();
    expect(queries).toContain("veterinario");
    expect(queries).toContain("piemonte");
    expect(queries).not.toContain("marco");
    expect(queries).not.toContain("3331234567");
    expect(queries).not.toContain("patologia");
  });

  it("does not claim the Piemonte CUP is relevant to a city outside Piemonte", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("search unavailable")));
    const request = new Request("https://prezzospesa.it/api/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": "192.0.2.92" },
      body: JSON.stringify({ message: "visita dermatologica a Firenze" })
    });
    const response = await POST(request);
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.results).not.toEqual(expect.arrayContaining([
      expect.objectContaining({ url: "https://cup.sistemapiemonte.it/web/guest/consultazione-offerta" })
    ]));
  });
});
