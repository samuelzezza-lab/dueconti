const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  }
});

async function hashIp(ip, secret) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(ip));
  return [...new Uint8Array(signature)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function verifyTurnstile(token, secret, ip) {
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
    headers: { "Content-Type": "application/x-www-form-urlencoded" }
  });
  if (!response.ok) return false;
  const result = await response.json();
  return result.success === true;
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.DB || !env.TURNSTILE_SECRET || !env.IP_HASH_SECRET) {
      return json({ status: "error", code: "service_unavailable" }, 503);
    }

    const contentType = request.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return json({ status: "error", code: "invalid_request" }, 415);
    }

    const raw = await request.text();
    if (raw.length > 8192) return json({ status: "error", code: "invalid_request" }, 413);

    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return json({ status: "error", code: "invalid_request" }, 400);
    }

    const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
    if (!emailValid) return json({ status: "error", code: "invalid_email" }, 400);
    if (data.consenso !== true) return json({ status: "error", code: "consent_required" }, 400);

    const token = typeof data.turnstileToken === "string" ? data.turnstileToken : "";
    if (!token) return json({ status: "error", code: "verification_failed" }, 400);

    const ip = request.headers.get("CF-Connecting-IP") || "";
    if (!ip) return json({ status: "error", code: "invalid_request" }, 400);

    const validChallenge = await verifyTurnstile(token, env.TURNSTILE_SECRET, ip);
    if (!validChallenge) return json({ status: "error", code: "verification_failed" }, 400);

    const ipHash = await hashIp(ip, env.IP_HASH_SECRET);

    await env.DB.prepare(
      "DELETE FROM waitlist_rate_limits WHERE created_at < datetime('now', '-24 hours')"
    ).run();

    const limitResult = await env.DB.prepare(
      "INSERT INTO waitlist_rate_limits (ip_hash) " +
      "SELECT ? WHERE (SELECT COUNT(*) FROM waitlist_rate_limits " +
      "WHERE ip_hash = ? AND created_at >= datetime('now', '-1 hour')) < 5"
    ).bind(ipHash, ipHash).run();

    if ((limitResult.meta?.changes || 0) !== 1) {
      return json({ status: "error", code: "rate_limited" }, 429);
    }

    const variant = data.variante === "B" ? "B" : "A";
    const rawSource = typeof data.fonte === "string" ? data.fonte.trim() : "";
    const source = (rawSource || "diretto").slice(0, 80);

    await env.DB.prepare(
      "INSERT INTO waitlist (email, variante, fonte, consenso_il, ip_hash) " +
      "VALUES (?, ?, ?, datetime('now'), ?) ON CONFLICT(email) DO NOTHING"
    ).bind(email, variant, source, ipHash).run();

    return json({ status: "ok" });
  } catch {
    return json({ status: "error", code: "internal_error" }, 500);
  }
}

export async function onRequest({ request }) {
  if (request.method !== "POST") {
    return json({ status: "error", code: "method_not_allowed" }, 405);
  }
  return json({ status: "error", code: "not_found" }, 404);
}
