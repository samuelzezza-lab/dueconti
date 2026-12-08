import { readFile, access } from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import vm from "node:vm";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = file => readFile(path.join(root, file), "utf8");
const fail = message => { throw new Error(message); };

const html = await read("index.html");
if (!html.trim()) fail("index.html vuoto");
for (const copy of ["src/index.html", "public/index.html"]) {
  if (await read(copy) !== html) fail(`${copy} non sincronizzato con index.html`);
}

const withoutBlocks = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
const stack = [];
const voidTags = new Set(["area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"]);
for (const match of withoutBlocks.matchAll(/<\/?([a-z][\w:-]*)\b[^>]*>/gi)) {
  const token = match[0], tag = match[1].toLowerCase();
  if (token.startsWith("</")) {
    const expected = stack.pop();
    if (expected !== tag) fail(`HTML non bilanciato: </${tag}>, atteso </${expected || "nessuno"}>`);
  } else if (!voidTags.has(tag) && !token.endsWith("/>")) stack.push(tag);
}
if (stack.length) fail("Tag HTML non chiusi: " + stack.slice(-12).join(", "));

const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
const idSet = new Set(ids);
if (idSet.size !== ids.length) fail("ID HTML duplicati");
for (const match of html.matchAll(/getElementById\(["']([^"']+)["']\)/g)) {
  if (!idSet.has(match[1])) fail("getElementById senza elemento: " + match[1]);
}

let scriptsChecked = 0, jsonLdChecked = 0;
for (const match of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)) {
  const attrs = match[1] || "", body = match[2] || "";
  if (/application\/ld\+json/i.test(attrs)) {
    try { JSON.parse(body); } catch (error) { fail("JSON-LD non valido: " + error.message); }
    jsonLdChecked++;
  } else if (body.trim()) {
    try { new vm.Script(body, { filename: "index.html:inline-script" }); }
    catch (error) { fail("JavaScript inline non valido: " + error.message); }
    scriptsChecked++;
  }
}
if (!scriptsChecked) fail("Nessuno script applicativo inline trovato");

for (const match of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
  const css = match[1].replace(/\/\*[\s\S]*?\*\//g, "");
  let depth = 0, quote = "";
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (quote) { if (ch === "\\\\") i++; else if (ch === quote) quote = ""; continue; }
    if (ch === "'" || ch === '"') { quote = ch; continue; }
    if (ch === "{") depth++;
    if (ch === "}") { depth--; if (depth < 0) fail("CSS: parentesi graffa di chiusura senza apertura"); }
  }
  if (depth !== 0 || quote) fail("CSS inline non bilanciato");
}

const localRefs = [];
for (const match of html.matchAll(/\b(?:src|href|poster|data)=["']([^"']+)["']/gi)) localRefs.push(match[1]);
for (const match of html.matchAll(/\bfetch\(\s*["'`]([^"'`]+)["'`]/g)) localRefs.push(match[1]);
for (const ref of localRefs) {
  if (/^(?:https?:|mailto:|tel:|data:|blob:|javascript:|#)/i.test(ref)) continue;
  const url = new URL(ref, pathToFileURL(path.join(root, "index.html")));
  if (url.origin !== "file:") continue;
  const target = path.resolve(decodeURIComponent(url.pathname));
  try { await access(target, constants.R_OK); }
  catch { fail("Risorsa locale referenziata ma assente: " + ref); }
}

let market;
try { market = JSON.parse(await read("dati-mercato.json")); }
catch (error) { fail("dati-mercato.json non valido: " + error.message); }
if (!market || typeof market !== "object" || !market.values || typeof market.values !== "object") fail("Schema dati-mercato.json non valido");
for (const key of ["benzina","gasolio","gpl","pun","psv"]) {
  const item = market.values[key];
  if (!item || !Number.isFinite(Number(item.value)) || Number(item.value) <= 0) fail("Dato mercato assente o non numerico: " + key);
}
if (!market.updated_at || !Number.isFinite(Date.parse(market.updated_at))) fail("Timestamp dati mercato non valido");

console.log(`Build statico OK: HTML, ${scriptsChecked} script JavaScript, ${jsonLdChecked} JSON-LD, CSS, ${ids.length} ID, ${localRefs.length} riferimenti locali e dati mercato.`);
