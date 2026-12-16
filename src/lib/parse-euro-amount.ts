export function parseEuroAmount(input: string): number {
  const value = input.trim().replace(/[€\s\u00a0]/g, "");
  if (!value) return 0;
  if (!/^-?[\d.,]+$/.test(value)) return 0;

  const comma = value.lastIndexOf(",");
  const dot = value.lastIndexOf(".");
  let normalized = value;

  if (comma >= 0 && dot >= 0) {
    const decimalSeparator = comma > dot ? "," : ".";
    const thousandsSeparator = decimalSeparator === "," ? "." : ",";
    normalized = value.split(thousandsSeparator).join("");
    if (decimalSeparator === ",") normalized = normalized.replace(",", ".");
  } else if (comma >= 0) {
    if ((value.match(/,/g) || []).length !== 1) return 0;
    normalized = value.replace(",", ".");
  } else if (dot >= 0) {
    if ((value.match(/\./g) || []).length > 1) {
      if (!/^-?\d{1,3}(\.\d{3})+$/.test(value)) return 0;
      normalized = value.replace(/\./g, "");
    } else if (/^-?\d{1,3}\.\d{3}$/.test(value)) {
      normalized = value.replace(".", "");
    }
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}
