import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createQrToken, hashQrToken } from "@/server/medora/qr-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store, max-age=0", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };
const allowedLanguages = new Set(["it","en","fr","es","de","pt","ro","sq","ar","zh","ru","uk","pl","bn","hi","ur","pa","tr","nl","el","sr","hr","bg","hu","cs","sk","sv","ja","tl","fa"]);

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try { body = await request.json(); } catch { return fail("Richiesta non valida.", 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("Richiesta non valida.", 400);
  const input = body as Record<string, unknown>;
  if (typeof input.token !== "string" || typeof input.language !== "string" ||
      !allowedLanguages.has(input.language)) return fail("Codice o lingua non validi.", 400);

  const url = process.env.MEDORA_SUPABASE_URL;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return fail("Servizio temporaneamente non disponibile.", 503);

  try {
    const sessionToken = createQrToken();
    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      db: { schema: "medora" },
    });
    const { data, error } = await admin.rpc("claim_patient_qr", {
      p_qr_token_sha256: hashQrToken(input.token),
      p_patient_session_token_sha256: hashQrToken(sessionToken),
      p_language: input.language,
    });
    if (error || !Array.isArray(data) || data.length !== 1) {
      return fail("Questo codice non è più valido. Chiedi allo studio di crearne uno nuovo.", 410);
    }

    const response = NextResponse.json({ ok: true, expiresAt: data[0].session_expires_at }, { headers: noStore });
    response.cookies.set({
      name: process.env.NODE_ENV === "production" ? "__Host-sanita360_patient" : "sanita360_patient",
      value: sessionToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 30 * 60,
    });
    return response;
  } catch {
    return fail("Codice non valido o servizio temporaneamente non disponibile.", 410);
  }
}
