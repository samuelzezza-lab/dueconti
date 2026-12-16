import { describe, expect, it, vi, afterEach } from "vitest";
import {
  createApprovedGoogleEvent,
  decryptGoogleRefreshToken,
  encryptGoogleRefreshToken
} from "./google-calendar";

afterEach(() => vi.unstubAllGlobals());

describe("Google refresh-token encryption", () => {
  const key = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));

  it("encrypts and decrypts a token without returning plaintext", async () => {
    const token = "refresh-token-do-not-log";
    const encrypted = await encryptGoogleRefreshToken(token, key);
    expect(encrypted).not.toContain(token);
    expect(await decryptGoogleRefreshToken(encrypted, key)).toBe(token);
  });

  it("rejects malformed or tampered ciphertext", async () => {
    const encrypted = await encryptGoogleRefreshToken("secret", key);
    const parts = encrypted.split(".");
    parts[2] = (parts[2][0] === "A" ? "B" : "A") + parts[2].slice(1);
    await expect(decryptGoogleRefreshToken(parts.join("."), key)).rejects.toThrow();
  });

  it("rejects encryption keys that are not 32 bytes", async () => {
    await expect(encryptGoogleRefreshToken("secret", btoa("short"))).rejects.toThrow(/32 bytes/);
  });
});


describe("approved Google Calendar event creation", () => {
  it("reuses the same event after a successful insert and a later retry", async () => {
    let createdId = "";
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";

      if (url.includes("/events?")) {
        return new Response(JSON.stringify({ items: [] }), { status: 200 });
      }
      if (url.includes("/freeBusy")) {
        return new Response(JSON.stringify({ calendars: { primary: { busy: [] } } }), { status: 200 });
      }
      if (url.endsWith("/events") && method === "POST") {
        const body = JSON.parse(String(init?.body)) as { id: string };
        createdId = body.id;
        return new Response(JSON.stringify({ id: body.id, htmlLink: "https://calendar.google.com/event" }), { status: 200 });
      }
      if (/\/events\/[0-9a-f]{64}$/.test(url) && method === "GET") {
        if (createdId && url.endsWith(`/events/${createdId}`)) {
          return new Response(JSON.stringify({ id: createdId, htmlLink: "https://calendar.google.com/event" }), { status: 200 });
        }
        return new Response(JSON.stringify({ error: { errors: [{ reason: "notFound" }] } }), { status: 404 });
      }
      return new Response(JSON.stringify({ error: { errors: [{ reason: "notFound" }] } }), { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const approved = {
      requestId: "request-unique-123",
      approvedByUserId: "owner-1",
      approvedAt: "2026-12-12T15:00:00.000Z",
      serviceName: "Consulenza",
      startsAt: "2026-12-14T10:00:00.000Z",
      endsAt: "2026-12-14T10:30:00.000Z",
      timeZone: "Europe/Rome"
    };

    const first = await createApprovedGoogleEvent("access-token", "primary", approved);
    const second = await createApprovedGoogleEvent("access-token", "primary", approved);

    expect(first.eventId).toMatch(/^[0-9a-f]{64}$/);
    expect(second).toEqual(first);
    expect(fetchMock.mock.calls.filter((call) => call[1]?.method === "POST" && String(call[0]).endsWith("/events"))).toHaveLength(1);
  });

  it("recovers a concurrent insert when Google returns HTTP 409", async () => {
    let insertedId = "";
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (url.includes("/events?")) return new Response(JSON.stringify({ items: [] }), { status: 200 });
      if (url.includes("/freeBusy")) return new Response(JSON.stringify({ calendars: { primary: { busy: [] } } }), { status: 200 });
      if (url.endsWith("/events") && method === "POST") {
        insertedId = (JSON.parse(String(init?.body)) as { id: string }).id;
        return new Response(JSON.stringify({ error: { errors: [{ reason: "duplicate" }] } }), { status: 409 });
      }
      if (url.endsWith(`/events/${insertedId}`) && method === "GET") {
        return new Response(JSON.stringify({ id: insertedId }), { status: 200 });
      }
      return new Response(JSON.stringify({ error: { errors: [{ reason: "notFound" }] } }), { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await createApprovedGoogleEvent("access-token", "primary", {
      requestId: "request-concurrent-456",
      approvedByUserId: "owner-1",
      approvedAt: "2026-12-12T15:00:00.000Z",
      serviceName: "Visita",
      startsAt: "2026-12-14T11:00:00.000Z",
      endsAt: "2026-12-14T11:30:00.000Z",
      timeZone: "Europe/Rome"
    });

    expect(result.eventId).toBe(insertedId);
    expect(fetchMock.mock.calls.filter((call) => call[1]?.method === "POST" && String(call[0]).endsWith("/events"))).toHaveLength(1);
  });
});
