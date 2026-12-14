/** Parse a currency amount entered with Italian or international separators. */
export function parseCurrencyAmount(value: string): number | null {
  const raw = value.trim().replace(/\s/g, "");
  if (!/^\d[\d.,]*$/.test(raw)) return null;

  const comma = raw.lastIndexOf(",");
  const dot = raw.lastIndexOf(".");
  let normalized = raw;

  if (comma >= 0 && dot >= 0) {
    const decimal = comma > dot ? "," : ".";
    const separator = decimal === "," ? comma : dot;
    const integer = raw.slice(0, separator).replace(/[.,]/g, "");
    const fraction = raw.slice(separator + 1).replace(/[.,]/g, "");
    if (!integer || !fraction) return null;
    normalized = integer + "." + fraction;
  } else if (comma >= 0 || dot >= 0) {
    const separator = comma >= 0 ? "," : ".";
    const index = raw.lastIndexOf(separator);
    const before = raw.slice(0, index);
    const after = raw.slice(index + 1);
    if (!before || !after) return null;
    const isThousands = after.length === 3 && before.length <= 3;
    normalized = isThousands
      ? raw.replace(/[.,]/g, "")
      : before.replace(/[.,]/g, "") + "." + after;
  }

  const amount = Number(normalized);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}
