import { setTimeout as delay } from "node:timers/promises";

const required = [
  "MEDORA_AI_BASE_URL",
  "MEDORA_AI_ALLOWED_HOSTS",
  "MEDORA_AI_API_KEY",
  "MEDORA_AI_MODEL",
];
for (const name of required) {
  if (!process.env[name]) throw new Error("Missing required private AI setting: " + name);
}

const accessId = process.env.MEDORA_AI_ACCESS_CLIENT_ID;
const accessSecret = process.env.MEDORA_AI_ACCESS_CLIENT_SECRET;
if (Boolean(accessId) !== Boolean(accessSecret)) {
  throw new Error("Cloudflare Access service-token ID and secret must be configured together");
}

const url = new URL(process.env.MEDORA_AI_BASE_URL);
const allowedHosts = process.env.MEDORA_AI_ALLOWED_HOSTS
  .split(",").map((host) => host.trim().toLowerCase()).filter(Boolean);
if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" ||
    url.search || url.hash || !allowedHosts.includes(url.host.toLowerCase())) {
  throw new Error("Private AI endpoint must be HTTPS, root-only and hostname-allowlisted");
}

const headers = {
  "Content-Type": "application/json",
  Authorization: "Bearer " + process.env.MEDORA_AI_API_KEY,
};
if (accessId && accessSecret) {
  headers["CF-Access-Client-Id"] = accessId;
  headers["CF-Access-Client-Secret"] = accessSecret;
}

const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 60_000);
try {
  const response = await fetch(url.origin + "/v1/chat/completions", {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: process.env.MEDORA_AI_MODEL,
      temperature: 0,
      max_tokens: 48,
      messages: [
        { role: "system", content: "Rispondi soltanto con la stringa SANITA360_PRIVATE_AI_OK." },
        { role: "user", content: "Test tecnico sintetico senza dati personali. Rispondi soltanto SANITA360_PRIVATE_AI_OK." },
      ],
    }),
    redirect: "error",
    cache: "no-store",
    signal: controller.signal,
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error("Private AI returned HTTP " + response.status);
  }
  const rawLength = response.headers.get("content-length");
  if (rawLength !== null && !/^\\d+$/.test(rawLength)) {
    await response.body?.cancel();
    throw new Error("Private AI response length header is invalid");
  }
  const declaredLength = rawLength === null ? 0 : Number(rawLength);
  if (!Number.isSafeInteger(declaredLength) || declaredLength > 32_768 || !response.body) {
    await response.body?.cancel();
    throw new Error("Private AI response exceeds the allowed size");
  }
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
        throw new Error("Private AI response exceeds 32 KiB");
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
  let payload;
  try {
    payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new Error("Private AI response is not valid UTF-8 JSON");
  }
  const answer = payload?.choices?.[0]?.message?.content;
  if (typeof answer !== "string" || !answer.includes("SANITA360_PRIVATE_AI_OK") || answer.length > 256) {
    throw new Error("Private AI synthetic inference check failed");
  }
  process.stdout.write("PASS private AI endpoint, authentication and synthetic inference.\n");
} finally {
  clearTimeout(timeout);
}
