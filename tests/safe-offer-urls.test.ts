import { describe, expect, it } from "vitest";
import { isTrustedOfferUrl, safeOfferImageUrl } from "../src/lib/safe-offer-urls";

describe("offer URL validation", () => {
  it("accepts only HTTPS pages on the documented source domain", () => {
    expect(isTrustedOfferUrl("https://www.prezzinvista.it/offerta/caffe")).toBe(true);
    expect(isTrustedOfferUrl("https://prezzinvista.it/offerta/caffe")).toBe(true);
    expect(isTrustedOfferUrl("http://www.prezzinvista.it/offerta/caffe")).toBe(false);
    expect(isTrustedOfferUrl("https://prezzinvista.it.attacker.example/offerta")).toBe(false);
    expect(isTrustedOfferUrl("https://example.com/offerta")).toBe(false);
  });

  it("rejects credentials and malformed destinations", () => {
    expect(isTrustedOfferUrl("https://user:pass@www.prezzinvista.it/offerta")).toBe(false);
    expect(isTrustedOfferUrl("javascript:alert(1)")).toBe(false);
    expect(isTrustedOfferUrl("not a url")).toBe(false);
  });

  it("allows safe HTTPS image hosts but rejects active or malformed URLs", () => {
    expect(safeOfferImageUrl("https://images.example-cdn.test/product.jpg")).toBe("https://images.example-cdn.test/product.jpg");
    expect(safeOfferImageUrl("http://images.example.test/product.jpg")).toBeUndefined();
    expect(safeOfferImageUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeOfferImageUrl("https://user:pass@images.example.test/product.jpg")).toBeUndefined();
  });
});
