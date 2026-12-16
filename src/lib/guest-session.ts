export type GuestSession = {
  startedAt: number;
  expiresAt: number;
};

export const GUEST_SESSION_KEY = "samuel-guest-session-v1";
export const GUEST_SESSION_DAYS = 7;
const GUEST_SESSION_MS = GUEST_SESSION_DAYS * 24 * 60 * 60 * 1000;

export function startGuestSession(): GuestSession {
  const now = Date.now();
  const session = { startedAt: now, expiresAt: now + GUEST_SESSION_MS };
  try { localStorage.setItem(GUEST_SESSION_KEY, JSON.stringify(session)); } catch {}
  return session;
}

export function readGuestSession(): GuestSession | null {
  try {
    const raw = localStorage.getItem(GUEST_SESSION_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<GuestSession>;
    if (!Number.isFinite(value.startedAt) || !Number.isFinite(value.expiresAt) || Number(value.expiresAt) <= Date.now() || Number(value.expiresAt) - Number(value.startedAt) > GUEST_SESSION_MS) {
      localStorage.removeItem(GUEST_SESSION_KEY);
      return null;
    }
    return { startedAt: Number(value.startedAt), expiresAt: Number(value.expiresAt) };
  } catch {
    try { localStorage.removeItem(GUEST_SESSION_KEY); } catch {}
    return null;
  }
}

export function clearGuestSession(): void {
  try { localStorage.removeItem(GUEST_SESSION_KEY); } catch {}
}
