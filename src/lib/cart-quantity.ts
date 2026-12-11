export type Offer = Record<string, unknown>;
export type QuantityRequest = { amount: number; unit: "kg" | "l" | "pz" | null; packs: number };
export type Pack = { amount: number; unit: "kg" | "l" | "pz" } | null;

export function value(item: Offer, keys: string[]): string {
  for (const key of keys) {
    const found = item[key];
    if (typeof found === "string" || typeof found === "number") {
      const result = String(found).trim();
      if (result) return result;
    }
  }
  return "";
}
export function numberValue(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s/g, "").replace(",", ".").replace(/[^0-9.]/g, "");
  if (!cleaned || (cleaned.match(/\./g) || []).length > 1) return null;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
export function normalizeUnit(raw: string): "kg" | "l" | "pz" | null {
  const unit = raw.toLowerCase().replace(/\./g, "").trim();
  if (["kg", "kilo", "kili", "kilogrammo", "kilogrammi"].includes(unit)) return "kg";
  if (["g", "gr", "grammo", "grammi"].includes(unit)) return "kg";
  if (["l", "lt", "litro", "litri"].includes(unit)) return "l";
  if (["ml", "millilitro", "millilitri", "cl", "dl"].includes(unit)) return "l";
  if (["pz", "p", "pezzo", "pezzi", "piece", "pieces", "unit", "units", "confezione", "confezioni"].includes(unit)) return "pz";
  return null;
}
export function toBase(amount: number, rawUnit: string): { amount: number; unit: "kg" | "l" | "pz" } | null {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const u = rawUnit.toLowerCase().replace(/\./g, "").trim();
  if (["g", "gr", "grammo", "grammi"].includes(u)) return { amount: amount / 1000, unit: "kg" };
  if (["kg", "kilo", "kili", "kilogrammo", "kilogrammi"].includes(u)) return { amount, unit: "kg" };
  if (["ml", "millilitro", "millilitri"].includes(u)) return { amount: amount / 1000, unit: "l" };
  if (u === "cl") return { amount: amount / 100, unit: "l" };
  if (u === "dl") return { amount: amount / 10, unit: "l" };
  if (["l", "lt", "litro", "litri"].includes(u)) return { amount, unit: "l" };
  if (normalizeUnit(u) === "pz") return { amount, unit: "pz" };
  return null;
}
export function parseRequest(raw: string): QuantityRequest {
  const text = raw.trim().toLowerCase().replace(",", ".");
  const match = text.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|kili|kilogrammo|kilogrammi|g|gr|grammo|grammi|ml|millilitro|millilitri|cl|dl|l|lt|litro|litri|pz|pezzi?|pieces?|units?)/i);
  if (!match) {
    const generic = numberValue(text.replace(/[×x]/g, "")) ?? 1;
    return { amount: Math.max(1, Math.ceil(generic)), unit: null, packs: Math.max(1, Math.ceil(generic)) };
  }
  const amount = Number(match[1]);
  const base = toBase(amount, match[2]);
  if (!base || !Number.isFinite(base.amount) || base.amount <= 0) return { amount: 1, unit: null, packs: 1 };
  return { amount: base.amount, unit: base.unit, packs: 1 };
}
export function requestLabel(request: QuantityRequest): string {
  if (!request.unit) return request.packs + (request.packs === 1 ? " confezione" : " confezioni");
  const amount = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 3 }).format(request.amount);
  return amount + " " + request.unit;
}
export function parsePack(offer: Offer): Pack {
  const format = value(offer, ["size", "pack_size", "format", "product_size", "description"]);
  const multipack = format.match(/(\d+)\s*[x×]\s*(\d+(?:[,.]\d+)?)\s*(kg|g|gr|ml|cl|dl|l|lt|pz|pezzi?|pieces?)/i);
  if (multipack) {
    const base = toBase(Number(multipack[1]) * Number(multipack[2].replace(",", ".")), multipack[3]);
    if (base) return base;
  }
  const rawAmount = value(offer, ["quantity", "pack_quantity", "net_quantity", "size_value"]);
  const rawUnit = value(offer, ["quantity_unit", "pack_unit", "unit_of_measure", "size_unit"]);
  const amount = numberValue(rawAmount);
  if (amount !== null && rawUnit) {
    const base = toBase(amount, rawUnit);
    if (base) return base;
  }
  const match = format.match(/(\d+(?:[,.]\d+)?)\s*(kg|g|gr|ml|cl|dl|l|lt|pz|pezzi?|pieces?)/i);
  if (match) {
    const base = toBase(Number(match[1].replace(",", ".")), match[2]);
    if (base) return base;
  }
  return null;
}
export function packagesNeeded(request: QuantityRequest, pack: Pack): number {
  if (request.unit && pack && pack.amount > 0 && request.unit === pack.unit) {
    return Math.max(1, Math.ceil((request.amount - 1e-9) / pack.amount));
  }
  return request.packs;
}
export function packLabel(pack: Pack): string {
  if (!pack) return "Formato non indicato";
  const amount = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 3 }).format(pack.amount);
  return amount + " " + pack.unit;
}
export function cleanFormat(raw: string, pack: Pack): string {
  if (!raw.trim()) return packLabel(pack);
  return raw.trim()
    .replace(/(\d)\s*[x×]\s*(\d+(?:[,.]\d+)?)\s*(kg|g|gr|ml|cl|dl|l|lt|pz|pezzi?|pieces?)/gi, "$1 × $2 $3")
    .replace(/(\b\d+(?:[,.]\d+)?\s*(?:l|lt|litri?|ml|cl|dl|kg|g|gr|pz|pezzi?|pieces?)\b)(?:\s+\1)+/gi, "$1")
    .replace(/\b(\d+)\s*(?:pieces?|pezzi)\s+\1\s*(?:pieces?|pezzi)\b/gi, "$1 pz")
    .replace(/(\d)(kg|gr|g|ml|cl|dl|lt|l|pz)\b/gi, "$1 $2")
    .replace(/\b(\d+(?:[,.]\d+)?)\s*(?:l|lt|litri?)\b/gi, "$1 L")
    .replace(/\b(\d+)\s*(?:pieces?|pezzi)\b/gi, "$1 pz")
    .replace(/\s+/g, " ").trim();
}
export function unitRate(amount: number): string {
  return new Intl.NumberFormat("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 3 }).format(amount);
}
export function priceOf(item: Offer): number | null {
  const raw = value(item, ["price_eur", "price", "current_price", "offer_price"]);
  const number = numberValue(raw);
  return number !== null ? number : null;
}
export function unitPriceOf(item: Offer, pack: Pack): { price: number; label: string } | null {
  const raw = value(item, ["unit_price_eur", "unit_price", "price_per_unit"]);
  const leadingPrice = raw.match(/^\s*(?:€\s*)?(\d+(?:[,.]\d+)?)/);
  const explicit = numberValue(leadingPrice?.[1] ?? raw);
  const unitField = value(item, ["unit_price_per", "unit", "unit_of_measure"]);
  const rawUnit = (unitField || raw.replace(/^[^0-9]*[0-9]+(?:[,.][0-9]+)?\s*/, "")).toLowerCase();
  if (explicit !== null) {
    const unit = rawUnit.replace(/[€\/\s]/g, "");
    const perAmount = unit.match(/^(\d+(?:[,.]\d+)?)(g|ml|cl|dl)$/);
    if (perAmount) {
      const amount = Number(perAmount[1].replace(",", "."));
      if (amount > 0) {
        const factor = perAmount[2] === "g" || perAmount[2] === "ml" ? 1000 : perAmount[2] === "cl" ? 100 : 10;
        return { price: explicit * factor / amount, label: perAmount[2] === "g" ? "€/kg" : "€/L" };
      }
    }
    if (unit.includes("kg")) return { price: explicit, label: "€/kg" };
    if (unit === "g" || unit === "gr" || unit.includes("gram")) return { price: explicit * 1000, label: "€/kg" };
    if (unit === "ml" || unit.includes("millil")) return { price: explicit * 1000, label: "€/L" };
    if (unit === "cl") return { price: explicit * 100, label: "€/L" };
    if (unit === "dl") return { price: explicit * 10, label: "€/L" };
    if (unit === "l" || unit === "lt" || unit.includes("lit")) return { price: explicit, label: "€/L" };
    if (unit.includes("pz") || unit.includes("piece") || unit.includes("unit")) return { price: explicit, label: "€/pz" };
  }
  const price = priceOf(item);
  if (price === null || !pack || pack.amount <= 0) return null;
  return { price: price / pack.amount, label: pack.unit === "kg" ? "€/kg" : pack.unit === "l" ? "€/L" : "€/pz" };
}
export function listOf(payload: unknown): Offer[] {
  if (Array.isArray(payload)) return payload.filter((x): x is Offer => !!x && typeof x === "object");
  if (!payload || typeof payload !== "object") return [];
  const data = payload as Record<string, unknown>;
  for (const key of ["offers", "items", "results", "data"]) {
    if (Array.isArray(data[key])) return (data[key] as unknown[]).filter((x): x is Offer => !!x && typeof x === "object");
  }
  return [];
}
export function normalizeText(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
const STOP_WORDS = new Set(["di", "da", "del", "della", "dei", "degli", "delle", "per", "con", "senza", "in", "il", "lo", "la", "le", "i", "gli", "un", "una", "uno", "e"]);
const IRRELEVANT_CONTEXT = new Set(["snack", "merendine", "dolci", "dessert", "caramelle", "cioccolatini", "cioccolato", "biscotti", "torta", "gelato", "yogurt", "formaggio", "panna", "preparato", "preparati", "preparata", "preparate", "pronto", "pronta", "pronti", "pronte", "piatto", "omogeneizzato", "omogeneizzati", "pappa", "infanzia", "neonato", "neonati", "baby", "bambino", "bambini"]);
export function coherentProduct(query: string, offer: Offer, requested: QuantityRequest): boolean {
  const product = value(offer, ["name", "product_name", "product", "title", "description"]);
  const category = value(offer, ["category", "category_name", "department", "product_category"]);
  if (!product) return false;
  const queryTokens = normalizeText(query).split(" ").filter(t => t.length > 1 && !STOP_WORDS.has(t) && !/^\d/.test(t));
  const offerTokens = new Set(normalizeText(product + " " + category).split(" "));
  if (!queryTokens.length || !queryTokens.every(token => offerTokens.has(token))) return false;
  const unwanted = [...IRRELEVANT_CONTEXT].some(token => offerTokens.has(token) && !queryTokens.includes(token));
  if (unwanted) return false;
  const pack = parsePack(offer);
  if (requested.unit && (!pack || pack.unit !== requested.unit)) return false;
  return true;
}
export function euro(amount: number) {
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(amount);
}
export function compactDate(raw: string): string {
  if (!raw) return "";
  const date = new Date(raw);
  if (!Number.isNaN(date.getTime())) {
    return "Fino al " + String(date.getDate()).padStart(2, "0") + "/" + String(date.getMonth() + 1).padStart(2, "0");
  }
  const italian = raw.match(/(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?/);
  if (italian) return "Fino al " + italian[1].padStart(2, "0") + "/" + italian[2].padStart(2, "0");
  const iso = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  return iso ? "Fino al " + iso[3] + "/" + iso[2] : raw;
}
