/** Formattazione condivisa per importi e numeri in italiano. */
export function parseItalianNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;

  let input = value.trim().replace(/[€\\s]/g, "");
  if (!input) return null;
  if (!/^[+-]?[\\d.,]+$/.test(input)) return null;

  const comma = input.lastIndexOf(",");
  const dot = input.lastIndexOf(".");
  if (comma !== -1 && dot !== -1) {
    const decimal = comma > dot ? "," : ".";
    const thousands = decimal === "," ? /\\./g : /,/g;
    input = input.replace(thousands, "").replace(decimal, ".");
  } else if (comma !== -1) {
    input = input.replace(",", ".");
  } else if ((input.match(/\\./g) || []).length > 1) {
    const parts = input.split(".");
    const decimal = parts.pop();
    input = parts.join("") + "." + decimal;
  }

  const parsed = Number(input);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatEuro(value, options = {}) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    ...options
  }).format(value);
}

export function formatNumber(value, maximumFractionDigits = 2) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("it-IT", { maximumFractionDigits }).format(value);
}

export function formatPercent(value, maximumFractionDigits = 1) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("it-IT", {
    style: "percent",
    maximumFractionDigits
  }).format(value);
}

export function formatDate(date) {
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("it-IT", { dateStyle: "long" }).format(parsed);
}
