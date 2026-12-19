import { createHash, randomBytes } from "node:crypto";

export type CalendarProvider = "google" | "microsoft";

export async function readCalendarProviderJson(response: Response, maxBytes = 64 * 1024): Promise<Record<string, unknown>> {
  const declaredLength = Number(response.headers.get("content-length") ?? "0");
  if (declaredLength > maxBytes || !response.body) {
    throw new Error("Calendar provider response is invalid.");
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error("Calendar provider response exceeds the allowed size.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const parsed: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Calendar provider response is invalid.");
  }
  return parsed as Record<string, unknown>;
}

export function calendarOwnerSubject(actorSubject: string, requestedSubject?: string) {
  if (!actorSubject || (requestedSubject && requestedSubject !== actorSubject)) {
    throw new Error("Ogni professionista deve autorizzare personalmente il proprio calendario.");
  }
  return actorSubject;
}
export const newCalendarState = () => randomBytes(32).toString("base64url");
export const hashCalendarState = (state: string) => createHash("sha256").update(state).digest("hex");
export function calendarEventTransactionId(appointmentId: string) {
  return "sanita360-" + createHash("sha256").update(appointmentId).digest("hex");
}

export function calendarRedirectUri(provider: CalendarProvider) {
  const configured = provider === "google"
    ? process.env.GOOGLE_CALENDAR_REDIRECT_URI
    : process.env.MICROSOFT_CALENDAR_REDIRECT_URI;
  if (!configured) throw new Error("Calendar OAuth redirect URI is not configured.");
  const redirect = new URL(configured);
  const localDevelopment = process.env.NODE_ENV !== "production" &&
    redirect.protocol === "http:" && ["localhost", "127.0.0.1"].includes(redirect.hostname);
  if ((redirect.protocol !== "https:" && !localDevelopment) || redirect.username || redirect.password || redirect.hash) {
    throw new Error("Calendar OAuth redirect URI must use HTTPS and cannot contain credentials or fragments.");
  }
  redirect.searchParams.set("provider", provider);
  return redirect.toString();
}

export function calendarCallbackReturnUrl(
  provider: CalendarProvider,
  status: "connected" | "error",
  returnToCrm = false,
) {
  const callback = new URL(calendarRedirectUri(provider));
  const destination = new URL("/", callback.origin);
  destination.searchParams.set("calendar", status);
  destination.searchParams.set("section", "agenda");
  if (returnToCrm) destination.searchParams.set("crm", "1");
  return destination.toString();
}

export function calendarAuthorizationUrl(provider: CalendarProvider, state: string) {
  const redirectUri = calendarRedirectUri(provider);
  if (provider === "google") {
    const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID;
    if (!clientId) throw new Error("Google Calendar OAuth is not configured.");
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      access_type: "offline",
      prompt: "consent",
      include_granted_scopes: "true",
      scope: "openid email https://www.googleapis.com/auth/calendar.events.freebusy https://www.googleapis.com/auth/calendar.events.owned",
      state,
    });
    return "https://accounts.google.com/o/oauth2/v2/auth?" + params.toString();
  }
  const clientId = process.env.MICROSOFT_CALENDAR_CLIENT_ID;
  if (!clientId) throw new Error("Microsoft Calendar OAuth is not configured.");
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    response_mode: "query",
    prompt: "consent",
    scope: "openid email offline_access User.Read Calendars.ReadWrite",
    state,
  });
  return "https://login.microsoftonline.com/common/oauth2/v2.0/authorize?" + params.toString();
}

