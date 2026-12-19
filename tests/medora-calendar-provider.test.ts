import { afterEach, describe, expect, it, vi } from "vitest";
import {
  calendarAuthorizationUrl,
  calendarCallbackReturnUrl,
  readCalendarProviderJson,
  calendarEventTransactionId,
  exchangeCalendarCode,
  getCalendarAccountLabel,
  refreshCalendarAccessToken,
  calendarOwnerSubject,
  calendarRedirectUri,
  hashCalendarState,
  newCalendarState,
} from "../src/server/medora/calendar-provider";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("Sanità360 calendar OAuth configuration", () => {
  it("builds a Google authorization URL with the least required calendar scopes", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GOOGLE_CALENDAR_REDIRECT_URI", "https://sanita.example/api/medora/calendar/callback");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_ID", "google-client");
    const url = new URL(calendarAuthorizationUrl("google", "random-state"));
    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("client_id")).toBe("google-client");
    expect(url.searchParams.get("state")).toBe("random-state");
    expect(url.searchParams.get("access_type")).toBe("offline");
    expect(url.searchParams.get("redirect_uri")).toContain("provider=google");
    expect(url.searchParams.get("scope")).toContain("calendar.events.freebusy");
    expect(url.searchParams.get("scope")).toContain("calendar.events.owned");
  });

  it("builds a Microsoft authorization URL without using personal-calendar assumptions", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("MICROSOFT_CALENDAR_REDIRECT_URI", "https://sanita.example/api/medora/calendar/callback");
    vi.stubEnv("MICROSOFT_CALENDAR_CLIENT_ID", "microsoft-client");
    const url = new URL(calendarAuthorizationUrl("microsoft", "state-2"));
    expect(url.hostname).toBe("login.microsoftonline.com");
    expect(url.searchParams.get("client_id")).toBe("microsoft-client");
    expect(url.searchParams.get("scope")).toContain("Calendars.ReadWrite");
    expect(url.searchParams.get("scope")).toContain("offline_access");
    expect(url.searchParams.get("redirect_uri")).toContain("provider=microsoft");
  });

  it("rejects insecure production redirect URIs and allows localhost only in development", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GOOGLE_CALENDAR_REDIRECT_URI", "http://example.test/callback");
    expect(() => calendarRedirectUri("google")).toThrow(/HTTPS/);
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("GOOGLE_CALENDAR_REDIRECT_URI", "http://localhost:3000/api/medora/calendar/callback");
    expect(calendarRedirectUri("google")).toContain("provider=google");
  });

  it("generates stable non-sensitive transaction identifiers for calendar retries", () => {
    const first = calendarEventTransactionId("appointment-123");
    expect(first).toBe(calendarEventTransactionId("appointment-123"));
    expect(first).not.toBe(calendarEventTransactionId("appointment-456"));
    expect(first).toMatch(/^sanita360-[a-f0-9]{64}$/);
    expect(first).not.toContain("appointment-123");
  });

  it("only lets the authenticated professional authorize their own external calendar", () => {
    expect(calendarOwnerSubject("user-a")).toBe("user-a");
    expect(calendarOwnerSubject("user-a", "user-a")).toBe("user-a");
    expect(() => calendarOwnerSubject("user-a", "user-b")).toThrow(/personalmente/);
    expect(() => calendarOwnerSubject("", undefined)).toThrow();
  });

  it("uses redirect rejection and bounded responses for every credential-bearing provider call", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GOOGLE_CALENDAR_REDIRECT_URI", "https://sanita.example/api/medora/calendar/callback");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_ID", "google-client");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_SECRET", "google-secret");

    const fetchMock = vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/userinfo")) {
        return new Response(JSON.stringify({ email: "doctor@example.it" }), { status: 200 });
      }
      if (String(init?.body ?? "").includes("grant_type=refresh_token")) {
        return new Response(JSON.stringify({ access_token: "refreshed-access", expires_in: 3600 }), { status: 200 });
      }
      return new Response(JSON.stringify({
        access_token: "access-token",
        refresh_token: "refresh-token",
        expires_in: 3600,
        scope: "https://www.googleapis.com/auth/calendar.events.freebusy https://www.googleapis.com/auth/calendar.events.owned",
      }), { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const exchanged = await exchangeCalendarCode("google", "oauth-code");
    const refreshed = await refreshCalendarAccessToken("google", "refresh-token");
    const account = await getCalendarAccountLabel("google", "access-token");

    expect(exchanged.access_token).toBe("access-token");
    expect(refreshed.access_token).toBe("refreshed-access");
    expect(account).toBe("doctor@example.it");
    expect(fetchMock).toHaveBeenCalledTimes(3);
    for (const [, init] of fetchMock.mock.calls) {
      expect(init?.redirect).toBe("error");
    }
  });

  it("rejects oversized OAuth token responses before parsing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GOOGLE_CALENDAR_REDIRECT_URI", "https://sanita.example/api/medora/calendar/callback");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_ID", "google-client");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_SECRET", "google-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response("{" + " ".repeat(70 * 1024) + "}", { status: 200 }),
    ));
    await expect(exchangeCalendarCode("google", "oauth-code")).rejects.toThrow(/size|invalid/i);
  });

  it("creates unpredictable one-time states and hashes them deterministically", () => {
    const first = newCalendarState();
    const second = newCalendarState();
    expect(first).not.toBe(second);
    expect(hashCalendarState(first)).toHaveLength(64);
    expect(hashCalendarState(first)).toBe(hashCalendarState(first));
    expect(hashCalendarState(first)).not.toBe(hashCalendarState(second));
  });

  it("rejects a Google authorization that omits one of the minimum scopes", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GOOGLE_CALENDAR_REDIRECT_URI", "https://sanita.example/api/medora/calendar/callback");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_ID", "google-client");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_SECRET", "google-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      access_token: "access-token",
      refresh_token: "refresh-token",
      scope: "https://www.googleapis.com/auth/calendar.events.freebusy",
    }), { status: 200 })));
    await expect(exchangeCalendarCode("google", "oauth-code")).rejects.toThrow(/permessi necessari/);
  });

  it("rejects malformed token payloads and non-object JSON", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GOOGLE_CALENDAR_REDIRECT_URI", "https://sanita.example/api/medora/calendar/callback");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_ID", "google-client");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_SECRET", "google-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      access_token: "access-token",
      refresh_token: 7,
      expires_in: 3600,
      scope: "https://www.googleapis.com/auth/calendar.events.freebusy https://www.googleapis.com/auth/calendar.events.owned",
    }), { status: 200 })));
    await expect(exchangeCalendarCode("google", "oauth-code")).rejects.toThrow(/invalid token data/i);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("[]", { status: 200 })));
    await expect(exchangeCalendarCode("google", "oauth-code")).rejects.toThrow(/invalid/i);
  });

  it("rejects token endpoints that return an expired or unreasonable lifetime", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GOOGLE_CALENDAR_REDIRECT_URI", "https://sanita.example/api/medora/calendar/callback");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_ID", "google-client");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_SECRET", "google-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      access_token: "access-token",
      refresh_token: "refresh-token",
      expires_in: 0,
      scope: "https://www.googleapis.com/auth/calendar.events.freebusy https://www.googleapis.com/auth/calendar.events.owned",
    }), { status: 200 })));
    await expect(exchangeCalendarCode("google", "oauth-code")).rejects.toThrow(/invalid token data/i);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      access_token: "access-token",
      expires_in: 90_000,
    }), { status: 200 })));
    await expect(refreshCalendarAccessToken("google", "refresh-token")).rejects.toThrow(/invalid refresh-token data/i);
  });

  it("rejects OAuth redirect URIs with embedded credentials or fragments", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GOOGLE_CALENDAR_REDIRECT_URI", "https://user:password@sanita.example/callback");
    expect(() => calendarRedirectUri("google")).toThrow(/HTTPS/);
    vi.stubEnv("GOOGLE_CALENDAR_REDIRECT_URI", "https://sanita.example/callback#fragment");
    expect(() => calendarRedirectUri("google")).toThrow(/HTTPS/);
  });

  it("does not accept a missing response body from an OAuth provider", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GOOGLE_CALENDAR_REDIRECT_URI", "https://sanita.example/api/medora/calendar/callback");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_ID", "google-client");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_SECRET", "google-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 200 })));
    await expect(exchangeCalendarCode("google", "oauth-code")).rejects.toThrow(/invalid/i);
  });

  it("rejects oversized or malformed account identity responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("not-json", { status: 200 })));
    await expect(getCalendarAccountLabel("google", "access-token")).rejects.toThrow();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("x".repeat(20 * 1024), { status: 200 })));
    await expect(getCalendarAccountLabel("google", "access-token")).rejects.toThrow(/size|invalid/i);
  });


  it("bounds and validates JSON returned by calendar providers", async () => {
    await expect(readCalendarProviderJson(new Response(JSON.stringify({ id: "event-1" })), 1024))
      .resolves.toEqual({ id: "event-1" });
    await expect(readCalendarProviderJson(new Response("x".repeat(2048)), 1024))
      .rejects.toThrow(/size|invalid/i);
    await expect(readCalendarProviderJson(new Response("[]"), 1024))
      .rejects.toThrow(/invalid/i);
    await expect(readCalendarProviderJson(new Response("not-json"), 1024))
      .rejects.toThrow();
  });

  it("rejects provider responses without a body", async () => {
    await expect(readCalendarProviderJson(new Response(null), 1024))
      .rejects.toThrow(/invalid/i);
  });

  it("rejects interrupted and non-UTF-8 provider response streams", async () => {
    const interrupted = new Response(new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("{"));
        controller.error(new Error("provider disconnected"));
      },
    }));
    await expect(readCalendarProviderJson(interrupted, 1024)).rejects.toThrow();

    const invalidUtf8 = new Response(new Uint8Array([0xff, 0xfe]));
    await expect(readCalendarProviderJson(invalidUtf8, 1024)).rejects.toThrow();
  });

  it("builds OAuth completion redirects only from the registered HTTPS callback origin", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GOOGLE_CALENDAR_REDIRECT_URI", "https://sanita.example/api/medora/calendar/callback");
    const destination = new URL(calendarCallbackReturnUrl("google", "connected", true));
    expect(destination.origin).toBe("https://sanita.example");
    expect(destination.pathname).toBe("/");
    expect(destination.searchParams.get("calendar")).toBe("connected");
    expect(destination.searchParams.get("section")).toBe("agenda");
    expect(destination.searchParams.get("crm")).toBe("1");
  });

  it("rejects a refreshed Google token when the provider reports reduced calendar scopes", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_ID", "google-client");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_SECRET", "google-secret");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({
      access_token: "refreshed-access",
      expires_in: 3600,
      scope: "https://www.googleapis.com/auth/calendar.events.freebusy",
    }), { status: 200 })));
    await expect(refreshCalendarAccessToken("google", "refresh-token"))
      .rejects.toThrow(/non ha mantenuto tutti i permessi/);
  });

});