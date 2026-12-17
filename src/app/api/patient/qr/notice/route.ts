import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { hashQrToken } from "@/server/medora/qr-token";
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
export async function POST(request: NextRequest) {
  let input: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 2_048) return fail("Richiesta troppo grande.", 413);
    input = JSON.parse(raw);
  } catch {
    return fail("Richiesta non valida.", 400);
  }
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
    if (rateLimit === "limited") return fail("Hai effettuato troppe richieste. Attendi un minuto e riprova.", 429, { "Retry-After": "60" });

    const { data: share, error: shareError } = await admin.from("qr_shares")
      .select("organization_id,expires_at,revoked_at,consumed_at")
      .eq("token_sha256", tokenHash)
      .maybeSingle();
    if (shareError) return fail("Impossibile verificare il codice QR.", 503);
    if (!share || share.revoked_at || share.consumed_at || Date.parse(share.expires_at) <= Date.now()) {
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