export async function exchangeCalendarCode(provider: CalendarProvider, code: string) {
  const redirectUri = calendarRedirectUri(provider);
  const google = provider === "google";
  const clientId = google ? process.env.GOOGLE_CALENDAR_CLIENT_ID : process.env.MICROSOFT_CALENDAR_CLIENT_ID;
  const clientSecret = google ? process.env.GOOGLE_CALENDAR_CLIENT_SECRET : process.env.MICROSOFT_CALENDAR_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Calendar OAuth credentials are not configured.");
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    code,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
  });
  const response = await fetch(
    google ? "https://oauth2.googleapis.com/token" : "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000) },
  );
  if (!response.ok) throw new Error("Calendar authorization could not be completed.");
  const tokens = await readCalendarProviderJson(response, 64 * 1024);
  if (typeof tokens.access_token !== "string" || tokens.access_token.length < 1 || tokens.access_token.length > 8192 ||
      (tokens.refresh_token !== undefined && (typeof tokens.refresh_token !== "string" || tokens.refresh_token.length > 8192)) ||
      (tokens.expires_in !== undefined && (typeof tokens.expires_in !== "number" || !Number.isFinite(tokens.expires_in) || tokens.expires_in < 1 || tokens.expires_in > 86_400)) ||
      (tokens.scope !== undefined && typeof tokens.scope !== "string")) {
    throw new Error("Calendar provider returned invalid token data.");
  }
  const grantedScopes = new Set((typeof tokens.scope === "string" ? tokens.scope : "").split(/\s+/).filter(Boolean));
  const requiredScopes = google
    ? ["https://www.googleapis.com/auth/calendar.events.freebusy", "https://www.googleapis.com/auth/calendar.events.owned"]
    : ["Calendars.ReadWrite"];
  if (!requiredScopes.every((scope) => grantedScopes.has(scope))) {
    throw new Error("Il provider non ha concesso tutti i permessi necessari per sincronizzare il calendario.");
  }
  return tokens as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    token_type?: string;
    scope?: string;
  };
}

export async function getCalendarAccountLabel(provider: CalendarProvider, accessToken: string) {
  const url = provider === "google" ? "https://www.googleapis.com/oauth2/v2/userinfo" : "https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName";
  const response = await fetch(url, {
    headers: { Authorization: "Bearer " + accessToken },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) return null;
  const data = await readCalendarProviderJson(response, 16 * 1024);
  const label = [data.email, data.mail, data.userPrincipalName]
    .find((value) => typeof value === "string" && value.length > 0 && value.length <= 320);
  return typeof label === "string" ? label : null;
}

export async function refreshCalendarAccessToken(provider: CalendarProvider, refreshToken: string) {
  const google = provider === "google";
  const clientId = google ? process.env.GOOGLE_CALENDAR_CLIENT_ID : process.env.MICROSOFT_CALENDAR_CLIENT_ID;
  const clientSecret = google ? process.env.GOOGLE_CALENDAR_CLIENT_SECRET : process.env.MICROSOFT_CALENDAR_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Calendar OAuth credentials are not configured.");
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });
  const response = await fetch(
    google ? "https://oauth2.googleapis.com/token" : "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000) },
  );
  if (!response.ok) throw new Error("Calendar authorization must be renewed.");
  const tokens = await readCalendarProviderJson(response, 64 * 1024);
  if (typeof tokens.access_token !== "string" || tokens.access_token.length < 1 || tokens.access_token.length > 8192 ||
      (tokens.refresh_token !== undefined && (typeof tokens.refresh_token !== "string" || tokens.refresh_token.length > 8192)) ||
      (tokens.expires_in !== undefined && (typeof tokens.expires_in !== "number" || !Number.isFinite(tokens.expires_in) || tokens.expires_in < 1 || tokens.expires_in > 86_400)) ||
      (tokens.scope !== undefined && typeof tokens.scope !== "string")) {
    throw new Error("Calendar provider returned invalid refresh-token data.");
  }
  if (typeof tokens.scope === "string") {
    const grantedScopes = new Set(tokens.scope.split(/\\s+/).filter(Boolean));
    const requiredScopes = google
      ? ["https://www.googleapis.com/auth/calendar.events.freebusy", "https://www.googleapis.com/auth/calendar.events.owned"]
      : ["Calendars.ReadWrite"];
    if (!requiredScopes.every((scope) => grantedScopes.has(scope))) {
      throw new Error("Il rinnovo del calendario non ha mantenuto tutti i permessi necessari.");
    }
  }
  return tokens as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
    token_type?: string;
  };
}
