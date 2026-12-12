const GOOGLE_API = "https://www.googleapis.com/calendar/v3";

export class GoogleCalendarError extends Error {
  constructor(message: string, readonly status: number, readonly reason?: string) {
    super(message);
    this.name = "GoogleCalendarError";
  }
}
export class GoogleSyncTokenExpiredError extends Error {
  constructor() { super("Google Calendar sync token expired; run a full sync."); this.name = "GoogleSyncTokenExpiredError"; }
}
export type BusyInterval = { start: string; end: string };
export type ApprovedCalendarEvent = {
  requestId: string;
  approvedByUserId: string;
  approvedAt: string;
  serviceName: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
};

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function base64UrlDecode(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
function decodeEncryptionKey(encoded: string): Uint8Array {
  const key = base64UrlDecode(encoded.replace(/\+/g, "-").replace(/\//g, "_"));
  if (key.byteLength !== 32) throw new Error("FLUSSO_TOKEN_ENCRYPTION_KEY must decode to exactly 32 bytes.");
  return key;
}

// WebCrypto's DOM typings require an ArrayBuffer-backed BufferSource.
// Copying also prevents passing a SharedArrayBuffer-backed view at runtime.
function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export async function encryptGoogleRefreshToken(token: string, encodedKey: string): Promise<string> {
  if (!token) throw new Error("Missing Google refresh token.");
  const keyBytes = decodeEncryptionKey(encodedKey);
  const key = await crypto.subtle.importKey("raw", toArrayBuffer(keyBytes), { name: "AES-GCM" }, false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv: toArrayBuffer(iv) }, key, toArrayBuffer(new TextEncoder().encode(token)));
  return `v1.${base64UrlEncode(iv)}.${base64UrlEncode(new Uint8Array(ciphertext))}`;
}

export async function decryptGoogleRefreshToken(ciphertext: string, encodedKey: string): Promise<string> {
  const [version, ivPart, dataPart, extra] = ciphertext.split(".");
  if (version !== "v1" || !ivPart || !dataPart || extra !== undefined) throw new Error("Unsupported encrypted token format.");
  const keyBytes = decodeEncryptionKey(encodedKey);
  const key = await crypto.subtle.importKey("raw", toArrayBuffer(keyBytes), { name: "AES-GCM" }, false, ["decrypt"]);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: toArrayBuffer(base64UrlDecode(ivPart)) },
    key,
    toArrayBuffer(base64UrlDecode(dataPart))
  );
  return new TextDecoder().decode(plaintext);
}


export const GOOGLE_CALENDAR_READ_SCOPES = [
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
  "https://www.googleapis.com/auth/calendar.events.freebusy"
] as const;
export const GOOGLE_CALENDAR_WRITE_SCOPES = [
  "https://www.googleapis.com/auth/calendar.events"
] as const;

