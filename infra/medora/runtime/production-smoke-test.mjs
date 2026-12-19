const rawBaseUrl = process.env.SANITA360_PRODUCTION_URL;
if (!rawBaseUrl) throw new Error("SANITA360_PRODUCTION_URL is required");

const base = new URL(rawBaseUrl);
if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash ||
    (base.pathname !== "/" && base.pathname !== "")) {
  throw new Error("Production URL must be an HTTPS origin without credentials, path, query or fragment");
}
const origin = base.origin;
const MAX_RESPONSE_BYTES = 1_048_576;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function readBounded(response) {
  const length = response.headers.get("content-length");
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_RESPONSE_BYTES)) {
    await response.body?.cancel();
    throw new Error("Production response exceeds the smoke-test size limit");
  }
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new Error("Production response exceeds the smoke-test size limit");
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
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

async function request(path, options = {}) {
  const response = await fetch(origin + path, {
    ...options,
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
    headers: { accept: "application/json, text/html", ...(options.headers ?? {}) },
  });
  assert(new URL(response.url).origin === origin, path + " responded from an unexpected origin");
  const body = await readBounded(response);
  return { response, body };
}

async function checkPage() {
  const { response, body } = await request("/");
  assert(response.status === 200, "Homepage returned HTTP " + response.status);
  assert(body.toLowerCase().includes("sanità360") || body.toLowerCase().includes("sanita360"),
    "Production URL does not serve the Sanità360 homepage");
  process.stdout.write("PASS production homepage HTTP 200\n");
}

async function checkProtectedApi(path, options = {}) {
  const { response, body } = await request(path, options);
  assert(response.status === 401, path + " must reject unauthenticated access with HTTP 401; received " + response.status);
  assert(response.headers.get("cache-control")?.includes("no-store"),
    path + " is missing no-store response protection");
  const payload = JSON.parse(body);
  assert(payload && typeof payload.error === "string", path + " did not return a structured authorization error");
  process.stdout.write("PASS protected API " + path + " rejects unauthenticated access\n");
}

async function checkFailClosedApi(path, options = {}) {
  const { response, body } = await request(path, options);
  assert(response.status === 503, path + " must remain unavailable until its release gates are approved; received HTTP " + response.status);
  assert(response.headers.get("cache-control")?.includes("no-store"),
    path + " is missing no-store response protection");
  const payload = JSON.parse(body);
  assert(payload && typeof payload.error === "string", path + " did not return a structured fail-closed response");
  process.stdout.write("PASS fail-closed API " + path + "\\n");
}

async function checkQrReleaseGate() {
  const { response, body } = await request("/api/patient/qr/message");
  assert(response.status === 503,
    "Patient QR message endpoint must remain blocked until release gates are approved; received HTTP " + response.status);
  const payload = JSON.parse(body);
  assert(payload && typeof payload.error === "string" && payload.error.includes("non è ancora abilitata"),
    "Patient QR endpoint did not return the expected fail-closed response");
  process.stdout.write("PASS patient QR remains fail-closed\n");
}

try {
  await checkPage();
  await checkProtectedApi("/api/medora/ai", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  await checkProtectedApi("/api/medora/qr-shares");
  await checkProtectedApi("/api/medora/calendar/connections");
  await checkProtectedApi("/api/medora/calendar/sync", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  await checkProtectedApi("/api/medora/practice-cases");
  await checkProtectedApi("/api/medora/voice/transcribe", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  await checkFailClosedApi("/api/medora/documents", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  await checkFailClosedApi("/api/medora/qr-shares", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}",
  });
  await checkFailClosedApi("/api/patient/qr/claim", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token: "invalid" }),
  });
  await checkQrReleaseGate();
  process.stdout.write("Sanità360 production smoke checks passed.\n");
} catch (error) {
  process.stderr.write("Sanità360 production smoke checks failed: " +
    (error instanceof Error ? error.message : String(error)) + "\n");
  process.exitCode = 1;
}
