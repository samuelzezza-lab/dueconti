import { spawn } from "node:child_process";

const host = "127.0.0.1";
const port = Number(process.env.SANITA360_SMOKE_PORT || 4317);
const origin = `http://${host}:${port}`;
const child = spawn(process.execPath, [
  "node_modules/next/dist/bin/next", "start", "--hostname", host, "--port", String(port),
], {
  env: { ...process.env, HOSTNAME: host, PORT: String(port) },
  stdio: ["ignore", "pipe", "pipe"],
});

let serverOutput = "";
child.stdout.on("data", (chunk) => { serverOutput += chunk.toString(); });
child.stderr.on("data", (chunk) => { serverOutput += chunk.toString(); });

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function waitForServer() {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error("Next.js production server exited early. " + serverOutput.slice(-4_000));
    }
    try {
      const response = await fetch(origin, { signal: AbortSignal.timeout(2_000) });
      if (response.status === 200) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Next.js production server did not become ready. " + serverOutput.slice(-4_000));
}

async function checkPage(path, expectedText) {
  const response = await fetch(origin + path, { redirect: "follow", signal: AbortSignal.timeout(10_000) });
  const html = await response.text();
  assert(response.status === 200, path + " returned HTTP " + response.status);
  assert(new URL(response.url).origin === origin, path + " redirected outside the local smoke-test server");
  assert(html.includes(expectedText), path + " is missing expected page content: " + expectedText);
  process.stdout.write("PASS page " + path + "\n");
  return html;
}

async function checkJson(path, expectedStatus, validate, requestOptions = {}) {
  const response = await fetch(origin + path, {
    ...requestOptions,
    redirect: "follow",
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  const body = await response.json().catch(() => null);
  assert(response.status === expectedStatus, path + " returned HTTP " + response.status + ", expected " + expectedStatus);
  assert(response.headers.get("cache-control")?.includes("no-store"), path + " is missing no-store cache protection");
  validate(body);
  process.stdout.write("PASS API " + path + " HTTP " + expectedStatus + "\n");
}

try {
  await waitForServer();

  const homeHtml = await checkPage("/", "WORKPILOT AI");
  const ogImage = homeHtml.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i);
  assert(ogImage && ogImage[1].startsWith("https://"), "Homepage Open Graph image must use an absolute HTTPS URL");
  process.stdout.write("PASS homepage Open Graph image uses HTTPS\n");
  await checkPage("/patient/qr/", "patient-qr-brand");
  await checkPage("/privacy", "Privacy e sicurezza");
  await checkPage("/termini", "Condizioni della versione di prova");
  await checkPage("/cookie", "Cookie e archiviazione tecnica");
  const manifestResponse = await fetch(origin + "/manifest.webmanifest", { signal: AbortSignal.timeout(10_000) });
  const manifest = await manifestResponse.json().catch(() => null);
  assert(manifestResponse.status === 200 && manifest?.name === "WorkPilot AI", "PWA manifest must identify WorkPilot AI");
  process.stdout.write("PASS WorkPilot AI PWA manifest\n");

  await checkJson("/api/medora/documents", 200, (body) => {
    assert(body && typeof body.available === "boolean", "Document API availability flag is missing");
    assert(Array.isArray(body.documents), "Document API must return a documents array");
  });

  await checkJson("/api/medora/voice/transcribe", 200, (body) => {
    assert(body && typeof body.available === "boolean", "Voice API availability flag is missing");
  });

  await checkJson("/api/medora/ai", 401, (body) => {
    assert(body && typeof body.error === "string", "AI API must reject unauthenticated requests");
  }, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });

  await checkJson("/api/medora/qr-shares", 401, (body) => {
    assert(body && typeof body.error === "string", "QR management API must reject unauthenticated requests");
  });

  await checkJson("/api/patient/qr/message", 503, (body) => {
    assert(body && typeof body.error === "string" && body.error.includes("non è ancora abilitata"), "Patient QR message API must remain blocked until the recipient-verification release gate is approved");
  });

  await checkJson("/api/patient/qr/notice", 400, (body) => {
    assert(body && typeof body.error === "string", "Patient QR notice API must reject malformed tokens");
  }, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: "invalid" }) });

  await checkJson("/api/patient/qr/claim", 503, (body) => {
    assert(body && typeof body.error === "string" && body.error.includes("non è ancora abilitata"), "Patient QR claim API must remain blocked until the recipient-verification release gate is approved");
  }, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: "invalid" }) });

  await checkJson("/api/medora/practice-cases", 401, (body) => {
    assert(body && typeof body.error === "string", "Practice API must reject unauthenticated requests");
  });

  await checkJson("/api/medora/qr-shares", 503, (body) => {
    assert(body && typeof body.error === "string" && body.error.includes("temporaneamente disabilitata"), "QR creation API must remain blocked until independent recipient verification and privacy/security approval");
  }, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });

  await checkJson("/api/medora/practice-cases", 401, (body) => {
    assert(body && typeof body.error === "string", "Practice creation API must reject unauthenticated requests");
  }, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });

  await checkJson("/api/medora/voice/transcribe", 401, (body) => {
    assert(body && typeof body.error === "string", "Voice API must reject unauthenticated requests");
  }, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });

  await checkJson("/api/medora/calendar/connections", 401, (body) => {
    assert(body && typeof body.error === "string", "Calendar connections API must reject unauthenticated requests");
  });

  await checkJson("/api/medora/calendar/sync", 401, (body) => {
    assert(body && typeof body.error === "string", "Calendar sync API must reject unauthenticated requests");
  }, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });

  await checkJson("/api/medora/documents", 503, (body) => {
    assert(body && typeof body.error === "string", "Document upload must remain fail-closed until scanner, OCR and storage are configured");
  }, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });

  process.stdout.write("WorkPilot AI production-build smoke checks passed.\n");
} catch (error) {
  process.stderr.write("WorkPilot AI production-build smoke checks failed: " +
    (error instanceof Error ? error.message : String(error)) + "\n");
  process.exitCode = 1;
} finally {
  child.kill("SIGTERM");
  await new Promise((resolve) => {
    if (child.exitCode !== null) return resolve();
    const timeout = setTimeout(() => { child.kill("SIGKILL"); resolve(); }, 5_000);
    child.once("exit", () => { clearTimeout(timeout); resolve(); });
  });
}