export function buildGoogleAuthorizationUrl(input: {
  clientId: string; redirectUri: string; state: string; writeAccess?: boolean;
}): string {
  if (!input.clientId || !input.redirectUri || input.state.length < 32) {
    throw new Error("Google OAuth client, redirect URI and a high-entropy state are required.");
  }
  const query = new URLSearchParams({
    client_id: input.clientId,
    redirect_uri: input.redirectUri,
    response_type: "code",
    access_type: "offline",
    include_granted_scopes: "true",
    state: input.state,
    prompt: "consent",
    scope: [...GOOGLE_CALENDAR_READ_SCOPES, ...(input.writeAccess ? GOOGLE_CALENDAR_WRITE_SCOPES : [])].join(" ")
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${query.toString()}`;
}

export async function exchangeGoogleAuthorizationCode(input: {
  code: string; redirectUri: string; clientId: string; clientSecret: string;
}): Promise<{ accessToken: string; refreshToken: string; expiresAt: string; grantedScopes: string[] }> {
  if (!input.code || !input.redirectUri || !input.clientId || !input.clientSecret) {
    throw new Error("Google OAuth callback is missing required configuration.");
  }
  const body = new URLSearchParams({
    code: input.code, client_id: input.clientId, client_secret: input.clientSecret,
    redirect_uri: input.redirectUri, grant_type: "authorization_code"
  });
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body
  });
  const result = await response.json() as GoogleTokenResponse & { refresh_token?: string };
  if (!response.ok || !result.access_token || !result.refresh_token) {
    throw new GoogleCalendarError("Google authorization exchange failed; user may need to reconnect.", response.status, result.error);
  }
  return {
    accessToken: result.access_token,
    refreshToken: result.refresh_token,
    expiresAt: new Date(Date.now() + Math.max(60, result.expires_in ?? 3600) * 1000).toISOString(),
    grantedScopes: (result.scope ?? "").split(" ").filter(Boolean)
  };
}

export async function listGoogleCalendars(accessToken: string): Promise<{ id: string; summary: string; primary?: boolean; timeZone?: string }[]> {
  const result = await googleRequest<{ items?: { id?: string; summary?: string; primary?: boolean; timeZone?: string }[] }>(
    accessToken, "/users/me/calendarList?minAccessRole=writer&showDeleted=false"
  );
  return (result.items ?? []).filter((item): item is { id: string; summary: string; primary?: boolean; timeZone?: string } => Boolean(item.id && item.summary));
}

export async function revokeGoogleToken(token: string): Promise<void> {
  const response = await fetch("https://oauth2.googleapis.com/revoke", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ token })
  });
  if (!response.ok) throw new GoogleCalendarError("Google token revocation failed.", response.status);
}

type GoogleTokenResponse = { access_token?: string; expires_in?: number; scope?: string; token_type?: string; error?: string };
export async function refreshGoogleAccessToken(refreshToken: string, env: {
  FLUSSO_GOOGLE_CLIENT_ID: string; FLUSSO_GOOGLE_CLIENT_SECRET: string;
}): Promise<{ accessToken: string; expiresAt: string; scope: string }> {
  if (!env.FLUSSO_GOOGLE_CLIENT_ID || !env.FLUSSO_GOOGLE_CLIENT_SECRET) throw new Error("Google OAuth is not configured.");
  const body = new URLSearchParams({
    client_id: env.FLUSSO_GOOGLE_CLIENT_ID,
    client_secret: env.FLUSSO_GOOGLE_CLIENT_SECRET,
    refresh_token: refreshToken,
    grant_type: "refresh_token"
  });
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body
  });
  const result = await response.json() as GoogleTokenResponse;
  if (!response.ok || !result.access_token) throw new GoogleCalendarError("Google token refresh failed.", response.status, result.error);
  return {
    accessToken: result.access_token,
    expiresAt: new Date(Date.now() + Math.max(60, result.expires_in ?? 3600) * 1000).toISOString(),
    scope: result.scope ?? ""
  };
}

async function googleRequest<T>(accessToken: string, path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${GOOGLE_API}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${accessToken}`,
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...init.headers
    }
  });
  if (response.status === 410) throw new GoogleSyncTokenExpiredError();
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const reason = (data as { error?: { errors?: { reason?: string }[] } } | null)?.error?.errors?.[0]?.reason;
    throw new GoogleCalendarError("Google Calendar request failed.", response.status, reason);
  }
  return data as T;
}

export async function getCalendarBusyIntervals(input: {
  accessToken: string; calendarId: string; timeMin: string; timeMax: string; timeZone: string;
}): Promise<BusyInterval[]> {
  if (Date.parse(input.timeMin) >= Date.parse(input.timeMax)) throw new Error("Invalid FreeBusy time range.");
  const result = await googleRequest<{ calendars?: Record<string, { busy?: BusyInterval[]; errors?: unknown[] }> }>(
    input.accessToken,
    "/freeBusy",
    { method: "POST", body: JSON.stringify({
      timeMin: input.timeMin, timeMax: input.timeMax, timeZone: input.timeZone,
      items: [{ id: input.calendarId }]
    }) }
  );
  const calendar = result.calendars?.[input.calendarId];
  if (!calendar || calendar.errors?.length) throw new Error("Google Calendar availability could not be verified.");
  return calendar.busy ?? [];
}

