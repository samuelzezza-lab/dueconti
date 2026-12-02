/** Formattazione condivisa per importi e numeri in italiano. */
export function parseItalianNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;

  let input = value.trim().replace(/[€\s]/g, "");
  if (!input || !/^[+-]?[0-9.,]+$/.test(input)) return null;

  const sign = input.startsWith("-") ? -1 : 1;
  input = input.replace(/^[+-]/, "");
  const comma = input.lastIndexOf(",");
  const dot = input.lastIndexOf(".");

  if (comma !== -1 && dot !== -1) {
    const decimal = comma > dot ? "," : ".";
    const grouping = decimal === "," ? /\./g : /,/g;
    input = input.replace(grouping, "");
    const index = input.lastIndexOf(decimal);
    input = input.slice(0, index).replace(/[.,]/g, "") + "." + input.slice(index + 1);
  } else if (comma !== -1) {
    if ((input.match(/,/g) || []).length > 1) return null;
    input = input.replace(",", ".");
  } else if (dot !== -1) {
    const pieces = input.split(".");
    const isThousands = pieces.length > 1 && pieces.slice(1).every(part => part.length === 3);
    if (isThousands) input = pieces.join("");
  }

  if (!/^\d+(\.\d+)?$/.test(input)) return null;
  const parsed = Number(input) * sign;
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
