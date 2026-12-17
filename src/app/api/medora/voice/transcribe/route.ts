import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { isMedoraVoiceTranscriberConfigured, transcribeMedoraAudio } from "@/server/medora/voice-transcription";
import { consumeMedoraRateLimit } from "@/server/medora/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_AUDIO_BYTES;
const ALLOWED_AUDIO_TYPES = new Set(["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav", "audio/x-wav", "audio/aac", "audio/flac"]);
const noStore = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

async function readBoundedBody(request: NextRequest): Promise<Uint8Array | null> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_REQUEST_BYTES) {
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
  return bytes;
}

export async function GET() {
  return NextResponse.json(
    { available: isMedoraVoiceTranscriberConfigured(process.env) },
    { headers: noStore },
  );
}

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8_192) return jsonError("Accesso richiesto.", 401);

  const mediaType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  const organizationId = request.headers.get("x-organization-id") ?? "";
  if (!organizationId || organizationId.length > 128) return jsonError("Seleziona lo studio.", 400);
  if (!ALLOWED_AUDIO_TYPES.has(mediaType)) return jsonError("Formato audio non supportato.", 415);

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > MAX_REQUEST_BYTES) return jsonError("L'audio supera il limite di 25 MB.", 413);

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return jsonError("Account Sanità360 non ancora configurato.", 503);

  try {
    const userClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user) return jsonError("Sessione non valida.", 401);

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      db: { schema: "medora" },
    });
    if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return jsonError("Sessione revocata o non più attiva.", 401);
    const { data: memberships, error: membershipError } = await admin
      .from("memberships")
      .select("organization_id,user_subject,role,status")
      .eq("user_subject", userData.user.id);
    if (membershipError || !memberships) return jsonError("Impossibile verificare le autorizzazioni dello studio.", 503);

    const records: MembershipRecord[] = memberships.map((item) => ({
      organizationId: item.organization_id,
      role: item.role,
      status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
    }));
    const context = await resolveMedoraRequestContext(
      { subject: userData.user.id },
      organizationId,
      "documents:read",
      { listForSubject: async () => records },
    );
    if (!context.ok) return jsonError("Non hai i permessi per questo studio.", 403);

    const voiceRateLimit = await consumeMedoraRateLimit(
      admin, serviceKey, "professional_voice_transcribe", userData.user.id, 3600, 5,
    );
    if (voiceRateLimit === "unavailable") return jsonError("Protezione trascrizioni temporaneamente non disponibile. Riprova.", 503);
    if (voiceRateLimit === "limited") {
      return NextResponse.json(
        { error: "Hai raggiunto il limite di 5 trascrizioni vocali per ora. Riprova più tardi." },
        { status: 429, headers: { ...noStore, "Retry-After": "3600" } },
      );
    }

    const bytes = await readBoundedBody(request);
    if (!bytes || bytes.byteLength < 1) return jsonError("Registrazione vuota o troppo grande.", 413);

    const transcription = await transcribeMedoraAudio(bytes, mediaType, process.env);
    if (!transcription.ok) {
      const status = transcription.reason === "invalid_audio" ? 415 :
        transcription.reason === "not_configured" ? 503 : 502;
      return jsonError(transcription.reason, status);
    }

    const { error: auditError } = await admin.from("audit_events").insert({
      organization_id: context.principal.organizationId,
      actor_subject: userData.user.id,
      action: "voice_transcription",
      resource_type: "audio",
      resource_id: null,
      metadata: {
        engine: "faster-whisper",
        language: transcription.language,
        duration_seconds: transcription.durationSeconds,
        sha256: transcription.sha256,
        byte_size: bytes.byteLength,
      },
    });
    if (auditError) return jsonError("Registro di sicurezza non disponibile. La trascrizione non è stata consegnata.", 503);

    return NextResponse.json({
      text: transcription.text,
      language: transcription.language,
      durationSeconds: transcription.durationSeconds,
      humanReviewRequired: true,
      audioStored: false,
    }, { headers: noStore });
  } catch {
    return jsonError("Servizio di trascrizione temporaneamente non disponibile.", 503);
  }
}
