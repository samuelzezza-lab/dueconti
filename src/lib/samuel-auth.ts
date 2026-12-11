"use client";

export const SAMUEL_SESSION_KEY = "fuorisede-auth-v1";
const SB_URL = process.env.NEXT_PUBLIC_SAMUEL_AUTH_SUPABASE_URL || "https://cetoufgylarhsvjbmbxb.supabase.co";
const SB_KEY = process.env.NEXT_PUBLIC_SAMUEL_AUTH_SUPABASE_ANON_KEY || "sb_publishable_ZB8wJti6f9vNVNjd_j4YHg_mXt6fypP";
const PKCE_KEY = "samuel-auth-pkce-v1";

function notifySamuelSessionChange() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("samuel:session-changed"));
}

export type SamuelSession = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  persistent_until: number;
  user: { id: string; email?: string; user_metadata?: Record<string, unknown>; [key: string]: unknown };
};

const PERSISTENT_LOGIN_DAYS = 30;
const PERSISTENT_LOGIN_SECONDS = PERSISTENT_LOGIN_DAYS * 24 * 60 * 60;
const ACCESS_REFRESH_SKEW_SECONDS = 5 * 60;

function normalizeSession(data: any, persistentUntil?: number): SamuelSession {
  if (!data?.access_token || !data?.refresh_token || !data?.user?.id) {
    throw new Error("Supabase non ha restituito una sessione valida.");
  }
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Number(data.expires_at || (Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600))),
    persistent_until: Number(persistentUntil || data.persistent_until || (Math.floor(Date.now() / 1000) + PERSISTENT_LOGIN_SECONDS)),
    user: data.user,
  };
}

export function saveSamuelSession(data: unknown, persistentUntil?: number): SamuelSession {
  const session = normalizeSession(data, persistentUntil);
  localStorage.setItem(SAMUEL_SESSION_KEY, JSON.stringify(session));
  notifySamuelSessionChange();
  return session;
}

export function readSamuelSession(): SamuelSession | null {
  try {
    const raw = localStorage.getItem(SAMUEL_SESSION_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw);
    if (!value?.access_token || !value?.refresh_token || !value?.user?.id) return null;
    const now = Math.floor(Date.now() / 1000);
    // Migra le sessioni già presenti senza interrompere gli accessi esistenti.
    if (!Number.isFinite(Number(value.persistent_until))) {
      value.persistent_until = now + PERSISTENT_LOGIN_SECONDS;
      localStorage.setItem(SAMUEL_SESSION_KEY, JSON.stringify(value));
    }
    if (Number(value.persistent_until) <= now) {
      localStorage.removeItem(SAMUEL_SESSION_KEY);
      return null;
    }
    return value as SamuelSession;
  } catch {
    return null;
  }
}

