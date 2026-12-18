import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { hashQrToken } from "@/server/medora/qr-token";
import { checkQrShareAccess } from "@/server/medora/qr-share-policy";
import { normalizePatientNotice } from "@/server/medora/patient-notice";
import { consumeMedoraRateLimit } from "@/server/medora/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function fail(message: string, status: number, extraHeaders: Record<string, string> = {}) {
  return NextResponse.json({ error: message }, { status, headers: { ...noStore, ...extraHeaders } });
}

/** Resolve only the notice belonging to the unclaimed QR token in the request body. */
async function readBoundedJson(request: NextRequest): Promise<{ ok: true; value: unknown } | { ok: false; tooLarge: boolean }> {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json" || !request.body) return { ok: false, tooLarge: false };
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > 2_048) return { ok: false, tooLarge: true };
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > 2_048) {
        await reader.cancel();
        return { ok: false, tooLarge: true };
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
    return { ok: true, value: JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) };
  } catch {
    return { ok: false, tooLarge: false };
  }
}

export async function POST(request: NextRequest) {
  const parsed = await readBoundedJson(request);
  if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
  const input = parsed.value;
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      typeof (input as Record<string, unknown>).token !== "string" ||
      !/^[A-Za-z0-9_-]{43}$/.test((input as Record<string, unknown>).token as string)) {
    return fail("Codice QR non valido.", 400);
  }

  const url = process.env.MEDORA_SUPABASE_URL;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return fail("Servizio temporaneamente non disponibile.", 503);

  try {
    const tokenHash = hashQrToken((input as { token: string }).token);
    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      db: { schema: "medora" },
    });
    const clientIp = request.headers.get("cf-connecting-ip")?.trim() || "unavailable";
    const rateLimit = await consumeMedoraRateLimit(admin, serviceKey, "patient_qr_notice", clientIp, 600, 30);
    if (rateLimit === "unavailable") return fail("Protezione delle richieste temporaneamente non disponibile. Riprova.", 503);
    if (rateLimit === "limited") return fail("Hai effettuato troppe richieste. Attendi un minuto e riprova.", 429, { "Retry-After": "600" });

    const { data: share, error: shareError } = await admin.from("qr_shares")
      .select("organization_id,expires_at,revoked_at,consumed_at,max_views,view_count")
      .eq("token_sha256", tokenHash)
      .maybeSingle();
    if (shareError) return fail("Impossibile verificare il codice QR.", 503);
    if (!share || share.consumed_at || !checkQrShareAccess((input as { token: string }).token, {
      tokenSha256: tokenHash,
      expiresAt: share.expires_at,
      revokedAt: share.revoked_at,
      maxViews: share.max_views,
      viewCount: share.view_count,
    }).allowed) {
      return fail("Questo codice non è più valido. Chiedi allo studio di crearne uno nuovo.", 410);
    }

    const { data, error } = await admin.from("organization_patient_notices")
      .select("version,controller_name,contact,notice_text,updated_at")
      .eq("organization_id", share.organization_id)
      .maybeSingle();
    if (error) return fail("Impossibile recuperare l'informativa dello studio.", 503);
    if (!data) return fail("Lo studio non ha ancora configurato la propria informativa. Contatta il personale e non proseguire.", 503);

    const notice = normalizePatientNotice({
      version: data.version,
      controllerName: data.controller_name,
      contact: data.contact,
      text: data.notice_text,
      updatedAt: data.updated_at,
    });
    if (!notice) return fail("L'informativa dello studio non supera i controlli di integrità.", 503);
    return NextResponse.json(notice, { headers: noStore });
  } catch {
    return fail("Servizio temporaneamente non disponibile.", 503);
  }
}