async function stableGoogleEventId(requestId: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", toArrayBuffer(new TextEncoder().encode(requestId)));
  // Hex is a valid subset of Google's base32hex event-ID alphabet.
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function getGoogleEventById(accessToken: string, calendarId: string, eventId: string): Promise<{ id: string; htmlLink?: string } | null> {
  try {
    return await googleRequest<{ id: string; htmlLink?: string }>(
      accessToken,
      `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`
    );
  } catch (error) {
    if (error instanceof GoogleCalendarError && error.status === 404) return null;
    throw error;
  }
}

export async function createApprovedGoogleEvent(accessToken: string, calendarId: string, input: ApprovedCalendarEvent): Promise<{ eventId: string; htmlLink?: string }> {
  if (!input.approvedByUserId || !input.approvedAt || !Number.isFinite(Date.parse(input.approvedAt))) {
    throw new Error("A recorded human approval is required before creating a calendar event.");
  }
  if (!input.requestId || !Number.isFinite(Date.parse(input.startsAt)) || !Number.isFinite(Date.parse(input.endsAt)) || Date.parse(input.startsAt) >= Date.parse(input.endsAt)) {
    throw new Error("Invalid appointment details.");
  }

  // First recover any event created by an earlier version that used the private property.
  const query = new URLSearchParams({ privateExtendedProperty: `flussoRequestId=${input.requestId}`, showDeleted: "false" });
  const existing = await googleRequest<{ items?: { id?: string; htmlLink?: string }[] }>(
    accessToken, `/calendars/${encodeURIComponent(calendarId)}/events?${query.toString()}`
  );
  if (existing.items?.[0]?.id) return { eventId: existing.items[0].id, htmlLink: existing.items[0].htmlLink };

  // A deterministic Google event ID makes retries and concurrent approvals idempotent.
  const eventId = await stableGoogleEventId(input.requestId);
  const byId = await getGoogleEventById(accessToken, calendarId, eventId);
  if (byId) return { eventId: byId.id, htmlLink: byId.htmlLink };

  const busy = await getCalendarBusyIntervals({ accessToken, calendarId, timeMin: input.startsAt, timeMax: input.endsAt, timeZone: input.timeZone });
  if (busy.some((interval) => Date.parse(interval.start) < Date.parse(input.endsAt) && Date.parse(input.startsAt) < Date.parse(interval.end))) {
    throw new Error("The selected time is no longer available in Google Calendar.");
  }

  try {
    const created = await googleRequest<{ id: string; htmlLink?: string }>(
      accessToken,
      `/calendars/${encodeURIComponent(calendarId)}/events`,
      { method: "POST", body: JSON.stringify({
        id: eventId,
        summary: `Appuntamento · ${input.serviceName.slice(0, 100)}`,
        description: `Richiesta Flusso: ${input.requestId}`,
        start: { dateTime: input.startsAt, timeZone: input.timeZone },
        end: { dateTime: input.endsAt, timeZone: input.timeZone },
        extendedProperties: { private: { flussoRequestId: input.requestId, flussoApprovedBy: input.approvedByUserId } }
      }) }
    );
    return { eventId: created.id, htmlLink: created.htmlLink };
  } catch (error) {
    // A competing request may have inserted the same deterministic ID. A 409
    // means the insert already exists; fetch it rather than creating another.
    if (error instanceof GoogleCalendarError && error.status === 409) {
      const recovered = await getGoogleEventById(accessToken, calendarId, eventId);
      if (recovered) return { eventId: recovered.id, htmlLink: recovered.htmlLink };
    }
    throw error;
  }
}

export async function listCalendarEventsIncremental(input: {
  accessToken: string; calendarId: string; syncToken?: string; timeMin?: string; timeMax?: string;
}): Promise<{ items: unknown[]; nextSyncToken?: string; nextPageToken?: string }> {
  const query = new URLSearchParams({ singleEvents: "true", showDeleted: "true" });
  if (input.syncToken) query.set("syncToken", input.syncToken);
  else {
    if (input.timeMin) query.set("timeMin", input.timeMin);
    if (input.timeMax) query.set("timeMax", input.timeMax);
    query.set("maxResults", "2500");
  }
  return googleRequest<{ items?: unknown[]; nextSyncToken?: string; nextPageToken?: string }>(
    input.accessToken,
    accessTokenPath(input.calendarId, query)
  ).then((result) => ({ items: result.items ?? [], nextSyncToken: result.nextSyncToken, nextPageToken: result.nextPageToken }));
}
function accessTokenPath(calendarId: string, query: URLSearchParams): string {
  return `/calendars/${encodeURIComponent(calendarId)}/events?${query.toString()}`;
}

export async function updateGoogleEvent(accessToken: string, calendarId: string, eventId: string, patch: {
  startsAt?: string; endsAt?: string; timeZone: string; serviceName?: string;
}): Promise<void> {
  const body: Record<string, unknown> = {};
  if (patch.startsAt || patch.endsAt) {
    if (!patch.startsAt || !patch.endsAt || Date.parse(patch.startsAt) >= Date.parse(patch.endsAt)) {
      throw new Error("Both valid start and end times are required to move an event.");
    }
    const busy = await getCalendarBusyIntervals({
      accessToken, calendarId, timeMin: patch.startsAt, timeMax: patch.endsAt, timeZone: patch.timeZone
    });
    if (busy.some((interval) => Date.parse(interval.start) < Date.parse(patch.endsAt!) && Date.parse(patch.startsAt!) < Date.parse(interval.end))) {
      throw new Error("The proposed time is no longer available in Google Calendar.");
    }
    body.start = { dateTime: patch.startsAt, timeZone: patch.timeZone };
    body.end = { dateTime: patch.endsAt, timeZone: patch.timeZone };
  }
  if (patch.serviceName) body.summary = `Appuntamento · ${patch.serviceName.slice(0, 100)}`;
  await googleRequest(accessToken, `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`, {
    method: "PATCH", body: JSON.stringify(body)
  });
}

export async function deleteGoogleEvent(accessToken: string, calendarId: string, eventId: string): Promise<void> {
  await googleRequest<null>(
    accessToken,
    `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    { method: "DELETE" }
  );
}