async function authRequest(path: string, body?: unknown, method = "POST", token?: string) {
  const headers: Record<string, string> = { apikey: SB_KEY, "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  const response = await fetch(SB_URL + "/auth/v1/" + path, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const raw = await response.text();
  let data: any = {};
  try { data = raw ? JSON.parse(raw) : {}; } catch { data = {}; }
  if (!response.ok) {
    const message = data.msg || data.message || data.error_description || data.error;
    if (response.status === 400 && /invalid login credentials/i.test(String(message))) {
      throw new Error("Email o password non corretti.");
    }
    throw new Error(typeof message === "string" ? message : "Operazione non riuscita. Riprova.");
  }
  return data;
}

export async function refreshSamuelSession(session: SamuelSession) {
  const now = Math.floor(Date.now() / 1000);
  if (session.persistent_until <= now) {
    localStorage.removeItem(SAMUEL_SESSION_KEY);
    throw new Error("La sessione è scaduta. Accedi nuovamente al tuo account.");
  }
  if (session.expires_at > now + ACCESS_REFRESH_SKEW_SECONDS) return session;
  const data = await authRequest("token?grant_type=refresh_token", { refresh_token: session.refresh_token });
  // Il refresh ruota il refresh token ma non prolunga oltre il limite assoluto di 30 giorni.
  return saveSamuelSession(data, session.persistent_until);
}

export async function isGoogleProviderEnabled() {
  const settings = await authRequest("settings", undefined, "GET");
  return Boolean(settings?.external?.google);
}

export async function signInWithEmail(email: string, password: string) {
  return saveSamuelSession(await authRequest("token?grant_type=password", { email: email.trim().toLowerCase(), password }));
}

export async function signUpWithEmail(email: string, password: string, displayName: string) {
  const redirect = encodeURIComponent(window.location.origin + "/area-utente");
  const data = await authRequest("signup?redirect_to=" + redirect, {
    email: email.trim().toLowerCase(),
    password,
    data: { full_name: displayName.trim() },
  });
  if (data.access_token && data.refresh_token) return { session: saveSamuelSession(data), confirmationRequired: false };
  return { session: null, confirmationRequired: true };
}

export async function sendPasswordReset(email: string) {
  const redirect = encodeURIComponent(window.location.origin + "/area-utente?mode=recovery");
  await authRequest("recover?redirect_to=" + redirect, { email: email.trim().toLowerCase() });
}

export async function updateSamuelPassword(session: SamuelSession, password: string): Promise<void> {
  await authRequest("user", { password }, "PUT", session.access_token);
  // Global logout revokes all refreshable sessions, including other devices.
  await authRequest("logout?scope=global", undefined, "POST", session.access_token);
  localStorage.removeItem(SAMUEL_SESSION_KEY);
  notifySamuelSessionChange();
}

export async function updateSamuelProfile(session: SamuelSession, displayName: string) {
  const data = await authRequest("user", { data: { ...(session.user.user_metadata || {}), full_name: displayName.trim() } }, "PUT", session.access_token);
  const updated = { ...session, user: data };
  localStorage.setItem(SAMUEL_SESSION_KEY, JSON.stringify(updated));
  notifySamuelSessionChange();
  return updated as SamuelSession;
}

export async function signOutSamuel(session?: Pick<SamuelSession, "access_token"> | null) {
  // Clear the local account immediately, even when the network is unavailable.
  localStorage.removeItem(SAMUEL_SESSION_KEY);
  localStorage.removeItem(PKCE_KEY);
  notifySamuelSessionChange();
  if (session?.access_token) {
    try { await authRequest("logout", undefined, "POST", session.access_token); } catch {}
  }
}

function base64Url(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export async function signInWithGoogle() {
  const bytes = crypto.getRandomValues(new Uint8Array(48));
  const verifier = base64Url(bytes);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = base64Url(new Uint8Array(digest));
  localStorage.setItem(PKCE_KEY, verifier);
  const redirect = window.location.origin + "/area-utente";
  const url = new URL(SB_URL + "/auth/v1/authorize");
  url.searchParams.set("provider", "google");
  url.searchParams.set("redirect_to", redirect);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "s256");
  window.location.assign(url.toString());
}

export async function completeSamuelAuthRedirect(): Promise<SamuelSession | null> {
  const current = new URL(window.location.href);
  const oauthError = current.searchParams.get("error_description") || current.searchParams.get("error");
  if (oauthError) throw new Error(oauthError.replace(/\\+/g, " "));

  // Support Supabase email templates that redirect with token_hash, in addition
  // to the default confirmation URL and the OAuth PKCE authorization code.
  const tokenHash = current.searchParams.get("token_hash");
  const verificationType = current.searchParams.get("type");
  if (tokenHash && verificationType) {
    const allowedTypes = new Set(["signup", "invite", "magiclink", "recovery", "email_change", "email"]);
    if (!allowedTypes.has(verificationType)) throw new Error("Link di verifica non valido o scaduto.");
    const session = await confirmSamuelEmail(tokenHash, verificationType);
    current.searchParams.delete("token_hash");
    current.searchParams.delete("type");
    current.searchParams.delete("error");
    current.searchParams.delete("error_description");
    window.history.replaceState({}, "", current.pathname + current.search + current.hash);
    return session;
  }

  const code = current.searchParams.get("code");
  if (code) {
    const verifier = localStorage.getItem(PKCE_KEY);
    if (!verifier) throw new Error("Sessione di accesso non valida. Riprova con Google.");
    const data = await authRequest("token?grant_type=pkce", { auth_code: code, code_verifier: verifier });
    localStorage.removeItem(PKCE_KEY);
    current.searchParams.delete("code");
    window.history.replaceState({}, "", current.pathname + current.search + current.hash);
    return saveSamuelSession(data);
  }
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const accessToken = hash.get("access_token");
  const refreshToken = hash.get("refresh_token");
  if (accessToken && refreshToken) {
    const user = await authRequest("user", undefined, "GET", accessToken);
    const session = saveSamuelSession({
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: Number(hash.get("expires_in") || 3600),
      user,
    });
    window.history.replaceState({}, "", current.pathname + current.search);
    return session;
  }
  return null;
}

export async function confirmSamuelEmail(tokenHash: string, type: string) {
  const data = await authRequest("verify", { token_hash: tokenHash, type });
  return saveSamuelSession(data);
}
