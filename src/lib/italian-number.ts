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
    const integerPart = raw.slice(0, separator);
    const fraction = raw.slice(separator + 1);
    if (!/^\d{1,3}(?:[.,]\d{3})*$/.test(integerPart) || !/^\d{1,2}$/.test(fraction)) return null;
    normalized = integerPart.replace(/[.,]/g, "") + "." + fraction;
  } else if (comma >= 0 || dot >= 0) {
    const separator = comma >= 0 ? "," : ".";
    const occurrences = [...raw].filter(char => char === separator).length;
    if (occurrences > 1) {
      if (!new RegExp("^\\d{1,3}(?:" + (separator === "." ? "\\." : ",") + "\\d{3})+$").test(raw)) return null;
      normalized = raw.replace(/[.,]/g, "");
    } else {
      const index = raw.lastIndexOf(separator);
      const before = raw.slice(0, index);
      const after = raw.slice(index + 1);
      if (!before || !/^\d+$/.test(after)) return null;
      const isThousands = after.length === 3 && before.length <= 3;
      if (!isThousands && after.length > 2) return null;
      normalized = isThousands
        ? raw.replace(/[.,]/g, "")
        : before + "." + after;
    }
  }

  const amount = Number(normalized);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}
