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
const sources = [...sourceText.matchAll(/\\{\\s*id:\\s*"([^"]+)"([\\s\\S]*?)url:\\s*"([^"]+)"/g)]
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
    const response = await fetch(source.url, {
      redirect: "follow",
      headers: { "user-agent": "Sanita360-Official-Source-Monitor/1.0", "accept": "text/html,application/pdf,*/*" },
      signal: AbortSignal.timeout(25000),
    });
    const finalUrl = new URL(response.url);
    if (!allowedHosts.has(finalUrl.hostname) || finalUrl.protocol !== "https:") {
      throw new Error("Redirect verso host non autorizzato");
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length === 0 || bytes.length > 8 * 1024 * 1024) throw new Error("Dimensione risposta non valida (limite 8 MB)");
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

await writeFile(statePath, JSON.stringify(next, null, 2) + "\\n");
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
await writeFile(reportPath, lines.join("\\n") + "\\n");

const output = process.env.GITHUB_OUTPUT;
if (output) {
  const { appendFile } = await import("node:fs/promises");
  await appendFile(output, `changed=${changed.length > 0}\\nerrors=${errors.length > 0}\\nfirst_run=${firstRun}\\n`);
}
console.log(lines.join("\\n"));
