import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set(["https://prezzospesa.it", "https://www.prezzospesa.it", "http://localhost:3000"]);
const timedFetch: typeof fetch = (input, init = {}) => fetch(input, { ...init, signal: AbortSignal.timeout(12000) });
const cors = (origin?: string | null) => ({
  ...(origin && allowedOrigins.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const json = (body: unknown, status = 200, origin?: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json", "Cache-Control": "no-store" } });

function decodeSessionId(token: string): string | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")));
    return typeof payload.session_id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.session_id)
      ? payload.session_id
      : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (origin && !allowedOrigins.has(origin)) return json({ active: false, error: "Origine non autorizzata." }, 403);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== "POST") return json({ active: false }, 405, origin);

  const authorization = req.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8192 || Number(req.headers.get("content-length") || 0) > 2048) return json({ active: false }, 401, origin);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ active: false }, 503, origin);

  try {
    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: timedFetch },
    });
    const tokenDigest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
    const tokenHash = Array.from(new Uint8Array(tokenDigest), b => b.toString(16).padStart(2, "0")).join("");
    const { data: allowed, error: limitError } = await admin.rpc("samuel_auth_rate_limit", {
      p_bucket: "session-check:" + tokenHash,
      p_limit: 120,
      p_window_seconds: 60,
    });
    if (limitError) return json({ active: false }, 503, origin);
    if (!allowed) return json({ active: false }, 429, origin);

    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) return json({ active: false }, 401, origin);
    const sessionId = decodeSessionId(token);
    if (!sessionId) return json({ active: false }, 401, origin);

    const { data: active, error: sessionError } = await admin.rpc("samuel_is_session_active", {
      p_user_id: data.user.id,
      p_session_id: sessionId,
    });
    if (sessionError) return json({ active: false }, 503, origin);
    return json({ active: active === true }, active === true ? 200 : 401, origin);
  } catch {
    return json({ active: false }, 503, origin);
  }
});
