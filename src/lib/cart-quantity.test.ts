import { describe, expect, it } from "vitest";
import {
  cleanFormat,
  compactDate,
  coherentProduct,
  packagesNeeded,
  parsePack,
  parseRequest,
  requestLabel,
  unitPriceOf,
} from "./cart-quantity";

describe("quantità universali del carrello", () => {
  it("converte g in kg e ml in litri", () => {
    expect(parseRequest("750 g")).toEqual({ amount: 0.75, unit: "kg", packs: 1 });
    expect(parseRequest("500 ml")).toEqual({ amount: 0.5, unit: "l", packs: 1 });
    expect(parseRequest("1,5 L")).toEqual({ amount: 1.5, unit: "l", packs: 1 });
  });

  it("interpreta quantità senza unità come numero di confezioni", () => {
    expect(parseRequest("× 4")).toEqual({ amount: 4, unit: null, packs: 4 });
    expect(parseRequest("4 confezioni")).toEqual({ amount: 4, unit: null, packs: 4 });
    expect(requestLabel(parseRequest("1"))).toBe("1 confezione");
  });

  it("calcola le confezioni per formati singoli e multipack", () => {
    expect(packagesNeeded(parseRequest("1,2 kg"), parsePack({ size: "500 g" }))).toBe(3);
    expect(packagesNeeded(parseRequest("1 L"), parsePack({ size: "500 ml" }))).toBe(2);
    expect(packagesNeeded(parseRequest("6 pz"), parsePack({ size: "4 pezzi" }))).toBe(2);
    expect(parsePack({ size: "4x250g" })).toEqual({ amount: 1, unit: "kg" });
    expect(parsePack({ size: "0 g" })).toBeNull();
    expect(packagesNeeded(parseRequest("2 kg"), parsePack({ size: "4x250g" }))).toBe(2);
    expect(packagesNeeded(parseRequest("× 4"), parsePack({ size: "500 ml" }))).toBe(4);
  });

  it("normalizza i formati duplicati senza perdere il formato multipack", () => {
    expect(cleanFormat("1 l 1 l", null)).toBe("1 L");
    expect(cleanFormat("6 pieces 6 pezzi", null)).toBe("6 pz");
    expect(cleanFormat("4x250g", parsePack({ size: "4x250g" }))).toBe("4 × 250 g");
  });

  it("rifiuta prodotti fuori contesto e unità incompatibili", () => {
    const request = parseRequest("1 L");
    expect(coherentProduct("latte", { name: "Latte UHT", size: "1 L" }, request)).toBe(true);
    expect(coherentProduct("latte", { name: "Snack al latte", size: "1 L" }, request)).toBe(false);
    expect(coherentProduct("latte", { name: "Latte per neonati", size: "1 L" }, request)).toBe(false);
    expect(coherentProduct("latte", { name: "Latte UHT", size: "500 g" }, request)).toBe(false);
  });

  it("normalizza prezzi unitari e date", () => {
    expect(unitPriceOf({ unit_price: "0,04 €/pz" }, null)).toEqual({ price: 0.04, label: "€/pz" });
    expect(unitPriceOf({ unit_price: "0,04 €/100g" }, null)).toEqual({ price: 0.4, label: "€/kg" });
    expect(compactDate("16/12/2026")).toBe("Fino al 16/12");
  });
});
