import { describe, expect, it } from "vitest";
import { filterRelevantOffers, rankOfferResults } from "./offer-ranking";

describe("offer relevance", () => {
  const offers = [
    { name: "Budino al caffè" },
    { name: "Caffè Lavazza Crema e Gusto" },
    { name: "Illy Caffè macinato" },
    { name: "Caffè Borbone in grani" }
  ];

  it("prioritizes the requested product and excludes unrelated names containing the same word", () => {
    const ranked = rankOfferResults(offers, "caffè");
    expect(ranked.map(offer => offer.name)).toEqual([
      "Caffè Lavazza Crema e Gusto",
      "Caffè Borbone in grani",
      "Illy Caffè macinato"
    ]);
    expect(ranked.some(offer => offer.name === "Budino al caffè")).toBe(false);
  });

  it("matches all meaningful tokens when the brand precedes the model", () => {
    const result = filterRelevantOffers([
      { name: "Apple iPhone 16 Pro" },
      { name: "Custodia per iPhone 16" },
      { name: "Apple iPhone 15" }
    ], "iPhone 16");
    expect(result.map(offer => offer.name)).toEqual(["Apple iPhone 16 Pro"]);
  });

  it("keeps the original source order when filtering for a non-relevance sort", () => {
    const result = filterRelevantOffers([
      { name: "Illy Caffè macinato" },
      { name: "Caffè Lavazza Crema e Gusto" }
    ], "caffè");
    expect(result.map(offer => offer.name)).toEqual(["Illy Caffè macinato", "Caffè Lavazza Crema e Gusto"]);
  });

  it("returns no unrelated products", () => {
    expect(rankOfferResults([{ name: "Budino al caffè" }], "caffè")).toEqual([]);
  });
});
