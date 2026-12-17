import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const sourcePath = "src/server/medora/official-practice-sources.ts";
const statePath = "infra/medora/source-monitor-state.json";
const reportPath = "infra/medora/source-monitor-report.md";
const allowedHosts = new Set([
  "www.gazzettaufficiale.it",
  "www.agid.gov.it",
  "agid.gov.it",
  "www.salute.gov.it",
  "salute.gov.it",
  "www.pnrr.salute.gov.it",
  "pnrr.salute.gov.it",
]);

const sourceText = await readFile(sourcePath, "utf8");
const sources = [...sourceText.matchAll(/\{\s*id:\s*"([^"]+)"([\s\S]*?)url:\s*"([^"]+)"/g)]
  .map((match) => ({ id: match[1], url: match[3] }));

if (sources.length < 5) throw new Error("Il catalogo fonti non è stato letto correttamente.");
for (const source of sources) {
  const url = new URL(source.url);
  if (url.protocol !== "https:" || !allowedHosts.has(url.hostname)) {
    throw new Error(`Host non autorizzato nel catalogo: ${source.id}`);
  }
}

let previous = {};
try {
  previous = JSON.parse(await readFile(statePath, "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const next = { schemaVersion: 1, updatedAt: new Date().toISOString(), sources: {} };
const changed = [];
const errors = [];

for (const source of sources) {
  try {
    let requestUrl = new URL(source.url);
    let response;
    for (let redirectCount = 0; redirectCount <= 3; redirectCount += 1) {
      if (requestUrl.protocol !== "https:" || !allowedHosts.has(requestUrl.hostname)) {
        throw new Error("URL o redirect verso host non autorizzato");
      }
      response = await fetch(requestUrl, {
        redirect: "manual",
        headers: { "user-agent": "Sanita360-Official-Source-Monitor/1.0", "accept": "text/html,application/pdf,*/*" },
        signal: AbortSignal.timeout(25000),
      });
      if (![301, 302, 303, 307, 308].includes(response.status)) break;
      const location = response.headers.get("location");
      if (!location || redirectCount === 3) throw new Error("Redirect non valido o troppi redirect");
      requestUrl = new URL(location, requestUrl);
    }
    if (!response || !response.ok) throw new Error(`HTTP ${response?.status ?? "nessuna risposta"}`);
    const declaredBytes = Number(response.headers.get("content-length") ?? "0");
    if (declaredBytes > 8 * 1024 * 1024) throw new Error("Dimensione risposta dichiarata oltre 8 MB");
    if (!response.body) throw new Error("Risposta senza contenuto");
    const reader = response.body.getReader();
    const chunks = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > 8 * 1024 * 1024) {
        await reader.cancel();
        throw new Error("Dimensione risposta oltre 8 MB");
      }
      chunks.push(value);
    }
    if (totalBytes === 0) throw new Error("Risposta vuota");
    const bytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const old = previous.sources?.[source.id];
    const record = {
      url: source.url,
      sha256,
      etag: response.headers.get("etag"),
      lastModified: response.headers.get("last-modified"),
      checkedAt: new Date().toISOString(),
      httpStatus: response.status,
      bytes: bytes.length,
    };
    next.sources[source.id] = record;
    if (old && old.sha256 !== sha256) changed.push({ id: source.id, url: source.url, oldHash: old.sha256, newHash: sha256 });
  } catch (error) {
    errors.push({ id: source.id, url: source.url, message: String(error.message ?? error) });
    next.sources[source.id] = previous.sources?.[source.id] ?? { url: source.url, unavailable: true };
  }
}

await writeFile(statePath, JSON.stringify(next, null, 2) + "\n");
const firstRun = Object.keys(previous.sources ?? {}).length === 0;
const lines = [
  "# Monitoraggio fonti ufficiali Sanità360",
  "",
  `Controllo: ${next.updatedAt}`,
  `Fonti nel catalogo: ${sources.length}`,
  `Variazioni tecniche rilevate: ${changed.length}`,
  `Fonti non raggiungibili: ${errors.length}`,
  "",
  "> Un hash diverso segnala soltanto che la risposta web è cambiata. Non dimostra una modifica normativa, una nuova decorrenza o l'applicabilità di una regola. È obbligatoria la verifica umana del testo ufficiale e degli allegati.",
  "",
];
if (firstRun) lines.push("Prima esecuzione: baseline iniziale registrata, nessuna variazione normativa dedotta.", "");
if (changed.length) {
  lines.push("## Contenuti cambiati");
  for (const item of changed) lines.push(`- **${item.id}** — ${item.url} — hash precedente \`${item.oldHash}\`, nuovo \`${item.newHash}\``);
  lines.push("");
}
if (errors.length) {
  lines.push("## Fonti non raggiungibili");
  for (const item of errors) lines.push(`- **${item.id}** — ${item.url} — ${item.message}`);
  lines.push("");
}
if (!changed.length && !errors.length && !firstRun) lines.push("Nessuna variazione tecnica rilevata nelle pagine controllate.", "");
lines.push("## Procedura obbligatoria", "", "1. Aprire il documento ufficiale e confrontare il testo integrale e gli allegati.", "2. Verificare pubblicazione, decorrenza, modifiche e abrogazioni su Gazzetta Ufficiale.", "3. Verificare le specifiche e gli atti regionali pertinenti.", "4. Aggiornare il catalogo solo dopo revisione umana documentata.", "5. Non trasformare il rilevamento automatico in requisiti, scadenze o attestazioni di conformità.");
await writeFile(reportPath, lines.join("\n") + "\n");

const output = process.env.GITHUB_OUTPUT;
if (output) {
  const { appendFile } = await import("node:fs/promises");
  await appendFile(output, `changed=${changed.length > 0}\nerrors=${errors.length > 0}\nfirst_run=${firstRun}\n`);
}
console.log(lines.join("\n"));
