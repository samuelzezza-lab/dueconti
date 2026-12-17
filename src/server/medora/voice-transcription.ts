import { createHash } from "node:crypto";
import { z } from "zod";

type VoiceEnvironment = Record<string, string | undefined>;
const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
const responseSchema = z.object({
  status: z.literal("transcribed"),
  engine: z.literal("faster-whisper"),
  language: z.string().min(1).max(20),
  durationSeconds: z.number().finite().min(0).max(300),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  text: z.string().trim().min(1).max(30_000),
}).strict();

const allowedTypes = new Set([
  "audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg",
  "audio/wav", "audio/x-wav", "audio/aac", "audio/flac",
]);

function voiceConfig(env: VoiceEnvironment) {
  const rawUrl = env.MEDORA_VOICE_TRANSCRIBER_URL?.trim();
  const token = env.MEDORA_VOICE_TRANSCRIBER_TOKEN;
  const hosts = (env.MEDORA_VOICE_TRANSCRIBER_ALLOWED_HOSTS ?? "")
    .split(",").map((host) => host.trim().toLowerCase()).filter(Boolean);
  if (!rawUrl || !token || token.length < 32 || hosts.length === 0) return null;
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
        !["", "/", "/transcribe"].includes(url.pathname.replace(/\/$/, "")) ||
        !hosts.includes(url.hostname.toLowerCase())) return null;
    return { url: url.origin, token };
  } catch {
    return null;
  }
}

async function readBoundedResponse(response: Response, maxBytes: number): Promise<string | null> {
  const declaredLength = Number(response.headers.get("content-length") ?? "0");
  if (declaredLength > maxBytes || !response.body) return null;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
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
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

export function isMedoraVoiceTranscriberConfigured(env: VoiceEnvironment): boolean {
  return voiceConfig(env) !== null;
}

export type MedoraVoiceResult =
  | { ok: true; text: string; language: string; durationSeconds: number; sha256: string }
  | { ok: false; reason: "not_configured" | "invalid_audio" | "unavailable" | "invalid_response" };

export async function transcribeMedoraAudio(
  bytes: Uint8Array,
  mediaType: string,
  env: VoiceEnvironment,
  fetcher: typeof fetch = fetch,
): Promise<MedoraVoiceResult> {
  const config = voiceConfig(env);
  if (!config) return { ok: false, reason: "not_configured" };
  if (!allowedTypes.has(mediaType) || bytes.byteLength < 1 || bytes.byteLength > MAX_AUDIO_BYTES) {
    return { ok: false, reason: "invalid_audio" };
  }
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120_000);
  try {
    const response = await fetcher(`${config.url}/transcribe`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": mediaType,
        "X-Content-SHA256": sha256,
      },
      body: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
    });
    if (!response.ok) return { ok: false, reason: "unavailable" };
    const raw = await readBoundedResponse(response, 40_000);
    if (raw === null) return { ok: false, reason: "invalid_response" };
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { return { ok: false, reason: "invalid_response" }; }
    const result = responseSchema.safeParse(parsed);
    if (!result.success || result.data.sha256 !== sha256) return { ok: false, reason: "invalid_response" };
    return {
      ok: true,
      text: result.data.text,
      language: result.data.language,
      durationSeconds: result.data.durationSeconds,
      sha256,
    };
  } catch {
    return { ok: false, reason: "unavailable" };
  } finally {
    clearTimeout(timeout);
  }
}
