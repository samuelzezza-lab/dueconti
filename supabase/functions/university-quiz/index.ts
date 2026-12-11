import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const QUIZ_URL = Deno.env.get("SUPABASE_URL")!;
const QUIZ_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
  ?? (Deno.env.get("SUPABASE_SECRET_KEYS") ? JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!).default : "");
const AUTH_URL = "https://cetoufgylarhsvjbmbxb.supabase.co";
const AUTH_PUBLIC_KEY = "sb_publishable_ZB8wJti6f9vNVNjd_j4YHg_mXt6fypP";

const allowedOrigins = new Set(["https://prezzospesa.it", "https://www.prezzospesa.it"]);

const corsHeaders = {
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function response(data: unknown, status = 200, origin = "") {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, ...(origin && allowedOrigins.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}), "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

async function sha256(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function rpc(name: string, body: Record<string, unknown>) {
  const result = await fetch(`${QUIZ_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: QUIZ_KEY, ...(QUIZ_KEY.startsWith("sb_secret_") ? {} : { Authorization: `Bearer ${QUIZ_KEY}` }), "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const raw = await result.text();
  if (!result.ok) throw new Error(`Database request failed (${result.status}): ${raw.slice(0, 180)}`);
  return raw ? JSON.parse(raw) : null;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (origin && !allowedOrigins.has(origin)) return response({ error: "Origine non autorizzata." }, 403);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...corsHeaders, ...(origin ? { "Access-Control-Allow-Origin": origin } : {}) } });
  if (req.method !== "POST") return response({ error: "Metodo non consentito." }, 405, origin);

  try {
    const requestIp = req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
    if (requestIp) {
      const requestIpHash = await sha256(requestIp);
      const preAuthAllowed = await rpc("university_quiz_check_rate_limit", {
        p_bucket: `preauth-ip:${requestIpHash}`, p_limit: 20, p_window_seconds: 600,
      });
      if (!preAuthAllowed) return response({ error: "Troppe richieste da questa connessione. Riprova tra qualche minuto." }, 429, origin);
    }

    const authorization = req.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token || token.length > 8192) return response({ error: "Accedi al tuo account per iniziare un quiz." }, 401, origin);

    // The quiz catalog and the Samuel Auth project are separate Supabase projects.
    // Validate the Samuel access token against its issuing Auth server, never by trusting client-supplied user IDs.
    const authCheck = await fetch(`${AUTH_URL}/auth/v1/user`, {
      headers: { apikey: AUTH_PUBLIC_KEY, Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!authCheck.ok) return response({ error: "Sessione scaduta. Accedi di nuovo al tuo account." }, 401, origin);
    const authUser = await authCheck.json();
    const sessionCheck = await fetch(`${AUTH_URL}/functions/v1/samuel-session-check`, {
      method: "POST",
      headers: { apikey: AUTH_PUBLIC_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: "{}",
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!sessionCheck.ok || (await sessionCheck.json().catch(() => ({}))).active !== true) {
      return response({ error: "Sessione scaduta. Accedi di nuovo al tuo account." }, 401, origin);
    }
    const userId = String(authUser?.id || "");
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
      return response({ error: "Account non valido." }, 401, origin);
    }

    const rawBody = await req.text();
    if (new TextEncoder().encode(rawBody).byteLength > 16 * 1024) return response({ error: "Richiesta troppo grande." }, 413, origin);
    let body: Record<string, unknown>;
    try { body = rawBody ? JSON.parse(rawBody) : {}; } catch { return response({ error: "Richiesta non valida." }, 400, origin); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return response({ error: "Richiesta non valida." }, 400, origin);
    const action = body?.action;
    if (action !== "delete_account_data" && (authUser?.is_anonymous || (!authUser?.email_confirmed_at && !authUser?.confirmed_at))) {
      return response({ error: "Conferma il tuo indirizzo email prima di iniziare i quiz." }, 403, origin);
    }
    if (action === "delete_account_data") {
      const deleted = await rpc("samuel_delete_university_user_data", { p_user_id: userId });
      if (deleted !== true) return response({ error: "Non è stato possibile eliminare i dati universitari." }, 503, origin);
      return response({ ok: true }, 200, origin);
    }
    if (action === "get_active_subject") {
      const activeSubject = await rpc("get_university_active_subject", { p_user_id: userId });
      return response(activeSubject || {}, 200, origin);
    }

    if (action === "set_active_subject") {
      const subjectId = typeof body?.subject_id === "string" ? body.subject_id : "";
      if (!subjectId || subjectId.length > 200 || !/^[a-z0-9][a-z0-9_-]*$/i.test(subjectId)) {
        return response({ error: "Seleziona una materia valida." }, 400, origin);
      }
      await rpc("set_university_active_subject", { p_user_id: userId, p_subject_id: subjectId });
      return response({ saved: true, subject_id: subjectId }, 200, origin);
    }

    if (action === "start") {
      const subjectId = typeof body?.subject_id === "string" ? body.subject_id : "";
      if (!subjectId || subjectId.length > 200 || !/^[a-z0-9][a-z0-9_-]*$/i.test(subjectId)) {
        return response({ error: "Seleziona una materia valida." }, 400, origin);
      }
      const activeSubject = await rpc("get_university_active_subject", { p_user_id: userId });
      if (activeSubject?.subject_id !== subjectId) {
        return response({ error: "La materia attiva è cambiata. Torna alla selezione e conferma la materia.", reason: "active_subject_mismatch" }, 409, origin);
      }

      // Abuse controls: account-level throttling plus privacy-preserving IP throttling.
      const userAllowed = await rpc("university_quiz_check_rate_limit", {
        p_bucket: `user:${userId}`, p_limit: 15, p_window_seconds: 3600,
      });
      if (!userAllowed) return response({ error: "Hai avviato molti quiz in poco tempo. Riprova tra un'ora." }, 429, origin);

      const ip = req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
      if (ip) {
        const ipHash = await sha256(ip);
        const ipAllowed = await rpc("university_quiz_check_rate_limit", {
          p_bucket: `ip:${ipHash}`, p_limit: 60, p_window_seconds: 3600,
        });
        if (!ipAllowed) return response({ error: "Troppe richieste da questa connessione. Riprova più tardi." }, 429, origin);
      }

      const mode = body?.mode === "practice" ? "practice" : "exam";
      const result = await rpc("start_university_quiz_sanitized", { p_user_id: userId, p_subject_id: subjectId, p_mode: mode });
      if (result?.allowed === false && result?.reason === "daily_limit") {
        return response({ ...result, error: "Hai già svolto i 5 quiz gratuiti di questa materia nelle ultime 24 ore." }, 429, origin);
      }
      if (result?.allowed === false && result?.reason === "not_enough_questions") {
        return response({ ...result, error: "Non ci sono ancora 10 domande valide disponibili per questa materia." }, 409, origin);
      }
      if (result?.allowed) {
        const expiresAt = Date.parse(String(result.expires_at || ""));
        if (Number.isFinite(expiresAt)) result.started_at = new Date(expiresAt - 24 * 60 * 60 * 1000).toISOString();
      }
      return response(result, 200, origin);
    }

    if (action === "review") {
      const attemptId = typeof body?.attempt_id === "string" ? body.attempt_id : "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(attemptId)) {
        return response({ error: "Tentativo non valido." }, 400, origin);
      }
      const review = await rpc("get_university_quiz_review", { p_user_id: userId, p_attempt_id: attemptId });
      if (!review?.completed) return response({ error: "La prova non risulta ancora completata." }, 409, origin);
      return response(review, 200, origin);
    }

    if (action === "complete") {
      const attemptId = typeof body?.attempt_id === "string" ? body.attempt_id : "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(attemptId)) {
        return response({ error: "Tentativo non valido." }, 400, origin);
      }
      const answers = body?.answers && typeof body.answers === "object" ? body.answers : {};
      const completed = await rpc("complete_university_quiz_v2", { p_user_id: userId, p_attempt_id: attemptId, p_answers: answers });
      return response(completed || { completed: false }, 200, origin);
    }

    return response({ error: "Operazione non riconosciuta." }, 400, origin);
  } catch (error) {
    console.error("university-quiz request failed");
    return response({ error: "Non riesco ad avviare il quiz. Riprova tra poco." }, 500, origin);
  }
});
