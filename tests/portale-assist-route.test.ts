import { describe, expect, it } from "vitest";
import { POST } from "../src/app/api/assist/route";

describe("Portale Italia assistant API input validation", () => {
  it("returns 400 for malformed JSON instead of an internal error", async () => {
    const request = new Request("https://prezzospesa.it/api/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": "192.0.2.88" },
      body: "{"
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it("rejects JSON values that are not request objects", async () => {
    const request = new Request("https://prezzospesa.it/api/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "cf-connecting-ip": "192.0.2.89" },
      body: "null"
    });
    const response = await POST(request);
    expect(response.status).toBe(400);
  });

  it("rejects oversized request bodies before searching", async () => {
    const request = new Request("https://prezzospesa.it/api/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Content-Length": "5000", "cf-connecting-ip": "192.0.2.90" },
      body: JSON.stringify({ message: "test" })
    });
    const response = await POST(request);
    expect(response.status).toBe(413);
  });
});
