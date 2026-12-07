import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const OUTPUT = new URL("../../articoli.json", import.meta.url);
const MAX_ITEMS = 50;
const DEFAULT_FEEDS = [
  "https://www.ansa.it/sito/notizie/economia/economia_rss.xml",
  "https://www.ansa.it/sito/notizie/economia/finanza_personale_rss.xml",
  "https://www.mimit.gov.it/it/notizie/rss",
  "https://www.arera.it/rss/news.xml",
  "https://www.inps.it/it/it.rss.html",
  "https://www.agcom.it/rss"
];
const FEEDS = (process.env.NEWS_RSS_FEEDS || DEFAULT_FEEDS.join(","))
  .split(",").map(x => x.trim()).filter(Boolean);

const clean = (value = "") => decodeEntities(String(value)
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/<script[\s\S]*?<\/script>/gi, " ")
  .replace(/<style[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/\s+/g, " ").trim()).slice(0, 1200);

function decodeEntities(value) {
  return value.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}
function tag(xml, name) {
  const re = new RegExp("<(?:\\w+:)?" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:\\w+:)?" + name + ">", "i");
  return re.exec(xml)?.[1] || "";
}
function categoryFor(text) {
  const s = text.toLowerCase();
  if (/bollett|energia|elettric|gas|luce|arera|pun|psv/.test(s)) return ["Energia", "bollette"];
  if (/isee|bonus|inps|fisco|detrazion|assegno|reddito|tasse/.test(s)) return ["Bonus & Fisco", "bonus"];
  if (/carburant|benzina|treno|trasport|auto|mobilit/.test(s)) return ["Trasporti", "confronti"];
  if (/spesa|supermerc|aliment|prezz|carrello|offert/.test(s)) return ["Spesa", "cibo"];
  if (/banca|conto|mutuo|assicur|rc auto|ivass|finanz/.test(s)) return ["Finanza", "finanza"];
  if (/agcom|telefon|fibra|consumator|truff/.test(s)) return ["Consumatori", "bollette"];
  return ["Economia", "confronti"];
}
function extractItems(xml, feedUrl) {
  const blocks = [...xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)].map(x => x[2]);
  return blocks.map(block => {
    const title = clean(tag(block, "title"));
    let link = clean(tag(block, "link"));
    if (!link) link = /<link[^>]+href=["']([^"']+)/i.exec(block)?.[1] || "";
    const summary = clean(tag(block, "description") || tag(block, "summary") || tag(block, "content"));
    const dateText = clean(tag(block, "pubDate") || tag(block, "published") || tag(block, "updated") || tag(block, "date"));
    const parsedDate = new Date(dateText);
    if (!title || !summary || !/^https:\/\//i.test(link)) return null;
    const date = Number.isNaN(parsedDate.getTime()) ? new Date().toISOString() : parsedDate.toISOString();
    const [category, module] = categoryFor(title + " " + summary);
    const id = createHash("sha256").update(link).digest("hex").slice(0, 20);
    return { id, title, category, date, summary: summary.slice(0, 420), body: summary, url: link, module, feed: feedUrl };
  }).filter(Boolean);
}
async function loadExisting() {
  try {
    const parsed = JSON.parse(await readFile(OUTPUT, "utf8"));
    return Array.isArray(parsed.articles) ? parsed.articles : [];
  } catch { return []; }
}
const existing = await loadExisting();
const collected = [];
for (const feed of FEEDS) {
  try {
    const response = await fetch(feed, { headers: { "user-agent": "RisparmioSubitoItaliaNewsBot/1.0", accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" }, signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const xml = await response.text();
    if (xml.length > 4_000_000) throw new Error("Feed troppo grande");
    collected.push(...extractItems(xml, feed));
    console.log("Feed letto:", feed);
  } catch (error) {
    console.warn("Feed non disponibile:", feed, error.message);
  }
}
const byUrl = new Map();
for (const item of [...collected, ...existing]) {
  const key = item.url || item.id || item.title;
  if (!byUrl.has(key)) byUrl.set(key, item);
}
const articles = [...byUrl.values()]
  .filter(x => x.title && x.url && /^https:\/\//.test(x.url))
  .sort((a, b) => new Date(b.date) - new Date(a.date))
  .slice(0, MAX_ITEMS);
if (!articles.length) throw new Error("Nessun articolo valido: non sovrascrivo il giornale con un feed vuoto.");
const output = { schema_version: 1, updated_at: new Date().toISOString(), source: "Feed RSS pubblici; link alla fonte originale", articles };
const previous = JSON.stringify({ ...JSON.parse(JSON.stringify(output)), updated_at: null });
let oldComparable = "";
try { const old = JSON.parse(await readFile(OUTPUT, "utf8")); oldComparable = JSON.stringify({ ...old, updated_at: null }); } catch {}
if (previous !== oldComparable) {
  await writeFile(OUTPUT, JSON.stringify(output, null, 2) + "\n");
  console.log("articoli.json aggiornato:", articles.length, "articoli.");
} else {
  console.log("Nessuna novità: articoli.json invariato.");
}
