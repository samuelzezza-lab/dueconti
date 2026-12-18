export type QuoteLine = { description: string; quantity: number; unitPrice: number };

export type QuoteTotals = {
  lines: Array<{ description: string; quantity: number; unitPrice: number; total: number }>;
  subtotal: number;
  vatRate: number;
  vat: number;
  total: number;
};

function cents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100);
}

function euros(value: number): number {
  return cents(value) / 100;
}

/** Deterministic quote arithmetic. Inputs are never inferred by AI. */
export function calculateProfessionalQuote(
  lines: QuoteLine[],
  vatRate: number,
): QuoteTotals {
  if (!Number.isFinite(vatRate) || vatRate < 0 || vatRate > 100) {
    throw new RangeError("L'aliquota IVA deve essere compresa tra 0 e 100.");
  }
  if (lines.length === 0) throw new RangeError("Inserisci almeno una voce.");
  const normalized = lines.map((line) => {
    const description = line.description.trim();
    if (!description) throw new TypeError("Ogni voce deve avere una descrizione.");
    if (!Number.isFinite(line.quantity) || line.quantity <= 0 || line.quantity > 1_000_000) {
      throw new RangeError("Le quantità devono essere maggiori di zero.");
    }
    if (!Number.isFinite(line.unitPrice) || line.unitPrice < 0 || line.unitPrice > 1_000_000_000) {
      throw new RangeError("I prezzi unitari non possono essere negativi.");
    }
    const unitPrice = euros(line.unitPrice);
    const total = cents(line.quantity * unitPrice) / 100;
    if (!Number.isFinite(total) || total > 999_999_999_999.99) {
      throw new RangeError("Il totale della voce supera il limite consentito.");
    }
    return { description, quantity: line.quantity, unitPrice, total };
  });
  const subtotalCents = normalized.reduce((sum, line) => sum + cents(line.total), 0);
  if (!Number.isSafeInteger(subtotalCents) || subtotalCents > 99_999_999_999_999) {
    throw new RangeError("Il totale del preventivo supera il limite consentito.");
  }
  const vatCents = Math.round(subtotalCents * vatRate / 100);
  return {
    lines: normalized,
    subtotal: subtotalCents / 100,
    vatRate,
    vat: vatCents / 100,
    total: (subtotalCents + vatCents) / 100,
  };
}

export function formatProfessionalQuote(
  title: string,
  client: string,
  totals: QuoteTotals,
): string {
  const money = (value: number) => value.toLocaleString("it-IT", {
    style: "currency", currency: "EUR",
  });
  return [
    title,
    "",
    "Cliente: " + (client.trim() || "Da indicare"),
    "",
    "VOCI DEL PREVENTIVO",
    ...totals.lines.map((line) =>
      `- ${line.description}: ${line.quantity} × ${money(line.unitPrice)} = ${money(line.total)}`),
    "",
    "Imponibile: " + money(totals.subtotal),
    "IVA (" + totals.vatRate + "%): " + money(totals.vat),
    "TOTALE: " + money(totals.total),
    "",
    "Preventivo preliminare. Verificare aliquota IVA, prezzi, quantità, condizioni, eventuali esenzioni e obblighi applicabili prima dell'invio al cliente.",
  ].join("\n");
}
