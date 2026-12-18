import { createHash } from "node:crypto";
const required = [
  "MEDORA_AI_BASE_URL",
  "MEDORA_AI_ALLOWED_HOSTS",
  "MEDORA_AI_API_KEY",
  "MEDORA_AI_MODEL",
  "MEDORA_AV_SCANNER_URL",
  "MEDORA_AV_SCANNER_ALLOWED_HOSTS",
  "MEDORA_AV_SCANNER_TOKEN",
  "MEDORA_VOICE_TRANSCRIBER_URL",
  "MEDORA_VOICE_TRANSCRIBER_ALLOWED_HOSTS",
  "MEDORA_VOICE_TRANSCRIBER_TOKEN",
];
for (const name of required) {
  if (!process.env[name]) throw new Error("Missing required runtime setting: " + name);
}
const aiAccessClientId = process.env.MEDORA_AI_ACCESS_CLIENT_ID;
const aiAccessClientSecret = process.env.MEDORA_AI_ACCESS_CLIENT_SECRET;
if (Boolean(aiAccessClientId) !== Boolean(aiAccessClientSecret)) {
  throw new Error("Cloudflare Access service-token ID and secret must be configured together");
}

function resolveEndpoint(raw, allowedHosts, label, acceptedPaths = ["", "/"]) {
  const url = new URL(raw);
  const allowlist = allowedHosts.split(",").map((host) => host.trim().toLowerCase()).filter(Boolean);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
      !acceptedPaths.includes(url.pathname) || !allowlist.includes(url.hostname.toLowerCase())) {
    throw new Error(label + " endpoint must be HTTPS, path-restricted and hostname-allowlisted");
  }
  return url.origin;
}

async function request(url, init = {}) {
  const response = await fetch(url, {
    ...init,
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error("HTTP " + response.status);
  }
  const declared = Number(response.headers.get("content-length") ?? "0");
  if (declared > 32_768 || !response.body) throw new Error("Response size is invalid");
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 32_768) {
        await reader.cancel();
        throw new Error("Response exceeds 32 KiB");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
}

const results = [];
async function check(name, run) {
  try {
    const details = await run();
    results.push({ name, ok: true, details });
  } catch (error) {
    results.push({ name, ok: false, error: error instanceof Error ? error.message : "unknown_error" });
  }
}

const scannerOrigin = resolveEndpoint(
  process.env.MEDORA_AV_SCANNER_URL,
  process.env.MEDORA_AV_SCANNER_ALLOWED_HOSTS,
  "ClamAV",
  ["", "/", "/scan"],
);
const voiceOrigin = resolveEndpoint(
  process.env.MEDORA_VOICE_TRANSCRIBER_URL,
  process.env.MEDORA_VOICE_TRANSCRIBER_ALLOWED_HOSTS,
  "Voice",
  ["", "/", "/transcribe"],
);
const aiOrigin = resolveEndpoint(
  process.env.MEDORA_AI_BASE_URL,
  process.env.MEDORA_AI_ALLOWED_HOSTS,
  "Private AI",
  ["", "/"],
);

await check("ClamAV and OCR", async () => {
  const health = await request(scannerOrigin + "/healthz");
  const updated = Date.parse(health.signatureUpdatedAt);
  if (health.ok !== true || health.engine !== "clamav" ||
      !Number.isFinite(updated) || updated > Date.now() + 300_000 ||
      Date.now() - updated > 48 * 60 * 60 * 1000 ||
      !Array.isArray(health.ocrLanguages) ||
      !health.ocrLanguages.includes("ita") || !health.ocrLanguages.includes("eng")) {
    throw new Error("Scanner health, signature freshness or OCR languages failed validation");
  }
  return { engine: health.engine, engineVersion: health.engineVersion, signatures: "fresh", ocr: "ita+eng" };
});

const syntheticText = "Sanita360 test sintetico per verifica OCR.";
const syntheticBytes = new TextEncoder().encode(syntheticText);
const syntheticSha256 = createHash("sha256").update(syntheticBytes).digest("hex");
const scannerHeaders = {
  Authorization: "Bearer " + process.env.MEDORA_AV_SCANNER_TOKEN,
  "Content-Type": "application/octet-stream",
  "X-Content-SHA256": syntheticSha256,
  "X-Detected-Media-Type": "text/plain",
};

await check("ClamAV synthetic file scan", async () => {
  const result = await request(scannerOrigin + "/scan", {
    method: "POST",
    headers: scannerHeaders,
    body: syntheticBytes,
  });
  if (result.status !== "clean" || result.engine !== "clamav" || result.sha256 !== syntheticSha256) {
    throw new Error("Synthetic clean-file scan did not pass validation");
  }
  return { verdict: "clean", engine: result.engine };
});

await check("OCR synthetic Italian text", async () => {
  const result = await request(scannerOrigin + "/extract", {
    method: "POST",
    headers: scannerHeaders,
    body: syntheticBytes,
  });
  if (result.status !== "extracted" || result.engine !== "tesseract" ||
      result.sha256 !== syntheticSha256 || result.pageCount !== 1 ||
      !Array.isArray(result.pages) || typeof result.pages[0]?.text !== "string" ||
      !result.pages[0].text.includes("Sanita360")) {
    throw new Error("Synthetic OCR extraction did not pass validation");
  }
  return { method: result.method, pages: result.pageCount, text: "validated" };
});

await check("Private voice transcription", async () => {
  const health = await request(voiceOrigin + "/healthz");
  const expectedModel = process.env.MEDORA_VOICE_EXPECTED_MODEL;
  if (health.ok !== true || health.engine !== "faster-whisper" ||
      typeof health.model !== "string" || !health.model ||
      (expectedModel && health.model !== expectedModel)) {
    throw new Error("Voice health or approved model validation failed");
  }
  return { engine: health.engine, model: health.model };
});

await check("Private AI inference", async () => {
  const payload = await request(aiOrigin + "/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + process.env.MEDORA_AI_API_KEY,
      ...(aiAccessClientId && aiAccessClientSecret ? {
        "CF-Access-Client-Id": aiAccessClientId,
        "CF-Access-Client-Secret": aiAccessClientSecret,
      } : {}),
    },
    body: JSON.stringify({
      model: process.env.MEDORA_AI_MODEL,
      temperature: 0,
      max_tokens: 48,
      messages: [
        { role: "system", content: "Rispondi soltanto con la stringa SANITA360_RUNTIME_OK." },
        { role: "user", content: "Test tecnico sintetico. Rispondi soltanto SANITA360_RUNTIME_OK." },
      ],
    }),
  });
  const answer = payload?.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.includes("SANITA360_RUNTIME_OK") || answer.length > 256) {
    throw new Error("Private AI did not return the expected synthetic health-check response");
  }
  return { model: process.env.MEDORA_AI_MODEL, response: "validated" };
});

for (const result of results) {
  if (result.ok) {
    process.stdout.write("PASS " + result.name + " " + JSON.stringify(result.details) + "\n");
  } else {
    process.stderr.write("FAIL " + result.name + ": " + result.error + "\n");
  }
}
if (results.some((result) => !result.ok)) process.exitCode = 1;
