import { describe, expect, it } from "vitest";
import { answerWithLocalRules } from "../src/lib/client-rules";

describe("browser refund rules", () => {
  it("uses the same Italian currency parsing as the server", () => {
    const result = answerWithLocalRules("Treno con 90 minuti di ritardo, biglietto 1 299,90 €");
    expect(result?.kind).toBe("train");
    expect(result?.answer).toContain("324.98 €");
  });

  it("does not imply a payable rail refund below the 4 euro minimum", () => {
    const result = answerWithLocalRules("Trenitalia 90 minuti di ritardo, biglietto 10 euro");
    expect(result?.answer).toContain("inferiore alla soglia minima di 4 €");
  });

  it("requires the flight arrival delay to reach three hours", () => {
    const result = answerWithLocalRules("Volo in ritardo di 2 ore, distanza 1200 km");
    expect(result?.kind).toBe("flight");
    expect(result?.answer).toContain("inferiore alle 3 ore");
  });
});
