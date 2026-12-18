import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createQrToken, hashQrToken } from "@/server/medora/qr-token";
import { checkQrShareAccess } from "@/server/medora/qr-share-policy";
import { normalizePatientNotice } from "@/server/medora/patient-notice";
import { consumeMedoraRateLimit } from "@/server/medora/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store, max-age=0", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };

function fail(message: string, status: number, extraHeaders: Record<string, string> = {}) {
  return NextResponse.json({ error: message }, { status, headers: { ...noStore, ...extraHeaders } });
}

async function readBoundedJson(request: NextRequest): Promise<unknown | null> {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json" || !request.body) return null;
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > 4096) return null;

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > 4096) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  const body = await readBoundedJson(request);
  if (!body) {
    const declaredLength = Number(request.headers.get("content-length") ?? "0");
    return fail(
      declaredLength > 4096 ? "Richiesta troppo grande." : "Richiesta non valida.",
      declaredLength > 4096 ? 413 : 400,
    );
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("Richiesta non valida.", 400);
  const input = body as Record<string, unknown>;
  if (typeof input.token !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(input.token) ||
      input.recipientConfirmed !== true || input.privacyNoticeRead !== true ||
      typeof input.privacyNoticeVersion !== "string" || !/^[a-f0-9]{64}$/.test(input.privacyNoticeVersion)) {
    return fail("Conferma di essere il destinatario e la presa visione dell'informativa prima di continuare.", 400);
  }

  const url = process.env.MEDORA_SUPABASE_URL;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return fail("Servizio temporaneamente non disponibile.", 503);

  try {
    const sessionToken = createQrToken();
    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      db: { schema: "medora" },
    });
    const clientIp = request.headers.get("cf-connecting-ip")?.trim() || "unavailable";
    const rateLimit = await consumeMedoraRateLimit(admin, serviceKey, "patient_qr_claim", clientIp, 600, 10);
    if (rateLimit === "unavailable") return fail("Protezione delle richieste temporaneamente non disponibile. Riprova.", 503);
    if (rateLimit === "limited") return fail("Hai effettuato troppe richieste. Attendi un minuto e riprova.", 429, { "Retry-After": "600" });
    const tokenHash = hashQrToken(input.token);
    const { data: share, error: shareError } = await admin.from("qr_shares")
      .select("organization_id,expires_at,revoked_at,consumed_at,max_views,view_count")
      .eq("token_sha256", tokenHash)
      .maybeSingle();
    if (shareError) return fail("Impossibile verificare il codice QR.", 503);
    if (!share || share.consumed_at || !checkQrShareAccess(input.token, {
      tokenSha256: tokenHash,
      expiresAt: share.expires_at,
      revokedAt: share.revoked_at,
      maxViews: share.max_views,
      viewCount: share.view_count,
    }).allowed) {
      return fail("Questo codice non è più valido. Chiedi allo studio di crearne uno nuovo.", 410);
    }

    const { data: noticeRow, error: noticeError } = await admin.from("organization_patient_notices")
      .select("version,controller_name,contact,notice_text,updated_at")
      .eq("organization_id", share.organization_id)
      .maybeSingle();
    if (noticeError) return fail("Impossibile verificare l'informativa dello studio.", 503);
    if (!noticeRow) return fail("Lo studio non ha configurato la propria informativa. Non è possibile proseguire.", 503);
    const notice = normalizePatientNotice({
      version: noticeRow.version,
      controllerName: noticeRow.controller_name,
      contact: noticeRow.contact,
      text: noticeRow.notice_text,
      updatedAt: noticeRow.updated_at,
    });
    if (!notice) return fail("L'informativa dello studio non supera i controlli di integrità.", 503);
    if (input.privacyNoticeVersion !== notice.version) {
      return fail("L'informativa è stata aggiornata. Ricarica la pagina e leggila prima di continuare.", 409);
    }

    const { data, error } = await admin.rpc("claim_patient_qr", {
      p_qr_token_sha256: tokenHash,
      p_patient_session_token_sha256: hashQrToken(sessionToken),
      p_recipient_confirmed: true,
      p_privacy_notice_acknowledged: true,
      p_privacy_notice_version: notice.version,
    });
    if (error) {
      return fail("Non è stato possibile attivare la sessione paziente. Riprova tra poco.", 503);
    }
    if (!Array.isArray(data) || data.length !== 1) {
      return fail("Questo codice non è più valido. Chiedi allo studio di crearne uno nuovo.", 410);
    }

    const response = NextResponse.json({
      ok: true,
      language: data[0].language,
      expiresAt: data[0].session_expires_at,
    }, { headers: noStore });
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
    return fail("Codice non valido o servizio temporaneamente non disponibile.", 503);
  }
}
