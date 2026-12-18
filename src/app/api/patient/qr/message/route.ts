import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { hashQrToken } from "@/server/medora/qr-token";
import { consumeMedoraRateLimit } from "@/server/medora/rate-limit";
import { isPatientQrReleaseEnabled } from "@/server/medora/patient-qr-release";
import { isSafePatientMessageObjectKey } from "@/server/medora/patient-qr-message";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store, max-age=0", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };

function fail(message: string, status: number, extraHeaders: Record<string, string> = {}, clearPatientSession = false) {
  const response = NextResponse.json({ error: message }, { status, headers: { ...noStore, ...extraHeaders } });
  if (clearPatientSession) {
    response.cookies.set({
      name: process.env.NODE_ENV === "production" ? "__Host-sanita360_patient" : "sanita360_patient",
      value: "",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 0,
    });
  }
  return response;
}

export async function GET(request: NextRequest) {
  if (!isPatientQrReleaseEnabled()) return fail("La consegna QR al paziente non è ancora abilitata.", 503, {}, true);
  const sessionToken = request.cookies.get(
    process.env.NODE_ENV === "production" ? "__Host-sanita360_patient" : "sanita360_patient"
  )?.value;
  if (!sessionToken) return fail("Sessione paziente non valida o scaduta.", 401);
  if (!/^[A-Za-z0-9_-]{43}$/.test(sessionToken)) {
    return fail("Sessione paziente non valida o scaduta.", 401, {}, true);
  }

  const url = process.env.MEDORA_SUPABASE_URL;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return fail("Servizio temporaneamente non disponibile.", 503);

  try {
    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      db: { schema: "medora" },
    });
    const rateLimit = await consumeMedoraRateLimit(admin, serviceKey, "patient_qr_message", sessionToken, 600, 60);
    if (rateLimit === "unavailable") return fail("Protezione delle richieste temporaneamente non disponibile. Riprova.", 503);
    if (rateLimit === "limited") return fail("Hai effettuato troppe richieste. Attendi dieci minuti e riprova.", 429, { "Retry-After": "600" });
    const { data, error } = await admin.rpc("read_patient_qr_message", {
      p_patient_session_token_sha256: hashQrToken(sessionToken),
    });
    if (error) return fail("Verifica della sessione temporaneamente non disponibile. Riprova.", 503);
    if (!Array.isArray(data) || data.length !== 1) {
      return fail("La condivisione è scaduta o è stata revocata dallo studio.", 410, {}, true);
    }

    const record = data[0];
    if (!isSafePatientMessageObjectKey(record.content_object_key, record.language)) {
      return fail("Riferimento al messaggio non valido.", 503, {}, true);
    }
    const { data: file, error: storageError } = await admin.storage
      .from("sanita360-private-documents")
      .download(record.content_object_key);
    if (storageError || !file) return fail("Messaggio temporaneamente non disponibile.", 503);

    if (file.size < 1 || file.size > 1024 * 1024) return fail("Messaggio non valido.", 413);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.byteLength !== file.size) return fail("Messaggio non valido.", 503);
    const digest = createHash("sha256").update(bytes).digest("hex");
    if (digest !== record.content_sha256) return fail("Verifica del messaggio non riuscita.", 503);

    let message: string;
    try { message = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
    catch { return fail("Formato del messaggio non supportato.", 415); }

    return NextResponse.json({
      language: record.language,
      message,
      expiresAt: record.session_expires_at,
      humanApproved: true,
    }, { headers: noStore });
  } catch {
    return fail("Messaggio temporaneamente non disponibile.", 503);
  }
}
