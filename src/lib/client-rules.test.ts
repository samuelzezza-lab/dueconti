import { describe, expect, it } from "vitest";
import { answerWithLocalRules } from "./client-rules";

describe("browser-side EU compensation estimates", () => {
  it("calculates the 25% rail compensation band without an API call", () => {
    const result = answerWithLocalRules("Il mio treno ha 90 minuti di ritardo e ho pagato 50 euro");
    expect(result?.kind).toBe("train");
    expect(result?.answer).toContain("25%");
    expect(result?.answer).toContain("12.50 €");
  });

  it("parses Italian decimal prices and applies the four-euro rail minimum", () => {
    const result = answerWithLocalRules("Treno in ritardo di 90 minuti, biglietto 12,50 euro");
    expect(result?.answer).toContain("3.13 €");
    expect(result?.answer).toContain("soglia minima di 4 €");
  });

  it("parses Italian thousands and decimal separators correctly", () => {
    const result = answerWithLocalRules("Treno in ritardo di 120 minuti, biglietto 1.299,90 euro");
    expect(result?.answer).toContain("649.95 €");
  });

  it("calculates a flight delay in the 1,500 km band", () => {
    const result = answerWithLocalRules("Volo in ritardo di 4 ore, distanza 1200 km");
    expect(result?.kind).toBe("flight");
    expect(result?.answer).toContain("250 €");
  });

  it("uses 250 euros at the 1,500 km boundary", () => {
    expect(answerWithLocalRules("Volo in ritardo di 3 ore, distanza 1.500 km")?.answer).toContain("250 €");
  });

  it("uses 400 euros immediately above 1,500 km", () => {
    expect(answerWithLocalRules("Volo in ritardo di 3 ore, distanza 1501 km")?.answer).toContain("400 €");
  });

  it("uses 400 euros at the 3,500 km boundary", () => {
    expect(answerWithLocalRules("Volo extra-UE in ritardo di 3 ore, distanza 3500 km")?.answer).toContain("400 €");
  });

  it("uses the lower compensation band for long intra-EU flights, including hyphenated wording", () => {
    const result = answerWithLocalRules("Volo intra-UE in ritardo di 3 ore, distanza 4.000 km");
    expect(result?.answer).toContain("400 €");
  });

  it("uses the 600 euro band for long extra-EU flights", () => {
    const result = answerWithLocalRules("Volo extra UE in ritardo di 4 ore, distanza 4000 km");
    expect(result?.answer).toContain("600 €");
  });

  it("does not guess the compensation band for an unspecified route over 3,500 km", () => {
    expect(answerWithLocalRules("Volo in ritardo di 4 ore, distanza 4000 km")).toBeNull();
  });

  it("leaves incomplete requests to the server assistant", () => {
    expect(answerWithLocalRules("Il mio volo è in ritardo")).toBeNull();
  });
});
