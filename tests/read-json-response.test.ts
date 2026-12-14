import { describe, expect, it } from "vitest";
import { readJsonResponse } from "../src/lib/read-json-response";

describe("readJsonResponse", () => {
  it("parses a successful JSON response", async () => {
    await expect(readJsonResponse(new Response(JSON.stringify({ answer: "ok" }), { status: 200 }))).resolves.toEqual({ answer: "ok" });
  });

  it("reports HTTP 405 with a readable message instead of a JSON parse error", async () => {
    await expect(readJsonResponse(new Response("Method Not Allowed", { status: 405 }))).rejects.toThrow(/metodo HTTP.*405/i);
  });

  it("rejects malformed JSON with the HTTP status", async () => {
    await expect(readJsonResponse(new Response("<html>bad gateway</html>", { status: 502 }))).rejects.toThrow(/HTTP 502/);
  });

  it("rejects empty successful responses", async () => {
    await expect(readJsonResponse(new Response("", { status: 200 }))).rejects.toThrow(/risposta vuota/i);
  });
});
