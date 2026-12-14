export type NamedOffer = { name?: unknown };

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

export function offerRelevanceScore(name: string, query: string): number {
  const normalizedName = normalize(name);
  const normalizedQuery = normalize(query);
  if (!normalizedName || !normalizedQuery) return 0;
  if (normalizedName === normalizedQuery) return 1200;
  const tokens = normalizedQuery.split(" ").filter(Boolean);
  const words = normalizedName.split(" ");
  const positions = tokens.map(token => words.indexOf(token));
  if (positions.some(position => position < 0)) return 0;
  const firstPosition = positions[0] ?? 99;
  // A generic word buried in a different product name is not a reliable match:
  // "caffè" should match coffee first, not "budino al caffè".
  if (firstPosition > 1) return 0;
  const spread = Math.max(...positions) - Math.min(...positions);
  if (normalizedName.startsWith(normalizedQuery)) return 1000 - words.length;
  if (normalizedName.includes(normalizedQuery)) return 900 - firstPosition;
  return 600 - firstPosition * 20 - spread * 5;
}

export function rankOfferResults<T extends NamedOffer>(offers: T[], query: string): T[] {
  return offers
    .map((offer, index) => ({
      offer,
      index,
      score: typeof offer.name === "string" ? offerRelevanceScore(offer.name, query) : 0
    }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(item => item.offer);
}

export function filterRelevantOffers<T extends NamedOffer>(offers: T[], query: string): T[] {
  return offers.filter(offer => typeof offer.name === "string" && offerRelevanceScore(offer.name, query) > 0);
}
