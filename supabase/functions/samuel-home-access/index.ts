import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

type Args = Record<string, unknown>;
const allowedOrigins = new Set([
  "https://prezzospesa.it",
  "https://www.prezzospesa.it",
  "http://localhost:3000",
]);
const rpcNames = new Set([
  "samuel_home_create",
  "samuel_home_join",
  "samuel_home_data",
  "samuel_home_add_task",
  "samuel_home_toggle_task",
  "samuel_home_add_event",
  "samuel_home_add_rotation",
]);
const argNames: Record<string, string[]> = {
  samuel_home_create: ["p_name", "p_password", "p_owner"],
  samuel_home_join: ["p_code", "p_password", "p_member"],
  samuel_home_data: ["p_code", "p_password"],
  samuel_home_add_task: ["p_code", "p_password", "p_title", "p_assignee", "p_due"],
  samuel_home_toggle_task: ["p_code", "p_password", "p_task", "p_member"],
  samuel_home_add_event: ["p_code", "p_password", "p_title", "p_date", "p_time", "p_member"],
  samuel_home_add_rotation: ["p_code", "p_password", "p_title", "p_assignee", "p_start", "p_days"],
};
const json = (body: unknown, status = 200, origin?: string | null) => {
  const headers = new Headers({ "Content-Type": "application/json", "Cache-Control": "no-store", "Vary": "Origin" });
  if (origin && allowedOrigins.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Headers", "authorization, x-client-info, apikey, content-type");
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  }
  return new Response(JSON.stringify(body), { status, headers });
};
const timedFetch: typeof fetch = (input, init = {}) => fetch(input, { ...init, signal: AbortSignal.timeout(12000) });
const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
async function sha256(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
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
function textArg(args: Args, key: string, min: number, max: number, optional = false) {
  const value = args[key];
  if (optional && (value === null || value === undefined || value === "")) return true;
  return typeof value === "string" && value.trim().length >= min && value.length <= max;
}
function validDate(value: unknown) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value + "T12:00:00Z"));
}
function validateArgs(rpc: string, args: Args): string | null {
  const allowed = argNames[rpc];
  if (!allowed || Object.keys(args).some((key) => !allowed.includes(key))) return "Richiesta non valida.";
  if (rpc === "samuel_home_create") {
    if (!textArg(args, "p_name", 2, 80) || !textArg(args, "p_password", 8, 128) || !textArg(args, "p_owner", 2, 64)) return "Completa nome casa, password e nickname.";
    return null;
  }
  if (!textArg(args, "p_code", 8, 64) || !/^[A-F0-9-]+$/i.test(String(args.p_code)) || !textArg(args, "p_password", 8, 128)) {
    return "Codice casa o password non validi.";
  }
  if (rpc === "samuel_home_join" && !textArg(args, "p_member", 2, 64)) return "Inserisci il nickname del membro.";
  if (rpc === "samuel_home_add_task" || rpc === "samuel_home_add_rotation") {
    if (!textArg(args, "p_title", 2, 120) || !textArg(args, "p_assignee", 2, 64)) return "Completa attività e persona.";
    if (rpc === "samuel_home_add_task" && !validDate(args.p_due)) return "Inserisci una data valida.";
    if (rpc === "samuel_home_add_rotation" && (!validDate(args.p_start) || !Number.isInteger(args.p_days) || Number(args.p_days) < 1 || Number(args.p_days) > 365)) return "La rotazione deve durare da 1 a 365 giorni.";
  }
  if (rpc === "samuel_home_toggle_task") {
    if (typeof args.p_task !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(args.p_task) || !textArg(args, "p_member", 2, 64)) return "Attività o membro non validi.";
  }
  if (rpc === "samuel_home_add_event") {
    if (!textArg(args, "p_title", 2, 120) || !validDate(args.p_date) || !textArg(args, "p_member", 2, 64)) return "Completa titolo, data e nickname.";
    if (!textArg(args, "p_time", 1, 8, true) || (args.p_time && !/^\d{2}:\d{2}(?::\d{2})?$/.test(String(args.p_time)))) return "Orario non valido.";
  }
  return null;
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
  if (origin && !allowedOrigins.has(origin)) return json({ error: "Origine non autorizzata." }, 403, origin);
  if (req.method !== "POST") return json({ error: "Metodo non consentito." }, 405, origin);

  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = defaultKey("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Servizio casa temporaneamente non disponibile." }, 503, origin);

  if (Number(req.headers.get("content-length") || 0) > 16 * 1024) return json({ error: "Richiesta troppo grande." }, 413, origin);
  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > 16 * 1024) return json({ error: "Richiesta troppo grande." }, 413, origin);
    body = raw ? JSON.parse(raw) : {};
  }
  catch { return json({ error: "Richiesta non valida." }, 400, origin); }

  const rpc = typeof body.rpc === "string" ? body.rpc : "";
  const args = body.args && typeof body.args === "object" && !Array.isArray(body.args) ? body.args as Args : {};
  if (!rpcNames.has(rpc)) return json({ error: "Operazione non consentita." }, 400, origin);
  const validation = validateArgs(rpc, args);
  if (validation) return json({ error: validation }, 400, origin);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: timedFetch } });
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ipHash = await sha256(serviceKey + ":ip:" + ip);
  const codeHash = typeof args.p_code === "string" ? await sha256(serviceKey + ":home:" + args.p_code.trim().toUpperCase()) : "";
  async function allowed(bucket: string, limit: number, seconds: number) {
    const { data, error } = await admin.rpc("samuel_auth_rate_limit", { p_bucket: bucket, p_limit: limit, p_window_seconds: seconds });
    if (error) throw error;
    return data === true;
  }

  try {
    if (rpc === "samuel_home_create") {
      if (!(await allowed("home:create:ip:" + ipHash, 5, 3600))) return json({ error: "Troppi tentativi di creazione. Riprova più tardi." }, 429, origin);
    } else {
      const isJoin = rpc === "samuel_home_join";
      if (isJoin) {
        if (!(await allowed("home:join:ip:" + ipHash, 20, 900))) return json({ error: "Troppi tentativi di accesso. Riprova più tardi." }, 429, origin);
      } else {
        if (!(await allowed("home:all:ip:" + ipHash, 600, 900))) return json({ error: "Troppe richieste. Riprova più tardi." }, 429, origin);
      }
      const codeBucket = rpc === "samuel_home_data" ? "home:read:code:" : isJoin ? "home:join:code:" : "home:write:code:";
      const codeLimit = rpc === "samuel_home_data" ? 240 : isJoin ? 12 : 120;
      if (!(await allowed(codeBucket + codeHash, codeLimit, 900))) {
        return json({ error: isJoin ? "Troppi tentativi di accesso a questa casa. Riprova più tardi." : "Troppe richieste per questa casa. Riprova tra poco." }, 429, origin);
      }
    }

    const { data, error } = await admin.rpc(rpc, args);
    if (error) {
      const message = typeof error.message === "string" && error.message.length <= 180 ? error.message : "Operazione non riuscita.";
      return json({ error: message }, 400, origin);
    }
    return json({ data }, 200, origin);
  } catch (error) {
    console.error("[samuel-home-access] request failed", error instanceof Error ? error.message : "unknown");
    return json({ error: "Servizio casa temporaneamente non disponibile." }, 503, origin);
  }
});
