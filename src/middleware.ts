import { NextRequest, NextResponse } from "next/server";

const publicPaths = ["/", "/app", "/console", "/security", "/privacy", "/chi-siamo", "/fonti", "/guide", "/area-utente", "/termini"];
const API_HEALTH_PATH = "/api/health";

function isPublicEditorialPath(pathname: string) {
  return publicPaths.includes(pathname) || pathname.startsWith("/guide/");
}

function withSecurityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  response.headers.set("Origin-Agent-Cluster", "?1");
  response.headers.set("Content-Security-Policy-Report-Only", "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self' https:; img-src 'self' data: blob: https:; font-src 'self' data: https:; style-src 'self' 'unsafe-inline' https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; connect-src 'self' https: wss:; frame-src 'self' https:");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(self), payment=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  response.headers.set("Cross-Origin-Resource-Policy", "same-site");
  if (process.env.NODE_ENV === "production") response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  return response;
}

async function bodyExceedsLimit(request: NextRequest, maxBytes: number) {
  if (!request.body) return false;
  const reader = request.clone().body?.getReader();
  if (!reader) return false;
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return false;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return true;
      }
    }
  } catch {
    return true;
  }
}

async function rateLimitApi(request: NextRequest) {
  if (process.env.NODE_ENV !== "production") return null;
  const base = process.env.SAMUEL_AUTH_SUPABASE_URL || "https://cetoufgylarhsvjbmbxb.supabase.co";
  const key = process.env.SAMUEL_AUTH_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) return NextResponse.json({ error: "Servizio temporaneamente non disponibile." }, { status: 503, headers: { "Cache-Control": "no-store" } });

  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-real-ip");
  if (!ip) return NextResponse.json({ error: "Richiesta non verificabile." }, { status: 400, headers: { "Cache-Control": "no-store" } });

  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key + ":api:" + ip));
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  const isWrite = !["GET", "HEAD"].includes(request.method);
  try {
    const response = await fetch(base.replace(/\/$/, "") + "/rest/v1/rpc/samuel_auth_rate_limit", {
      method: "POST",
      headers: { apikey: key, authorization: "Bearer " + key, "content-type": "application/json" },
      body: JSON.stringify({ p_bucket: "api:" + hash, p_limit: isWrite ? 30 : 180, p_window_seconds: isWrite ? 900 : 60 }),
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok || await response.json() !== true) {
      return NextResponse.json({ error: response.ok ? "Troppe richieste. Riprova più tardi." : "Controllo temporaneamente non disponibile." }, { status: response.ok ? 429 : 503, headers: { "Cache-Control": "no-store", ...(response.ok ? { "Retry-After": isWrite ? "900" : "60" } : {}) } });
    }
    return null;
  } catch {
    return NextResponse.json({ error: "Controllo temporaneamente non disponibile." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/_next/") || ["/favicon.ico", "/robots.txt", "/sitemap.xml", "/opengraph-image"].includes(pathname)) {
    return withSecurityHeaders(NextResponse.next());
  }

  if (process.env.MAINTENANCE_MODE === "true" && pathname !== API_HEALTH_PATH) {
    const isApi = pathname.startsWith("/api/");
    const response = isApi
      ? NextResponse.json({ error: "Samuel è temporaneamente in manutenzione. Riprova più tardi." }, { status: 503 })
      : new NextResponse("<!doctype html><html lang=\"it\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Manutenzione | Samuel</title><body style=\"font-family:system-ui;max-width:620px;margin:15vh auto;padding:24px;text-align:center\"><h1>Torniamo tra poco</h1><p>Samuel è temporaneamente in manutenzione. Riprova più tardi.</p></body></html>", { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
    response.headers.set("Retry-After", "300");
    response.headers.set("Cache-Control", "no-store");
    return withSecurityHeaders(response);
  }

  if (pathname.startsWith("/api/")) {
    if (pathname !== API_HEALTH_PATH) {
      const origin = request.headers.get("origin");
      if (origin && origin !== request.nextUrl.origin) {
        return withSecurityHeaders(NextResponse.json({ error: "Origine non autorizzata." }, { status: 403 }));
      }
      const contentLength = Number(request.headers.get("content-length") || 0);
      const contentType = request.headers.get("content-type") || "";
      const maxBytes = contentType.includes("multipart/form-data") ? 16 * 1024 : 64 * 1024;
      if (contentLength > maxBytes || (contentLength === 0 && !["GET", "HEAD"].includes(request.method) && await bodyExceedsLimit(request, maxBytes))) {
        return withSecurityHeaders(NextResponse.json({ error: "Richiesta troppo grande." }, { status: 413 }));
      }
      const limited = await rateLimitApi(request);
      if (limited) return withSecurityHeaders(limited);
    }
    return withSecurityHeaders(NextResponse.next());
  }

  if (isPublicEditorialPath(pathname)) return withSecurityHeaders(NextResponse.next());
  return withSecurityHeaders(NextResponse.redirect(new URL("/", request.url), 308));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
