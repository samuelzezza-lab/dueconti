import { describe, expect, it } from "vitest";
import { answerFor, classify } from "../src/lib/assist-rules";

describe("assistant request classification", () => {
  it.each([
    ["CUP Torino", "appointment"],
    ["Cerco un cardiologo a Milano", "appointment"],
    ["Prenotare una visita dermatologica", "appointment"],
    ["Cerco una seduta di fisioterapia a Torino", "appointment"],
    ["Vorrei fare una risonanza magnetica", "appointment"],
    ["Mi serve uno psicologo a Bologna", "appointment"],
    ["Devo fare un prelievo del sangue", "appointment"],
    ["Vorrei prenotare un esame del sangue", "appointment"],
    ["Dove posso fare un vaccino a Milano?", "appointment"],
    ["Rimborso treno per ritardo", "refund"],
    ["Trova offerte per un volo", "offers"],
  ] as const)("classifies %s as %s", (query, expected) => {
    expect(classify(query)).toBe(expected);
  });
});

describe("rail compensation estimate", () => {
  it("parses Italian thousands and decimal separators", () => {
    const answer = answerFor("Treno con 90 minuti di ritardo, biglietto 1 299,90 €", "refund");
    expect(answer).toContain("25%");
    expect(answer).toContain("324.98 €");
  });

  it("explains the minimum compensation threshold", () => {
    const answer = answerFor("Treno con 90 minuti di ritardo, biglietto 10 euro", "refund");
    expect(answer).toContain("inferiore alla soglia minima di 4 €");
  });

  it("calculates the 50 percent rate from 120 minutes", () => {
    const answer = answerFor("Trenitalia 120 minuti di ritardo, biglietto 15 euro", "refund");
    expect(answer).toContain("50%");
    expect(answer).toContain("7.50 €");
  });
});
