import { describe, expect, it } from "vitest";
import { readBoundedJson } from "../src/server/medora/bounded-json";

describe("bounded JSON request reader", () => {
  it("parses a JSON object within the byte limit", async () => {
    const request = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ task: "visita", count: 2 }),
    });
    await expect(readBoundedJson(request, 128)).resolves.toEqual({
      ok: true,
      value: { task: "visita", count: 2 },
    });
  });

  it("rejects a declared body larger than the limit before reading it", async () => {
    const request = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json", "content-length": "129" },
      body: "{}",
    });
    await expect(readBoundedJson(request, 128)).resolves.toEqual({ ok: false, tooLarge: true });
  });

  it("enforces the byte limit when content-length is absent or inaccurate", async () => {
    const request = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "x".repeat(256) }),
    });
    await expect(readBoundedJson(request, 32)).resolves.toEqual({ ok: false, tooLarge: true });
  });

  it("rejects non-JSON, missing, malformed, invalid UTF-8 and non-object bodies", async () => {
    const nonJson = new Request("https://example.test/api", { method: "POST", headers: { "content-type": "text/plain" }, body: "{}" });
    const missing = new Request("https://example.test/api", { method: "POST", headers: { "content-type": "application/json" } });
    const malformed = new Request("https://example.test/api", { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
    const array = new Request("https://example.test/api", { method: "POST", headers: { "content-type": "application/json" }, body: "[]" });
    const invalidUtf8 = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: new Uint8Array([0xff, 0xfe]),
    });

    await expect(readBoundedJson(nonJson, 128)).resolves.toEqual({ ok: false, tooLarge: false });
    await expect(readBoundedJson(missing, 128)).resolves.toEqual({ ok: false, tooLarge: false });
    await expect(readBoundedJson(malformed, 128)).resolves.toEqual({ ok: false, tooLarge: false });
    await expect(readBoundedJson(array, 128)).resolves.toEqual({ ok: false, tooLarge: false });
    await expect(readBoundedJson(invalidUtf8, 128)).resolves.toEqual({ ok: false, tooLarge: false });
  });

  it("rejects an empty declared content-length header", async () => {
    const request = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json", "content-length": "" },
      body: "{}",
    });
    await expect(readBoundedJson(request, 128)).resolves.toEqual({ ok: false, tooLarge: false });
  });

  it("measures UTF-8 bytes rather than JavaScript character count at the exact limit", async () => {
    const body = JSON.stringify({ label: "è" });
    const byteLength = new TextEncoder().encode(body).byteLength;
    const accepted = new Request("https://example.test/api", {
      method: "POST", headers: { "content-type": "application/json" }, body,
    });
    const rejected = new Request("https://example.test/api", {
      method: "POST", headers: { "content-type": "application/json" }, body,
    });
    await expect(readBoundedJson(accepted, byteLength)).resolves.toMatchObject({ ok: true, value: { label: "è" } });
    await expect(readBoundedJson(rejected, byteLength - 1)).resolves.toEqual({ ok: false, tooLarge: true });
  });

  it("rejects invalid limits and malformed content-length headers", async () => {
    const body = new Request("https://example.test/api", {
      method: "POST", headers: { "content-type": "application/json" }, body: "{}",
    });
    for (const limit of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      await expect(readBoundedJson(body.clone(), limit)).resolves.toEqual({ ok: false, tooLarge: false });
    }
    const malformedLength = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json", "content-length": "not-a-number" },
      body: "{}",
    });
    await expect(readBoundedJson(malformedLength, 128)).resolves.toEqual({ ok: false, tooLarge: false });
  });

  it("fails closed when the request stream errors during reading", async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("{"));
        controller.error(new Error("client disconnected"));
      },
    });
    const request = new Request("https://example.test/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      // @ts-expect-error Node's RequestInit requires duplex for streaming bodies.
      duplex: "half",
    });
    await expect(readBoundedJson(request, 128)).resolves.toEqual({ ok: false, tooLarge: false });
  });

});
