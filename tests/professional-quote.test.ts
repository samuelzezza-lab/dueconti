import { describe, expect, it } from "vitest";
import { calculateProfessionalQuote, formatProfessionalQuote } from "../src/lib/professional-quote";

describe("professional quote calculator", () => {
  it("calculates line totals, subtotal, VAT and final total deterministically", () => {
    const result = calculateProfessionalQuote([
      { description: "Materiale", quantity: 2, unitPrice: 10.25 },
      { description: "Manodopera", quantity: 1.5, unitPrice: 40 },
    ], 22);
    expect(result.lines.map((line) => line.total)).toEqual([20.5, 60]);
    expect(result.subtotal).toBe(80.5);
    expect(result.vat).toBe(17.71);
    expect(result.total).toBe(98.21);
  });

  it("rounds fractional quantities and VAT from rounded line totals", () => {
    const result = calculateProfessionalQuote([
      { description: "Cavo", quantity: 0.333, unitPrice: 10 },
      { description: "Connettore", quantity: 3, unitPrice: 0.1 },
    ], 8.5);
    expect(result.lines.map((line) => line.total)).toEqual([3.33, 0.3]);
    expect(result.subtotal).toBe(3.63);
    expect(result.vat).toBe(0.31);
    expect(result.total).toBe(3.94);
  });

  it("supports zero VAT only when explicitly selected", () => {
    const result = calculateProfessionalQuote([
      { description: "Prestazione", quantity: 1, unitPrice: 100 },
    ], 0);
    expect(result.vat).toBe(0);
    expect(result.total).toBe(100);
  });

  it("rejects invalid quantities, prices, descriptions and VAT rates", () => {
    expect(() => calculateProfessionalQuote([{ description: " ", quantity: 1, unitPrice: 2 }], 22)).toThrow();
    expect(() => calculateProfessionalQuote([{ description: "Voce", quantity: 0, unitPrice: 2 }], 22)).toThrow();
    expect(() => calculateProfessionalQuote([{ description: "Voce", quantity: 1, unitPrice: -2 }], 22)).toThrow();
    expect(() => calculateProfessionalQuote([{ description: "Voce", quantity: 1, unitPrice: 2 }], 101)).toThrow();
    expect(() => calculateProfessionalQuote([], 22)).toThrow();
    expect(() => calculateProfessionalQuote([{ description: "Voce", quantity: Number.NaN, unitPrice: 1 }], 22)).toThrow();
    expect(() => calculateProfessionalQuote([{ description: "Voce", quantity: 1, unitPrice: Number.POSITIVE_INFINITY }], 22)).toThrow();
    expect(() => calculateProfessionalQuote([{ description: "Voce", quantity: 1, unitPrice: 1 }], Number.NaN)).toThrow();
    expect(() => calculateProfessionalQuote([{ description: "Voce", quantity: 1_000_001, unitPrice: 1 }], 22)).toThrow();
    expect(() => calculateProfessionalQuote([{ description: "Voce", quantity: 1, unitPrice: 1_000_000_001 }], 22)).toThrow();
    expect(() => calculateProfessionalQuote([{ description: "Voce", quantity: 1_000_000, unitPrice: 1_000_000_000 }], 22)).toThrow();
  });

  it("formats a reviewable quote and clearly marks it as preliminary", () => {
    const totals = calculateProfessionalQuote([
      { description: "Sostituzione componente", quantity: 1, unitPrice: 50 },
    ], 22);
    const output = formatProfessionalQuote("Preventivo intervento", "Cliente demo", totals);
    expect(output).toContain("Cliente: Cliente demo");
    expect(output).toContain("Imponibile:");
    expect(output).toContain("IVA (22%):");
    expect(output).toContain("TOTALE:");
    expect(output).toContain("Preventivo preliminare");
  });
  it("trims descriptions and preserves readable normalized line labels", () => {
    const result = calculateProfessionalQuote([{ description: "  Materiale  ", quantity: 1, unitPrice: 12 }], 22);
    expect(result.lines[0].description).toBe("Materiale");
  });
  it("rounds unit prices to cents before calculating line totals", () => {
    const result = calculateProfessionalQuote([{ description: "Voce", quantity: 3, unitPrice: 1.005 }], 0);
    expect(result.lines[0].unitPrice).toBe(1.01);
    expect(result.lines[0].total).toBe(3.03);
  });
  it("supports the maximum explicitly accepted VAT rate", () => {
    const result = calculateProfessionalQuote([{ description: "Voce", quantity: 1, unitPrice: 10 }], 100);
    expect(result.vat).toBe(10);
    expect(result.total).toBe(20);
  });
  it("keeps a zero-priced line without producing NaN totals", () => {
    const result = calculateProfessionalQuote([{ description: "Garanzia", quantity: 1, unitPrice: 0 }], 22);
    expect(result.lines[0].total).toBe(0);
    expect(result.subtotal).toBe(0);
    expect(result.vat).toBe(0);
    expect(result.total).toBe(0);
  });
  it("sums many small rounded lines deterministically", () => {
    const result = calculateProfessionalQuote(Array.from({ length: 20 }, (_, index) => ({
      description: "Voce " + (index + 1), quantity: 1, unitPrice: 0.1,
    })), 0);
    expect(result.subtotal).toBe(2);
    expect(result.total).toBe(2);
  });
  it("keeps fractional quantities at their supplied precision", () => {
    const result = calculateProfessionalQuote([{ description: "Cavo", quantity: 0.125, unitPrice: 8 }], 0);
    expect(result.lines[0].quantity).toBe(0.125);
    expect(result.lines[0].total).toBe(1);
  });
  it("formats an empty client as a prompt instead of inventing a name", () => {
    const totals = calculateProfessionalQuote([{ description: "Intervento", quantity: 1, unitPrice: 20 }], 0);
    expect(formatProfessionalQuote("Preventivo", "   ", totals)).toContain("Cliente: Da indicare");
  });
  it("formats every line and the explicit VAT rate in the review output", () => {
    const totals = calculateProfessionalQuote([{ description: "Ricambio", quantity: 2, unitPrice: 5 }], 10);
    const output = formatProfessionalQuote("Riparazione", "Cliente", totals);
    expect(output).toContain("Ricambio: 2 ×");
    expect(output).toContain("IVA (10%):");
  });
});
