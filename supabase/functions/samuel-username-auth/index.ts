import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

type Action = "register" | "login" | "recover";
type UsernameRow = { login_email: string; auth_user_id: string; recovery_code_hash: string };

const allowedOrigins = new Set([
  "https://prezzospesa.it",
  "https://www.prezzospesa.it",
  "http://localhost:3000",
]);

const json = (body: unknown, status = 200, origin?: string | null) => {
  const headers = new Headers({ "Content-Type": "application/json", "Cache-Control": "no-store", "Vary": "Origin" });
  if (origin && allowedOrigins.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Headers", "authorization, x-client-info, apikey, content-type");
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  }
  return new Response(JSON.stringify(body), { status, headers });
};
const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
async function sha256(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}
const timedFetch: typeof fetch = (input, init = {}) => fetch(input, { ...init, signal: AbortSignal.timeout(12000) });

function makeRecoveryCode() {
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return hex(bytes).toUpperCase();
}
function defaultKey(jsonEnv: string, legacyEnv: string) {
  const legacy = Deno.env.get(legacyEnv);
  if (legacy) return legacy;
  const raw = Deno.env.get(jsonEnv);
  if (!raw) return "";
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed.default === "string" ? parsed.default : "";
  } catch {
    return "";
  }
}
function normalizeUsername(value: unknown) {
  return String(value ?? "").normalize("NFKC").trim().toLowerCase();
}
function validPassword(value: unknown) {
  if (typeof value !== "string") return false;
  const bytes = new TextEncoder().encode(value).length;
  return value.length >= 10 && bytes <= 72;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin && !allowedOrigins.has(origin)) return json({ error: "Origine non autorizzata." }, 403);
    return new Response(null, { status: 204, headers: {
      ...(origin ? {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Vary": "Origin",
      } : {}),
    }});
  }
  if (origin && !allowedOrigins.has(origin)) return json({ error: "Origine non autorizzata." }, 403);
  if (req.method !== "POST") return json({ error: "Metodo non consentito." }, 405, origin);
  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > 4096) return json({ error: "Richiesta troppo grande." }, 413, origin);

  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = defaultKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = defaultKey("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY") || req.headers.get("apikey") || "";
  if (!url || !serviceKey || !anonKey) return json({ error: "Configurazione di accesso non disponibile." }, 503, origin);

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > 4096) return json({ error: "Richiesta troppo grande." }, 413, origin);
    body = raw ? JSON.parse(raw) : {};
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Richiesta non valida." }, 400, origin);
  } catch { return json({ error: "Richiesta non valida." }, 400, origin); }

  const action = body.action as Action;
  if (!["register", "login", "recover"].includes(action)) return json({ error: "Operazione non valida." }, 400, origin);
  const username = normalizeUsername(body.nickname);
  if (!/^[a-z0-9][a-z0-9._-]{2,23}$/.test(username)) {
    return json({ error: "Il nickname deve avere 3–24 caratteri: lettere, numeri, punto, trattino o underscore." }, 400, origin);
  }
  const password = typeof body.password === "string" ? body.password : "";
  if ((action === "register" || action === "recover") && !validPassword(password)) {
    return json({ error: "La password deve contenere almeno 10 caratteri." }, 400, origin);
  }
  if (action === "login" && (!password || new TextEncoder().encode(password).length > 72)) {
    return json({ error: "Nickname o password non corretti." }, 401, origin);
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: timedFetch } });
  const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: timedFetch } });
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ipHash = await sha256(serviceKey + ":ip:" + ip);
  const userHash = await sha256(serviceKey + ":username:" + username);

  async function allowed(bucket: string, limit: number, seconds: number) {
    const { data, error } = await admin.rpc("samuel_auth_rate_limit", { p_bucket: bucket, p_limit: limit, p_window_seconds: seconds });
    if (error) throw error;
    return data === true;
  }

  try {
    const ipLimit = action === "register" || action === "recover"
      ? await allowed(action + ":ip:" + ipHash, 5, 3600)
      : await allowed("login:ip:" + ipHash, 25, 900);
    if (!ipLimit) return json({ error: "Troppi tentativi. Riprova più tardi." }, 429, origin);
    if (action !== "register" && !(await allowed(action + ":user:" + userHash, action === "recover" ? 5 : 10, 900))) {
      return json({ error: "Troppi tentativi. Riprova più tardi." }, 429, origin);
    }

    if (action === "register") {
      const nickname = String(body.nickname ?? "").normalize("NFKC").trim();
      const recoveryCode = makeRecoveryCode();
      const recoveryHash = await sha256(recoveryCode);
      const loginEmail = "u-" + crypto.randomUUID().replaceAll("-", "") + "@samuel.invalid";
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email: loginEmail, password, email_confirm: true,
        user_metadata: { username, display_name: nickname },
      });
      if (createError || !created.user) return json({ error: "Non riesco a creare l'account. Riprova tra poco." }, 400, origin);

      const { error: mappingError } = await admin.rpc("samuel_auth_register_username", {
        p_username: username, p_auth_user_id: created.user.id, p_login_email: loginEmail,
        p_display_name: nickname, p_recovery_code_hash: recoveryHash,
      });
      if (mappingError) {
        await admin.auth.admin.deleteUser(created.user.id);
        if (mappingError.code === "23505") return json({ error: "Questo nickname è già in uso. Scegline un altro." }, 409, origin);
        return json({ error: "Non riesco a completare la registrazione. Riprova." }, 500, origin);
      }

      const { data: signed, error: signError } = await auth.auth.signInWithPassword({ email: loginEmail, password });
      if (signError || !signed.session) {
        await admin.rpc("samuel_auth_delete_username", { p_username: username, p_auth_user_id: created.user.id });
        await admin.auth.admin.deleteUser(created.user.id);
        return json({ error: "Account creato ma accesso non completato. Riprova la registrazione." }, 503, origin);
      }
      return json({ session: signed.session, recovery_code: recoveryCode, nickname }, 200, origin);
    }

    const { data: rows, error: lookupError } = await admin.rpc("samuel_auth_lookup_username", { p_username: username });
    if (lookupError) return json({ error: "Servizio di accesso temporaneamente non disponibile." }, 503, origin);
    const record = (Array.isArray(rows) ? rows[0] : null) as UsernameRow | undefined;
    if (!record) return json({ error: "Nickname, password o codice di recupero non corretti." }, 401, origin);

    if (action === "login") {
      const { data: signed, error: signError } = await auth.auth.signInWithPassword({ email: record.login_email, password });
      if (signError || !signed.session) return json({ error: "Nickname o password non corretti." }, 401, origin);
      return json({ session: signed.session, nickname: username }, 200, origin);
    }

    const recoveryCode = typeof body.recovery_code === "string" ? body.recovery_code.replace(/\s+/g, "").toUpperCase() : "";
    if (!/^[A-F0-9]{40}$/.test(recoveryCode)) return json({ error: "Nickname o codice di recupero non corretti." }, 401, origin);
    const suppliedHash = await sha256(recoveryCode);
    if (suppliedHash !== record.recovery_code_hash) return json({ error: "Nickname o codice di recupero non corretti." }, 401, origin);

    const newRecoveryCode = makeRecoveryCode();
    const newRecoveryHash = await sha256(newRecoveryCode);
    const { data: rotated, error: rotateError } = await admin.rpc("samuel_auth_rotate_recovery_code", {
      p_username: username, p_expected_hash: record.recovery_code_hash, p_new_hash: newRecoveryHash,
    });
    if (rotateError || rotated !== true) return json({ error: "Il codice di recupero non è valido o è già stato utilizzato." }, 401, origin);

    const { error: updateError } = await admin.auth.admin.updateUserById(record.auth_user_id, { password });
    if (updateError) {
      await admin.rpc("samuel_auth_rotate_recovery_code", {
        p_username: username, p_expected_hash: newRecoveryHash, p_new_hash: record.recovery_code_hash,
      });
      return json({ error: "Non riesco a reimpostare la password. Riprova." }, 503, origin);
    }
    const { error: revokeError } = await admin.rpc("samuel_revoke_user_sessions", { p_user_id: record.auth_user_id });
    if (revokeError) return json({ error: "Password aggiornata, ma non è stato possibile chiudere le altre sessioni. Contatta il supporto." }, 503, origin);
    const { data: signed, error: signError } = await auth.auth.signInWithPassword({ email: record.login_email, password });
    if (signError || !signed.session) {
      await admin.rpc("samuel_auth_rotate_recovery_code", {
        p_username: username,
        p_expected_hash: newRecoveryHash,
        p_new_hash: record.recovery_code_hash,
      });
      return json({ error: "Password aggiornata. Il codice di recupero precedente resta valido: riprova ad accedere." }, 503, origin);
    }
    return json({ session: signed.session, recovery_code: newRecoveryCode, nickname: username }, 200, origin);
  } catch (error) {
    console.error("[samuel-username-auth] request failed");
    return json({ error: "Servizio di accesso temporaneamente non disponibile." }, 503, origin);
  }
});
