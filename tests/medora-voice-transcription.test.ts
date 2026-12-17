import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { isMedoraVoiceTranscriberConfigured, transcribeMedoraAudio } from "../src/server/medora/voice-transcription";

const bytes = new TextEncoder().encode("synthetic audio fixture");
const sha256 = createHash("sha256").update(bytes).digest("hex");
const env = {
  MEDORA_VOICE_TRANSCRIBER_URL: "https://voice.example.test/transcribe",
  MEDORA_VOICE_TRANSCRIBER_TOKEN: "x".repeat(40),
  MEDORA_VOICE_TRANSCRIBER_ALLOWED_HOSTS: "voice.example.test",
};
const result = {
  status: "transcribed",
  engine: "faster-whisper",
  language: "it",
  durationSeconds: 4.2,
  sha256,
  text: "Dettato sintetico di prova.",
};

describe("Sanità360 private voice transcription gateway", () => {
  it("requires an HTTPS allowlisted endpoint and dedicated token", () => {
    expect(isMedoraVoiceTranscriberConfigured(env)).toBe(true);
    expect(isMedoraVoiceTranscriberConfigured({ ...env, MEDORA_VOICE_TRANSCRIBER_URL: "https://other.example/transcribe" })).toBe(false);
    expect(isMedoraVoiceTranscriberConfigured({ ...env, MEDORA_VOICE_TRANSCRIBER_TOKEN: "short" })).toBe(false);
  });

  it("sends audio only to the private allowlisted endpoint and verifies its checksum", async () => {
    const fetcher = vi.fn<typeof fetch>(async (_input, _init) =>
      new Response(JSON.stringify(result), { status: 200, headers: { "content-type": "application/json" } }));
    await expect(transcribeMedoraAudio(bytes, "audio/webm", env, fetcher))
      .resolves.toMatchObject({ ok: true, text: "Dettato sintetico di prova.", language: "it", sha256 });
    expect(fetcher).toHaveBeenCalledOnce();
    expect(fetcher.mock.calls[0][0]).toBe("https://voice.example.test/transcribe");
    expect((fetcher.mock.calls[0][1]?.headers as Record<string, string>)["X-Content-SHA256"]).toBe(sha256);
  });

  it("rejects unsupported audio, oversized payloads and mismatched service responses", async () => {
    await expect(transcribeMedoraAudio(bytes, "application/pdf", env))
      .resolves.toEqual({ ok: false, reason: "invalid_audio" });
    await expect(transcribeMedoraAudio(new Uint8Array(25 * 1024 * 1024 + 1), "audio/webm", env))
      .resolves.toEqual({ ok: false, reason: "invalid_audio" });
    const mismatch = vi.fn<typeof fetch>(async (_input, _init) =>
      new Response(JSON.stringify({ ...result, sha256: "0".repeat(64) }), { status: 200 }));
    await expect(transcribeMedoraAudio(bytes, "audio/webm", env, mismatch))
      .resolves.toEqual({ ok: false, reason: "invalid_response" });
  });

  it("fails closed when the private transcription service is unavailable", async () => {
    await expect(transcribeMedoraAudio(bytes, "audio/webm", {}))
      .resolves.toEqual({ ok: false, reason: "not_configured" });
    const unavailable = vi.fn<typeof fetch>(async (_input, _init) => new Response(null, { status: 503 }));
    await expect(transcribeMedoraAudio(bytes, "audio/webm", env, unavailable))
      .resolves.toEqual({ ok: false, reason: "unavailable" });
  });
});
